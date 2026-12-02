import { describe, expect, test } from "bun:test"
import { nextUnreviewedFileIndex, patchFingerprint, reconcileViewedFiles, reviewSessionId, toggleViewedFile, type ReviewedFileState } from "../src/reviewTracking.ts"

const diffFile = (name: string, patch: string) => ({ name, patch, filetype: "ts" })

describe("review tracking", () => {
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
