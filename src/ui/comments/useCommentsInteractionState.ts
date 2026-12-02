import { useAtomValue } from "@effect/atom-react"
import * as AsyncResult from "effect/unstable/reactivity/AsyncResult"
import { commentsRowCountAtom, selectedCommentsAtom, selectedCommentsStatusAtom, selectedCommentSubjectAtom, selectedOrderedCommentAtom } from "./atoms.js"
import { canEditComment } from "./useCommentMutations.js"
import { usernameAtom } from "../pullRequests/atoms.js"

export const useCommentsInteractionState = () => {
	const visibleCount = useAtomValue(commentsRowCountAtom)
	const selectedComments = useAtomValue(selectedCommentsAtom)
	const selectedCommentsStatus = useAtomValue(selectedCommentsStatusAtom)
	const selectedComment = useAtomValue(selectedOrderedCommentAtom)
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
