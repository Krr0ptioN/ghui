import { useAtomValue } from "@effect/atom-react"
import { useMemo } from "react"
import type { IssueItem, PullRequestComment, PullRequestItem, PullRequestLabel } from "@/domain.js"
import type { DetailCommentsStatus } from "@/modules/items/detail/DetailsPane.js"
import {
	selectedCommentsAtom,
	selectedCommentsLoadStateAtom,
	selectedCommentsStatusAtom,
	selectedCommentSubjectAtom,
	selectedItemLabelsAtom,
} from "@/modules/items/comments/atoms.js"
import type { CommentLoadState } from "@/modules/items/comments/loadState.js"
import type { DiffFilePatch, DiffView } from "@/modules/pull-requests/diff/diff.js"
import { readyDiffFilesAtom } from "@/modules/pull-requests/diff/atoms.js"
import { filterChangedFiles } from "@/ui/modals/shared.js"

export interface UseSelectionDerivationsInput {
	readonly diffRenderView: DiffView
	readonly contentWidth: number
	readonly changedFilesModalActive: boolean
	readonly changedFilesQuery: string
}

export interface SelectionDerivations {
	readonly selectedCommentSubject: IssueItem | PullRequestItem | null
	readonly selectedItemLabels: readonly PullRequestLabel[]
	readonly selectedComments: readonly PullRequestComment[]
	readonly selectedCommentsStatus: DetailCommentsStatus
	readonly selectedCommentsLoadState: CommentLoadState
	readonly effectiveDiffRenderView: DiffView
	readonly readyDiffFiles: readonly DiffFilePatch[]
	readonly changedFileResults: ReturnType<typeof filterChangedFiles>
}

// Thin React-side wrapper over the selection-derived atoms. Items that can
// be computed entirely from atoms (selectedComments, readyDiffFiles, …) live
// in their respective atom modules — see `ui/comments/atoms.ts` and
// `ui/diff/atoms.ts`. The hook still owns the few derivations that depend on
// React-only state (terminal width, modal flags, the row-index lookup).
export const useSelectionDerivations = ({ diffRenderView, contentWidth, changedFilesModalActive, changedFilesQuery }: UseSelectionDerivationsInput): SelectionDerivations => {
	const selectedCommentSubject = useAtomValue(selectedCommentSubjectAtom)
	const selectedItemLabels = useAtomValue(selectedItemLabelsAtom)
	const selectedComments = useAtomValue(selectedCommentsAtom)
	const selectedCommentsStatus = useAtomValue(selectedCommentsStatusAtom)
	const selectedCommentsLoadState = useAtomValue(selectedCommentsLoadStateAtom)
	const readyDiffFiles = useAtomValue(readyDiffFilesAtom)

	const effectiveDiffRenderView: DiffView = contentWidth >= 100 ? diffRenderView : "unified"
	const changedFileResults = useMemo(
		() => (changedFilesModalActive ? filterChangedFiles(readyDiffFiles, changedFilesQuery) : []),
		[changedFilesModalActive, readyDiffFiles, changedFilesQuery],
	)
	return {
		selectedCommentSubject,
		selectedItemLabels,
		selectedComments,
		selectedCommentsStatus,
		selectedCommentsLoadState,
		effectiveDiffRenderView,
		readyDiffFiles,
		changedFileResults,
	}
}
