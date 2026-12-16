import type { ColorInput } from "@opentui/core"
import { colors } from "@/libs/theme/index.js"
import { SPINNER_FRAMES, SPINNER_INTERVAL_MS } from "@/ui/spinner.js"
import { type SpinnerColorGenerator } from "@/ui/spinner/SpinnerRenderable.js"
import "@/ui/spinner/SpinnerRenderable.js"

export interface SpinnerProps {
	readonly frames?: readonly string[]
	readonly interval?: number
	readonly autoplay?: boolean
	readonly color?: ColorInput | SpinnerColorGenerator
	readonly backgroundColor?: ColorInput
}

/**
 * Zero-rerender terminal spinner backed by `SpinnerRenderable`.
 * Animates directly on OpenTUI's shared animation clock without triggering React commits.
 */
export const Spinner = ({ frames = SPINNER_FRAMES, interval = SPINNER_INTERVAL_MS, autoplay = true, color = colors.muted, backgroundColor }: SpinnerProps) => (
	<spinner frames={frames} interval={interval} autoplay={autoplay} color={color} {...(backgroundColor === undefined ? {} : { backgroundColor })} />
)
