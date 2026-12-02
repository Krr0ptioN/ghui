import type { PullRequestReviewEvent } from "./domain.js"

const SELF_APPROVAL_RESTRICTION = "GitHub does not allow you to approve your own pull request."

export const reviewSubmissionRestriction = (input: {
	readonly event: PullRequestReviewEvent
	readonly pullRequestAuthor: string | null
	readonly viewerLogin: string | null
}): string | null => {
	if (input.event !== "APPROVE" || !input.pullRequestAuthor || !input.viewerLogin) return null
	return input.pullRequestAuthor.toLowerCase() === input.viewerLogin.toLowerCase() ? SELF_APPROVAL_RESTRICTION : null
}
