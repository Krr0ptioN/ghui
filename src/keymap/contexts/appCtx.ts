import type { AppCtx } from "@/keymap/all.js"
import { buildChangedFilesModalCtx, type BuildChangedFilesModalCtxInput } from "@/keymap/contexts/changedFilesModalCtx.js"
import { buildCommandPaletteCtx, type BuildCommandPaletteCtxInput } from "@/keymap/contexts/commandPaletteCtx.js"
import { buildCommentModalCtx, type BuildCommentModalCtxInput } from "@/keymap/contexts/commentModalCtx.js"
import { buildCommentsViewCtx, type BuildCommentsViewCtxInput } from "@/keymap/contexts/commentsViewCtx.js"
import { buildCommentThreadModalCtx, type BuildCommentThreadModalCtxInput } from "@/keymap/contexts/commentThreadModalCtx.js"
import { buildDetailViewCtx, type BuildDetailViewCtxInput } from "@/keymap/contexts/detailViewCtx.js"
import { buildDiffViewCtx, type BuildDiffViewCtxInput } from "@/keymap/contexts/diffViewCtx.js"
import type { RunsViewCtx } from "@/keymap/runsView.js"
import { buildFilterModeCtx, type BuildFilterModeCtxInput } from "@/keymap/contexts/filterModeCtx.js"
import { buildListNavCtx, type BuildListNavCtxInput } from "@/keymap/contexts/listNavCtx.js"
import { buildMergeModalCtx, type BuildMergeModalCtxInput } from "@/keymap/contexts/mergeModalCtx.js"
import { buildPullRequestStateModalCtx, type BuildPullRequestStateModalCtxInput } from "@/keymap/contexts/pullRequestStateModalCtx.js"
import { buildSubmitReviewModalCtx, type BuildSubmitReviewModalCtxInput } from "@/keymap/contexts/submitReviewModalCtx.js"
import { buildThemeModalCtx, type BuildThemeModalCtxInput } from "@/keymap/contexts/themeModalCtx.js"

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
