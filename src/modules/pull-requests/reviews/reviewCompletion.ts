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

export const expandReviewCompletionPaths = (current: Readonly<Record<string, readonly string[]>>, state: ReviewCompletionModalState) => {
	const key = `${state.repository}#${state.number}`
	return { ...current, [key]: [...new Set([...(current[key] ?? []), ...state.paths])] }
}
