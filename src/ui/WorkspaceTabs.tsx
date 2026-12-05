import type { ReactNode } from "react"
import { useAtomValue } from "@effect/atom-react"
import { colors, mixHex } from "./colors.js"
import { Tabs, type TabsStyle, type TabsTriggerState, type TabsVariant } from "./tabs/Tabs.js"
import { visibleWorkspacePagesAtom, visibleWorkspacePagePathAtom, workspacePageChildrenAtom, workspacePageTabMetadata } from "../workspace/pageRegistry.js"
import type { WorkspacePageId } from "../workspace/pageRegistry.js"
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

const WorkspaceTabContent = ({
	title,
	count,
	shortcut,
	state,
	width,
}: {
	title: string
	count?: number | string | undefined
	shortcut?: string
	state: TabsTriggerState
	width: number
}) => {
	const isSelected = state.selected
	const foreground = state.disabled ? (state.style.disabledColor?.() ?? colors.separator) : isSelected ? state.style.activeColor() : state.style.inactiveColor()
	return (
		<box height={2} flexDirection="column">
			<text height={1} wrapMode="none" truncate>
				<span> </span>
				{shortcut ? <span fg={colors.muted}>{`${shortcut} `}</span> : null}
				<span fg={foreground} attributes={isSelected && !state.disabled ? (state.style.activeAttributes ?? 0) : 0}>
					{title}
				</span>
				{count === undefined ? null : (
					<>
						<span> </span>
						<span fg={isSelected ? (state.style.activeCountColor?.() ?? activeCountColor()) : colors.separator}>{count}</span>
					</>
				)}
				<span> </span>
			</text>
			<text height={1} fg={isSelected ? state.style.activeColor() : colors.background}>
				{isSelected ? "━".repeat(Math.max(1, width)) : " ".repeat(Math.max(1, width))}
			</text>
		</box>
	)
}

export const WorkspaceTabs = ({
	activeSurface,
	showTopLevelTabs = true,
	breadcrumbLabel = "‹ BACK",
	onSelect,
	onSelectPage,
	variant = "workspace",
	styles,
	spacer = true,
	renderTab,
	getTabWidth,
}: {
	activeSurface: WorkspacePageId
	onSelect: (surface: WorkspaceSurface) => void
	showTopLevelTabs?: boolean
	breadcrumbLabel?: string
	onSelectPage?: (page: WorkspacePageId) => void
	variant?: TabsVariant
	styles?: Readonly<Record<string, Partial<TabsStyle> | undefined>>
	spacer?: boolean
	renderTab?: WorkspaceTabRender
	getTabWidth?: WorkspaceTabWidth
}) => {
	const width = useWorkspaceLayout(selectWorkspaceTabWidth)
	const counts = useWorkspaceLayout(selectWorkspaceTabCounts)
	const registeredPages = useAtomValue(visibleWorkspacePagesAtom)
	const path = useAtomValue(visibleWorkspacePagePathAtom)
	const pages = workspacePageTabMetadata(registeredPages, counts)
	const selectedPath = path
	const parentId = selectedPath.length > 1 ? selectedPath[selectedPath.length - 2]! : (selectedPath[0] ?? activeSurface)
	const selectedPageId = selectedPath.at(-1) ?? activeSurface
	const children = useAtomValue(workspacePageChildrenAtom(parentId))
	const getWidth = (surface: WorkspaceSurface, title: string) =>
		Math.max(1, getTabWidth?.(surface, defaultTabWidth(surface, title, counts)) ?? defaultTabWidth(surface, title, counts))
	const textWidth = pages.reduce((sum, page) => sum + getWidth(page.id as WorkspaceSurface, page.title), 0)
	const fillerWidth = Math.max(0, width - textWidth)
	const childTabWidths = children.map((page) => page.title.length + 4)
	const childrenWidth = childTabWidths.reduce((sum, tabWidth) => sum + tabWidth, 0)
	const parentBreadcrumbWidth = selectedPath.length > 1 ? Math.max(1, width - Math.min(width - 1, childrenWidth)) : 0
	const childrenListWidth = Math.max(1, width - parentBreadcrumbWidth)
	const childrenFillerWidth = Math.max(0, childrenListWidth - childrenWidth)

	return (
		<box height={showTopLevelTabs ? (selectedPath.length > 1 ? 4 : 2) : 0} flexShrink={0} flexDirection="column">
			{showTopLevelTabs ? (
				<Tabs.Root value={activeSurface} onValueChange={(surface) => onSelect(surface as WorkspaceSurface)} variant={variant} {...(styles ? { styles } : {})}>
					<Tabs.List width={width} height={2}>
						{pages.map((page) => {
							const tabWidth = getWidth(page.id as WorkspaceSurface, page.title)
							return (
								<Tabs.Trigger
									key={page.id}
									value={page.id}
									width={tabWidth}
									height={2}
									render={(state) =>
										renderTab?.(page.id as WorkspaceSurface, state) ?? <WorkspaceTabContent title={page.title} count={page.count} state={state} width={tabWidth} />
									}
								/>
							)
						})}
						{spacer && fillerWidth > 0 ? <Tabs.Spacer width={fillerWidth} /> : null}
					</Tabs.List>
				</Tabs.Root>
			) : null}
			{showTopLevelTabs && selectedPath.length > 1 && children.length > 0 ? (
				<Tabs.Root value={selectedPageId} onValueChange={(page) => onSelectPage?.(page as WorkspacePageId)} variant={variant} {...(styles ? { styles } : {})}>
					<box height={2} flexDirection="row">
						<box width={parentBreadcrumbWidth} height={2} flexDirection="column" onMouseDown={() => onSelect(selectedPath[0] as WorkspaceSurface)}>
							<text height={1} wrapMode="none" truncate fg={colors.muted}>{` ${breadcrumbLabel}`}</text>
							<text height={1}>{" ".repeat(parentBreadcrumbWidth)}</text>
						</box>
						<Tabs.List width={childrenListWidth} height={2}>
							{children.map((page, index) => {
								const tabWidth = Math.max(1, childTabWidths[index] ?? page.title.length + 4)
								return (
									<Tabs.Trigger
										key={page.id}
										value={page.id}
										width={tabWidth}
										height={2}
										render={(state) => <WorkspaceTabContent title={page.title} shortcut={String(index + 1)} state={state} width={tabWidth} />}
									/>
								)
							})}
							{spacer && childrenFillerWidth > 0 ? <Tabs.Spacer width={childrenFillerWidth} /> : null}
						</Tabs.List>
					</box>
				</Tabs.Root>
			) : null}
		</box>
	)
}
