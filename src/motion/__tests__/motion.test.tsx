import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import {
	activeMotionTaskCount,
	advanceSpringChannels,
	advanceTweenChannels,
	createChannelMap,
	easings,
	lerpHexColor,
	motion,
	readChannelMap,
	scheduleMotionTask,
	spring,
	tween,
	unscheduleMotionTask,
	useAnimatedValue,
} from "@/motion/index.js"
import { retargetChannelMap } from "@/motion/math.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("motion math", () => {
	test("spring converges to target and stops moving", () => {
		const channels = createChannelMap({ x: 0 })
		retargetChannelMap(channels, { x: 10 })
		const transition = spring({ visualDuration: 0.1, restDelta: 0.01, restSpeed: 0.01 })

		let moving = true
		let steps = 0
		while (moving && steps < 200) {
			moving = advanceSpringChannels(channels, 1 / 60, transition)
			steps += 1
		}

		expect(moving).toBe(false)
		expect(steps).toBeLessThan(200)
		expect(readChannelMap<{ x: number }>(channels).x).toBeCloseTo(10, 1)
	})

	test("tween interpolates with easing and settles at duration", () => {
		const channels = createChannelMap({ opacity: 0, rgb: [0, 0, 0] as readonly number[] })
		retargetChannelMap(channels, { opacity: 1, rgb: [100, 200, 50] })
		const transition = tween({ duration: motion.normal.duration, ease: easings.linear })

		const midMoving = advanceTweenChannels(channels, motion.normal.duration / 2, transition)
		expect(midMoving).toBe(true)
		const mid = readChannelMap<{ opacity: number; rgb: readonly number[] }>(channels)
		expect(mid.opacity).toBeCloseTo(0.5, 5)
		expect(mid.rgb).toEqual([50, 100, 25])

		const endMoving = advanceTweenChannels(channels, motion.normal.duration, transition)
		expect(endMoving).toBe(false)
		const end = readChannelMap<{ opacity: number; rgb: readonly number[] }>(channels)
		expect(end.opacity).toBe(1)
		expect(end.rgb).toEqual([100, 200, 50])
	})

	test("instant tween (duration 0) resolves immediately", () => {
		const channels = createChannelMap({ value: 0 })
		retargetChannelMap(channels, { value: 42 })
		const moving = advanceTweenChannels(channels, 0, tween({ duration: motion.instant.duration }))
		expect(moving).toBe(false)
		expect(readChannelMap<{ value: number }>(channels).value).toBe(42)
	})

	test("lerpHexColor blends hex channels and falls back for non-hex values", () => {
		expect(lerpHexColor("#000000", "#ffffff", 0)).toBe("#000000")
		expect(lerpHexColor("#000000", "#ffffff", 1)).toBe("#ffffff")
		expect(lerpHexColor("#000000", "#64c832", 0.5)).toBe("#326419")
		expect(lerpHexColor("transparent", "#ffffff", 0.2)).toBe("transparent")
		expect(lerpHexColor("transparent", "#ffffff", 0.8)).toBe("#ffffff")
	})
})

describe("motion clock", () => {
	test("shares one subscription across tasks and cleans up when empty", async () => {
		const setup = await createTestRenderer({ width: 20, height: 2 })
		try {
			const taskA = () => true
			const taskB = () => true

			scheduleMotionTask(setup.renderer, taskA)
			scheduleMotionTask(setup.renderer, taskB)
			expect(activeMotionTaskCount(setup.renderer)).toBe(2)

			unscheduleMotionTask(setup.renderer, taskA)
			expect(activeMotionTaskCount(setup.renderer)).toBe(1)

			unscheduleMotionTask(setup.renderer, taskB)
			expect(activeMotionTaskCount(setup.renderer)).toBe(0)
		} finally {
			setup.renderer.destroy()
		}
	})
})

describe("useAnimatedValue", () => {
	test("jumps immediately when disabled and cleans up active task on unmount", async () => {
		const setup = await createTestRenderer({ width: 20, height: 2 })
		const root = createRoot(setup.renderer)
		try {
			const Probe = ({ value, enabled }: { readonly value: number; readonly enabled: boolean }) => {
				const animated = useAnimatedValue({ value }, { transition: tween({ duration: 200 }), enabled })
				return <text>{`val:${Math.round(animated.value)}`}</text>
			}

			act(() => {
				root.render(<Probe value={0} enabled={false} />)
			})
			await act(async () => setup.renderOnce())
			expect(setup.captureCharFrame()).toContain("val:0")

			act(() => {
				root.render(<Probe value={100} enabled={false} />)
			})
			await act(async () => setup.renderOnce())
			expect(setup.captureCharFrame()).toContain("val:100")
			expect(activeMotionTaskCount(setup.renderer)).toBe(0)

			act(() => {
				root.render(<Probe value={200} enabled={true} />)
			})
			await act(async () => setup.renderOnce())
			expect(activeMotionTaskCount(setup.renderer)).toBe(1)

			act(() => {
				root.unmount()
			})
			expect(activeMotionTaskCount(setup.renderer)).toBe(0)
		} finally {
			setup.renderer.destroy()
		}
	})
})
