import { describe, expect, test } from "bun:test"
import type { ScrollBoxRenderable } from "@opentui/core"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act, useRef } from "react"
import { useScrollFollowSelected } from "@/ui/useScrollFollowSelected.js"
import { useScrollPersistence } from "@/ui/useScrollPersistence.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("event-driven scroll hooks", () => {
	test("useScrollPersistence records scrollTop on change and restores on remount", async () => {
		const setup = await createTestRenderer({ width: 24, height: 6 })
		const root = createRoot(setup.renderer)
		const persisted = { current: 0 }
		let scrollBox: ScrollBoxRenderable | null = null

		const List = ({ active }: { readonly active: boolean }) => {
			const scrollRef = useRef<ScrollBoxRenderable | null>(null)
			useScrollPersistence(scrollRef, persisted, active)
			if (!active) return null
			return (
				<scrollbox
					ref={(node) => {
						scrollRef.current = node
						scrollBox = node
					}}
					height={4}
					width={24}
				>
					{Array.from({ length: 20 }, (_, index) => (
						<text key={index}>{`Row ${index}`}</text>
					))}
				</scrollbox>
			)
		}

		try {
			act(() => root.render(<List active={true} />))
			await act(async () => setup.renderOnce())

			expect(scrollBox).not.toBeNull()
			act(() => {
				scrollBox!.scrollTo({ x: 0, y: 8 })
			})
			await act(async () => setup.renderOnce())
			expect(persisted.current).toBe(8)

			act(() => root.render(<List active={false} />))
			await act(async () => setup.renderOnce())

			act(() => root.render(<List active={true} />))
			await act(async () => setup.renderOnce())
			await act(async () => setup.renderOnce())

			expect(scrollBox!.scrollTop).toBe(8)
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})

	test("useScrollFollowSelected reveals selected line without timers", async () => {
		const setup = await createTestRenderer({ width: 24, height: 6 })
		const root = createRoot(setup.renderer)
		let scrollBox: ScrollBoxRenderable | null = null

		const List = ({ selectedLine }: { readonly selectedLine: number }) => {
			const scrollRef = useRef<ScrollBoxRenderable | null>(null)
			useScrollFollowSelected(scrollRef, selectedLine, 0)
			return (
				<scrollbox
					ref={(node) => {
						scrollRef.current = node
						scrollBox = node
					}}
					height={4}
					width={24}
				>
					{Array.from({ length: 20 }, (_, index) => (
						<text key={index}>{`Item ${index}`}</text>
					))}
				</scrollbox>
			)
		}

		try {
			act(() => root.render(<List selectedLine={12} />))
			await act(async () => setup.renderOnce())
			await act(async () => setup.renderOnce())

			expect(scrollBox!.scrollTop).toBeGreaterThan(0)
			expect(setup.captureCharFrame()).toContain("Item 12")
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})
})
