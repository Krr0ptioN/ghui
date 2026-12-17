import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import { SPINNER_FRAMES } from "@/ui/spinner.js"
import { Spinner } from "@/ui/spinner/index.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("SpinnerRenderable", () => {
	test("renders initial spinner glyph with intrinsic width and zero React re-renders", async () => {
		const setup = await createTestRenderer({ width: 20, height: 2 })
		const root = createRoot(setup.renderer)
		let renderCount = 0

		const Wrapper = () => {
			renderCount += 1
			return (
				<box flexDirection="row" height={1}>
					<Spinner />
					<text> Loading</text>
				</box>
			)
		}

		try {
			act(() => {
				root.render(<Wrapper />)
			})
			await act(async () => setup.renderOnce())

			const frame = setup.captureCharFrame()
			expect(frame).toContain(`${SPINNER_FRAMES[0]} Loading`)
			expect(renderCount).toBe(1)

			// renderer.idle() must still resolve cleanly when a spinner is mounted
			await setup.renderer.idle()
			expect(renderCount).toBe(1)
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})

	test("supports custom multi-character frames and respects autoplay=false", async () => {
		const setup = await createTestRenderer({ width: 20, height: 2 })
		const root = createRoot(setup.renderer)
		const frames = ["[= ]", "[ =]"] as const

		try {
			act(() => {
				root.render(
					<box flexDirection="row" height={1}>
						<Spinner frames={frames} autoplay={false} />
						<text> Syncing</text>
					</box>,
				)
			})
			await act(async () => setup.renderOnce())

			expect(setup.captureCharFrame()).toContain("[= ] Syncing")
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})
})
