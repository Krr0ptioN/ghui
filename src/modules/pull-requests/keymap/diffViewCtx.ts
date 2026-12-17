import type { DiffCommentSide } from "@/domain.js"
import type { DiffViewCtx } from "@/modules/pull-requests/keymap/diffView.js"

export interface BuildDiffViewCtxInput {
	readonly halfPage: number
	readonly diffCommentRangeActive: boolean
	readonly setDiffCommentRangeStartIndex: (index: number | null) => void
	readonly diffFullscreen: boolean
	readonly setDiffFullscreen: (next: boolean) => void
	readonly runCommandById: (id: string) => void
	readonly openSelectedDiffComment: () => void
	readonly moveDiffCommentAnchor: (delta: number, options?: { readonly preserveViewportRow?: boolean }) => void
	readonly moveDiffCommentToBoundary: (boundary: "first" | "last") => void
	readonly alignSelectedDiffCommentAnchor: (position: "top" | "center" | "bottom") => void
	readonly selectDiffCommentSide: (side: DiffCommentSide) => void
	readonly changeDiffFileCollapse: DiffViewCtx["changeDiffFileCollapse"]
	readonly moveDiffHorizontally: (delta: -4 | 4) => void
}

export const buildDiffViewCtx = ({
	halfPage,
	diffCommentRangeActive,
	setDiffCommentRangeStartIndex,
	diffFullscreen,
	setDiffFullscreen,
	runCommandById,
	openSelectedDiffComment,
	moveDiffCommentAnchor,
	moveDiffCommentToBoundary,
	alignSelectedDiffCommentAnchor,
	selectDiffCommentSide,
	changeDiffFileCollapse,
	moveDiffHorizontally,
}: BuildDiffViewCtxInput): DiffViewCtx => ({
	halfPage,
	handleEscape: () => {
		if (diffCommentRangeActive) {
			setDiffCommentRangeStartIndex(null)
			return
		}
		if (diffFullscreen) {
			setDiffFullscreen(false)
			return
		}
		runCommandById("diff.close")
	},
	openSelectedComment: openSelectedDiffComment,
	toggleRange: () => runCommandById("diff.toggle-range"),
	toggleView: () => runCommandById("diff.toggle-view"),
	toggleWrap: () => runCommandById("diff.toggle-wrap"),
	toggleFullscreen: () => runCommandById("diff.toggle-fullscreen"),
	reload: () => runCommandById("diff.reload"),
	markCurrentFileReviewed: () => runCommandById("diff.mark-reviewed"),
	nextThread: () => runCommandById("diff.next-thread"),
	previousThread: () => runCommandById("diff.previous-thread"),
	moveAnchor: moveDiffCommentAnchor,
	moveAnchorToBoundary: moveDiffCommentToBoundary,
	alignAnchor: alignSelectedDiffCommentAnchor,
	selectSide: selectDiffCommentSide,
	changeDiffFileCollapse,
	moveHorizontally: moveDiffHorizontally,
	openChangedFiles: () => runCommandById("diff.changed-files"),
	toggleFilePanel: () => runCommandById("diff.toggle-file-panel"),
	openSubmitReview: () => runCommandById("pull.submit-review"),
	nextFile: () => runCommandById("diff.next-file"),
	previousFile: () => runCommandById("diff.previous-file"),
	openInBrowser: () => runCommandById("pull.open-browser"),
	openInEditor: () => runCommandById("pull.open-editor"),
})
