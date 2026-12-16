import { describe, expect, test } from "bun:test"
import { listNavKeymap, type ListNavCtx } from "@/app/keymap/workspace/index.js"
import { issueDetailKeymap, issueKeymap } from "@/modules/issues/keymap/index.js"
import { pullRequestDetailKeymap, pullRequestKeymap } from "@/modules/pull-requests/keymap/index.js"
import { repoKeymap } from "@/modules/repositories/keymap/index.js"
import type { DetailViewCtx } from "@/app/keymap/workspace/index.js"

const listContext = (commands: string[]): ListNavCtx => ({
	halfPage: 10,
	visibleCount: 1,
	hasFilter: false,
	pullRequestCommitsActive: false,
	moveCommitSelection: () => {},
	canGoUpWorkspace: true,
	canScrollDetailPreview: true,
	runCommandById: (id) => commands.push(id),
	openSelection: () => {},
	openRepositoryPicker: () => commands.push("repository.open-picker"),
	toggleFavoriteRepository: () => commands.push("repository.toggle-favorite"),
	removeSelectedRepository: () => commands.push("repository.remove"),
	openFilterModal: () => commands.push("filter.open-modal"),
	goUpWorkspace: () => {},
	switchQueueMode: () => {},
	switchWorkspaceTopLevelPage: () => {},
	switchWorkspacePage: () => {},
	cycleWorkspacePages: () => {},
	scrollDetailPreviewBy: () => {},
	scrollDetailPreviewTo: () => {},
	clearFilter: () => {},
	stepSelected: () => {},
	stepSelectedUp: () => {},
	stepSelectedDown: () => {},
	stepSelectedUpWrap: () => {},
	stepSelectedDownWithLoadMore: () => {},
	moveSelectedToPreviousGroup: () => {},
	moveSelectedToNextGroup: () => {},
	setSelected: () => {},
})

const run = (keymap: typeof pullRequestKeymap, id: string, ctx: ListNavCtx) => keymap.bindings.find((binding) => binding.meta?.id === id)?.action(ctx)
const detailContext = (commands: string[]): DetailViewCtx => ({
	halfPage: 10,
	scrollBy: () => {},
	scrollTo: () => {},
	closeDetail: () => {},
	openTheme: () => {},
	openComments: () => {},
	runCommandById: (id) => commands.push(id),
})

describe("page-owned keymaps", () => {
	test("common list navigation no longer registers page-specific bindings", () => {
		const ids = listNavKeymap.bindings.map((binding) => binding.meta?.id)
		expect(ids).not.toContain("list.refresh")
		expect(ids).not.toContain("list.refresh-issues")
		expect(ids).not.toContain("list.favorite-repo")
		expect(ids).not.toContain("list.close-pr")
		expect(ids).not.toContain("list.up")
	})

	test("each page dispatches its own list commands", () => {
		const commands: string[] = []
		const ctx = listContext(commands)
		run(pullRequestKeymap, "list.refresh", ctx)
		run(issueKeymap, "list.refresh-issues", ctx)
		run(repoKeymap, "list.favorite-repo", ctx)
		expect(commands).toEqual(["pull.refresh", "issue.refresh", "repository.toggle-favorite"])
	})

	test("PR and Issue detail bindings dispatch to their owning commands", () => {
		const pr: string[] = []
		const issue: string[] = []
		const prRefresh = pullRequestDetailKeymap.bindings.find((binding) => binding.meta?.id === "detail.refresh")
		const issueRefresh = issueDetailKeymap.bindings.find((binding) => binding.meta?.id === "detail.refresh")
		prRefresh?.action(detailContext(pr))
		issueRefresh?.action(detailContext(issue))
		expect(pr).toEqual(["pull.refresh"])
		expect(issue).toEqual(["issue.refresh"])
	})
})
