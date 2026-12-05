import type { ReactNode } from "react"
import { useAtomValue } from "@effect/atom-react"
import { colors, mixHex } from "./colors.js"
import { Tabs, type TabsStyle, type TabsTriggerState, type TabsVariant } from "./tabs/Tabs.js"
import {
	visibleWorkspacePagesAtom,
	visibleWorkspacePagePathAtom,
	workspacePageBreadcrumbsAtom,
	workspacePageChildrenAtom,
	workspacePageTabMetadata,
	workspacePages,
} from "../workspace/pageRegistry.js"
import type { WorkspacePageId, WorkspacePagePath } from "../workspace/pageRegistry.js"
import type { WorkspaceSurface } from "../workspaceSurfaces.js"
import { useWorkspaceLayout } from "../workspace/WorkspaceLayoutContext.js"

export type WorkspaceSurfaceCounts = Partial<Record<WorkspaceSurface, number | string>>
export type WorkspaceTabRender = (surface: WorkspaceSurface, state: TabsTriggerState) => ReactNode
export type WorkspaceTabWidth = (surface: WorkspaceSurface, defaultWidth: number) => number
const activeCountColor = () => mixHex(colors.separator, colors.primary, 0.45)
const selectWorkspaceTabWidth = (state: { readonly layout: { readonly contentWidth: number } }) => Math.max(24, state.layout.contentWidth - 1)
const selectWorkspaceTabCounts = (state: { readonly derivations: { readonly workspaceTabCounts: WorkspaceSurfaceCounts } }) => state.derivations.workspaceTabCounts

const tabText = (surface: WorkspaceSurface, label: string, counts: WorkspaceSurfaceCounts) => {
	const count = counts[surface]
	return count === undefined ? ` ${label} ` : ` ${label} ${count} `
}

const defaultTabWidth = (surface: WorkspaceSurface, label: string, counts: WorkspaceSurfaceCounts) => tabText(surface, label, counts).length

export const workspaceTabSeparatorColumns = (
	counts: WorkspaceSurfaceCounts,
	surfaces: readonly WorkspaceSurface[] = workspacePages.map(({ id }) => id),
	getTabWidth: WorkspaceTabWidth = (_surface, width) => width,
	pageMetadata: readonly { readonly id: WorkspacePageId; readonly title: string }[] = workspacePages,
) => {
	const columns: number[] = []
	let column = 0
	for (const surface of surfaces) {
		const title = pageMetadata.find((page) => page.id === surface)?.title ?? surface
		column += Math.max(1, getTabWidth(surface, defaultTabWidth(surface, title, counts)))
		columns.push(column)
		column += 1
	}
	return columns
}

const WorkspaceTabContent = ({ title, count, state }: { title: string; count: number | string | undefined; state: TabsTriggerState }) => (
	<text wrapMode="none" truncate>
		<span> </span>
		<span
			fg={state.disabled ? (state.style.disabledColor?.() ?? colors.separator) : state.selected ? state.style.activeColor() : state.style.inactiveColor()}
			attributes={state.selected && !state.disabled ? (state.style.activeAttributes ?? 0) : 0}
			{...(state.hovered && !state.disabled && state.style.hoverBackground ? { bg: state.style.hoverBackground() } : {})}
		>
			{title}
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
	activePath,
	showTopLevelTabs = true,
	onSelect,
	onSelectPage,
	variant = "workspace",
	styles,
	separator = "│",
	spacer = true,
	renderTab,
	getTabWidth,
}: {
	activeSurface: WorkspacePageId
	onSelect: (surface: WorkspaceSurface) => void
	activePath?: WorkspacePagePath
	showTopLevelTabs?: boolean
	onSelectPage?: (page: WorkspacePageId) => void
	variant?: TabsVariant
	styles?: Readonly<Record<string, Partial<TabsStyle> | undefined>>
	separator?: string
	spacer?: boolean
	renderTab?: WorkspaceTabRender
	getTabWidth?: WorkspaceTabWidth
}) => {
	const width = useWorkspaceLayout(selectWorkspaceTabWidth)
	const counts = useWorkspaceLayout(selectWorkspaceTabCounts)
	const registeredPages = useAtomValue(visibleWorkspacePagesAtom)
	const path = useAtomValue(visibleWorkspacePagePathAtom)
	const breadcrumbs = useAtomValue(workspacePageBreadcrumbsAtom)
	const pages = workspacePageTabMetadata(registeredPages, counts)
	const selectedPath = activePath ?? path
	const parentId = selectedPath.length > 1 ? selectedPath[selectedPath.length - 2]! : (selectedPath[0] ?? activeSurface)
	const selectedPageId = selectedPath.at(-1) ?? activeSurface
	const children = useAtomValue(workspacePageChildrenAtom(parentId))
	const getWidth = (surface: WorkspaceSurface, title: string) =>
		Math.max(1, getTabWidth?.(surface, defaultTabWidth(surface, title, counts)) ?? defaultTabWidth(surface, title, counts))
	const textWidth = pages.reduce((sum, page) => sum + getWidth(page.id as WorkspaceSurface, page.title), 0) + pages.length
	const fillerWidth = Math.max(0, width - textWidth)

	return (
		<box flexDirection="column">
			{showTopLevelTabs ? (
				<Tabs.Root value={activeSurface} onValueChange={(surface) => onSelect(surface as WorkspaceSurface)} variant={variant} {...(styles ? { styles } : {})}>
					<Tabs.List width={width}>
						{pages.flatMap((page) => [
							<Tabs.Trigger
								key={page.id}
								value={page.id}
								width={getWidth(page.id as WorkspaceSurface, page.title)}
								render={(state) => (renderTab ? renderTab(page.id as WorkspaceSurface, state) : <WorkspaceTabContent title={page.title} count={page.count} state={state} />)}
							/>,
							<Tabs.Separator key={`${page.id}-separator`} width={1}>
								{separator}
							</Tabs.Separator>,
						])}
						{spacer && fillerWidth > 0 ? <Tabs.Spacer width={fillerWidth} /> : null}
					</Tabs.List>
				</Tabs.Root>
			) : null}
			{children.length > 0 ? (
				<box height={1} flexDirection="row" paddingLeft={1}>
					<box
						onMouseDown={() => {
							if (selectedPath.length > 1) onSelect(selectedPath[0] as WorkspaceSurface)
						}}
					>
						<text fg={colors.muted}>{breadcrumbs.map((page) => (page.id === "pullRequests" && !showTopLevelTabs ? "PR" : page.title)).join(" / ")}</text>
					</box>
					{children.map((page) => (
						<box key={page.id} height={1} onMouseDown={() => onSelectPage?.(page.id)}>
							<text fg={page.id === selectedPageId ? colors.primary : colors.muted}>{` ${page.title} `}</text>
						</box>
					))}
				</box>
			) : null}
		</box>
	)
}
