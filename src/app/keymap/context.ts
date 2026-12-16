import type { AppCtx } from "@/app/keymap/all.js"
import { buildChangedFilesModalCtx, type BuildChangedFilesModalCtxInput } from "@/modules/pull-requests/keymap/index.js"
import { buildCommandPaletteCtx, type BuildCommandPaletteCtxInput } from "@/libs/command-runner/commands/keymap/index.js"
import { buildCommentModalCtx, type BuildCommentModalCtxInput } from "@/modules/items/keymap/index.js"
import { buildCommentsViewCtx, type BuildCommentsViewCtxInput } from "@/modules/items/keymap/index.js"
import { buildCommentThreadModalCtx, type BuildCommentThreadModalCtxInput } from "@/modules/items/keymap/index.js"
import { buildDetailViewCtx, type BuildDetailViewCtxInput } from "@/app/keymap/workspace/index.js"
import { buildDiffViewCtx, type BuildDiffViewCtxInput } from "@/modules/pull-requests/keymap/index.js"
import type { RunsViewCtx } from "@/modules/pull-requests/keymap/index.js"
import { buildFilterModeCtx, type BuildFilterModeCtxInput } from "@/app/keymap/workspace/index.js"
import { buildListNavCtx, type BuildListNavCtxInput } from "@/app/keymap/workspace/index.js"
import { buildMergeModalCtx, type BuildMergeModalCtxInput } from "@/modules/pull-requests/index.js"
import { buildPullRequestStateModalCtx, type BuildPullRequestStateModalCtxInput } from "@/modules/pull-requests/keymap/index.js"
import { buildSubmitReviewModalCtx, type BuildSubmitReviewModalCtxInput } from "@/modules/pull-requests/keymap/index.js"
import type { ReviewCompletionModalCtx } from "@/modules/pull-requests/keymap/reviewCompletionModal.js"
import { buildThemeModalCtx, type BuildThemeModalCtxInput } from "@/libs/theme/keymap/index.js"

// Five modal contexts are pure rename adapters from App's local handler names
// to the keymap's expected method names. They live inline here rather than in
// their own files because the mapping is one line each and putting them in
// dedicated modules just added imports without adding clarity.

export interface BuildCloseModalCtxInput {
	readonly closeActiveModal: () => void
	readonly confirmCloseModal: () => void
}

export interface BuildDeleteCommentModalCtxInput {
	readonly closeActiveModal: () => void
	readonly confirmDeleteComment: () => void
}

export interface BuildFilterModalCtxInput {
	readonly closeActiveModal: () => void
	readonly applySelected: () => void
	readonly moveSelection: (delta: -1 | 1) => void
}

export interface BuildLabelModalCtxInput {
	readonly closeActiveModal: () => void
	readonly toggleLabelAtIndex: () => void
	readonly moveLabelSelection: (delta: -1 | 1) => void
}

export interface BuildOpenRepositoryModalCtxInput {
	readonly closeActiveModal: () => void
	readonly openRepositoryFromInput: () => void
}

export interface BuildAppCtxFlags {
	readonly closeModalActive: boolean
	readonly pullRequestStateModalActive: boolean
	readonly mergeModalActive: boolean
	readonly commentThreadModalActive: boolean
	readonly changedFilesModalActive: boolean
	readonly filterModalActive: boolean
	readonly submitReviewModalActive: boolean
	readonly reviewCompletionModalActive: boolean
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
	readonly textInputActive: boolean
}

export interface BuildAppCtxInput {
	readonly flags: BuildAppCtxFlags
	readonly closeModal: BuildCloseModalCtxInput
	readonly pullRequestStateModal: BuildPullRequestStateModalCtxInput
	readonly mergeModal: BuildMergeModalCtxInput
	readonly commentThreadModal: BuildCommentThreadModalCtxInput
	readonly changedFilesModal: BuildChangedFilesModalCtxInput
	readonly filterModal: BuildFilterModalCtxInput
	readonly submitReviewModal: BuildSubmitReviewModalCtxInput
	readonly reviewCompletionModal: ReviewCompletionModalCtx
	readonly labelModal: BuildLabelModalCtxInput
	readonly themeModal: BuildThemeModalCtxInput
	readonly openRepositoryModal: BuildOpenRepositoryModalCtxInput
	readonly commentModal: BuildCommentModalCtxInput
	readonly deleteCommentModal: BuildDeleteCommentModalCtxInput
	readonly commandPalette: BuildCommandPaletteCtxInput
	readonly filterModeCtx: BuildFilterModeCtxInput
	readonly diff: BuildDiffViewCtxInput
	readonly runs: RunsViewCtx
	readonly detail: BuildDetailViewCtxInput
	readonly commentsView: BuildCommentsViewCtxInput
	readonly listNav: BuildListNavCtxInput
	readonly openCommandPalette: () => void
	readonly handleQuitOrClose: () => void
}

export const buildAppCtx = (input: BuildAppCtxInput): AppCtx => ({
	...input.flags,
	closeModal: { closeModal: input.closeModal.closeActiveModal, confirmClose: input.closeModal.confirmCloseModal },
	pullRequestStateModal: buildPullRequestStateModalCtx(input.pullRequestStateModal),
	mergeModal: buildMergeModalCtx(input.mergeModal),
	commentThreadModal: buildCommentThreadModalCtx(input.commentThreadModal),
	changedFilesModal: buildChangedFilesModalCtx(input.changedFilesModal),
	filterModal: {
		closeModal: input.filterModal.closeActiveModal,
		applySelected: input.filterModal.applySelected,
		moveSelection: input.filterModal.moveSelection,
	},
	submitReviewModal: buildSubmitReviewModalCtx(input.submitReviewModal),
	reviewCompletionModal: input.reviewCompletionModal,
	labelModal: {
		closeModal: input.labelModal.closeActiveModal,
		toggleSelected: input.labelModal.toggleLabelAtIndex,
		moveSelection: input.labelModal.moveLabelSelection,
	},
	themeModal: buildThemeModalCtx(input.themeModal),
	openRepositoryModal: { closeModal: input.openRepositoryModal.closeActiveModal, openFromInput: input.openRepositoryModal.openRepositoryFromInput },
	commentModal: buildCommentModalCtx(input.commentModal),
	deleteCommentModal: { closeModal: input.deleteCommentModal.closeActiveModal, confirmDelete: input.deleteCommentModal.confirmDeleteComment },
	commandPalette: buildCommandPaletteCtx(input.commandPalette),
	filterModeCtx: buildFilterModeCtx(input.filterModeCtx),
	diff: buildDiffViewCtx(input.diff),
	runs: input.runs,
	detail: buildDetailViewCtx(input.detail),
	commentsView: buildCommentsViewCtx(input.commentsView),
	listNav: buildListNavCtx(input.listNav),
	openCommandPalette: input.openCommandPalette,
	handleQuitOrClose: input.handleQuitOrClose,
})
