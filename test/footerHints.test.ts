import { describe, expect, test } from "bun:test"
import { diffViewHints } from "@/ui/FooterHints.js"

describe("diff footer hints", () => {
	test("reads the shortcuts from the active diff keymap definitions", () => {
		const hints = diffViewHints({ diffRangeActive: false })

		expect(hints.map(({ key, label }) => [key, label])).toEqual([
			["esc", "back"],
			["↑↓", "line"],
			["enter", "open"],
			["v", "range"],
			["w", "wrap"],
			["Z", "full"],
			["[]", "files"],
			["r", "mark"],
			["ctrl+r", "reload"],
			["R", "review"],
		])
	})
})
