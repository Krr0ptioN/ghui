import type { useAppShell } from "../hooks/useAppShell.js"
import { colors } from "../ui/colors.js"
import { LoadingLogoPane } from "../ui/LoadingLogo.js"
import { WorkspaceTabs } from "../ui/WorkspaceTabs.js"
import { Divider, TextLine } from "../ui/primitives.js"
import { WorkspaceContent } from "../surfaces/WorkspaceContent.js"
import { WorkspaceFooter } from "../surfaces/WorkspaceFooter.js"
import { WorkspaceHeader } from "../surfaces/WorkspaceHeader.js"
import { WorkspaceModals } from "../surfaces/WorkspaceModals.js"

type AppShellModel = ReturnType<typeof useAppShell>
type LoadingAppShell = Extract<AppShellModel, { readonly isInitialLoading: true }>
type ReadyAppShell = Extract<AppShellModel, { readonly isInitialLoading: false }>

type LoadingWorkspaceFrameProps = Pick<LoadingAppShell, "isInitialLoading" | "terminalWidth" | "terminalHeight" | "contentWidth" | "detailPlaceholderContent" | "loadingFrame">

type ReadyWorkspaceFrameProps = {
	readonly isInitialLoading: false
	readonly viewport: Pick<ReadyAppShell, "terminalWidth" | "terminalHeight" | "contentWidth" | "headerFooterWidth">
	readonly header: ReadyAppShell["headerProps"] & { readonly right: string | null }
	readonly tabs: Pick<ReadyAppShell, "showWorkspaceTabs" | "workspaceTabSurfaces" | "workspaceTabCounts" | "activeWorkspaceSurface" | "switchWorkspaceSurface">
	readonly dividers: Pick<ReadyAppShell, "workspaceTopDividerJunctions" | "workspaceBottomDividerJunctions" | "preFooterDividerJunctions">
	readonly content: ReadyAppShell["contentProps"]
	readonly footer: ReadyAppShell["footerProps"]
	readonly modals: ReadyAppShell["modalsProps"]
}

export type WorkspaceFrameProps = LoadingWorkspaceFrameProps | ReadyWorkspaceFrameProps

export const workspaceFrameProps = (shell: AppShellModel): WorkspaceFrameProps => {
	if (shell.isInitialLoading) {
		return {
			isInitialLoading: true,
			terminalWidth: shell.terminalWidth,
			terminalHeight: shell.terminalHeight,
			contentWidth: shell.contentWidth,
			detailPlaceholderContent: shell.detailPlaceholderContent,
			loadingFrame: shell.loadingFrame,
		}
	}

	return {
		isInitialLoading: false,
		viewport: {
			terminalWidth: shell.terminalWidth,
			terminalHeight: shell.terminalHeight,
			contentWidth: shell.contentWidth,
			headerFooterWidth: shell.headerFooterWidth,
		},
		header: { ...shell.headerProps, right: shell.headerRight },
		tabs: {
			showWorkspaceTabs: shell.showWorkspaceTabs,
			workspaceTabSurfaces: shell.workspaceTabSurfaces,
			workspaceTabCounts: shell.workspaceTabCounts,
			activeWorkspaceSurface: shell.activeWorkspaceSurface,
			switchWorkspaceSurface: shell.switchWorkspaceSurface,
		},
		dividers: {
			workspaceTopDividerJunctions: shell.workspaceTopDividerJunctions,
			workspaceBottomDividerJunctions: shell.workspaceBottomDividerJunctions,
			preFooterDividerJunctions: shell.preFooterDividerJunctions,
		},
		content: shell.contentProps,
		footer: shell.footerProps,
		modals: shell.modalsProps,
	}
}

export const WorkspaceFrame = (props: WorkspaceFrameProps) => {
	if (props.isInitialLoading) {
		return (
			<box width={props.terminalWidth} height={props.terminalHeight} flexDirection="column" backgroundColor={colors.background}>
				<LoadingLogoPane content={props.detailPlaceholderContent} width={props.contentWidth} height={props.terminalHeight} frame={props.loadingFrame} />
			</box>
		)
	}

	const { viewport, header, tabs, dividers, content, footer, modals } = props
	return (
		<box width={viewport.terminalWidth} height={viewport.terminalHeight} flexDirection="column" backgroundColor={colors.background}>
			<box paddingLeft={1} paddingRight={1} flexDirection="column" backgroundColor={colors.background}>
				<box width={viewport.headerFooterWidth} height={1} flexDirection="row">
					<WorkspaceHeader
						selectedRepository={header.selectedRepository}
						homeCrumb={header.homeCrumb}
						breadcrumbSeparatorText={header.breadcrumbSeparatorText}
						headerLeftWidth={header.headerLeftWidth}
						headerRepoWidth={header.headerRepoWidth}
						goUpWorkspaceScope={header.goUpWorkspaceScope}
					/>
					{header.right ? (
						<TextLine width={header.right.length}>
							<span fg={colors.muted}>{header.right}</span>
						</TextLine>
					) : null}
				</box>
			</box>
			<Divider width={viewport.contentWidth} junctions={dividers.workspaceTopDividerJunctions} />
			{tabs.showWorkspaceTabs ? (
				<>
					<box paddingRight={1} backgroundColor={colors.background}>
						<WorkspaceTabs
							activeSurface={tabs.activeWorkspaceSurface}
							width={Math.max(24, viewport.contentWidth - 1)}
							surfaces={tabs.workspaceTabSurfaces}
							counts={tabs.workspaceTabCounts}
							onSelect={tabs.switchWorkspaceSurface}
						/>
					</box>
					<Divider width={viewport.contentWidth} junctions={dividers.workspaceBottomDividerJunctions} />
				</>
			) : null}
			<WorkspaceContent {...content} />
			<Divider width={viewport.contentWidth} junctions={dividers.preFooterDividerJunctions} />
			<WorkspaceFooter {...footer} />
			<WorkspaceModals {...modals} />
		</box>
	)
}
