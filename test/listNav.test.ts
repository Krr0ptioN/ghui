import { describe, expect, test } from "bun:test"
import { listNavKeymap, type ListNavCtx } from "../src/keymap/listNav.ts"
import { canUseWorkspaceShortcuts, selectWorkspaceShortcut, workspaceShortcutIndex } from "../src/keymap/workspaceShortcut.ts"

describe("workspace page shortcuts", () => {
	test("numeric shortcuts are consumed only when the workspace view allows them", () => {
		expect(workspaceShortcutIndex("2", true)).toBe(1)
		expect(listNavKeymap.bindings.some((binding) => binding.sequence.length === 1 && /^[1-4]$/.test(binding.sequence[0]?.key ?? ""))).toBe(false)
		const normalView = {
			modalActive: false,
			themeModalActive: false,
			filterMode: false,
			commentsViewActive: false,
			nestedPullRequestPage: false,
			detailFullView: false,
			diffFullView: false,
			runsFullView: false,
		}
		expect(canUseWorkspaceShortcuts(normalView)).toBe(true)
		for (const modalState of [
			{ ...normalView, modalActive: true },
			{ ...normalView, themeModalActive: true },
		]) {
			expect(canUseWorkspaceShortcuts(modalState)).toBe(false)
			for (const digit of ["1", "2", "3", "4"]) expect(workspaceShortcutIndex(digit, canUseWorkspaceShortcuts(modalState))).toBeNull()
		}
	})

	test("nested PR tabs keep numeric shortcuts available in Overview, Changes, and Checks full views", () => {
		const normalView = {
			modalActive: false,
			themeModalActive: false,
			filterMode: false,
			commentsViewActive: false,
			nestedPullRequestPage: true,
			detailFullView: false,
			diffFullView: false,
			runsFullView: false,
		}
		for (const [page, fullView] of [
			["pullRequestSummary", { detailFullView: true }],
			["pullRequestChanges", { diffFullView: true }],
			["pullRequestChecks", { runsFullView: true }],
		] as const) {
			const state = { ...normalView, ...fullView }
			expect(canUseWorkspaceShortcuts(state)).toBe(true)
			const index = workspaceShortcutIndex("2", canUseWorkspaceShortcuts(state))
			expect(index).toBe(1)
			const switched: string[] = []
			selectWorkspaceShortcut(
				index!,
				["pullRequests", page],
				["pullRequests", "issues", "reviews"],
				"pullRequests",
				["pullRequestSummary", "pullRequestCommits", "pullRequestChecks", "pullRequestChanges"],
				() => {},
				(nextPage) => switched.push(nextPage),
			)
			expect(switched).toEqual(["pullRequestCommits"])
		}
		for (const guard of [{ modalActive: true }, { themeModalActive: true }, { filterMode: true }, { commentsViewActive: true }]) {
			const state = { ...normalView, detailFullView: true, ...guard }
			expect(canUseWorkspaceShortcuts(state)).toBe(false)
			expect(workspaceShortcutIndex("2", canUseWorkspaceShortcuts(state))).toBeNull()
		}
	})

	test("numeric shortcuts follow the visible surface order", () => {
		const switched: string[] = []
		selectWorkspaceShortcut(
			2,
			["pullRequests"],
			["pullRequests", "issues", "reviews"],
			"pullRequests",
			[],
			(surface) => switched.push(surface),
			() => {},
		)
		expect(switched).toEqual(["reviews"])
	})

	test("numeric shortcuts select PR detail siblings while a nested PR page is active", () => {
		const switched: string[] = []
		selectWorkspaceShortcut(
			0,
			["pullRequests", "pullRequestChecks"],
			["pullRequests", "issues", "reviews"],
			"pullRequests",
			["pullRequestSummary", "pullRequestCommits", "pullRequestChecks", "pullRequestChanges"],
			() => {},
			(page) => switched.push(page),
		)
		selectWorkspaceShortcut(
			3,
			["pullRequests", "pullRequestChecks"],
			["pullRequests", "issues", "reviews"],
			"pullRequests",
			["pullRequestSummary", "pullRequestCommits", "pullRequestChecks", "pullRequestChanges"],
			() => {},
			(page) => switched.push(page),
		)
		expect(switched).toEqual(["pullRequestSummary", "pullRequestChanges"])
	})
})

describe("commit list navigation", () => {
	test("j and k move commit selection without invoking PR list selection", () => {
		const moved: number[] = []
		const switchedPages: string[] = []
		let prListMoves = 0
		const context: ListNavCtx = {
			halfPage: 10,
			visibleCount: 4,
			hasFilter: false,
			activePageId: "pullRequests",
			activeWorkspacePagePath: ["pullRequests", "pullRequestCommits"],
			moveCommitSelection: (delta) => moved.push(delta),
			surfaces: ["pullRequests"],
			canGoUpWorkspace: true,
			canScrollDetailPreview: false,
			runCommandById: () => {},
			openSelection: () => {},
			openRepositoryPicker: () => {},
			toggleFavoriteRepository: () => {},
			removeSelectedRepository: () => {},
			openFilterModal: () => {},
			goUpWorkspace: () => {},
			switchQueueMode: () => {},
			switchWorkspaceTopLevelPage: (page) => switchedPages.push(page),
			cycleWorkspacePages: () => {},
			scrollDetailPreviewBy: () => {},
			scrollDetailPreviewTo: () => {},
			clearFilter: () => {},
			stepSelected: () => {
				prListMoves++
			},
			stepSelectedUp: () => {},
			stepSelectedDown: () => {},
			stepSelectedUpWrap: () => {
				prListMoves++
			},
			stepSelectedDownWithLoadMore: () => {
				prListMoves++
			},
			moveSelectedToPreviousGroup: () => {},
			moveSelectedToNextGroup: () => {},
			setSelected: () => {},
		}
		for (const [id, expected] of [
			["list.up", -1],
			["list.down", 1],
		] as const) {
			listNavKeymap.bindings.find((binding) => binding.meta?.id === id)?.action(context)
			expect(moved.at(-1)).toBe(expected)
		}
		expect(prListMoves).toBe(0)
		for (const id of ["workspace.go-home", "workspace.go-repos"]) {
			listNavKeymap.bindings.find((binding) => binding.meta?.id === id)?.action({ ...context, canGoUpWorkspace: false })
		}
		expect(switchedPages).toEqual(["repos", "repos"])
	})
})
