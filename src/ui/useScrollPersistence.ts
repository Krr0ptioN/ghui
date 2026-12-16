import type { ScrollBoxRenderable } from "@opentui/core"
import { useEffect, useLayoutEffect, type MutableRefObject } from "react"

/**
 * Persists a scrollbox's scrollTop across mount/unmount cycles by listening
 * to OpenTUI's native `verticalScrollBar` `"change"` event while active and
 * restoring via `afterLayout` on mount.
 *
 * Use one call per (scrollRef, persistedRef, active) tuple.
 */
export const useScrollPersistence = (scrollRef: MutableRefObject<ScrollBoxRenderable | null>, persisted: MutableRefObject<number>, active: boolean): void => {
	useLayoutEffect(() => {
		if (!active) return
		const scroll = scrollRef.current
		if (!scroll) return
		let cancelled = false
		const apply = () => {
			if (cancelled || scroll.isDestroyed) return
			const target = persisted.current
			if (target > 0 && target !== scroll.scrollTop) scroll.scrollTo({ x: 0, y: target })
		}
		if (scroll.viewport.height > 0) apply()
		else scroll.afterLayout(apply)
		return () => {
			cancelled = true
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [active])

	useEffect(() => {
		if (!active) return
		const scroll = scrollRef.current
		if (!scroll) return
		const record = () => {
			if (scroll.isDestroyed) return
			persisted.current = scroll.scrollTop
		}
		scroll.verticalScrollBar.on("change", record)
		return () => {
			scroll.verticalScrollBar.off("change", record)
			record()
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [active])
}
