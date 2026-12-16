import { useAtomValue } from "@effect/atom-react"
import * as AsyncResult from "effect/unstable/reactivity/AsyncResult"
import { commentsRowCountAtom, orderedCommentsAtom, selectedCommentsAtom, selectedCommentsStatusAtom, selectedCommentSubjectAtom } from "@/modules/items/comments/atoms.js"
import { canEditComment } from "@/modules/items/comments/useCommentMutations.js"
import { usernameAtom } from "@/modules/pull-requests/state/atoms.js"
import { useItemStateStore } from "@/modules/items/ItemState.js"

export const useCommentsInteractionState = () => {
	const visibleCount = useAtomValue(commentsRowCountAtom)
	const selectedComments = useAtomValue(selectedCommentsAtom)
	const selectedCommentsStatus = useAtomValue(selectedCommentsStatusAtom)
	const orderedComments = useAtomValue(orderedCommentsAtom)
	const selection = useItemStateStore((state) => state.commentsViewSelection)
	const selectedComment = orderedComments[selection]?.comment ?? null
	const selectedCommentSubject = useAtomValue(selectedCommentSubjectAtom)
	const usernameResult = useAtomValue(usernameAtom)
	const username = AsyncResult.isSuccess(usernameResult) ? usernameResult.value : null
	const canEditSelected = canEditComment(selectedComment, username)

	return {
		visibleCount,
		canEditSelected,
		hasSelectedComment: selectedCommentsStatus !== "idle" && selectedCommentsStatus !== "loading" && selectedComment !== null,
		commentsViewOnRealComment: selectedCommentsStatus !== "idle" && selectedCommentsStatus !== "loading" && selectedComment !== null,
		commentsViewCanEditSelected: canEditSelected,
		commentsViewCount: selectedComments.length,
		hasCommentSubject: selectedCommentSubject !== null,
	}
}
