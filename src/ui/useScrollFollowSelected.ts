import type { ScrollBoxRenderable } from "@opentui/core"
import { useLayoutEffect, type MutableRefObject } from "react"
import { scrollTopForVisibleLine } from "@/modules/pull-requests/diff/diff.js"

const DEFAULT_STICKY_HEADER = 2

/**
 * Scrolls a scrollbox to keep the selected line visible whenever it changes.
 * Pass `null` for selectedLine to skip (e.g., when the list is empty or no row
 * is highlighted). Uses `useLayoutEffect` + OpenTUI's `scroll.afterLayout` so
 * newly mounted scrollboxes snap before paint without retry timers.
 */
export const useScrollFollowSelected = (
	scrollRef: MutableRefObject<ScrollBoxRenderable | null>,
	selectedLine: number | null,
	stickyHeader: number = DEFAULT_STICKY_HEADER,
): void => {
	useLayoutEffect(() => {
		const scroll = scrollRef.current
		if (!scroll || selectedLine === null) return
		let cancelled = false
		const apply = () => {
			if (cancelled || scroll.isDestroyed) return
			const viewportHeight = scroll.viewport.height
			if (viewportHeight <= 0) return
			const nextTop = scrollTopForVisibleLine(scroll.scrollTop, viewportHeight, selectedLine, stickyHeader)
			if (nextTop !== scroll.scrollTop) scroll.scrollTo({ x: 0, y: nextTop })
		}
		if (scroll.viewport.height > 0) apply()
		else scroll.afterLayout(apply)
		return () => {
			cancelled = true
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedLine])
}
