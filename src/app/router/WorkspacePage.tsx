import { useAtomValue } from "@effect/atom-react"
import type { ReactNode } from "react"
import type { UseAppKeymapInput } from "@/hooks/useAppKeymap.js"
import type { ListSelectionStepping } from "@/hooks/useListSelectionStepping.js"
import { WorkspaceKeymap, type WorkspacePageKeymapProps } from "@/app/shell/WorkspaceKeymap.js"
import { Page, type PagePaneProps } from "@/ui/page/index.js"
import { visibleWorkspacePagesAtom } from "@/app/router/pageRegistry.js"
import { selectWorkspaceTabShortcut } from "@/app/router/pageShortcuts.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"

const noop = () => {}

const defaultListNavigation: ListSelectionStepping = {
	stepSelected: noop,
	stepSelectedUp: noop,
	stepSelectedDown: noop,
	stepSelectedUpWrap: noop,
	stepSelectedDownWithLoadMore: noop,
	moveSelectedToPreviousGroup: noop,
	moveSelectedToNextGroup: noop,
}

export interface WorkspacePageKeymapSlotProps {
	readonly keymapProps?: WorkspacePageKeymapProps | undefined
	readonly pageKeymap?: UseAppKeymapInput["pageKeymap"]
	readonly pageDetailKeymap?: UseAppKeymapInput["pageDetailKeymap"]
	readonly capabilities?: Partial<UseAppKeymapInput["pageCapabilities"]>
	readonly activeListLength?: number
	readonly openActiveListSelection?: () => void
	readonly listNavigation?: ListSelectionStepping
}

const Keymap = ({
	keymapProps,
	pageKeymap,
	pageDetailKeymap,
	capabilities,
	activeListLength = 0,
	openActiveListSelection = noop,
	listNavigation = defaultListNavigation,
}: WorkspacePageKeymapSlotProps) => {
	const workspacePages = useAtomValue(visibleWorkspacePagesAtom)
	if (!keymapProps) return null

	const defaultWorkspaceShortcut = (key: string) =>
		selectWorkspaceTabShortcut(
			key,
			workspacePages.map((page) => page.id),
			keymapProps.switchWorkspaceTopLevelPage,
		)

	return (
		<WorkspaceKeymap
			{...keymapProps}
			{...(pageKeymap === undefined ? {} : { pageKeymap })}
			{...(pageDetailKeymap === undefined ? {} : { pageDetailKeymap })}
			pageCapabilities={{
				detailFullView: capabilities?.detailFullView ?? false,
				canScrollDetailPreview: capabilities?.canScrollDetailPreview ?? false,
				setSelectedIndex: capabilities?.setSelectedIndex ?? noop,
				pullRequestCommitsActive: capabilities?.pullRequestCommitsActive ?? false,
				nestedPage: capabilities?.nestedPage ?? false,
				diffFullView: capabilities?.diffFullView ?? false,
				runsFullView: capabilities?.runsFullView ?? false,
				suppressWorkspaceShortcuts: capabilities?.suppressWorkspaceShortcuts ?? false,
				onWorkspaceShortcut: capabilities?.onWorkspaceShortcut ?? defaultWorkspaceShortcut,
			}}
			activeListLength={activeListLength}
			openActiveListSelection={openActiveListSelection}
			{...listNavigation}
		/>
	)
}

export interface WorkspacePageSplitProps {
	readonly junctionRows?: readonly number[]
	readonly junctions?: readonly { readonly row: number; readonly char: string }[]
	readonly primary: ReactNode
	readonly secondary: ReactNode
}

const Split = ({ junctionRows, junctions, primary, secondary }: WorkspacePageSplitProps) => {
	const layout = useWorkspaceLayout((state) => state.layout)
	return (
		<Page.Split
			orientation={layout.isWideLayout ? "horizontal" : "vertical"}
			width={layout.contentWidth}
			height={layout.wideBodyHeight}
			primaryWidth={layout.leftPaneWidth}
			secondaryWidth={layout.rightPaneWidth}
			{...(junctionRows === undefined ? {} : { junctionRows })}
			{...(junctions === undefined ? {} : { junctions })}
			primary={primary}
			secondary={secondary}
		/>
	)
}

const Root = ({ children }: { readonly children: ReactNode }) => <>{children}</>

/**
 * Composable workspace page building blocks: declarative keymap wiring with safe
 * defaults, workspace-layout-aware split views, and scroll-aware panes.
 */
export const WorkspacePage = Object.assign(Root, {
	Root,
	Keymap,
	Split,
	Pane: Page.Pane,
})

export type { PagePaneProps }
