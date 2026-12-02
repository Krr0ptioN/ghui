import { useAtomValue } from "@effect/atom-react"
import * as AsyncResult from "effect/unstable/reactivity/AsyncResult"
import { commentsRowCountAtom, selectedOrderedCommentAtom } from "./atoms.js"
import { canEditComment } from "./useCommentMutations.js"
import { usernameAtom } from "../pullRequests/atoms.js"

export const useCommentsKeymapState = () => {
	const visibleCount = useAtomValue(commentsRowCountAtom)
	const selectedComment = useAtomValue(selectedOrderedCommentAtom)
	const usernameResult = useAtomValue(usernameAtom)
	const username = AsyncResult.isSuccess(usernameResult) ? usernameResult.value : null

	return {
		visibleCount,
		canEditSelected: canEditComment(selectedComment, username),
	}
}
