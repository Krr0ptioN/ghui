import { createContext, useContext, type ReactNode } from "react"
import type React from "react"
import { Divider, fitCell, SeparatorColumn, TextLine } from "@/ui/primitives.js"

export const normalizeJunctionRows = (height: number, rows: readonly number[] = []): readonly number[] => {
	const seen = new Set<number>()
	for (const row of rows) {
		if (!Number.isInteger(row) || row < 0 || row >= height) continue
		seen.add(row)
	}
	return [...seen].sort((left, right) => left - right)
}

export const paneContentWidth = (width: number, inset = 1) => Math.max(1, width - inset * 2)

export const SplitPane = ({
	height,
	leftWidth,
	rightWidth,
	left,
	right,
	junctionRows,
	junctions,
}: {
	height: number
	leftWidth: number
	rightWidth: number
	left: React.ReactNode
	right: React.ReactNode
	junctionRows?: readonly number[]
	junctions?: readonly { readonly row: number; readonly char: string }[]
}) => (
	<box flexGrow={1} flexDirection="row">
		<box width={leftWidth} height={height} flexDirection="column">
			{left}
		</box>
		<SeparatorColumn height={height} junctionRows={normalizeJunctionRows(height, junctionRows)} {...(junctions === undefined ? {} : { junctions })} />
		<box width={rightWidth} height={height} flexDirection="column">
			{right}
		</box>
	</box>
)

type PaneGroupDirection = "horizontal" | "vertical"
interface PaneGroupContextValue {
	direction: PaneGroupDirection
	height: number
	width: number
}

const PaneGroupContext = createContext<PaneGroupContextValue | null>(null)

const usePaneGroup = () => {
	const context = useContext(PaneGroupContext)
	if (!context) throw new Error("PaneGroup parts must be rendered inside PaneGroup")
	return context
}

const PaneGroupRoot = ({ direction = "horizontal", height, width, children }: { direction?: PaneGroupDirection; height: number; width: number; children: ReactNode }) => (
	<PaneGroupContext.Provider value={{ direction, height, width }}>
		<box height={height} width={width} flexDirection={direction === "horizontal" ? "row" : "column"}>
			{children}
		</box>
	</PaneGroupContext.Provider>
)

const PaneGroupPane = ({ size, children }: { size: number; children: ReactNode }) => {
	const { direction, height, width } = usePaneGroup()
	return direction === "horizontal" ? (
		<box width={size} height={height} flexDirection="column">
			{children}
		</box>
	) : (
		<box width={width} height={size} flexDirection="column">
			{children}
		</box>
	)
}

const PaneGroupSeparator = ({ junctionRows = [], junctions }: { junctionRows?: readonly number[]; junctions?: readonly { readonly row: number; readonly char: string }[] }) => {
	const { direction, height, width } = usePaneGroup()
	return direction === "horizontal" ? (
		<SeparatorColumn height={height} junctionRows={normalizeJunctionRows(height, junctionRows)} {...(junctions === undefined ? {} : { junctions })} />
	) : (
		<Divider width={width} />
	)
}

export const PaneGroup = Object.assign(PaneGroupRoot, { Pane: PaneGroupPane, Separator: PaneGroupSeparator })

export const PaneInsetLine = ({ width, inset = 1, children }: { width: number; inset?: number; children: React.ReactNode }) => (
	<TextLine width={width}>
		{inset > 0 ? <span>{fitCell("", inset)}</span> : null}
		{children}
		{inset > 0 ? <span>{fitCell("", inset)}</span> : null}
	</TextLine>
)

export const PaneDivider = ({ width }: { width: number }) => <Divider width={width} />
