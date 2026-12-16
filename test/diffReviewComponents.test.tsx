import { describe, expect, test } from "bun:test"
import { TextAttributes } from "@opentui/core"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import { DiffFileHeading } from "@/modules/pull-requests/diff/DiffFileHeading.js"
import { DiffReview, diffFileVariantPresentation } from "@/modules/pull-requests/diff/DiffReview.js"
import type { ReviewWorkflowState } from "@/modules/pull-requests/reviews/reviewWorkflow.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("DiffReview compound components", () => {
	test("session action renders the workflow state and highlights available updates", async () => {
		const setup = await createTestRenderer({ width: 60, height: 4 })
		const root = createRoot(setup.renderer)
		const noop = () => {}
		const reviewedFiles = Array.from({ length: 49 }, (_, index) => ({
			path: `src/file-${index}.ts`,
			patchHash: `hash-${index}`,
			viewed: index === 0,
			updatedAt: 1,
		}))
		const render = async (workflowState: ReviewWorkflowState, files = reviewedFiles) => {
			act(() => {
				root.render(
					<DiffReview.Provider
						value={{
							reviewedFiles: files,
							collapsedPaths: new Set(),
							workflowState,
							onToggleViewed: noop,
							onToggleCollapsed: noop,
							onStartReview: noop,
							onEndReview: noop,
						}}
					>
						<box flexDirection="column">
							<DiffReview.Progress />
							<DiffReview.SessionAction />
						</box>
					</DiffReview.Provider>,
				)
			})
			await act(async () => setup.renderOnce())
			return setup.captureCharFrame()
		}

		const inProgress = await render({ _tag: "NotStarted", action: "start", label: "Start review" })
		expect(inProgress).toContain("1 reviewed")
		expect(inProgress).toContain("48 remaining")
		expect(inProgress).toContain("Start review")
		expect(inProgress).not.toContain("Continue review")
		expect(await render({ _tag: "InProgress", action: "end", label: "End review" })).toContain("End review")
		expect(await render({ _tag: "Reviewed", action: "start", label: "Review again", reviewedHeadRefOid: "head-1" })).toContain("Review again")
		const updates = await render({
			_tag: "UpdatesAvailable",
			action: "start",
			label: "Review updates",
			attentionGlyph: "✦",
			reviewedHeadRefOid: "head-1",
			currentHeadRefOid: "head-2",
			unreviewedFileCount: 2,
		})
		expect(updates).toContain("✦ Review updates")
		const updateSpans = setup.captureSpans().lines.flatMap((line) => line.spans)
		const glyph = updateSpans.find((span) => span.text.includes("✦"))
		const updateLabel = updateSpans.find((span) => span.text.includes("Review updates"))
		expect(glyph?.fg).not.toEqual(updateLabel?.fg)
		expect(glyph?.attributes & TextAttributes.BOLD).toBe(TextAttributes.BOLD)
		expect(await render({ _tag: "NotStarted", action: "start", label: "Start review" }, [])).toContain("Start review")

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("composes progress, session, and per-file controls from one scoped review capability", async () => {
		const setup = await createTestRenderer({ width: 60, height: 8 })
		const root = createRoot(setup.renderer)
		const file = { name: "src/example.ts", patch: "@@ -1 +1 @@\n-old\n+new", filetype: "typescript" }
		const noop = () => {}
		act(() => {
			root.render(
				<DiffReview.Provider
					value={{
						reviewedFiles: [{ path: file.name, patchHash: "abc", viewed: true, updatedAt: 1 }],
						collapsedPaths: new Set([file.name]),
						workflowState: { _tag: "InProgress", action: "end", label: "End review" },
						onToggleViewed: noop,
						onToggleCollapsed: noop,
						onStartReview: noop,
						onEndReview: noop,
					}}
				>
					<box flexDirection="column">
						<DiffReview.Progress />
						<DiffReview.SessionAction />
						<DiffReview.FileActions file={file} variant="reviewed" />
						<DiffFileHeading file={file} index={0} count={3} width={60} variant="reviewed" />
						<DiffFileHeading file={file} index={1} count={3} width={60} variant="remaining" />
						<DiffFileHeading file={file} index={2} count={3} width={60} variant="conflict" />
					</box>
				</DiffReview.Provider>,
			)
		})
		await act(async () => setup.renderOnce())

		const frame = setup.captureCharFrame()
		expect(frame).toContain("1 reviewed")
		expect(frame).toContain("0 remaining")
		expect(frame).toContain("End review")
		expect(frame).toContain("expand")
		expect(frame).toContain("unmark")
		expect(frame).toContain("✓ reviewed")
		expect(frame).toContain("○ remaining")
		expect(frame).toContain("! conflict")
		expect(diffFileVariantPresentation.conflict.label).toBe("! conflict")

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
