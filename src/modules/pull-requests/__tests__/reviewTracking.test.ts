import { describe, expect, test } from "bun:test"
import {
	nextUnreviewedFileIndex,
	patchFingerprint,
	reconcileViewedFiles,
	reviewSessionId,
	toggleViewedFile,
	type ReviewedFileState,
} from "@/modules/pull-requests/reviews/reviewTracking.js"
import { Effect } from "effect"
import { resolveReviewWorkflow } from "@/modules/pull-requests/reviews/reviewWorkflow.js"

const diffFile = (name: string, patch: string) => ({ name, patch, filetype: "ts" })

describe("review tracking", () => {
	test("waits for persisted sessions to load before choosing an action", () => {
		expect(
			Effect.runSync(resolveReviewWorkflow({ sessionsLoaded: false, activeSession: false, reviewedHeadRefOid: null, currentHeadRefOid: "head-1", unreviewedFileCount: 1 })),
		).toEqual({ _tag: "Loading", action: "none", label: "" })
	})

	test("uses End review when an unfinished session already exists", () => {
		expect(
			Effect.runSync(resolveReviewWorkflow({ sessionsLoaded: true, activeSession: true, reviewedHeadRefOid: null, currentHeadRefOid: "head-1", unreviewedFileCount: 1 })),
		).toEqual({
			_tag: "InProgress",
			action: "end",
			label: "End review",
		})
	})

	test("starts a first review when no completed review exists", () => {
		expect(
			Effect.runSync(resolveReviewWorkflow({ sessionsLoaded: true, activeSession: false, reviewedHeadRefOid: null, currentHeadRefOid: "head-1", unreviewedFileCount: 1 })),
		).toEqual({
			_tag: "NotStarted",
			action: "start",
			label: "Start review",
		})
	})

	test("offers Review again after a completed review when the diff has no unreviewed files", () => {
		expect(
			Effect.runSync(resolveReviewWorkflow({ sessionsLoaded: true, activeSession: false, reviewedHeadRefOid: "head-1", currentHeadRefOid: "head-1", unreviewedFileCount: 0 })),
		).toMatchObject({
			_tag: "Reviewed",
			action: "start",
			label: "Review again",
		})
		expect(
			Effect.runSync(resolveReviewWorkflow({ sessionsLoaded: true, activeSession: false, reviewedHeadRefOid: "head-1", currentHeadRefOid: "head-2", unreviewedFileCount: 0 })),
		).toMatchObject({
			_tag: "Reviewed",
			label: "Review again",
		})
	})

	test("offers Review updates when a reviewed pull request has a newer unreviewed head", () => {
		expect(
			Effect.runSync(resolveReviewWorkflow({ sessionsLoaded: true, activeSession: false, reviewedHeadRefOid: "head-1", currentHeadRefOid: "head-2", unreviewedFileCount: 2 })),
		).toEqual({
			_tag: "UpdatesAvailable",
			action: "start",
			label: "Review updates",
			attentionGlyph: "✦",
			reviewedHeadRefOid: "head-1",
			currentHeadRefOid: "head-2",
			unreviewedFileCount: 2,
		})
	})

	test("rejects invalid review progress facts", async () => {
		await expect(
			Effect.runPromise(resolveReviewWorkflow({ sessionsLoaded: true, activeSession: false, reviewedHeadRefOid: null, currentHeadRefOid: "head-1", unreviewedFileCount: -1 })),
		).rejects.toThrow()
	})

	test("clears a local viewed mark when the patch changes", () => {
		const result = reconcileViewedFiles({
			files: [diffFile("src/a.ts", "new patch")],
			local: [{ path: "src/a.ts", patchHash: patchFingerprint("old patch"), viewed: true, updatedAt: 1 }],
			remoteViewedPaths: new Set(),
			pending: [],
			now: 2,
		})

		expect(result).toEqual([{ path: "src/a.ts", patchHash: patchFingerprint("new patch"), viewed: false, updatedAt: 2 }])
	})

	test("uses GitHub as the authority over a stale local snapshot", () => {
		const result = reconcileViewedFiles({
			files: [diffFile("src/a.ts", "same patch")],
			local: [{ path: "src/a.ts", patchHash: patchFingerprint("same patch"), viewed: true, updatedAt: 1 }],
			remoteViewedPaths: new Set(),
			pending: [],
			now: 2,
		})

		expect(result[0]?.viewed).toBe(false)
	})

	test("keeps an explicit offline intent until it can be synchronized", () => {
		const result = reconcileViewedFiles({
			files: [diffFile("src/a.ts", "same patch")],
			local: [],
			remoteViewedPaths: new Set(),
			pending: [{ path: "src/a.ts", patchHash: patchFingerprint("same patch"), viewed: true, updatedAt: 3 }],
			now: 4,
		})

		expect(result[0]?.viewed).toBe(true)
		expect(result[0]?.updatedAt).toBe(3)
	})

	test("advances only to the next remaining file and stops at the end", () => {
		expect(nextUnreviewedFileIndex([true, true, false, false], 0)).toBe(2)
		expect(nextUnreviewedFileIndex([true, true], 0)).toBeNull()
	})

	test("toggling a viewed file leaves other statuses untouched", () => {
		const files: readonly ReviewedFileState[] = [
			{ path: "a", patchHash: "1", viewed: false, updatedAt: 1 },
			{ path: "b", patchHash: "2", viewed: true, updatedAt: 1 },
		]

		expect(toggleViewedFile(files, "a", 2)).toEqual([{ path: "a", patchHash: "1", viewed: true, updatedAt: 2 }, files[1]])
	})

	test("scopes sessions by repository and pull request", () => {
		expect(reviewSessionId("owner/repo", 17)).toBe("owner/repo#17")
	})
})
