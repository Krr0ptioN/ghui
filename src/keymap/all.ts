import { context } from "@ghui/keymap"
import { changedFilesModalKeymap, type ChangedFilesModalCtx } from "@/keymap/changedFilesModal.js"
import { closeModalKeymap, type CloseModalCtx } from "@/keymap/closeModal.js"
import { commandPaletteKeymap, type CommandPaletteCtx } from "@/keymap/commandPalette.js"
import { commentModalKeymap, type CommentModalCtx } from "@/keymap/commentModal.js"
import { commentsViewKeymap, type CommentsViewCtx } from "@/keymap/commentsView.js"
import { commentThreadModalKeymap, type CommentThreadModalCtx } from "@/keymap/commentThreadModal.js"
import { deleteCommentModalKeymap, type DeleteCommentModalCtx } from "@/keymap/deleteCommentModal.js"
import { detailViewKeymap, type DetailViewCtx } from "@/keymap/detailView.js"
import { diffViewKeymap, type DiffViewCtx } from "@/keymap/diffView.js"
import { filterModalKeymap, type FilterModalCtx } from "@/keymap/filterModal.js"
import { filterModeKeymap, type FilterModeCtx } from "@/keymap/filterMode.js"
import { labelModalKeymap, type LabelModalCtx } from "@/keymap/labelModal.js"
import { listNavKeymap, type ListNavCtx } from "@/keymap/listNav.js"
import { mergeModalKeymap, type MergeModalCtx } from "@/modules/pull-requests/index.js"
import { openRepositoryModalKeymap, type OpenRepositoryModalCtx } from "@/keymap/openRepositoryModal.js"
import { pullRequestStateModalKeymap, type PullRequestStateModalCtx } from "@/keymap/pullRequestStateModal.js"
import { runsViewKeymap, type RunsViewCtx } from "@/keymap/runsView.js"
import { submitReviewModalKeymap, type SubmitReviewModalCtx } from "@/keymap/submitReviewModal.js"
import { themeModalKeymap, type ThemeModalCtx } from "@/libs/theme/keymap/index.js"

export interface AppCtx {
	// Active flags
	readonly closeModalActive: boolean
	readonly pullRequestStateModalActive: boolean
	readonly mergeModalActive: boolean
	readonly commentThreadModalActive: boolean
	readonly changedFilesModalActive: boolean
	readonly filterModalActive: boolean
	readonly submitReviewModalActive: boolean
	readonly labelModalActive: boolean
	readonly themeModalActive: boolean
	readonly openRepositoryModalActive: boolean
	readonly commentModalActive: boolean
	readonly deleteCommentModalActive: boolean
	readonly commandPaletteActive: boolean
	readonly filterMode: boolean
	readonly diffFullView: boolean
	readonly runsFullView: boolean
	readonly detailFullView: boolean
	readonly commentsViewActive: boolean

	// True whenever a modal/mode swallows raw text input (so q-quit, etc. are
	// disabled inside text-editing contexts).
	readonly textInputActive: boolean

	// Per-layer narrow contexts
	readonly closeModal: CloseModalCtx
	readonly pullRequestStateModal: PullRequestStateModalCtx
	readonly mergeModal: MergeModalCtx
	readonly commentThreadModal: CommentThreadModalCtx
	readonly changedFilesModal: ChangedFilesModalCtx
	readonly filterModal: FilterModalCtx
	readonly submitReviewModal: SubmitReviewModalCtx
	readonly labelModal: LabelModalCtx
	readonly themeModal: ThemeModalCtx
	readonly openRepositoryModal: OpenRepositoryModalCtx
	readonly commentModal: CommentModalCtx
	readonly deleteCommentModal: DeleteCommentModalCtx
	readonly commandPalette: CommandPaletteCtx
	readonly filterModeCtx: FilterModeCtx
	readonly diff: DiffViewCtx
	readonly runs: RunsViewCtx
	readonly detail: DetailViewCtx
	readonly commentsView: CommentsViewCtx
	readonly listNav: ListNavCtx

	// Always-on / app-level
	readonly openCommandPalette: () => void
	readonly handleQuitOrClose: () => void
}

const App = context<AppCtx>()

const modalActive = (a: AppCtx): boolean =>
	a.closeModalActive ||
	a.pullRequestStateModalActive ||
	a.mergeModalActive ||
	a.commentThreadModalActive ||
	a.changedFilesModalActive ||
	a.filterModalActive ||
	a.submitReviewModalActive ||
	a.labelModalActive ||
	a.themeModalActive ||
	a.openRepositoryModalActive ||
	a.commentModalActive ||
	a.deleteCommentModalActive ||
	a.commandPaletteActive

const inListMode = (a: AppCtx): boolean => !modalActive(a) && !a.filterMode && !a.diffFullView && !a.runsFullView && !a.detailFullView && !a.commentsViewActive

export const appKeymap = App(
	// Always-on: command palette opener
	{ id: "command.open", title: "Open command palette", keys: ["ctrl+p", "meta+k"], run: (s) => s.openCommandPalette() },
	{ id: "command.open-help", title: "Open command palette", keys: ["?"], when: (s) => !s.textInputActive, run: (s) => s.openCommandPalette() },

	// Quit / close-active-modal — gated to "not editing text"
	{
		id: "app.quit-or-close",
		title: "Quit / close modal",
		keys: ["ctrl+c"],
		run: (s) => s.handleQuitOrClose(),
	},
	{
		id: "app.quit-or-close-q",
		title: "Quit / close modal",
		keys: ["q"],
		when: (s) => !s.textInputActive,
		run: (s) => s.handleQuitOrClose(),
	},

	// Modal layers
	closeModalKeymap.scope((a) => a.closeModalActive && a.closeModal),
	pullRequestStateModalKeymap.scope((a) => a.pullRequestStateModalActive && a.pullRequestStateModal),
	mergeModalKeymap.scope((a) => a.mergeModalActive && a.mergeModal),
	commentThreadModalKeymap.scope((a) => a.commentThreadModalActive && a.commentThreadModal),
	changedFilesModalKeymap.scope((a) => a.changedFilesModalActive && a.changedFilesModal),
	filterModalKeymap.scope((a) => a.filterModalActive && a.filterModal),
	submitReviewModalKeymap.scope((a) => a.submitReviewModalActive && a.submitReviewModal),
	labelModalKeymap.scope((a) => a.labelModalActive && a.labelModal),
	themeModalKeymap.scope((a) => a.themeModalActive && a.themeModal),
	openRepositoryModalKeymap.scope((a) => a.openRepositoryModalActive && a.openRepositoryModal),
	commentModalKeymap.scope((a) => a.commentModalActive && a.commentModal),
	deleteCommentModalKeymap.scope((a) => a.deleteCommentModalActive && a.deleteCommentModal),
	commandPaletteKeymap.scope((a) => a.commandPaletteActive && a.commandPalette),
	filterModeKeymap.scope((a) => a.filterMode && a.filterModeCtx),

	// Full-view layers (only when no modal is on top)
	diffViewKeymap.scope((a) => a.diffFullView && !modalActive(a) && a.diff),
	runsViewKeymap.scope((a) => a.runsFullView && !modalActive(a) && a.runs),
	detailViewKeymap.scope((a) => a.detailFullView && !modalActive(a) && a.detail),
	commentsViewKeymap.scope((a) => a.commentsViewActive && !modalActive(a) && a.commentsView),

	// PR list nav
	listNavKeymap.scope((a) => inListMode(a) && a.listNav),
)
