import { describe, expect, test } from "bun:test"
import { invokeHandoff, registerHandoff } from "../src/commands/handoffs.ts"
import { runIsolatedProbe } from "./isolatedProbe.ts"

describe("command runtime", () => {
	test("runs actions own view-mode and cursor resets", async () => {
		const probe = `
			import { Effect } from "effect"
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { closeRunsViewEffect, openRunsViewEffect } from "./src/ui/runs/actions.ts"
			import { commentsViewActiveAtom } from "./src/ui/comments/atoms.ts"
			import { detailFullViewAtom } from "./src/ui/detail/atoms.ts"
			import { diffFullViewAtom } from "./src/ui/diff/atoms.ts"
			import { runDetailSelectionAtom, runsFullViewAtom, runsListSelectionAtom, selectedRunIdAtom } from "./src/ui/runs/atoms.ts"
			const registry = AtomRegistry.make()
			registry.set(selectedRunIdAtom, 42)
			registry.set(runsListSelectionAtom, 3)
			registry.set(runDetailSelectionAtom, 4)
			registry.set(diffFullViewAtom, true)
			registry.set(detailFullViewAtom, true)
			registry.set(commentsViewActiveAtom, true)
			await Effect.runPromise(openRunsViewEffect.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry)))
			const opened = [registry.get(selectedRunIdAtom), registry.get(runsListSelectionAtom), registry.get(runDetailSelectionAtom), registry.get(diffFullViewAtom), registry.get(detailFullViewAtom), registry.get(commentsViewActiveAtom), registry.get(runsFullViewAtom)]
			await Effect.runPromise(closeRunsViewEffect.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry)))
			console.log(JSON.stringify({ opened, closed: [registry.get(selectedRunIdAtom), registry.get(runsFullViewAtom)] }))
			registry.dispose()
		`
		const stdout = await runIsolatedProbe(probe)
		expect(JSON.parse(stdout)).toEqual({ opened: [null, 0, 0, false, false, false, true], closed: [null, false] })
	})

	test("an actual workspace command resets cross-view state", async () => {
		const probe = `
			import { Effect } from "effect"
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { dispatchCommand } from "./src/commands/dispatch.ts"
			import { commentsViewActiveAtom } from "./src/ui/comments/atoms.ts"
			import { detailFullViewAtom } from "./src/ui/detail/atoms.ts"
			import { diffCommentRangeStartIndexAtom, diffFullViewAtom } from "./src/ui/diff/atoms.ts"
			import { filterModeAtom } from "./src/ui/filter/atoms.ts"
			import { activeWorkspacePageAtom } from "./src/workspace/atoms.ts"
			const registry = AtomRegistry.make()
			registry.set(detailFullViewAtom, true)
			registry.set(diffFullViewAtom, true)
			registry.set(commentsViewActiveAtom, true)
			registry.set(diffCommentRangeStartIndexAtom, 4)
			registry.set(filterModeAtom, true)
			await Effect.runPromise(dispatchCommand("workspace.issues").pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry)))
			const first = { surface: registry.get(activeWorkspacePageAtom), detail: registry.get(detailFullViewAtom), diff: registry.get(diffFullViewAtom), comments: registry.get(commentsViewActiveAtom), range: registry.get(diffCommentRangeStartIndexAtom), filter: registry.get(filterModeAtom) }
			registry.set(detailFullViewAtom, true)
			await Effect.runPromise(dispatchCommand("workspace.issues").pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry)))
			console.log(JSON.stringify({ first, disabledDetail: registry.get(detailFullViewAtom) }))
		`
		const stdout = await runIsolatedProbe(probe)
		expect(JSON.parse(stdout)).toEqual({
			first: { surface: ["issues"], detail: false, diff: false, comments: false, range: null, filter: false },
			disabledDetail: true,
		})
	})

	test("opening and closing PR detail keeps its nested page path aligned", async () => {
		const probe = `
			import { Effect } from "effect"
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { commandsById } from "./src/commands/index.ts"
			import { detailFullViewAtom } from "./src/ui/detail/atoms.ts"
			import { diffFullViewAtom } from "./src/ui/diff/atoms.ts"
			import { activeWorkspacePageAtom } from "./src/workspace/atoms.ts"
			const registry = AtomRegistry.make({ initialValues: [[activeWorkspacePageAtom, ["pullRequests"]]] })
			const run = async (id) => {
				const command = commandsById.get(id)
				if (!command) throw new Error(id)
				await Effect.runPromise(command.run.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry)))
			}
			await run("detail.open")
			const opened = [registry.get(activeWorkspacePageAtom), registry.get(detailFullViewAtom)]
			await run("detail.close")
			const closed = [registry.get(activeWorkspacePageAtom), registry.get(detailFullViewAtom)]
			registry.set(activeWorkspacePageAtom, ["pullRequests", "pullRequestChanges"])
			registry.set(diffFullViewAtom, true)
			await run("diff.close")
			console.log(JSON.stringify({ opened, closed, diffClosed: [registry.get(activeWorkspacePageAtom), registry.get(diffFullViewAtom)] }))
			registry.dispose()
		`
		const stdout = await runIsolatedProbe(probe)
		expect(JSON.parse(stdout)).toEqual({
			opened: [["pullRequests", "pullRequestSummary"], true],
			closed: [["pullRequests"], false],
			diffClosed: [["pullRequests"], false],
		})
	})

	test("workflow run navigation uses the Pull Request Checks page path", async () => {
		const probe = `
			import { Effect } from "effect"
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { commandsById } from "./src/commands/index.ts"
			import { reviewResumePullRequestAtom } from "./src/ui/pullRequests/atoms.ts"
			import { runsFullViewAtom } from "./src/ui/runs/atoms.ts"
			import { activeWorkspacePageAtom } from "./src/workspace/atoms.ts"
			const registry = AtomRegistry.make({ initialValues: [[activeWorkspacePageAtom, ["pullRequests"]]] })
			registry.set(reviewResumePullRequestAtom, { repository: "owner/repo", number: 42, headRefOid: "abc123" })
			const run = async (id) => {
				const command = commandsById.get(id)
				if (!command) throw new Error(id)
				await Effect.runPromise(command.run.pipe(Effect.provideService(AtomRegistry.AtomRegistry, registry)))
			}
			await run("runs.open")
			const opened = [registry.get(activeWorkspacePageAtom), registry.get(runsFullViewAtom)]
			await run("runs.close")
			console.log(JSON.stringify({ opened, closed: [registry.get(activeWorkspacePageAtom), registry.get(runsFullViewAtom)] }))
			registry.dispose()
		`
		const stdout = await runIsolatedProbe(probe)
		expect(JSON.parse(stdout)).toEqual({
			opened: [["pullRequests", "pullRequestChecks"], true],
			closed: [["pullRequests"], false],
		})
	})

	test("pull.copy-metadata copies branch, review, and check metadata", async () => {
		const probe = `
			import { Effect } from "effect"
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { dispatchCommand } from "./src/commands/dispatch.ts"
			import { Clipboard } from "./src/services/Clipboard.ts"
			import { noticeAtom } from "./src/ui/notice/atoms.ts"
			import { selectedPullRequestAtom } from "./src/ui/pullRequests/atoms.ts"
			import { activeWorkspacePageAtom } from "./src/workspace/atoms.ts"
			const registry = AtomRegistry.make({ initialValues: [
				[activeWorkspacePageAtom, ["pullRequests"]],
				[selectedPullRequestAtom, {
					repository: "owner/repo", number: 42, title: "Fix metadata copying",
					url: "https://github.com/owner/repo/pull/42",
					headRefName: "fix/metadata", baseRefName: "main", reviewStatus: "approved",
					checkSummary: "checks 2/4",
					checks: [
						{ name: "lint", status: "completed", conclusion: "success" },
						{ name: "test", status: "completed", conclusion: "failure" },
						{ name: "build", status: "completed", conclusion: "timed_out" },
						{ name: "docs", status: "completed", conclusion: "skipped" },
					],
				}],
			] })
			const copies = []
			await Effect.runPromise(dispatchCommand("pull.copy-metadata").pipe(
				Effect.provideService(AtomRegistry.AtomRegistry, registry),
				Effect.provideService(Clipboard, { copy: (text) => Effect.sync(() => { copies.push(text) }) }),
			))
			console.log(JSON.stringify({ copies, notice: registry.get(noticeAtom) }))
			registry.dispose()
		`
		const stdout = await runIsolatedProbe(probe)
		expect(JSON.parse(stdout)).toEqual({
			copies: [
				[
					"Fix metadata copying",
					"owner/repo #42",
					"https://github.com/owner/repo/pull/42",
					"branch: fix/metadata -> main",
					"review: approved",
					"checks 2/4",
					"failing checks: test, build",
				].join("\n"),
			],
			notice: "Pull request metadata copied",
		})
	})

	test("issue.copy-metadata copies comment count and labels", async () => {
		const probe = `
			import { Effect } from "effect"
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { dispatchCommand } from "./src/commands/dispatch.ts"
			import { Clipboard } from "./src/services/Clipboard.ts"
			import { selectedIssueAtom } from "./src/ui/issues/atoms.ts"
			import { noticeAtom } from "./src/ui/notice/atoms.ts"
			import { activeWorkspacePageAtom } from "./src/workspace/atoms.ts"
			const registry = AtomRegistry.make({ initialValues: [
				[activeWorkspacePageAtom, ["issues"]],
				[selectedIssueAtom, {
					repository: "owner/repo", number: 43, title: "Missing clipboard fields",
					url: "https://github.com/owner/repo/issues/43", commentCount: 3,
					labels: [{ name: "bug", color: null }, { name: "clipboard", color: null }],
				}],
			] })
			const copies = []
			await Effect.runPromise(dispatchCommand("issue.copy-metadata").pipe(
				Effect.provideService(AtomRegistry.AtomRegistry, registry),
				Effect.provideService(Clipboard, { copy: (text) => Effect.sync(() => { copies.push(text) }) }),
			))
			console.log(JSON.stringify({ copies, notice: registry.get(noticeAtom) }))
			registry.dispose()
		`
		const stdout = await runIsolatedProbe(probe)
		expect(JSON.parse(stdout)).toEqual({
			copies: [["Missing clipboard fields", "owner/repo #43", "https://github.com/owner/repo/issues/43", "3 comments", "labels: bug, clipboard"].join("\n")],
			notice: "Issue metadata copied",
		})
	})

	test("handoff cleanup cannot remove a newer registration", () => {
		const calls: string[] = []
		const cleanFirst = registerHandoff("quit", () => calls.push("first"))
		const cleanSecond = registerHandoff("quit", () => calls.push("second"))

		cleanFirst()
		invokeHandoff("quit")
		cleanSecond()
		invokeHandoff("quit")

		expect(calls).toEqual(["second"])
	})
})
