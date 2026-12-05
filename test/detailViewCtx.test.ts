import { describe, expect, test } from "bun:test"
import { buildDetailViewCtx } from "../src/keymap/contexts/detailViewCtx.ts"

const detailCtx = () => {
	const called: string[] = []
	return {
		called,
		ctx: buildDetailViewCtx({
			halfPage: 4,
			scrollDetailFullViewBy: () => {},
			scrollDetailFullViewTo: () => {},
			runCommandById: (id) => called.push(id),
		}),
	}
}

describe("buildDetailViewCtx", () => {
	test("provides shared scroll and command dispatch to detail pages", () => {
		const { ctx, called } = detailCtx()

		ctx.scrollBy(2)
		ctx.runCommandById("detail.close")

		expect(called).toEqual(["detail.close"])
	})
})
