import type { CliRenderer } from "@opentui/core"

/**
 * Renderer-scoped shared animation clock built on OpenTUI's native
 * `renderer.onAnimationTick`. Keeps a single 60 fps subscription per renderer
 * while any task is active, and stops immediately when the last task finishes.
 *
 * Adapted from OpenCode (MIT, anomalyco/opencode,
 * packages/tui/src/ui/animation.ts @ a4e337e482170aff26491dc779c9e4287fb624f3).
 */

export type MotionTask = (nowMs: number, deltaTimeMs: number) => boolean

interface RendererClockEntry {
	readonly tasks: Set<MotionTask>
	readonly stop: () => void
}

const MOTION_CLOCK_FPS = 60

const rendererClocks = new WeakMap<CliRenderer, RendererClockEntry>()

export const scheduleMotionTask = (renderer: CliRenderer, task: MotionTask): void => {
	const existing = rendererClocks.get(renderer)
	if (existing) {
		existing.tasks.add(task)
		return
	}

	const tasks = new Set<MotionTask>([task])
	const stop = renderer.onAnimationTick(MOTION_CLOCK_FPS, (deltaTime, _ticks, time) => {
		for (const activeTask of Array.from(tasks)) {
			if (!tasks.has(activeTask)) continue
			if (!activeTask(time, deltaTime)) {
				unscheduleMotionTask(renderer, activeTask)
			}
		}
	})
	rendererClocks.set(renderer, { tasks, stop })
}

export const unscheduleMotionTask = (renderer: CliRenderer, task: MotionTask): void => {
	const entry = rendererClocks.get(renderer)
	if (!entry) return
	if (!entry.tasks.delete(task)) return
	if (entry.tasks.size > 0) return
	entry.stop()
	rendererClocks.delete(renderer)
}

export const activeMotionTaskCount = (renderer: CliRenderer): number => rendererClocks.get(renderer)?.tasks.size ?? 0
