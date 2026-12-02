import type { ReactNode } from "react"
import { colors, mixHex } from "./colors.js"
import { Tabs, type TabsStyle, type TabsTriggerState, type TabsVariant } from "./tabs/Tabs.js"
import { workspaceSurfaceLabels, workspaceSurfaces, type WorkspaceSurface } from "../workspaceSurfaces.js"

export type WorkspaceSurfaceCounts = Partial<Record<WorkspaceSurface, number | string>>
export type WorkspaceTabRender = (surface: WorkspaceSurface, state: TabsTriggerState) => ReactNode
export type WorkspaceTabWidth = (surface: WorkspaceSurface, defaultWidth: number) => number
const activeCountColor = () => mixHex(colors.separator, colors.primary, 0.45)

const tabText = (surface: WorkspaceSurface, counts: WorkspaceSurfaceCounts) => {
	const label = workspaceSurfaceLabels[surface]
	const count = counts[surface]
	return count === undefined ? ` ${label} ` : ` ${label} ${count} `
}

const defaultTabWidth = (surface: WorkspaceSurface, counts: WorkspaceSurfaceCounts) => tabText(surface, counts).length

export const workspaceTabSeparatorColumns = (
	counts: WorkspaceSurfaceCounts,
	surfaces: readonly WorkspaceSurface[] = workspaceSurfaces,
	getTabWidth: WorkspaceTabWidth = (_surface, width) => width,
) => {
	const columns: number[] = []
	let column = 0
	for (const surface of surfaces) {
		column += Math.max(1, getTabWidth(surface, defaultTabWidth(surface, counts)))
		columns.push(column)
		column += 1
	}
	return columns
}

const WorkspaceTabContent = ({ surface, count, state }: { surface: WorkspaceSurface; count: number | string | undefined; state: TabsTriggerState }) => (
	<text wrapMode="none" truncate>
		<span> </span>
		<span
			fg={state.disabled ? (state.style.disabledColor?.() ?? colors.separator) : state.selected ? state.style.activeColor() : state.style.inactiveColor()}
			attributes={state.selected && !state.disabled ? (state.style.activeAttributes ?? 0) : 0}
			{...(state.hovered && !state.disabled && state.style.hoverBackground ? { bg: state.style.hoverBackground() } : {})}
		>
			{workspaceSurfaceLabels[surface]}
		</span>
		{count === undefined ? null : (
			<>
				<span {...(state.hovered && !state.disabled && state.style.hoverBackground ? { bg: state.style.hoverBackground() } : {})}> </span>
				<span
					fg={state.disabled ? (state.style.disabledColor?.() ?? colors.separator) : state.selected ? (state.style.activeCountColor?.() ?? activeCountColor()) : colors.separator}
					{...(state.hovered && !state.disabled && state.style.hoverBackground ? { bg: state.style.hoverBackground() } : {})}
				>
					{count}
				</span>
			</>
		)}
		<span> </span>
	</text>
)

export const WorkspaceTabs = ({
	activeSurface,
	width,
	surfaces = workspaceSurfaces,
	counts = {},
	onSelect,
	variant = "workspace",
	styles,
	separator = "│",
	spacer = true,
	renderTab,
	getTabWidth,
}: {
	activeSurface: WorkspaceSurface
	width: number
	surfaces?: readonly WorkspaceSurface[]
	counts?: WorkspaceSurfaceCounts
	onSelect: (surface: WorkspaceSurface) => void
	variant?: TabsVariant
	styles?: Readonly<Record<string, Partial<TabsStyle> | undefined>>
	separator?: string
	spacer?: boolean
	renderTab?: WorkspaceTabRender
	getTabWidth?: WorkspaceTabWidth
}) => {
	const getWidth = (surface: WorkspaceSurface) => Math.max(1, getTabWidth?.(surface, defaultTabWidth(surface, counts)) ?? defaultTabWidth(surface, counts))
	const textWidth = surfaces.reduce((sum, surface) => sum + getWidth(surface), 0) + surfaces.length
	const fillerWidth = Math.max(0, width - textWidth)

	return (
		<Tabs.Root value={activeSurface} onValueChange={(surface) => onSelect(surface as WorkspaceSurface)} variant={variant} {...(styles ? { styles } : {})}>
			<Tabs.List width={width}>
				{surfaces.flatMap((surface) => [
					<Tabs.Trigger
						key={surface}
						value={surface}
						width={getWidth(surface)}
						render={(state) => (renderTab ? renderTab(surface, state) : <WorkspaceTabContent surface={surface} count={counts[surface]} state={state} />)}
					/>,
					<Tabs.Separator key={`${surface}-separator`} width={1}>
						{separator}
					</Tabs.Separator>,
				])}
				{spacer && fillerWidth > 0 ? <Tabs.Spacer width={fillerWidth} /> : null}
			</Tabs.List>
		</Tabs.Root>
	)
}
