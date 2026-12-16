import { useAnimationTick } from "@opentui/react"
import { useEffect, useState } from "react"
import { isReducedMotionEnabled } from "@/motion/presets.js"
import { SPINNER_FRAMES_PER_SECOND } from "@/ui/spinner.js"

export interface UseSpinnerFrameInput {
	readonly active: boolean
	readonly reset: boolean
}

export const useSpinnerFrame = ({ active, reset }: UseSpinnerFrameInput): number => {
	const [frame, setFrame] = useState(0)
	const rate = active && !isReducedMotionEnabled() ? SPINNER_FRAMES_PER_SECOND : undefined

	useAnimationTick(rate, (_deltaTime, ticks) => {
		setFrame((current) => current + ticks)
	})

	useEffect(() => {
		if (reset) setFrame(0)
	}, [reset])

	return frame
}
