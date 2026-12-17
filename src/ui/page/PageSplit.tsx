import type { ScrollBoxRenderable } from "@opentui/core"
import type { MutableRefObject, ReactNode } from "react"
import { SplitPane } from "@/ui/paneLayout.js"
import { Divider } from "@/ui/primitives/layout.js"

export type PageSplitOrientation = "horizontal" | "vertical"

export interface PagePaneProps {
	readonly height: number
	readonly width?: number
	readonly scrollable?: boolean
	readonly scrollRef?: MutableRefObject<ScrollBoxRenderable | null>
	readonly showScrollbar?: boolean
	readonly paddingLeft?: number
	readonly paddingRight?: number
	readonly children: ReactNode
}

/**
 * Scroll-aware pane primitive. Renders a `<scrollbox>` when `scrollable` is true
 * and a plain `<box>` otherwise, eliminating duplicated wide/narrow scroll branching.
 */
export const PagePane = ({ height, width, scrollable = false, scrollRef, showScrollbar = false, paddingLeft = 0, paddingRight = 0, children }: PagePaneProps) => {
	const inner = (
		<box {...(scrollable ? {} : { height })} {...(width === undefined ? {} : { width })} flexDirection="column" paddingLeft={paddingLeft} paddingRight={paddingRight}>
			{children}
		</box>
	)

	if (!scrollable) return inner

	return (
		<scrollbox {...(scrollRef ? { ref: scrollRef } : {})} focusable={false} height={height} flexGrow={0} verticalScrollbarOptions={{ visible: showScrollbar }}>
			{inner}
		</scrollbox>
	)
}

export interface PageSplitProps {
	readonly orientation: PageSplitOrientation
	readonly width: number
	readonly height: number
	readonly primaryWidth: number
	readonly secondaryWidth: number
	readonly junctionRows?: readonly number[]
	readonly junctions?: readonly { readonly row: number; readonly char: string }[]
	readonly primary: ReactNode
	readonly secondary: ReactNode
}

/**
 * Responsive split container: renders a horizontal `SplitPane` with junction-aware
 * `SeparatorColumn` when `orientation === "horizontal"`, or stacked panes separated
 * by a horizontal `Divider` when `orientation === "vertical"`.
 */
export const PageSplit = ({ orientation, width, height, primaryWidth, secondaryWidth, junctionRows, junctions, primary, secondary }: PageSplitProps) => {
	if (orientation === "horizontal") {
		return (
			<SplitPane
				height={height}
				leftWidth={primaryWidth}
				rightWidth={secondaryWidth}
				{...(junctionRows === undefined ? {} : { junctionRows })}
				{...(junctions === undefined ? {} : { junctions })}
				left={primary}
				right={secondary}
			/>
		)
	}

	return (
		<box height={height} flexDirection="column">
			{primary}
			<Divider width={width} />
			{secondary}
		</box>
	)
}
