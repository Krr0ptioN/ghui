import { describe, expect, test } from "bun:test"
import { createDispatcher, parseKey } from "@/libs/keymap/index.js"
import { diffViewKeymap } from "@/modules/pull-requests/keymap/index.js"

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
			reload: () => calls.push("refresh"),
			markCurrentFileReviewed: () => calls.push("mark-reviewed"),
			nextThread() {},
			previousThread() {},
			moveAnchor() {},
			moveAnchorToBoundary() {},
			alignAnchor() {},
			selectSide() {},
			openChangedFiles() {},
			toggleFilePanel() {},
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
})
