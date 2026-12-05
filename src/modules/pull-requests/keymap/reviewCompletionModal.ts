import { context } from "@/libs/keymap/index.js"

export interface ReviewCompletionModalCtx {
	readonly submitReview: () => void
	readonly keepReviewing: () => void
}

const ReviewCompletion = context<ReviewCompletionModalCtx>()

export const reviewCompletionModalKeymap = ReviewCompletion(
	{ id: "review-completion.submit", title: "Submit review", keys: ["y"], run: (state) => state.submitReview() },
	{ id: "review-completion.keep", title: "Keep reviewing", keys: ["n", "escape"], run: (state) => state.keepReviewing() },
	{ id: "review-completion.confirm", title: "Submit review", keys: ["enter"], run: (state) => state.submitReview() },
)
