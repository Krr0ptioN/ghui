import { describe, expect, test } from "bun:test"
import { Effect, Layer, Schema } from "effect"
import { CommandRunner, type CommandResult } from "../src/services/CommandRunner.ts"
import { GitHubService } from "../src/services/GitHubService.ts"
import { classifyGitHubRateLimit, isGitHubRateLimitError } from "../src/services/githubRateLimit.ts"

interface RecordedCall {
	readonly command: string
	readonly args: readonly string[]
}

const fakeCommandRunner = (response: string | readonly string[] | ((command: string, args: readonly string[]) => string), recorder: RecordedCall[]) => {
	let responseIndex = 0
	const nextResponse = (command: string, args: readonly string[]) => {
		if (typeof response === "function") return response(command, args)
		if (typeof response === "string") return response
		const next = response[Math.min(responseIndex, response.length - 1)]
		responseIndex += 1
		return next ?? "{}"
	}
	return Layer.succeed(
		CommandRunner,
		CommandRunner.of({
			run: (command, args) => {
				recorder.push({ command, args: [...args] })
				const result: CommandResult = { stdout: nextResponse(command, args), stderr: "", exitCode: 0 }
				return Effect.succeed(result)
			},
			runSchema: <S extends Schema.Top>(schema: S, command: string, args: readonly string[]) => {
				recorder.push({ command, args: [...args] })
				return Effect.try({
					try: () => JSON.parse(nextResponse(command, args)) as unknown,
					catch: (cause) => cause,
				}).pipe(Effect.flatMap((value) => Schema.decodeUnknownEffect(schema)(value))) as Effect.Effect<S["Type"], never, S["DecodingServices"]>
			},
		}),
	)
}

const baseIssueResponse = JSON.stringify({
	id: 9001,
	user: { login: "kit" },
	body: "Updated body",
	created_at: "2026-01-01T00:00:00Z",
	updated_at: "2026-01-02T00:00:00Z",
	html_url: "https://github.com/owner/repo/issues/1#issuecomment-9001",
	url: "https://api.github.com/repos/owner/repo/issues/comments/9001",
})

const baseReviewResponse = JSON.stringify({
	id: 7777,
	node_id: "PRRC_abc",
	user: { login: "kit" },
	body: "Updated review body",
	created_at: "2026-01-01T00:00:00Z",
	updated_at: "2026-01-02T00:00:00Z",
	path: "src/foo.ts",
	line: 42,
	original_line: 42,
	side: "RIGHT",
	in_reply_to_id: null,
	html_url: "https://github.com/owner/repo/pull/1#discussion_r7777",
	url: "https://api.github.com/repos/owner/repo/pulls/comments/7777",
})

const runWith = <A>(effect: Effect.Effect<A, unknown, GitHubService>, layer: Layer.Layer<GitHubService>) =>
	Effect.runPromise(effect.pipe(Effect.provide(layer)) as Effect.Effect<A>)

const operationCall = (recorder: readonly RecordedCall[]) => {
	expect(recorder.filter((call) => call.args[0] === "api" && call.args[1] === "user")).toHaveLength(1)
	const call = recorder.find((call) => !(call.args[0] === "api" && call.args[1] === "user"))
	if (!call) throw new Error("Expected a GitHub operation after authentication")
	return call
}

const repositoryPullRequestListResponse = JSON.stringify({
	data: {
		repository: {
			pullRequests: {
				nodes: [
					{
						number: 42,
						title: "Keep startup queries cheap",
						isDraft: false,
						reviewDecision: null,
						autoMergeRequest: null,
						mergeable: "MERGEABLE",
						state: "OPEN",
						merged: false,
						createdAt: "2026-01-01T00:00:00Z",
						updatedAt: "2026-01-01T00:00:00Z",
						closedAt: null,
						url: "https://github.com/owner/repo/pull/42",
						author: { login: "kit" },
						headRefOid: "abc123",
						headRefName: "cheap-list-query",
						baseRefName: "main",
						repository: { nameWithOwner: "owner/repo", defaultBranchRef: { name: "main" } },
					},
				],
				pageInfo: { hasNextPage: false, endCursor: null },
			},
		},
	},
})

describe("GitHubService list queries", () => {
	test("loads commits scoped to one pull request with a paginated GraphQL query", async () => {
		const recorder: RecordedCall[] = []
		const response = JSON.stringify({
			data: {
				repository: {
					pullRequest: {
						commits: {
							nodes: [
								{
									commit: {
										oid: "abc123",
										messageHeadline: "Add feature",
										message: "Add feature\n\nDetails",
										committedDate: "2026-01-01T00:00:00Z",
										url: "https://github.com/owner/repo/commit/abc123",
										author: { name: "Kit", user: { login: "kit" } },
									},
								},
							],
							pageInfo: { hasNextPage: false, endCursor: null },
						},
					},
				},
			},
		})
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner(response, recorder)))
		const commits = await runWith(
			GitHubService.use((github) => github.listPullRequestCommits("owner/repo", 42)),
			layer,
		)

		expect(commits).toEqual([
			{
				oid: "abc123",
				messageHeadline: "Add feature",
				messageBody: "Add feature\n\nDetails",
				author: "kit",
				authoredDate: new Date("2026-01-01T00:00:00Z"),
				url: "https://github.com/owner/repo/commit/abc123",
			},
		])
		const call = recorder.find((entry) => entry.args.some((arg) => arg.startsWith("query=")))!
		expect(call.args).toContain("owner=owner")
		expect(call.args).toContain("name=repo")
		expect(call.args).toContain("number=42")
		expect(call.args).toContain("first=100")
		expect(call.args.find((arg) => arg.startsWith("query="))).toContain("PullRequestCommits")
	})

	test("follows commit cursors and keeps page order", async () => {
		const recorder: RecordedCall[] = []
		const commitPage = (oid: string, messageHeadline: string, hasNextPage: boolean, endCursor: string | null) =>
			JSON.stringify({
				data: {
					repository: {
						pullRequest: {
							commits: {
								nodes: [{ commit: { oid, messageHeadline, message: messageHeadline, committedDate: null, url: `https://github.com/owner/repo/commit/${oid}`, author: null } }],
								pageInfo: { hasNextPage, endCursor },
							},
						},
					},
				},
			})
		let page = 0
		const layer = GitHubService.layerNoDeps.pipe(
			Layer.provide(
				fakeCommandRunner((_, args) => {
					if (!args.some((arg) => arg.startsWith("query="))) return JSON.stringify({ login: "kit" })
					page += 1
					return page === 1 ? commitPage("first", "First commit", true, "cursor-1") : commitPage("second", "Second commit", false, null)
				}, recorder),
			),
		)
		const commits = await runWith(
			GitHubService.use((github) => github.listPullRequestCommits("owner/repo", 42)),
			layer,
		)
		const calls = recorder.filter((call) => call.args.some((arg) => arg.startsWith("query=")))

		expect(commits.map((commit) => commit.oid)).toEqual(["first", "second"])
		expect(calls).toHaveLength(2)
		expect(calls[1]?.args).toContain("after=cursor-1")
	})

	test("shares concurrent authenticated-user lookups", async () => {
		const recorder: RecordedCall[] = []
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner(JSON.stringify({ login: "kit" }), recorder)))
		const users = await runWith(
			GitHubService.use((github) => Effect.all([github.getAuthenticatedUser(), github.getAuthenticatedUser(), github.getAuthenticatedUser()], { concurrency: "unbounded" })),
			layer,
		)

		expect(users).toEqual(["kit", "kit", "kit"])
		expect(recorder.filter((call) => call.args[0] === "api" && call.args[1] === "user")).toHaveLength(1)
	})

	test("repository PR list query omits expensive status checks", async () => {
		const recorder: RecordedCall[] = []
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner(repositoryPullRequestListResponse, recorder)))
		const page = await runWith(
			GitHubService.use((github) => github.listPullRequestPage({ kind: "pullRequest", mode: "all", repository: "owner/repo", cursor: null, pageSize: 1 })),
			layer,
		)

		expect(page.items).toHaveLength(1)
		expect(page.items[0]!.checkStatus).toBe("none")
		const call = operationCall(recorder)
		const queryArg = call.args.find((arg) => arg.startsWith("query=")) ?? ""
		expect(queryArg).not.toContain("statusCheckRollup")
		expect(queryArg).not.toContain("contexts(first: 100)")
		expect(call.args).toContain("first=1")
	})

	test("classifies GitHub rate limit errors", () => {
		expect(classifyGitHubRateLimit("graphql_rate_limit: API rate limit already exceeded")).toBe("graphql")
		expect(classifyGitHubRateLimit("You have exceeded a secondary rate limit")).toBe("secondary")
		expect(isGitHubRateLimitError({ detail: "API rate limit already exceeded for user ID 1." })).toBe(true)
		expect(isGitHubRateLimitError({ detail: "Repository not found" })).toBe(false)
	})

	test("loads large repository label sets for the label picker", async () => {
		const recorder: RecordedCall[] = []
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner("[]", recorder)))
		await runWith(
			GitHubService.use((github) => github.listRepoLabels("owner/repo")),
			layer,
		)

		expect(operationCall(recorder).args).toContain("1000")
	})
})

describe("GitHubService comment edit/delete", () => {
	test("editPullRequestIssueComment PATCHes the issue comments endpoint", async () => {
		const recorder: RecordedCall[] = []
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner(baseIssueResponse, recorder)))
		const updated = await runWith(
			GitHubService.use((github) => github.editPullRequestIssueComment("owner/repo", "9001", "Updated body")),
			layer,
		)

		expect(updated._tag).toBe("comment")
		expect(updated.body).toBe("Updated body")
		expect(updated.id).toBe("9001")
		const call = operationCall(recorder)
		expect(call.command).toBe("gh")
		expect(call.args).toEqual(["api", "--method", "PATCH", "repos/owner/repo/issues/comments/9001", "-f", "body=Updated body"])
	})

	test("editReviewComment PATCHes the pulls comments endpoint", async () => {
		const recorder: RecordedCall[] = []
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner(baseReviewResponse, recorder)))
		const updated = await runWith(
			GitHubService.use((github) => github.editReviewComment("owner/repo", "7777", "Updated review body")),
			layer,
		)

		expect(updated._tag).toBe("review-comment")
		expect(updated.body).toBe("Updated review body")
		expect(operationCall(recorder).args).toEqual(["api", "--method", "PATCH", "repos/owner/repo/pulls/comments/7777", "-f", "body=Updated review body"])
	})

	test("deletePullRequestIssueComment DELETEs the issue comments endpoint", async () => {
		const recorder: RecordedCall[] = []
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner("", recorder)))
		await runWith(
			GitHubService.use((github) => github.deletePullRequestIssueComment("owner/repo", "9001")),
			layer,
		)

		expect(operationCall(recorder).args).toEqual(["api", "--method", "DELETE", "repos/owner/repo/issues/comments/9001"])
	})

	test("deleteReviewComment DELETEs the pulls comments endpoint", async () => {
		const recorder: RecordedCall[] = []
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner("", recorder)))
		await runWith(
			GitHubService.use((github) => github.deleteReviewComment("owner/repo", "7777")),
			layer,
		)

		expect(operationCall(recorder).args).toEqual(["api", "--method", "DELETE", "repos/owner/repo/pulls/comments/7777"])
	})
})

describe("GitHubService reviewed files", () => {
	test("reads per-file viewer state using paginated GraphQL", async () => {
		const recorder: RecordedCall[] = []
		const response = JSON.stringify({
			data: {
				repository: {
					pullRequest: {
						id: "PR_node",
						files: {
							nodes: [
								{ path: "src/a.ts", viewerViewedState: "VIEWED" },
								{ path: "src/b.ts", viewerViewedState: "UNVIEWED" },
							],
							pageInfo: { hasNextPage: false, endCursor: null },
						},
					},
				},
			},
		})
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner(response, recorder)))
		const files = await runWith(
			GitHubService.use((github) => github.listPullRequestViewedFiles("owner/repo", 42)),
			layer,
		)

		expect(files).toEqual([
			{ path: "src/a.ts", viewed: true },
			{ path: "src/b.ts", viewed: false },
		])
		const call = operationCall(recorder)
		expect(call.args).toContain("first=100")
		expect(call.args.find((arg) => arg.startsWith("query="))).toContain("viewerViewedState")
	})

	test("marks and unmarks files with GitHub's viewed-state mutations", async () => {
		const recorder: RecordedCall[] = []
		const response = JSON.stringify({ data: { repository: { pullRequest: { id: "PR_node" } } } })
		const layer = GitHubService.layerNoDeps.pipe(Layer.provide(fakeCommandRunner(response, recorder)))
		await runWith(
			GitHubService.use((github) => github.setPullRequestFileViewed("owner/repo", 42, "src/a.ts", true)),
			layer,
		)
		await runWith(
			GitHubService.use((github) => github.setPullRequestFileViewed("owner/repo", 42, "src/a.ts", false)),
			layer,
		)

		const mutations = recorder.filter((call) => call.args.some((arg) => arg.includes("mutation ")))
		expect(mutations).toHaveLength(2)
		expect(mutations[0]?.args).toContain("pullRequestId=PR_node")
		expect(mutations[0]?.args).toContain("path=src/a.ts")
		expect(mutations[0]?.args.find((arg) => arg.startsWith("query="))).toContain("markFileAsViewed")
		expect(mutations[1]?.args.find((arg) => arg.startsWith("query="))).toContain("unmarkFileAsViewed")
	})
})
