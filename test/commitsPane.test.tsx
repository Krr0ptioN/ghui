import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import type { PullRequestCommit } from "@/domain.js"
import { PullRequestCommitRows } from "@/modules/pull-requests/commits/CommitsPane.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("PullRequestCommitRows", () => {
	test("fits commit rows within a short viewport", async () => {
		const setup = await createTestRenderer({ width: 50, height: 3 })
		const root = createRoot(setup.renderer)
		const commits: readonly PullRequestCommit[] = [
			{ oid: "first-sha", messageHeadline: "First commit", messageBody: "", author: "kit", authoredDate: null, url: "https://github.com/o/r/commit/first" },
			{ oid: "second-sha", messageHeadline: "Second commit", messageBody: "", author: "kit", authoredDate: null, url: "https://github.com/o/r/commit/second" },
		]
		act(() => root.render(<PullRequestCommitRows commits={commits} repository="owner/repo" number={42} height={3} />))
		await act(async () => setup.renderOnce())

		const frame = setup.captureCharFrame()
		expect(frame.split("\n").filter((row) => row.trim().length > 0)).toHaveLength(3)
		expect(frame).toContain("First commit")
		expect(frame).not.toContain("Second commit")

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("selection scrolls beyond the first viewport to later commits", async () => {
		const setup = await createTestRenderer({ width: 50, height: 5 })
		const root = createRoot(setup.renderer)
		const commits: readonly PullRequestCommit[] = Array.from({ length: 5 }, (_, index) => ({
			oid: `commit-${index}`,
			messageHeadline: `Commit ${index}`,
			messageBody: "",
			author: "kit",
			authoredDate: null,
			url: `https://github.com/o/r/commit/${index}`,
		}))
		act(() => root.render(<PullRequestCommitRows commits={commits} repository="owner/repo" number={42} height={5} selectedIndex={4} />))
		await act(async () => setup.renderOnce())

		const frame = setup.captureCharFrame()
		expect(frame).toContain("Commit 4")
		expect(frame).not.toContain("Commit 0")

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
