import { describe, expect, test } from "bun:test"
import { createDispatcher, parseKey } from "@/libs/keymap/index.js"
import { expandReviewCompletionPaths, submitReviewModalForCompletion } from "@/modules/pull-requests/reviews/reviewCompletion.js"
import { markReviewedFileAndStartSession } from "@/modules/pull-requests/reviews/reviewMarking.js"
import { reviewCompletionModalKeymap } from "@/modules/pull-requests/keymap/reviewCompletionModal.js"
import { runIsolatedProbe } from "@/test/isolatedProbe.js"
import { patchFingerprint } from "@/modules/pull-requests/reviews/reviewTracking.js"

describe("completed review prompt", () => {
	test.each([
		["y", "submit"],
		["enter", "submit"],
		["n", "keep"],
		["escape", "keep"],
	])("routes %s to the %s choice", (key, choice) => {
		const calls: string[] = []
		const dispatch = createDispatcher(reviewCompletionModalKeymap, () => ({
			submitReview: () => calls.push("submit"),
			keepReviewing: () => calls.push("keep"),
		}))
		dispatch.dispatch(parseKey(key))
		expect(calls).toEqual([choice])
	})

	test("yes opens the existing submit-review modal for the completed pull request", () => {
		expect(submitReviewModalForCompletion({ repository: "kitlangton/ghui", number: 43, paths: ["a.ts"] }, 1)).toMatchObject({
			_tag: "SubmitReview",
			repository: "kitlangton/ghui",
			number: 43,
			focus: "action",
			selectedIndex: 1,
		})
	})

	test("no expands reviewed files without changing their reviewed state", () => {
		const current = { "kitlangton/ghui#43": ["a.ts"] }
		const next = expandReviewCompletionPaths(current, { repository: "kitlangton/ghui", number: 43, paths: ["a.ts", "b.ts"] })
		expect(next).toEqual({ "kitlangton/ghui#43": ["a.ts", "b.ts"] })
		expect(current).toEqual({ "kitlangton/ghui#43": ["a.ts"] })
	})

	test("the keyboard mark path starts a session and detects completion", async () => {
		const calls: string[] = []
		const files = [
			{ name: "a.ts", patch: "@@ a", filetype: "ts" },
			{ name: "b.ts", patch: "@@ b", filetype: "ts" },
		]
		const allReviewed = await markReviewedFileAndStartSession({
			files,
			reviewedFiles: [{ path: "a.ts", patchHash: patchFingerprint(files[0]!.patch), viewed: true, updatedAt: 1 }],
			currentFile: files[1]!,
			mark: async () => void calls.push("mark"),
			startSession: async () => void calls.push("start"),
		})
		expect(calls).toEqual(["mark", "start"])
		expect(allReviewed).toBe(true)
	})

	test("marking a file starts one active session even when the start write repeats", async () => {
		const probe = `
			process.env.GHUI_MOCK_PR_COUNT = "1"
			process.env.GHUI_MOCK_WORKSPACE_PREFERENCES_PATH = "off"
			const AtomRegistry = await import("effect/unstable/reactivity/AtomRegistry")
			const { resolveReviewWorkflow } = await import("./src/modules/pull-requests/reviews/reviewWorkflow.ts")
			const { reviewSessionsAtom, reviewSessionsLoadedAtom, startReviewSessionAtom, toggleReviewedFileAtom } = await import("./src/modules/pull-requests/reviews/atoms.ts")
			const { Effect } = await import("effect")
			const input = { repository: "owner/repo", number: 43, title: "review lifecycle", url: "https://github.com/owner/repo/pull/43", headRefOid: "head-1", lastFilePath: "a.ts" }
			const registry = AtomRegistry.make()
			const markInput = { repository: input.repository, number: input.number, path: "a.ts", patch: "@@ -1 +1 @@\\n-old\\n+new" }
			registry.set(toggleReviewedFileAtom, markInput)
			const viewed = await Effect.runPromise(AtomRegistry.getResult(registry, toggleReviewedFileAtom, { suspendOnWaiting: true }))
			if (viewed) {
				registry.set(startReviewSessionAtom, input)
				await Effect.runPromise(AtomRegistry.getResult(registry, startReviewSessionAtom, { suspendOnWaiting: true }))
				registry.set(startReviewSessionAtom, input)
				await Effect.runPromise(AtomRegistry.getResult(registry, startReviewSessionAtom, { suspendOnWaiting: true }))
			}
			const sessions = registry.get(reviewSessionsAtom)
			const workflow = Effect.runSync(resolveReviewWorkflow({ sessionsLoaded: registry.get(reviewSessionsLoadedAtom), activeSession: sessions.length > 0, reviewedHeadRefOid: null, currentHeadRefOid: "head-1", unreviewedFileCount: 0 }))
			console.log(JSON.stringify({ viewed, sessions: sessions.length, workflow: workflow._tag }))
		`
		const output = JSON.parse(await runIsolatedProbe(probe)) as { viewed: boolean; sessions: number; workflow: string }
		expect(output).toEqual({ viewed: true, sessions: 1, workflow: "InProgress" })
	})
})
