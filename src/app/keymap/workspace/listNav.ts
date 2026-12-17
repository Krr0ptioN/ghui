import { context } from "@/libs/keymap/index.js"
import type { WorkspaceTopLevelPageId } from "@/app/router/pageRegistry.js"

export interface ListNavCtx {
	readonly halfPage: number
	readonly visibleCount: number
	readonly hasFilter: boolean
	readonly pullRequestCommitsActive: boolean
	readonly moveCommitSelection: (delta: number) => void
	readonly openFilterModal: () => void
	readonly toggleFavoriteRepository: () => void
	readonly removeSelectedRepository: () => void
	readonly canGoUpWorkspace: boolean
	readonly canScrollDetailPreview: boolean
	readonly runCommandById: (id: string) => void
	readonly openSelection: () => void
	readonly openRepositoryPicker: () => void
	readonly goUpWorkspace: () => void
	readonly switchQueueMode: (delta: 1 | -1) => void
	readonly switchWorkspaceTopLevelPage: (page: WorkspaceTopLevelPageId) => void
	readonly cycleWorkspacePages: (delta: 1 | -1) => void
	readonly scrollDetailPreviewBy: (delta: number) => void
	readonly scrollDetailPreviewTo: (line: number) => void
	readonly clearFilter: () => void
	readonly stepSelected: (delta: number) => void
	readonly stepSelectedUp: (count?: number) => void
	readonly stepSelectedDown: (count?: number) => void
	readonly stepSelectedUpWrap: () => void
	readonly stepSelectedDownWithLoadMore: () => void
	readonly moveSelectedToPreviousGroup: () => void
	readonly moveSelectedToNextGroup: () => void
	readonly setSelected: (index: number) => void
}

const List = context<ListNavCtx>()
const itemSelected = (s: ListNavCtx) => (s.visibleCount > 0 ? true : "No item selected.")
const goHome = (s: ListNavCtx) => {
	if (s.canGoUpWorkspace) s.goUpWorkspace()
	else s.switchWorkspaceTopLevelPage("repos")
}

export const listNavKeymap = List(
	// Single-key command shortcuts (delegate to existing AppCommand registry)
	{ id: "workspace.next-tab", title: "Next surface", keys: ["tab"], run: (s) => s.cycleWorkspacePages(1) },
	{ id: "workspace.prev-tab", title: "Previous surface", keys: ["shift+tab"], run: (s) => s.cycleWorkspacePages(-1) },
	{ id: "workspace.go-home", title: "Go home", keys: ["g h"], run: goHome },
	{ id: "workspace.go-repos", title: "Go to repositories", keys: ["g r"], run: goHome },
	{ id: "workspace.go-pulls", title: "Go to pull requests", keys: ["g p"], run: (s) => s.switchWorkspaceTopLevelPage("pullRequests") },
	{ id: "workspace.go-issues", title: "Go to issues", keys: ["g i"], run: (s) => s.switchWorkspaceTopLevelPage("issues") },
	{ id: "workspace.go-reviews", title: "Go to reviews", keys: ["g v"], run: (s) => s.switchWorkspaceTopLevelPage("reviews") },
	{ id: "list.theme", title: "Theme", keys: ["t"], run: (s) => s.runCommandById("theme.open") },
	{ id: "list.comments", title: "Open comments", keys: ["c"], enabled: itemSelected, run: (s) => s.runCommandById("comments.open") },
	{ id: "list.detail.open", title: "Open selected", keys: ["return"], enabled: itemSelected, run: (s) => s.openSelection() },

	// Escape goes one level up: clear local filter first, otherwise leave repo scope.
	{
		id: "workspace.escape",
		title: "Clear filter / go up workspace",
		keys: ["escape"],
		enabled: (s) => (s.hasFilter || s.canGoUpWorkspace ? true : "Already at top workspace."),
		run: (s) => {
			if (s.hasFilter) s.clearFilter()
			else s.goUpWorkspace()
		},
	},

	// Wide-layout detail preview scroll
	{
		id: "list.preview.top",
		title: "Detail preview top",
		keys: ["home"],
		enabled: (s) => (s.canScrollDetailPreview ? true : "Detail preview not visible."),
		run: (s) => s.scrollDetailPreviewTo(0),
	},
	{
		id: "list.preview.bottom",
		title: "Detail preview bottom",
		keys: ["end"],
		enabled: (s) => (s.canScrollDetailPreview ? true : "Detail preview not visible."),
		run: (s) => s.scrollDetailPreviewTo(Number.MAX_SAFE_INTEGER),
	},
	{
		id: "list.preview.half-up",
		title: "Detail preview ½ up",
		keys: ["pageup"],
		enabled: (s) => (s.canScrollDetailPreview ? true : "Detail preview not visible."),
		run: (s) => s.scrollDetailPreviewBy(-s.halfPage),
	},
	{
		id: "list.preview.half-down",
		title: "Detail preview ½ down",
		keys: ["pagedown"],
		enabled: (s) => (s.canScrollDetailPreview ? true : "Detail preview not visible."),
		run: (s) => s.scrollDetailPreviewBy(s.halfPage),
	},
)
