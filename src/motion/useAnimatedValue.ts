import { useRenderer } from "@opentui/react"
import { useEffect, useRef, useState } from "react"
import { scheduleMotionTask, unscheduleMotionTask, type MotionTask } from "@/motion/clock.js"
import {
	advanceSpringChannels,
	advanceTweenChannels,
	cloneAnimatableTarget,
	createChannelMap,
	formatHexRgb,
	hasSameShape,
	hasSameTarget,
	isChannelMapSettled,
	parseHexRgb,
	readChannelMap,
	retargetChannelMap,
	type AnimatableTarget,
	type ChannelState,
} from "@/motion/math.js"
import { isReducedMotionEnabled, motion, tween, type Transition } from "@/motion/presets.js"

export interface UseAnimatedValueOptions {
	readonly transition: Transition
	readonly enabled?: boolean
	readonly onComplete?: () => void
}

/**
 * Animates a numeric or vector target map on the renderer's shared animation clock.
 * Retargets smoothly on target updates, resolves immediately when disabled or
 * reduced motion is active, and cancels its owned task on unmount.
 */
export const useAnimatedValue = <T extends AnimatableTarget>(target: T, options: UseAnimatedValueOptions): T => {
	const renderer = useRenderer()
	const enabled = (options.enabled ?? true) && !isReducedMotionEnabled()
	const [value, setValue] = useState<T>(() => cloneAnimatableTarget(target))

	const channelsRef = useRef<Map<string, ChannelState> | null>(null)
	if (channelsRef.current === null) {
		channelsRef.current = createChannelMap(target)
	}

	const transitionRef = useRef(options.transition)
	transitionRef.current = options.transition

	const onCompleteRef = useRef(options.onComplete)
	onCompleteRef.current = options.onComplete

	const enabledRef = useRef(enabled)
	enabledRef.current = enabled

	const targetRef = useRef<T>(cloneAnimatableTarget(target))
	const startedAtRef = useRef<number | null>(null)
	const taskRef = useRef<MotionTask | null>(null)

	useEffect(() => {
		const channels = channelsRef.current!
		const jumpTo = (next: T) => {
			targetRef.current = cloneAnimatableTarget(next)
			if (taskRef.current) {
				unscheduleMotionTask(renderer, taskRef.current)
				taskRef.current = null
			}
			channelsRef.current = createChannelMap(next)
			startedAtRef.current = null
			setValue(cloneAnimatableTarget(next))
		}

		if (!enabled) {
			if (!hasSameTarget(channels, target) || taskRef.current !== null) {
				jumpTo(target)
				onCompleteRef.current?.()
			}
			return
		}

		if (hasSameTarget(channels, target)) return

		targetRef.current = cloneAnimatableTarget(target)
		if (!hasSameShape(channels, target)) {
			jumpTo(target)
			onCompleteRef.current?.()
			return
		}

		retargetChannelMap(channels, target)
		startedAtRef.current = null
		if (isChannelMapSettled(channels)) {
			jumpTo(target)
			onCompleteRef.current?.()
			return
		}

		if (taskRef.current === null) {
			const step: MotionTask = (nowMs, deltaTimeMs) => {
				const activeChannels = channelsRef.current!
				if (!enabledRef.current) {
					const settled = cloneAnimatableTarget(targetRef.current)
					channelsRef.current = createChannelMap(settled)
					taskRef.current = null
					setValue(settled)
					onCompleteRef.current?.()
					return false
				}

				if (startedAtRef.current === null) {
					startedAtRef.current = nowMs
				}

				const currentTransition = transitionRef.current
				const moving =
					currentTransition.type === "spring"
						? advanceSpringChannels(activeChannels, deltaTimeMs / 1000, currentTransition)
						: advanceTweenChannels(activeChannels, nowMs - startedAtRef.current, currentTransition)

				if (!moving) {
					const settled = cloneAnimatableTarget(targetRef.current)
					channelsRef.current = createChannelMap(settled)
					taskRef.current = null
					setValue(settled)
					onCompleteRef.current?.()
					return false
				}

				setValue(readChannelMap<T>(activeChannels))
				return true
			}
			taskRef.current = step
			scheduleMotionTask(renderer, step)
		}
	}, [enabled, renderer, target])

	useEffect(() => {
		return () => {
			if (taskRef.current) {
				unscheduleMotionTask(renderer, taskRef.current)
				taskRef.current = null
			}
		}
	}, [renderer])

	return value
}

export interface UseAnimatedColorOptions {
	readonly transition?: Transition
	readonly enabled?: boolean
}

const DEFAULT_COLOR_TRANSITION = tween({ duration: motion.fast.duration })

/**
 * Animates a `#rrggbb` hex color smoothly on the shared animation clock.
 * Falls back to immediate switching for non-hex color tokens (e.g. `"transparent"`).
 */
export const useAnimatedColor = (color: string, options: UseAnimatedColorOptions = {}): string => {
	const parsed = parseHexRgb(color)
	const animated = useAnimatedValue(
		{ rgb: parsed ?? ([0, 0, 0] as const) },
		{
			transition: options.transition ?? DEFAULT_COLOR_TRANSITION,
			enabled: (options.enabled ?? true) && parsed !== null,
		},
	)
	if (!parsed) return color
	const rgb = animated.rgb
	return formatHexRgb([rgb[0] ?? 0, rgb[1] ?? 0, rgb[2] ?? 0])
}
