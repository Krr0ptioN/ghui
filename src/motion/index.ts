export { activeMotionTaskCount, scheduleMotionTask, unscheduleMotionTask, type MotionTask } from "@/motion/clock.js"
export {
	advanceSpringChannels,
	advanceTweenChannels,
	cloneAnimatableTarget,
	createChannelMap,
	formatHexRgb,
	lerpHexColor,
	parseHexRgb,
	readChannelMap,
	type AnimatableTarget,
	type AnimatableValue,
	type ChannelState,
	type RgbTuple,
} from "@/motion/math.js"
export {
	easings,
	isReducedMotionEnabled,
	motion,
	motionSpring,
	spring,
	tween,
	type EasingFunction,
	type SpringTransition,
	type Transition,
	type TweenTransition,
} from "@/motion/presets.js"
export { useAnimatedColor, useAnimatedValue, type UseAnimatedColorOptions, type UseAnimatedValueOptions } from "@/motion/useAnimatedValue.js"
