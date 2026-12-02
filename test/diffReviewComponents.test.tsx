import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import { DiffFileHeading } from "../src/ui/diff/DiffFileHeading.js"
import { DiffReview, diffFileVariantPresentation } from "../src/ui/diff/DiffReview.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("DiffReview compound components", () => {
	test("session action reflects review progress and active session state", async () => {
		const setup = await createTestRenderer({ width: 60, height: 4 })
		const root = createRoot(setup.renderer)
		const noop = () => {}
		const reviewedFiles = Array.from({ length: 49 }, (_, index) => ({
			path: `src/file-${index}.ts`,
			patchHash: `hash-${index}`,
			viewed: index === 0,
			updatedAt: 1,
		}))
		const render = async (activeSession: boolean, files = reviewedFiles) => {
			act(() => {
				root.render(
					<DiffReview.Provider
						value={{
							reviewedFiles: files,
							collapsedPaths: new Set(),
							activeSession,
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

		const inProgress = await render(false)
		expect(inProgress).toContain("1 reviewed")
		expect(inProgress).toContain("48 remaining")
		expect(inProgress).toContain("Continue review")
		expect(inProgress).not.toContain("Start review")

		expect(await render(true)).toContain("End review")
		expect(await render(false, [])).toContain("Start review")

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
						activeSession: true,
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
