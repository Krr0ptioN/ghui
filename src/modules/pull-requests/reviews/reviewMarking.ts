import type { DiffFilePatch } from "@/modules/pull-requests/diff/diff.js"
import type { ReviewedFileState } from "@/modules/pull-requests/reviews/reviewTracking.js"
import { patchFingerprint } from "@/modules/pull-requests/reviews/reviewTracking.js"

export const markReviewedFileAndStartSession = async (input: {
	readonly files: readonly DiffFilePatch[]
	readonly reviewedFiles: readonly ReviewedFileState[]
	readonly currentFile: DiffFilePatch
	readonly mark: () => Promise<unknown>
	readonly startSession: () => Promise<unknown>
}) => {
	const isReviewed = (file: DiffFilePatch) =>
		input.reviewedFiles.some((reviewed) => reviewed.path === file.name && reviewed.patchHash === patchFingerprint(file.patch) && reviewed.viewed)
	const alreadyReviewed = isReviewed(input.currentFile)
	if (!alreadyReviewed) await input.mark()
	await input.startSession()
	return input.files.every((file) => file.name === input.currentFile.name || isReviewed(file))
}
