import { describe, expect, test } from "bun:test"
import { createDispatcher, parseKey } from "@/libs/keymap/index.js"
import { buildDiffViewCtx, diffViewKeymap } from "@/modules/pull-requests/keymap/index.js"

describe("diff review shortcuts", () => {
	test("mark, refresh, and submit use distinct diff bindings", () => {
		const calls: string[] = []
		const dispatch = createDispatcher(diffViewKeymap, () => ({
			halfPage: 10,
			handleEscape() {},
			openSelectedComment() {},
			toggleRange() {},
			toggleView() {},
			toggleWrap() {},
			toggleFullscreen() {},
			reload: () => calls.push("refresh"),
			markCurrentFileReviewed: () => calls.push("mark-reviewed"),
			nextThread() {},
			previousThread() {},
			moveAnchor() {},
			moveAnchorToBoundary() {},
			alignAnchor() {},
			selectSide() {},
			moveHorizontally() {},
			openChangedFiles() {},
			toggleFilePanel() {},
			changeDiffFileCollapse() {},
			openSubmitReview: () => calls.push("submit"),
			nextFile() {},
			previousFile() {},
			openInBrowser() {},
			openInEditor() {},
		}))

		dispatch.dispatch(parseKey("r"))
		dispatch.dispatch(parseKey("ctrl+r"))
		dispatch.dispatch(parseKey("shift+r"))

		expect(calls).toEqual(["mark-reviewed", "refresh", "submit"])
	})

	test("zf, zm, and zM change file visibility independently of alignment and review", () => {
		const calls: string[] = []
		const ctx = buildDiffViewCtx({
			halfPage: 10,
			diffCommentRangeActive: false,
			setDiffCommentRangeStartIndex() {},
			diffFullscreen: false,
			setDiffFullscreen() {},
			runCommandById: (id) => calls.push(id),
			openSelectedDiffComment() {},
			moveDiffCommentAnchor() {},
			moveDiffCommentToBoundary() {},
			alignSelectedDiffCommentAnchor: (position) => calls.push(position),
			selectDiffCommentSide() {},
			moveDiffHorizontally() {},
			changeDiffFileCollapse: (action) => calls.push(action),
		})
		const dispatcher = createDispatcher(diffViewKeymap, () => ctx)

		for (const key of ["f", "m", "shift+m", "z", "t", "b"]) {
			dispatcher.dispatch(parseKey("z"))
			dispatcher.dispatch(parseKey(key))
		}
		dispatcher.dispatch(parseKey("r"))

		expect(calls).toEqual(["toggle", "collapse-all", "expand-all", "center", "top", "bottom", "diff.mark-reviewed"])
	})

	test("h and l scroll the diff horizontally", () => {
		const calls: string[] = []
		const dispatch = createDispatcher(diffViewKeymap, () => ({
			halfPage: 10,
			handleEscape() {},
			openSelectedComment() {},
			toggleRange() {},
			toggleView() {},
			toggleWrap() {},
			toggleFullscreen() {},
			reload() {},
			markCurrentFileReviewed() {},
			nextThread() {},
			previousThread() {},
			moveAnchor() {},
			moveAnchorToBoundary() {},
			alignAnchor() {},
			selectSide() {},
			moveHorizontally: (delta: -4 | 4) => calls.push(String(delta)),
			openChangedFiles() {},
			toggleFilePanel() {},
			changeDiffFileCollapse() {},
			openSubmitReview() {},
			nextFile() {},
			previousFile() {},
			openInBrowser() {},
			openInEditor() {},
		}))

		dispatch.dispatch(parseKey("h"))
		dispatch.dispatch(parseKey("l"))

		expect(calls).toEqual(["-4", "4"])
	})

	test("shift+z toggles full-screen diff and escape exits range, then full-screen, then diff", () => {
		const calls: string[] = []
		let rangeActive = true
		let fullscreen = true
		const dispatcher = createDispatcher(diffViewKeymap, () =>
			buildDiffViewCtx({
				halfPage: 10,
				diffCommentRangeActive: rangeActive,
				setDiffCommentRangeStartIndex: (index) => {
					rangeActive = index !== null
					calls.push("clear-range")
				},
				diffFullscreen: fullscreen,
				setDiffFullscreen: (next) => {
					fullscreen = next
					calls.push(`fullscreen:${next}`)
				},
				runCommandById: (id) => calls.push(id),
				openSelectedDiffComment() {},
				moveDiffCommentAnchor() {},
				moveDiffCommentToBoundary() {},
				alignSelectedDiffCommentAnchor() {},
				selectDiffCommentSide() {},
				moveDiffHorizontally() {},
				changeDiffFileCollapse() {},
			}),
		)

		dispatcher.dispatch(parseKey("shift+z"))
		dispatcher.dispatch(parseKey("escape"))
		dispatcher.dispatch(parseKey("escape"))
		dispatcher.dispatch(parseKey("escape"))

		expect(calls).toEqual(["diff.toggle-fullscreen", "clear-range", "fullscreen:false", "diff.close"])
	})
})
