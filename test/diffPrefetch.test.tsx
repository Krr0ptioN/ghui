import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import type { PullRequestItem } from "@/domain.js"
import { useDiffPrefetch } from "@/modules/pull-requests/diff/useDiffPrefetch.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const pullRequest = (headRefOid: string) => ({ url: "https://github.com/owner/repo/pull/1", repository: "owner/repo", number: 1, headRefOid }) as PullRequestItem

const settle = () => new Promise<void>((resolve) => globalThis.setTimeout(resolve, 10))

describe("useDiffPrefetch", () => {
	test("cancels skipped prefetches and schedules a new PR revision", async () => {
		const setup = await createTestRenderer({ width: 1, height: 1 })
		const root = createRoot(setup.renderer)
		let selected = pullRequest("head-1")
		let skip = true
		const prefetched: string[] = []

		const Harness = () => {
			useDiffPrefetch({
				pullRequest: selected,
				skip,
				delayMs: 0,
				onPrefetch: (pr) => prefetched.push(pr.headRefOid),
			})
			return null
		}

		act(() => root.render(<Harness />))
		await act(settle)
		expect(prefetched).toEqual([])

		act(() => {
			skip = false
			root.render(<Harness />)
		})
		await act(settle)
		expect(prefetched).toEqual(["head-1"])

		act(() => {
			selected = pullRequest("head-2")
			root.render(<Harness />)
		})
		await act(settle)
		expect(prefetched).toEqual(["head-1", "head-2"])

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
