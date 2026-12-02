import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act, useState } from "react"
import { SPINNER_FRAMES } from "../src/ui/spinner.js"
import { useSpinnerFrame } from "../src/ui/useSpinnerFrame.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("useSpinnerFrame", () => {
	test("advances while active and stops after deactivation", async () => {
		const setup = await createTestRenderer({ width: 8, height: 1 })
		const root = createRoot(setup.renderer)
		let setActive!: (active: boolean) => void
		let currentFrame = 0

		const Harness = () => {
			const [active, updateActive] = useState(true)
			setActive = updateActive
			const frame = useSpinnerFrame({ active, reset: false })
			currentFrame = frame
			return <text>{SPINNER_FRAMES[frame % SPINNER_FRAMES.length]}</text>
		}

		act(() => root.render(<Harness />))
		await act(() => setup.renderOnce())
		await act(async () => new Promise<void>((resolve) => globalThis.setTimeout(resolve, 100)))
		await act(async () => setup.renderOnce())
		await act(async () => setup.renderOnce())
		const advancedFrame = setup.captureCharFrame()
		expect(currentFrame).toBeGreaterThan(0)
		expect(advancedFrame).not.toContain(SPINNER_FRAMES[0])

		act(() => setActive(false))
		const stoppedFrame = setup.captureCharFrame()
		await act(async () => {
			await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 100))
			await setup.renderOnce()
		})
		expect(setup.captureCharFrame()).toBe(stoppedFrame)

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
