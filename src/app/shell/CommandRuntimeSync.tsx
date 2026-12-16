import { useAtomSet } from "@effect/atom-react"
import { useEffect } from "react"
import { commandRuntimeAtom } from "@/libs/command-runner/commands/runtimeAtom.js"
import { useCommentsInteractionState } from "@/modules/items/comments/useCommentsInteractionState.js"
import { useItemStateStore } from "@/modules/items/ItemState.js"

export interface CommandRuntimeSnapshot {
	readonly readyDiffFileCount: number
	readonly diffFileIndex: number
	readonly selectedDiffCommentAnchorLabel: string | null
	readonly selectedDiffCommentThreadCount: number
	readonly hasDiffCommentThreads: boolean
	readonly diffRangeActive: boolean
}

export const CommandRuntimeSync = ({ snapshot }: { readonly snapshot: CommandRuntimeSnapshot }) => {
	const setCommandRuntime = useAtomSet(commandRuntimeAtom)
	const comments = useCommentsInteractionState()
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const issueDetailFullView = useItemStateStore((state) => state.issueDetailFullView)
	const { readyDiffFileCount, diffFileIndex, selectedDiffCommentAnchorLabel, selectedDiffCommentThreadCount, hasDiffCommentThreads, diffRangeActive } = snapshot

	useEffect(() => {
		setCommandRuntime({
			readyDiffFileCount,
			diffFileIndex,
			selectedDiffCommentAnchorLabel,
			selectedDiffCommentThreadCount,
			hasDiffCommentThreads,
			diffRangeActive,
			hasSelectedComment: comments.hasSelectedComment,
			canEditSelectedComment: comments.canEditSelected,
			commentsViewActive,
			issueDetailFullView,
		})
	}, [
		setCommandRuntime,
		readyDiffFileCount,
		diffFileIndex,
		selectedDiffCommentAnchorLabel,
		selectedDiffCommentThreadCount,
		hasDiffCommentThreads,
		diffRangeActive,
		comments.hasSelectedComment,
		comments.canEditSelected,
		commentsViewActive,
		issueDetailFullView,
	])

	return null
}
