import { describe, expect, test } from "bun:test"
import type { IssueItem, PullRequestItem } from "@/domain.js"
import { useListSelectionStepping, type UseListSelectionSteppingInput } from "@/hooks/useListSelectionStepping.js"
import type { RepositoryListItem } from "@/modules/repositories/ui/RepoList.js"
import type { WorkspacePageId } from "@/app/router/pageRegistry.js"

const createStepping = (activeWorkspacePageId: WorkspacePageId) => {
	const selected = { pullRequests: 0, issues: 0, repos: 0 }
	const setSelected = (key: keyof typeof selected) => (next: number | ((current: number) => number)) => {
		selected[key] = typeof next === "function" ? next(selected[key]) : next
	}
	const input: UseListSelectionSteppingInput = {
		activeWorkspacePageId,
		visiblePullRequests: [{}, {}] as unknown as PullRequestItem[],
		issues: [{}, {}] as unknown as IssueItem[],
		repositoryItems: [{}, {}] as unknown as RepositoryListItem[],
		loadMoreSlotAvailable: true,
		issueLoadMoreSlotAvailable: true,
		groupStarts: [],
		getCurrentGroupIndex: () => 0,
		setSelectedIndex: setSelected("pullRequests"),
		setSelectedIssueIndex: setSelected("issues"),
		setSelectedRepositoryIndex: setSelected("repos"),
	}
	return { selected, stepping: useListSelectionStepping(input) }
}

describe("list selection stepping", () => {
	test("routes regular movement through the active surface mapping", () => {
		for (const [surface, expected] of [
			["pullRequests", { pullRequests: 1, issues: 0, repos: 0 }],
			["issues", { pullRequests: 0, issues: 1, repos: 0 }],
			["repos", { pullRequests: 0, issues: 0, repos: 1 }],
			["reviews", { pullRequests: 0, issues: 0, repos: 0 }],
		] as const) {
			const { selected, stepping } = createStepping(surface)
			stepping.stepSelected(1)
			expect(selected).toEqual(expected)
		}
	})

	test("routes wrapped down movement through the active surface mapping", () => {
		for (const surface of ["pullRequests", "issues", "repos", "reviews"] as const) {
			const { selected, stepping } = createStepping(surface)
			if (surface === "pullRequests") selected.pullRequests = 2
			if (surface === "issues") selected.issues = 2
			if (surface === "repos") selected.repos = 1
			stepping.stepSelectedDownWithLoadMore()
			expect(selected[surface === "pullRequests" ? "pullRequests" : surface === "issues" ? "issues" : "repos"]).toBe(0)
		}
	})
})
