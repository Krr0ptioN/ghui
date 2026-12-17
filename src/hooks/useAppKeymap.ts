import { useAtomSet, useAtomValue } from "@effect/atom-react"
import type { AppCommand } from "@/libs/command-runner/commands/palette.js"
import type { DiffCommentSide } from "@/domain.js"
import { useCommentsInteractionState } from "@/modules/items/comments/useCommentsInteractionState.js"
import type { DiffViewCtx, RunsViewCtx } from "@/modules/pull-requests/keymap/index.js"
import type { WorkspacePageId, WorkspaceTopLevelPageId } from "@/app/router/pageRegistry.js"
import { useKeymapWiring } from "@/hooks/useKeymapWiring.js"
import type { CommentEditorValue } from "@/modules/items/comments/commentEditor.js"
import { useFilterState } from "@/ui/filter/useFilterState.js"
import { useModalStack } from "@/hooks/useModalStack.js"
import { useCommentsViewSelectionActions } from "@/modules/items/comments/useCommentsViewSelectionActions.js"
import { selectedRepositoryAtom } from "@/app/router/atoms.js"
import { useItemStateStore } from "@/modules/items/ItemState.js"
import { useModalSelectionMovers } from "@/hooks/useModalSelectionMovers.js"
import { diffCommentRangeStartIndexAtom } from "@/modules/pull-requests/diff/atoms.js"
import { useWorkspaceChromeStore } from "@/app/shell/WorkspaceChromeContext.js"
import { canUseWorkspaceShortcuts } from "@/app/keymap/workspace/index.js"
import { Keymap } from "@/libs/keymap/index.js"
import type { ListNavCtx } from "@/app/keymap/workspace/index.js"
import type { DetailViewCtx } from "@/app/keymap/workspace/index.js"
import type { AppCtx } from "@/app/keymap/all.js"

export interface UseAppKeymapInput {
	readonly disabled: boolean
	readonly pageKeymap?: Keymap<ListNavCtx>
	readonly pageDetailKeymap?: Keymap<DetailViewCtx>
	readonly pageCapabilities: {
		readonly detailFullView: boolean
		readonly canScrollDetailPreview: boolean
		readonly setSelectedIndex: (index: number) => void
		readonly pullRequestCommitsActive: boolean
		readonly nestedPage: boolean
		readonly diffFullView: boolean
		readonly runsFullView: boolean
		readonly suppressWorkspaceShortcuts: boolean
		readonly onWorkspaceShortcut: (key: string) => boolean
	}

	// Surfaces

	// Modal action handlers
	readonly confirmCloseModal: () => void
	readonly confirmPullRequestStateChange: () => void
	readonly movePullRequestStateSelection: () => void
	readonly cancelOrCloseMergeModal: () => void
	readonly confirmMergeAction: () => void
	readonly cycleMergeMethod: (delta: -1 | 1) => void
	readonly moveMergeSelection: (delta: -1 | 1) => void
	readonly openDiffCommentModal: () => void
	readonly selectChangedFile: () => void
	readonly applySelectedFilter: () => void
	readonly confirmSubmitReview: () => void
	readonly submitCompletedReview: () => void
	readonly keepReviewingCompletedDiff: () => void
	readonly toggleLabelAtIndex: () => void
	readonly closeThemeModal: (apply: boolean) => void
	readonly updateThemeQuery: (query: string, options?: { readonly previewFirst?: boolean; readonly filterMode?: boolean }) => void
	readonly toggleThemeMode: () => void
	readonly toggleThemeTone: () => void
	readonly moveThemeSelection: (delta: -1 | 1) => void
	readonly openRepositoryFromInput: () => void
	readonly confirmDeleteComment: () => void
	readonly runCommandPaletteCommand: (command: AppCommand) => void
	readonly commandPaletteSelectedCommand: AppCommand | null
	readonly commandPaletteCommandsLength: number
	readonly changedFileResultsLength: number
	readonly submitReviewOptionsLength: number

	// Runs view (pre-built ctx; the runs feature owns its own atom logic)
	readonly runsViewCtx: RunsViewCtx

	// Diff actions
	readonly halfPage: number
	readonly diffCommentRangeActive: boolean
	readonly runCommandById: (id: string, options?: { readonly notifyDisabled?: boolean }) => boolean
	readonly openSelectedDiffComment: () => void
	readonly moveDiffCommentAnchor: (delta: number, options?: { readonly preserveViewportRow?: boolean }) => void
	readonly moveDiffCommentToBoundary: (boundary: "first" | "last") => void
	readonly alignSelectedDiffCommentAnchor: (position: "top" | "center" | "bottom") => void
	readonly selectDiffCommentSide: (side: DiffCommentSide) => void
	readonly changeDiffFileCollapse: DiffViewCtx["changeDiffFileCollapse"]
	readonly moveDiffHorizontally: (delta: -4 | 4) => void

	// Detail actions
	readonly scrollDetailFullViewBy: (delta: number) => void
	readonly scrollDetailFullViewTo: (y: number) => void

	// Comments view
	readonly openSelectedCommentInBrowser: () => void
	readonly refreshSelectedComments: () => void
	readonly confirmCommentSelection: () => void

	// List nav
	readonly activeListLength: number
	readonly openActiveListSelection: () => void
	readonly toggleFavoriteRepository: () => void
	readonly removeSelectedRepository: () => void
	readonly openFilterModal: () => void
	readonly goUpWorkspaceScope: () => boolean
	readonly switchQueueMode: (delta: 1 | -1) => void
	readonly switchWorkspaceTopLevelPage: (next: WorkspaceTopLevelPageId) => void
	readonly switchWorkspacePage: (page: WorkspacePageId) => void
	readonly moveCommitSelection: (delta: number) => void
	readonly cycleWorkspacePages: (delta: 1 | -1) => void
	readonly scrollDetailPreviewBy: (y: number) => void
	readonly scrollDetailPreviewTo: (y: number) => void
	readonly stepSelected: (delta: number) => void
	readonly stepSelectedUp: (count?: number) => void
	readonly stepSelectedDown: (count?: number) => void
	readonly stepSelectedUpWrap: () => void
	readonly stepSelectedDownWithLoadMore: () => void
	readonly moveSelectedToPreviousGroup: () => void
	readonly moveSelectedToNextGroup: () => void

	// Shell
	// Text-input dispatch
	readonly editThemeQuery: (transform: (query: string) => string) => void
}

/**
 * Single seam for keymap wiring. Takes a flat record of every input the
 * keymap context needs and constructs the structured BuildAppCtxInput +
 * UseTextInputDispatcherInput internally, then binds them via
 * useKeymapWiring.
 *
 * Lifts ~140 LOC of object-shaping out of App.tsx; App.tsx now hands
 * over a flat bundle and lets this hook produce the right shape.
 */
export const useAppKeymap = (i: UseAppKeymapInput): void => {
	const modalStack = useModalStack()
	const modalSelectionMovers = useModalSelectionMovers({
		labelModal: modalStack.labelModal,
		commandPaletteCommandsLength: i.commandPaletteCommandsLength,
		changedFileResultsLength: i.changedFileResultsLength,
		submitReviewOptionsLength: i.submitReviewOptionsLength,
		setCommentThreadModal: modalStack.setCommentThreadModal,
		setLabelModal: modalStack.setLabelModal,
		setChangedFilesModal: modalStack.setChangedFilesModal,
		setSubmitReviewModal: modalStack.setSubmitReviewModal,
		setCommandPalette: modalStack.setCommandPalette,
		setFilterModal: modalStack.setFilterModal,
	})
	const { filterMode, filterQuery, filterDraft, setFilterDraft, setFilterMode, setFilterQuery } = useFilterState()
	const comments = useCommentsInteractionState()
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const diffFullView = i.pageCapabilities.diffFullView
	const runsFullView = i.pageCapabilities.runsFullView
	const detailFullView = i.pageCapabilities.detailFullView
	const workspaceShortcutsEnabled = canUseWorkspaceShortcuts({
		modalActive: modalStack.activeModal._tag !== "None",
		themeModalActive: modalStack.themeModalActive,
		filterMode,
		commentsViewActive,
		suppressWorkspaceShortcuts: i.pageCapabilities.suppressWorkspaceShortcuts,
	})
	const selectedRepository = useAtomValue(selectedRepositoryAtom)
	const setDiffCommentRangeStartIndex = useAtomSet(diffCommentRangeStartIndexAtom)
	const diffFullscreen = useWorkspaceChromeStore((state) => state.diffFullscreen)
	const exitDiffFullscreen = useWorkspaceChromeStore((state) => state.exitDiffFullscreen)
	const { moveCommentsSelection, setCommentsSelection, closeCommentsView } = useCommentsViewSelectionActions()
	const openRepositoryPicker = () => modalStack.setOpenRepositoryModal({ query: selectedRepository ?? "", error: null })
	const editSubmitReview = (transform: (value: CommentEditorValue) => CommentEditorValue) =>
		modalStack.setSubmitReviewModal((current) => {
			const next = transform({ body: current.body, cursor: current.cursor })
			if (next.body === current.body && next.cursor === current.cursor && current.error === null) return current
			return { ...current, body: next.body, cursor: next.cursor, error: null }
		})
	const handleQuitOrClose = () => {
		if (modalStack.themeModalActive) {
			i.closeThemeModal(false)
			return
		}
		if (modalStack.activeModal._tag !== "None") {
			modalStack.closeActiveModal()
			return
		}
		i.runCommandById("app.quit")
	}
	const pageKeymaps = [
		i.pageKeymap?.scope((app: AppCtx) => (workspaceShortcutsEnabled ? app.listNav : false)),
		i.pageDetailKeymap?.scope((app: AppCtx) => (detailFullView && modalStack.activeModal._tag === "None" && !modalStack.themeModalActive ? app.detail : false)),
	].filter((keymap): keymap is Keymap<AppCtx> => keymap !== undefined)
	useKeymapWiring({
		disabled: i.disabled,
		...(pageKeymaps.length > 0 ? { pageKeymap: Keymap.union(...pageKeymaps) } : {}),
		ctxInput: {
			flags: {
				closeModalActive: modalStack.closeModalActive,
				pullRequestStateModalActive: modalStack.pullRequestStateModalActive,
				mergeModalActive: modalStack.mergeModalActive,
				commentThreadModalActive: modalStack.commentThreadModalActive,
				changedFilesModalActive: modalStack.changedFilesModalActive,
				filterModalActive: modalStack.filterModalActive,
				submitReviewModalActive: modalStack.submitReviewModalActive,
				reviewCompletionModalActive: modalStack.reviewCompletionModalActive,
				labelModalActive: modalStack.labelModalActive,
				themeModalActive: modalStack.themeModalActive,
				openRepositoryModalActive: modalStack.openRepositoryModalActive,
				commentModalActive: modalStack.commentModalActive,
				deleteCommentModalActive: modalStack.deleteCommentModalActive,
				commandPaletteActive: modalStack.commandPaletteActive,
				filterMode,
				diffFullView,
				runsFullView,
				detailFullView,
				commentsViewActive,
				textInputActive:
					modalStack.commentModalActive ||
					modalStack.commandPaletteActive ||
					modalStack.openRepositoryModalActive ||
					modalStack.changedFilesModalActive ||
					modalStack.submitReviewModalActive ||
					modalStack.reviewCompletionModalActive ||
					modalStack.labelModalActive ||
					filterMode ||
					(modalStack.themeModalActive && modalStack.themeModal.filterMode),
			},
			closeModal: { closeActiveModal: modalStack.closeActiveModal, confirmCloseModal: i.confirmCloseModal },
			pullRequestStateModal: {
				closeActiveModal: modalStack.closeActiveModal,
				confirmPullRequestStateChange: i.confirmPullRequestStateChange,
				movePullRequestStateSelection: i.movePullRequestStateSelection,
			},
			mergeModal: {
				mergeModal: modalStack.mergeModal,
				cancelOrCloseMergeModal: i.cancelOrCloseMergeModal,
				confirmMergeAction: i.confirmMergeAction,
				cycleMergeMethod: i.cycleMergeMethod,
				moveMergeSelection: i.moveMergeSelection,
			},
			commentThreadModal: {
				halfPage: i.halfPage,
				closeActiveModal: modalStack.closeActiveModal,
				openDiffCommentModal: i.openDiffCommentModal,
				scrollCommentThread: modalSelectionMovers.scrollCommentThread,
			},
			changedFilesModal: {
				hasResults: i.changedFileResultsLength > 0,
				closeActiveModal: modalStack.closeActiveModal,
				selectChangedFile: i.selectChangedFile,
				moveChangedFileSelection: modalSelectionMovers.moveChangedFileSelection,
			},
			filterModal: { closeActiveModal: modalStack.closeActiveModal, applySelected: i.applySelectedFilter, moveSelection: modalSelectionMovers.moveFilterSelection },
			submitReviewModal: {
				submitReviewModal: modalStack.submitReviewModal,
				closeActiveModal: modalStack.closeActiveModal,
				setSubmitReviewModal: modalStack.setSubmitReviewModal,
				confirmSubmitReview: i.confirmSubmitReview,
				editSubmitReview,
				moveSubmitReviewActionSelection: modalSelectionMovers.moveSubmitReviewActionSelection,
			},
			reviewCompletionModal: { submitReview: i.submitCompletedReview, keepReviewing: i.keepReviewingCompletedDiff },
			labelModal: { closeActiveModal: modalStack.closeActiveModal, toggleLabelAtIndex: i.toggleLabelAtIndex, moveLabelSelection: modalSelectionMovers.moveLabelSelection },
			themeModal: {
				themeModal: modalStack.themeModal,
				closeThemeModal: i.closeThemeModal,
				updateThemeQuery: i.updateThemeQuery,
				toggleThemeMode: i.toggleThemeMode,
				toggleThemeTone: i.toggleThemeTone,
				moveThemeSelection: i.moveThemeSelection,
			},
			openRepositoryModal: { closeActiveModal: modalStack.closeActiveModal, openRepositoryFromInput: i.openRepositoryFromInput },
			commentModal: { closeActiveModal: modalStack.closeActiveModal },
			deleteCommentModal: { closeActiveModal: modalStack.closeActiveModal, confirmDeleteComment: i.confirmDeleteComment },
			commandPalette: {
				closeActiveModal: modalStack.closeActiveModal,
				selectedCommand: i.commandPaletteSelectedCommand,
				runCommandPaletteCommand: i.runCommandPaletteCommand,
				moveCommandPaletteSelection: modalSelectionMovers.moveCommandPaletteSelection,
			},
			filterModeCtx: {
				cancelFilter: () => {
					setFilterDraft(filterQuery)
					setFilterMode(false)
				},
				commitFilter: () => {
					setFilterQuery(filterDraft)
					setFilterMode(false)
				},
			},
			diff: {
				halfPage: i.halfPage,
				diffCommentRangeActive: i.diffCommentRangeActive,
				setDiffCommentRangeStartIndex,
				diffFullscreen,
				exitDiffFullscreen,
				runCommandById: i.runCommandById,
				openSelectedDiffComment: i.openSelectedDiffComment,
				moveDiffCommentAnchor: i.moveDiffCommentAnchor,
				moveDiffCommentToBoundary: i.moveDiffCommentToBoundary,
				alignSelectedDiffCommentAnchor: i.alignSelectedDiffCommentAnchor,
				selectDiffCommentSide: i.selectDiffCommentSide,
				changeDiffFileCollapse: i.changeDiffFileCollapse,
				moveDiffHorizontally: i.moveDiffHorizontally,
			},
			runs: i.runsViewCtx,
			detail: {
				halfPage: i.halfPage,
				scrollDetailFullViewBy: i.scrollDetailFullViewBy,
				scrollDetailFullViewTo: i.scrollDetailFullViewTo,
				runCommandById: i.runCommandById,
			},
			commentsView: {
				halfPage: i.halfPage,
				visibleCount: comments.visibleCount,
				canEditSelected: comments.canEditSelected,
				moveCommentsSelection,
				setCommentsSelection,
				closeCommentsView,
				openSelectedCommentInBrowser: i.openSelectedCommentInBrowser,
				refreshSelectedComments: i.refreshSelectedComments,
				confirmCommentSelection: i.confirmCommentSelection,
				runCommandById: i.runCommandById,
			},
			listNav: {
				halfPage: i.halfPage,
				visibleCount: i.activeListLength,
				hasFilter: filterQuery.length > 0,
				pullRequestCommitsActive: i.pageCapabilities.pullRequestCommitsActive,
				moveCommitSelection: i.moveCommitSelection,
				canGoUpWorkspace: selectedRepository !== null,
				canScrollDetailPreview: i.pageCapabilities.canScrollDetailPreview,
				runCommandById: i.runCommandById,
				openSelection: i.openActiveListSelection,
				openRepositoryPicker,
				toggleFavoriteRepository: i.toggleFavoriteRepository,
				removeSelectedRepository: i.removeSelectedRepository,
				openFilterModal: i.openFilterModal,
				goUpWorkspace: () => {
					i.goUpWorkspaceScope()
				},
				switchQueueMode: i.switchQueueMode,
				switchWorkspaceTopLevelPage: i.switchWorkspaceTopLevelPage,
				cycleWorkspacePages: i.cycleWorkspacePages,
				scrollDetailPreviewBy: i.scrollDetailPreviewBy,
				scrollDetailPreviewTo: i.scrollDetailPreviewTo,
				stepSelected: i.stepSelected,
				stepSelectedUp: i.stepSelectedUp,
				stepSelectedDown: i.stepSelectedDown,
				stepSelectedUpWrap: i.stepSelectedUpWrap,
				stepSelectedDownWithLoadMore: i.stepSelectedDownWithLoadMore,
				moveSelectedToPreviousGroup: i.moveSelectedToPreviousGroup,
				moveSelectedToNextGroup: i.moveSelectedToNextGroup,
				setSelected: i.pageCapabilities.setSelectedIndex,
			},
			openCommandPalette: () => i.runCommandById("command.open"),
			handleQuitOrClose,
		},
		textInput: {
			workspaceShortcutsEnabled,
			onWorkspaceShortcut: i.pageCapabilities.onWorkspaceShortcut,
			commandPaletteActive: modalStack.commandPaletteActive,
			openRepositoryModalActive: modalStack.openRepositoryModalActive,
			themeModalActive: modalStack.themeModalActive,
			commentModalActive: modalStack.commentModalActive,
			submitReviewModalActive: modalStack.submitReviewModalActive,
			changedFilesModalActive: modalStack.changedFilesModalActive,
			labelModalActive: modalStack.labelModalActive,
			detailFullView,
			diffFullView,
			commentsViewActive,
			themeModal: modalStack.themeModal,
			submitReviewModal: modalStack.submitReviewModal,
			setCommandPalette: modalStack.setCommandPalette,
			setOpenRepositoryModal: modalStack.setOpenRepositoryModal,
			setChangedFilesModal: modalStack.setChangedFilesModal,
			setLabelModal: modalStack.setLabelModal,
			editThemeQuery: i.editThemeQuery,
			editSubmitReview,
		},
	})
}
