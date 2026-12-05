// Barrel re-export for modal components, types, initial states, and shared
// helpers. Per-modal files live under ./modals/. Existing consumers import
// from "@/ui/modals" — this barrel preserves that surface.

export { ChangedFilesModal } from "@/ui/modals/ChangedFilesModal.js"
export { CloseModal } from "@/ui/modals/CloseModal.js"
export { CommentModal } from "@/ui/modals/CommentModal.js"
export { CommentThreadModal } from "@/ui/modals/CommentThreadModal.js"
export { DeleteCommentModal } from "@/ui/modals/DeleteCommentModal.js"
export { FilterModal, filterOptions } from "@/ui/modals/FilterModal.js"
export { LabelModal } from "@/ui/modals/LabelModal.js"
export { MergeModal } from "@/modules/pull-requests/index.js"
export { initialMergeModalState } from "@/modules/pull-requests/index.js"
export type { MergeModalState } from "@/modules/pull-requests/index.js"
export { OpenRepositoryModal } from "@/ui/modals/OpenRepositoryModal.js"
export { PullRequestStateModal } from "@/ui/modals/PullRequestStateModal.js"
export { SubmitReviewModal } from "@/ui/modals/SubmitReviewModal.js"
export { ReviewCompletionModal } from "@/ui/modals/ReviewCompletionModal.js"
export { ThemeModal } from "@/libs/theme/ui/index.js"

export type { ChangedFileSearchResult, SubmitReviewOption } from "@/ui/modals/shared.js"
export { filterChangedFiles, filterLabels, submitReviewOptions } from "@/ui/modals/shared.js"

export type {
	ChangedFilesModalState,
	CloseModalState,
	CommandPaletteState,
	CommentModalState,
	CommentModalTarget,
	CommentThreadModalState,
	DeleteCommentModalState,
	FilterModalState,
	FrozenCommentSubject,
	LabelModalState,
	ModalState,
	ModalTag,
	OpenRepositoryModalState,
	PullRequestStateModalState,
	SubmitReviewModalState,
} from "@/ui/modals/types.js"
export type { ThemeModalState } from "@/libs/theme/index.js"
export {
	initialChangedFilesModalState,
	initialCloseModalState,
	initialCommandPaletteState,
	initialCommentModalState,
	initialCommentThreadModalState,
	initialDeleteCommentModalState,
	initialFilterModalState,
	initialLabelModalState,
	initialModal,
	initialOpenRepositoryModalState,
	initialPullRequestStateModalState,
	initialSubmitReviewModalState,
	initialThemeModalState,
	Modal,
	modalInitialStates,
} from "@/ui/modals/types.js"
