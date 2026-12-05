import { describe, expect, test } from "bun:test"
import { reviewSubmissionRestriction } from "@/modules/pull-requests/reviews/reviewSubmission.js"

describe("reviewSubmissionRestriction", () => {
	test("blocks approving your own pull request case-insensitively", () => {
		expect(reviewSubmissionRestriction({ event: "APPROVE", pullRequestAuthor: "KitLangton", viewerLogin: "kitlangton" })).toBe(
			"GitHub does not allow you to approve your own pull request.",
		)
	})

	test("allows other review events and approvals of another author's pull request", () => {
		expect(reviewSubmissionRestriction({ event: "COMMENT", pullRequestAuthor: "viewer", viewerLogin: "viewer" })).toBeNull()
		expect(reviewSubmissionRestriction({ event: "REQUEST_CHANGES", pullRequestAuthor: "viewer", viewerLogin: "viewer" })).toBeNull()
		expect(reviewSubmissionRestriction({ event: "APPROVE", pullRequestAuthor: "contributor", viewerLogin: "viewer" })).toBeNull()
	})

	test("does not guess when author or viewer identity is unavailable", () => {
		expect(reviewSubmissionRestriction({ event: "APPROVE", pullRequestAuthor: null, viewerLogin: "viewer" })).toBeNull()
		expect(reviewSubmissionRestriction({ event: "APPROVE", pullRequestAuthor: "viewer", viewerLogin: null })).toBeNull()
	})
})
