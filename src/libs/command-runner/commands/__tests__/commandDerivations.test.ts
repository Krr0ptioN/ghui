import { describe, expect, test } from "bun:test"
import { runIsolatedProbe } from "@/test/isolatedProbe.js"

describe("PR command derivations", () => {
	test("workspace command shortcuts match the registered page order in each scope", async () => {
		const probe = `
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { commandSnapshotsAtom } from "./src/libs/command-runner/commands/atoms.ts"
			import { workspaceScopeAtom } from "./src/app/router/atoms.ts"
			const registry = AtomRegistry.make()
			const shortcuts = () => Object.fromEntries(registry.get(commandSnapshotsAtom).filter((command) => command.id.startsWith("workspace.")).map((command) => [command.id, command.shortcut ?? null]))
			const user = shortcuts()
			registry.set(workspaceScopeAtom, { _tag: "Repository", repository: "owner/repo" })
			console.log(JSON.stringify({ user, repository: shortcuts() }))
		`
		const stdout = await runIsolatedProbe(probe)
		expect(JSON.parse(stdout)).toEqual({
			user: { "workspace.repos": "1", "workspace.pullRequests": "2", "workspace.issues": "3", "workspace.reviews": "4" },
			repository: { "workspace.repos": null, "workspace.pullRequests": "1", "workspace.issues": "2", "workspace.reviews": "3" },
		})
	})

	test("disables PR mutations when a hidden PR remains selected on Issues", async () => {
		// Application atoms bind their runtime at import time; run this graph in
		// isolation so terminal-render tests can select their mock runtime later.
		const probe = `
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { noOpenPullRequestReasonAtom } from "./src/libs/command-runner/commands/derivations.ts"
			import { activeViewAtom, queueLoadCacheAtom } from "./src/modules/pull-requests/state/atoms.ts"
			import { activeWorkspacePageAtom } from "./src/app/router/atoms.ts"
			const registry = AtomRegistry.make()
			const view = { _tag: "Repository", repository: "owner/repo" }
			const pr = { repository: "owner/repo", author: "kit", headRefOid: "abc", headRefName: "feature", baseRefName: "main", defaultBranchName: "main", number: 1, title: "Open PR", body: "", labels: [], additions: 0, deletions: 0, changedFiles: 0, state: "open", reviewStatus: "none", checkStatus: "none", checkSummary: null, checks: [], autoMergeEnabled: false, mergeStatus: "unknown", detailLoaded: false, createdAt: new Date(), updatedAt: new Date(), closedAt: null, url: "https://github.com/owner/repo/pull/1" }
			registry.set(activeViewAtom, view)
			registry.set(queueLoadCacheAtom, { "pullRequest:all:owner/repo": { view, data: [pr], fetchedAt: new Date(), endCursor: null, hasNextPage: false } })
			registry.set(activeWorkspacePageAtom, ["issues"])
			console.log(registry.get(noOpenPullRequestReasonAtom))
		`
		const stdout = await runIsolatedProbe(probe)
		expect(stdout).toBe("Pull request surface is not active.")
	})

	test("registers diff.toggle-fullscreen and reflects diff fullscreen state", async () => {
		const probe = `
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { commandSnapshotsAtom } from "./src/libs/command-runner/commands/atoms.ts"
			import { commandRuntimeAtom } from "./src/libs/command-runner/commands/runtimeAtom.ts"
			import { activeWorkspacePageAtom } from "./src/app/router/atoms.ts"
			const registry = AtomRegistry.make()
			const snapshot = () => registry.get(commandSnapshotsAtom).find((command) => command.id === "diff.toggle-fullscreen")
			const outsideDiff = snapshot()
			registry.set(activeWorkspacePageAtom, ["pullRequests", "pullRequestChanges"])
			const inDiff = snapshot()
			registry.set(commandRuntimeAtom, { ...registry.get(commandRuntimeAtom), diffFullscreen: true })
			const inFullscreen = snapshot()
			console.log(JSON.stringify({
				outsideDisabled: outsideDiff?.disabledReason ?? null,
				inDiffTitle: inDiff?.title ?? null,
				inDiffDisabled: inDiff?.disabledReason ?? null,
				inFullscreenTitle: inFullscreen?.title ?? null,
			}))
		`
		const stdout = await runIsolatedProbe(probe)
		expect(JSON.parse(stdout)).toEqual({
			outsideDisabled: "Open a diff first.",
			inDiffTitle: "Enter full-screen diff",
			inDiffDisabled: null,
			inFullscreenTitle: "Exit full-screen diff",
		})
	})
})

describe("Issue command derivations", () => {
	test("disables navigation commands for pages unavailable in the current scope", async () => {
		const probe = `
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { workspacePageAlreadyActiveReasonAtom } from "./src/libs/command-runner/commands/derivations.ts"
			import { workspaceScopeAtom } from "./src/app/router/atoms.ts"
			const registry = AtomRegistry.make()
			registry.set(workspaceScopeAtom, { _tag: "Repository", repository: "owner/repo" })
			console.log(registry.get(workspacePageAlreadyActiveReasonAtom("repos")))
		`
		const stdout = await runIsolatedProbe(probe)
		expect(stdout).toBe("This page is not available in the current workspace scope.")
	})

	test("disables closing an already closed issue", async () => {
		const probe = `
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { noOpenIssueReasonAtom } from "./src/libs/command-runner/commands/derivations.ts"
			import { activeIssueViewAtom, issueQueueLoadCacheAtom } from "./src/modules/issues/state/atoms.ts"
			import { activeWorkspacePageAtom } from "./src/app/router/atoms.ts"
			import { issueViewCacheKey } from "./src/modules/issues/issueViews.ts"
			const registry = AtomRegistry.make()
			const view = { _tag: "Queue", mode: "authored", repository: null }
			const issue = { repository: "owner/repo", author: "kit", number: 1, state: "closed", title: "Closed", body: "", labels: [], commentCount: 0, createdAt: new Date(), updatedAt: new Date(), url: "1" }
			registry.set(activeIssueViewAtom, view)
			registry.set(issueQueueLoadCacheAtom, { [issueViewCacheKey(view)]: { view, data: [issue], fetchedAt: new Date(), endCursor: null, hasNextPage: false } })
			registry.set(activeWorkspacePageAtom, ["issues"])
			console.log(registry.get(noOpenIssueReasonAtom))
		`
		const stdout = await runIsolatedProbe(probe)
		expect(stdout).toBe("Issue is not open.")
	})
})
