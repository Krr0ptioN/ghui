import { Modal, type ReviewCompletionModalState } from "@/ui/modals/types.js"

export const submitReviewModalForCompletion = (state: ReviewCompletionModalState, selectedIndex: number) =>
	Modal.SubmitReview({
		repository: state.repository,
		number: state.number,
		focus: "action",
		selectedIndex,
		body: "",
		cursor: 0,
		running: false,
		error: null,
	})

export const expandReviewCompletionPaths = (current: ReadonlyMap<string, boolean>, state: ReviewCompletionModalState) => {
	const next = new Map(current)
	for (const path of state.paths) next.set(path, false)
	return next
}
