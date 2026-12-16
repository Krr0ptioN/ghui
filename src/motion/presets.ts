export type EasingFunction = (progress: number) => number

export const easings = {
	linear: (progress: number) => progress,
	smoothstep: (progress: number) => progress * progress * (3 - 2 * progress),
	outQuad: (progress: number) => 1 - (1 - progress) * (1 - progress),
	outCubic: (progress: number) => 1 - (1 - progress) ** 3,
	inOutCubic: (progress: number) => (progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2),
} as const satisfies Record<string, EasingFunction>

export type SpringTransition = {
	readonly type: "spring"
	readonly visualDuration: number
	readonly restDelta: number
	readonly restSpeed: number
}

export type TweenTransition = {
	readonly type: "tween"
	readonly duration: number
	readonly ease: EasingFunction
}

export type Transition = SpringTransition | TweenTransition

export const motion = {
	instant: { duration: 0 },
	fast: { duration: 80 },
	normal: { duration: 150 },
	slow: { duration: 250 },
} as const

export const spring = (options: { readonly visualDuration: number; readonly restDelta?: number; readonly restSpeed?: number }): SpringTransition => ({
	type: "spring",
	visualDuration: options.visualDuration,
	restDelta: options.restDelta ?? 0.002,
	restSpeed: options.restSpeed ?? 0.002,
})

export const tween = (options: { readonly duration: number; readonly ease?: EasingFunction }): TweenTransition => ({
	type: "tween",
	duration: options.duration,
	ease: options.ease ?? easings.smoothstep,
})

export const motionSpring = {
	snappy: spring({ visualDuration: 0.14 }),
	gentle: spring({ visualDuration: 0.24 }),
} as const

export const isReducedMotionEnabled = (): boolean => process.env.GHUI_REDUCED_MOTION === "1" || process.env.REDUCED_MOTION === "1"
