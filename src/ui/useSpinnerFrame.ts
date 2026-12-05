import { useEffect, useLayoutEffect, useState } from "react"
import { useRenderer } from "@opentui/react"
import { SPINNER_INTERVAL_MS } from "@/ui/spinner.js"

export interface UseSpinnerFrameInput {
	readonly active: boolean
	readonly reset: boolean
}

export const useSpinnerFrame = ({ active, reset }: UseSpinnerFrameInput): number => {
	const renderer = useRenderer()
	const [frame, setFrame] = useState(0)

	useLayoutEffect(() => {
		if (active) renderer.requestRender()
	}, [active, frame, renderer])

	useEffect(() => {
		if (!active) return
		const interval = globalThis.setInterval(() => {
			setFrame((current) => current + 1)
		}, SPINNER_INTERVAL_MS)
		return () => globalThis.clearInterval(interval)
	}, [active, renderer])

	useEffect(() => {
		if (reset) setFrame(0)
	}, [reset])

	return frame
}
