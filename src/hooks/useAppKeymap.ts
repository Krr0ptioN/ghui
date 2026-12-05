import { useAtomSet, useAtomValue } from "@effect/atom-react"
import type { AppCommand } from "../commands.js"
import type { DiffCommentSide } from "../domain.js"
import { useCommentsInteractionState } from "../ui/comments/useCommentsInteractionState.js"
import type { RunsViewCtx } from "../keymap/runsView.js"
import type { WorkspacePageId, WorkspaceTopLevelPageId } from "../workspace/pageRegistry.js"
import { useKeymapWiring } from "./useKeymapWiring.js"
import type { CommentEditorValue } from "../ui/commentEditor.js"
import { useFilterState } from "../ui/filter/useFilterState.js"
import { useModalStack } from "./useModalStack.js"
import { useWorkspaceListSelectionActions } from "../workspace/useWorkspaceListSelectionActions.js"
import { useCommentsViewSelectionActions } from "../ui/comments/useCommentsViewSelectionActions.js"
import { commentsViewActiveAtom } from "../ui/comments/atoms.js"
import { detailFullViewAtom } from "../ui/detail/atoms.js"
import { diffFullViewAtom } from "../ui/diff/atoms.js"
import { runsFullViewAtom } from "../ui/runs/atoms.js"
import { selectedRepositoryAtom } from "../workspace/atoms.js"
import { activeWorkspacePageIdAtom, visibleWorkspacePagesAtom, visibleWorkspacePagePathAtom, workspacePageChildrenAtom } from "../workspace/pageRegistry.js"
import { selectedIssueAtom } from "../ui/issues/atoms.js"
import { selectedPullRequestAtom } from "../ui/pullRequests/atoms.js"
import { useModalSelectionMovers } from "./useModalSelectionMovers.js"
import { diffCommentRangeStartIndexAtom } from "../ui/diff/atoms.js"
import { canUseWorkspaceShortcuts } from "../keymap/workspaceShortcut.js"

export interface UseAppKeymapInput {
	readonly disabled: boolean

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

	// Detail actions
	readonly scrollDetailFullViewBy: (delta: number) => void
	readonly scrollDetailFullViewTo: (y: number) => void

	// Comments view
	readonly openSelectedCommentInBrowser: () => void
	readonly refreshSelectedComments: () => void
	readonly confirmCommentSelection: () => void

	// List nav
	readonly activeListLength: number
	readonly canScrollRepositoryPreview: boolean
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
	const diffFullView = useAtomValue(diffFullViewAtom)
	const runsFullView = useAtomValue(runsFullViewAtom)
	const detailFullView = useAtomValue(detailFullViewAtom)
	const commentsViewActive = useAtomValue(commentsViewActiveAtom)
	const activeWorkspacePageId = useAtomValue(activeWorkspacePageIdAtom)
	const activeWorkspacePagePath = useAtomValue(visibleWorkspacePagePathAtom)
	const pullRequestDetailPages = useAtomValue(workspacePageChildrenAtom(activeWorkspacePagePath[0] ?? activeWorkspacePageId)).map((page) => page.id)
	const workspaceShortcutsEnabled = canUseWorkspaceShortcuts({
		modalActive: modalStack.activeModal._tag !== "None",
		themeModalActive: modalStack.themeModalActive,
		filterMode,
		commentsViewActive,
		nestedPullRequestPage: activeWorkspacePagePath[0] === "pullRequests" && activeWorkspacePagePath.length > 1,
		detailFullView,
		diffFullView,
		runsFullView,
	})
	const workspaceTabPageIds = useAtomValue(visibleWorkspacePagesAtom).map((page) => page.id)
	const selectedRepository = useAtomValue(selectedRepositoryAtom)
	const hasSelectedPullRequest = useAtomValue(selectedPullRequestAtom) !== null
	const hasSelectedIssue = useAtomValue(selectedIssueAtom) !== null
	const setDiffCommentRangeStartIndex = useAtomSet(diffCommentRangeStartIndexAtom)
	const { moveCommentsSelection, setCommentsSelection, closeCommentsView } = useCommentsViewSelectionActions()
	const { setSelectedIndex } = useWorkspaceListSelectionActions(activeWorkspacePageId)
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
	useKeymapWiring({
		disabled: i.disabled,
		ctxInput: {
			flags: {
				closeModalActive: modalStack.closeModalActive,
				pullRequestStateModalActive: modalStack.pullRequestStateModalActive,
				mergeModalActive: modalStack.mergeModalActive,
				commentThreadModalActive: modalStack.commentThreadModalActive,
				changedFilesModalActive: modalStack.changedFilesModalActive,
				filterModalActive: modalStack.filterModalActive,
				submitReviewModalActive: modalStack.submitReviewModalActive,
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
				runCommandById: i.runCommandById,
				openSelectedDiffComment: i.openSelectedDiffComment,
				moveDiffCommentAnchor: i.moveDiffCommentAnchor,
				moveDiffCommentToBoundary: i.moveDiffCommentToBoundary,
				alignSelectedDiffCommentAnchor: i.alignSelectedDiffCommentAnchor,
				selectDiffCommentSide: i.selectDiffCommentSide,
			},
			runs: i.runsViewCtx,
			detail: {
				halfPage: i.halfPage,
				activePageId: activeWorkspacePageId,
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
				activePageId: activeWorkspacePageId,
				activeWorkspacePagePath,
				moveCommitSelection: i.moveCommitSelection,
				surfaces: workspaceTabPageIds,
				canGoUpWorkspace: selectedRepository !== null,
				canScrollDetailPreview:
					(activeWorkspacePageId === "pullRequests" && hasSelectedPullRequest) ||
					(activeWorkspacePageId === "issues" && hasSelectedIssue) ||
					(activeWorkspacePageId === "repos" && i.canScrollRepositoryPreview),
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
				setSelected: setSelectedIndex,
			},
			openCommandPalette: () => i.runCommandById("command.open"),
			handleQuitOrClose,
		},
		textInput: {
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
			workspaceTabPageIds,
			activeWorkspacePageId,
			switchWorkspaceTopLevelPage: i.switchWorkspaceTopLevelPage,
			activeWorkspacePagePath,
			pullRequestDetailPages,
			switchWorkspacePage: i.switchWorkspacePage,
			workspaceShortcutsEnabled,
			setCommandPalette: modalStack.setCommandPalette,
			setOpenRepositoryModal: modalStack.setOpenRepositoryModal,
			setChangedFilesModal: modalStack.setChangedFilesModal,
			setLabelModal: modalStack.setLabelModal,
			editThemeQuery: i.editThemeQuery,
			editSubmitReview,
		},
	})
}
