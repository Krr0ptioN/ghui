import type { SpringTransition, TweenTransition } from "@/motion/presets.js"

/**
 * Pure animation math for scalar, vector, and RGB color interpolation.
 * Spring and tween stepping adapted from OpenCode (MIT, anomalyco/opencode,
 * packages/tui/src/ui/animation.ts @ a4e337e482170aff26491dc779c9e4287fb624f3).
 */

export type AnimatableValue = number | readonly number[]
export type AnimatableTarget = Record<string, AnimatableValue>

export interface ChannelState {
	readonly scalar: boolean
	readonly value: number[]
	readonly target: number[]
	readonly velocity: number[]
	from: number[]
}

export const toNumberArray = (value: AnimatableValue): number[] => (typeof value === "number" ? [value] : [...value])

export const cloneAnimatableTarget = <T extends AnimatableTarget>(target: T): T =>
	Object.fromEntries(Object.entries(target).map(([key, value]) => [key, typeof value === "number" ? value : [...value]])) as T

export const createChannelMap = <T extends AnimatableTarget>(initial: T): Map<string, ChannelState> => {
	const channels = new Map<string, ChannelState>()
	for (const [key, nextValue] of Object.entries(initial)) {
		const values = toNumberArray(nextValue)
		channels.set(key, {
			scalar: typeof nextValue === "number",
			value: values,
			target: [...values],
			velocity: values.map(() => 0),
			from: [...values],
		})
	}
	return channels
}

export const readChannelMap = <T extends AnimatableTarget>(channels: ReadonlyMap<string, ChannelState>): T =>
	Object.fromEntries(Array.from(channels.entries(), ([key, channel]) => [key, channel.scalar ? channel.value[0]! : [...channel.value]])) as T

export const hasSameShape = <T extends AnimatableTarget>(channels: ReadonlyMap<string, ChannelState>, next: T): boolean => {
	const entries = Object.entries(next)
	if (entries.length !== channels.size) return false
	return entries.every(([key, nextValue]) => {
		const current = channels.get(key)
		if (!current || current.scalar !== (typeof nextValue === "number")) return false
		return current.value.length === toNumberArray(nextValue).length
	})
}

export const hasSameTarget = <T extends AnimatableTarget>(channels: ReadonlyMap<string, ChannelState>, next: T): boolean => {
	if (!hasSameShape(channels, next)) return false
	return Object.entries(next).every(([key, value]) => toNumberArray(value).every((part, index) => part === channels.get(key)!.target[index]))
}

export const isChannelMapSettled = (channels: ReadonlyMap<string, ChannelState>): boolean =>
	Array.from(channels.values()).every((channel) => channel.value.every((value, index) => value === channel.target[index]) && channel.velocity.every((velocity) => velocity === 0))

export const retargetChannelMap = <T extends AnimatableTarget>(channels: ReadonlyMap<string, ChannelState>, next: T): void => {
	for (const [key, channel] of channels) {
		channel.from = [...channel.value]
		const nextValues = toNumberArray(next[key]!)
		for (let index = 0; index < nextValues.length; index++) {
			channel.target[index] = nextValues[index]!
		}
	}
}

export const advanceSpringChannels = (channels: ReadonlyMap<string, ChannelState>, deltaSeconds: number, transition: SpringTransition): boolean => {
	const clampedDelta = Math.min(0.05, Math.max(0, deltaSeconds))
	const frequency = (2 * Math.PI) / (Math.max(0.001, transition.visualDuration) * 1.2)
	const decay = Math.exp(-frequency * clampedDelta)
	let moving = false

	for (const channel of channels.values()) {
		for (let index = 0; index < channel.value.length; index++) {
			const target = channel.target[index]!
			const velocity = channel.velocity[index]!
			const offset = channel.value[index]! - target
			const nextVelocity = velocity + frequency * offset
			const nextValue = target + (offset + nextVelocity * clampedDelta) * decay
			const decayedVelocity = (velocity - frequency * nextVelocity * clampedDelta) * decay
			channel.value[index] = nextValue
			channel.velocity[index] = decayedVelocity
			if (Math.abs(nextValue - target) > transition.restDelta || Math.abs(decayedVelocity) > transition.restSpeed) {
				moving = true
			}
		}
	}

	return moving
}

export const advanceTweenChannels = (channels: ReadonlyMap<string, ChannelState>, elapsedMs: number, transition: TweenTransition): boolean => {
	if (transition.duration <= 0) {
		for (const channel of channels.values()) {
			for (let index = 0; index < channel.value.length; index++) {
				channel.value[index] = channel.target[index]!
				channel.velocity[index] = 0
			}
		}
		return false
	}

	const progress = Math.min(1, Math.max(0, elapsedMs / transition.duration))
	const eased = transition.ease(progress)
	for (const channel of channels.values()) {
		for (let index = 0; index < channel.value.length; index++) {
			const from = channel.from[index]!
			channel.value[index] = from + (channel.target[index]! - from) * eased
			channel.velocity[index] = 0
		}
	}

	return progress < 1
}

export type RgbTuple = readonly [number, number, number]

export const parseHexRgb = (hex: string): RgbTuple | null => {
	const cleaned = hex.startsWith("#") ? hex.slice(1) : hex
	if (cleaned.length !== 6) return null
	const r = Number.parseInt(cleaned.slice(0, 2), 16)
	const g = Number.parseInt(cleaned.slice(2, 4), 16)
	const b = Number.parseInt(cleaned.slice(4, 6), 16)
	if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null
	return [r, g, b]
}

const clampByte = (value: number): number => Math.max(0, Math.min(255, Math.round(value)))

export const formatHexRgb = (rgb: RgbTuple): string =>
	`#${clampByte(rgb[0]).toString(16).padStart(2, "0")}${clampByte(rgb[1]).toString(16).padStart(2, "0")}${clampByte(rgb[2]).toString(16).padStart(2, "0")}`

export const lerpHexColor = (fromHex: string, toHex: string, progress: number): string => {
	const from = parseHexRgb(fromHex)
	const to = parseHexRgb(toHex)
	if (!from || !to) return progress >= 0.5 ? toHex : fromHex
	const clamped = Math.max(0, Math.min(1, progress))
	return formatHexRgb([from[0] + (to[0] - from[0]) * clamped, from[1] + (to[1] - from[1]) * clamped, from[2] + (to[2] - from[2]) * clamped])
}
