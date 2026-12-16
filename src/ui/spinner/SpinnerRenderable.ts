import { parseColor, Renderable, RGBA, type ColorInput, type OptimizedBuffer, type RenderableOptions, type RenderContext } from "@opentui/core"
import { extend } from "@opentui/react"
import { isReducedMotionEnabled } from "@/motion/presets.js"
import { SPINNER_FRAMES, SPINNER_INTERVAL_MS } from "@/ui/spinner.js"

/**
 * Native OpenTUI custom renderable for animated terminal spinners.
 * Driven by OpenTUI's shared animation clock (`animationFps` / `onAnimationTick`)
 * so spinning never triggers React re-renders, pauses automatically when hidden
 * or culled, and does not block `renderer.idle()`.
 *
 * Adapted from OpenCode (MIT, anomalyco/opencode,
 * packages/tui/src/component/spinner-renderable.ts @ a4e337e482170aff26491dc779c9e4287fb624f3).
 */

export type SpinnerColorGenerator = (frameIndex: number, charIndex: number, totalFrames: number, totalChars: number) => ColorInput

export type SpinnerRenderableOptions = RenderableOptions<SpinnerRenderable> & {
	frames?: readonly string[]
	interval?: number
	autoplay?: boolean
	color?: ColorInput | SpinnerColorGenerator
	backgroundColor?: ColorInput
}

interface MeasuredGlyph {
	readonly char: string
	readonly width: number
}

const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" })

const toSpinnerColor = (value: ColorInput | SpinnerColorGenerator): RGBA | SpinnerColorGenerator => (typeof value === "function" ? value : parseColor(value))

export class SpinnerRenderable extends Renderable {
	private frameTexts: readonly string[] = []
	private glyphs: MeasuredGlyph[][] = []
	private frameWidth = 0
	private _interval: number
	private _autoplay: boolean
	private _color: RGBA | SpinnerColorGenerator
	private _backgroundColor: RGBA
	private index = 0

	constructor(ctx: RenderContext, options: SpinnerRenderableOptions = {}) {
		super(ctx, options)
		this._interval = options.interval ?? SPINNER_INTERVAL_MS
		this._autoplay = options.autoplay ?? true
		this._color = toSpinnerColor(options.color ?? RGBA.defaultForeground())
		this._backgroundColor = parseColor(options.backgroundColor ?? "transparent")
		this.setMeasureProvider(() => ({ width: this.frameWidth, height: 1 }))
		this.frames = options.frames ?? SPINNER_FRAMES
	}

	set frames(value: readonly string[] | undefined) {
		const next = value ?? SPINNER_FRAMES
		if (next.length === this.frameTexts.length && next.every((frame, index) => frame === this.frameTexts[index])) {
			return
		}
		this.frameTexts = next
		this.glyphs = next.map((frame) =>
			Array.from(graphemeSegmenter.segment(frame), (part) => ({
				char: part.segment,
				width: Bun.stringWidth(part.segment),
			})),
		)
		this.index = 0
		const nextWidth = Math.max(0, ...this.glyphs.map((row) => row.reduce((sum, glyph) => sum + glyph.width, 0)))
		if (nextWidth !== this.frameWidth) {
			this.frameWidth = nextWidth
			this.invalidateIntrinsicSize()
		}
		this.syncAnimationRate()
	}

	set interval(value: number | undefined) {
		const next = value ?? SPINNER_INTERVAL_MS
		if (next === this._interval) return
		this._interval = next
		this.syncAnimationRate()
	}

	set autoplay(value: boolean | undefined) {
		const next = value ?? true
		if (next === this._autoplay) return
		this._autoplay = next
		this.syncAnimationRate()
	}

	set color(value: ColorInput | SpinnerColorGenerator | undefined) {
		this._color = toSpinnerColor(value ?? RGBA.defaultForeground())
		this.requestRender()
	}

	set backgroundColor(value: ColorInput | undefined) {
		this._backgroundColor = parseColor(value ?? "transparent")
		this.requestRender()
	}

	private syncAnimationRate() {
		const shouldAnimate = this._autoplay && !isReducedMotionEnabled() && this.glyphs.length > 1 && this._interval > 0
		this.animationFps = shouldAnimate ? 1000 / this._interval : undefined
		this.requestRender()
	}

	protected override onAnimationTick(_deltaTime: number, ticks: number) {
		if (this.glyphs.length <= 1) return
		this.index = (this.index + ticks) % this.glyphs.length
		this.requestRender()
	}

	protected override renderSelf(buffer: OptimizedBuffer) {
		const row = this.glyphs[this.index]
		if (!row) return
		let x = this.screenX
		for (let charIndex = 0; charIndex < row.length; charIndex++) {
			const glyph = row[charIndex]!
			const fg = typeof this._color === "function" ? parseColor(this._color(this.index, charIndex, this.glyphs.length, row.length)) : this._color
			buffer.drawText(glyph.char, x, this.screenY, fg, this._backgroundColor)
			x += glyph.width
		}
	}
}

declare module "@opentui/react" {
	interface OpenTUIComponents {
		spinner: typeof SpinnerRenderable
	}
}

extend({ spinner: SpinnerRenderable })
