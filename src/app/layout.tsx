import type { useAppShell } from "@/hooks/useAppShell.js"
import { useAtomValue } from "@effect/atom-react"
import { colors } from "@/libs/theme/index.js"
import { showScrollbarsAtom } from "@/libs/theme/ui/index.js"
import { LoadingLogoPane } from "@/app/loading.js"
import { WorkspaceTabs } from "@/ui/WorkspaceTabs.js"
import { Divider, TextLine } from "@/ui/primitives.js"
import { WorkspaceContent } from "@/app/shell/WorkspaceContent.js"
import { WorkspaceFooter } from "@/app/shell/WorkspaceFooter.js"
import { WorkspaceHeader } from "@/app/shell/WorkspaceHeader.js"
import { WorkspaceModals } from "@/app/shell/WorkspaceModals.js"
import { WorkspaceLayoutProvider } from "@/app/shell/WorkspaceLayoutContext.js"

type AppShellModel = ReturnType<typeof useAppShell>
type LoadingAppShell = Extract<AppShellModel, { readonly isInitialLoading: true }>
type ReadyAppShell = Extract<AppShellModel, { readonly isInitialLoading: false }>

type LoadingWorkspaceFrameProps = Pick<LoadingAppShell, "isInitialLoading" | "terminalWidth" | "terminalHeight" | "contentWidth" | "detailPlaceholderContent">

type ReadyWorkspaceFrameProps = {
	readonly isInitialLoading: false
	readonly showWorkspaceChrome: boolean
	readonly viewport: Pick<ReadyAppShell, "terminalWidth" | "terminalHeight" | "contentWidth" | "headerFooterWidth">
	readonly header: ReadyAppShell["headerProps"] & { readonly right: string | null }
	readonly tabs: Pick<
		ReadyAppShell,
		"showWorkspaceTabs" | "showTopLevelWorkspaceTabs" | "activeWorkspacePageId" | "switchWorkspaceTopLevelPage" | "activateWorkspacePage" | "workspaceBreadcrumbLabel"
	>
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
		}
	}

	return {
		isInitialLoading: false,
		showWorkspaceChrome: shell.showWorkspaceChrome,
		viewport: {
			terminalWidth: shell.terminalWidth,
			terminalHeight: shell.terminalHeight,
			contentWidth: shell.contentWidth,
			headerFooterWidth: shell.headerFooterWidth,
		},
		header: { ...shell.headerProps, right: shell.headerRight },
		tabs: {
			showWorkspaceTabs: shell.showWorkspaceTabs,
			activeWorkspacePageId: shell.activeWorkspacePageId,
			switchWorkspaceTopLevelPage: shell.switchWorkspaceTopLevelPage,
			activateWorkspacePage: shell.activateWorkspacePage,
			workspaceBreadcrumbLabel: shell.workspaceBreadcrumbLabel,
			showTopLevelWorkspaceTabs: shell.showTopLevelWorkspaceTabs,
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
	const showScrollbars = useAtomValue(showScrollbarsAtom)
	if (props.isInitialLoading) {
		return (
			<box width={props.terminalWidth} height={props.terminalHeight} flexDirection="column" backgroundColor={colors.background}>
				<LoadingLogoPane content={props.detailPlaceholderContent} width={props.contentWidth} height={props.terminalHeight} />
			</box>
		)
	}

	const { showWorkspaceChrome, viewport, header, tabs, dividers, content, footer, modals } = props
	return (
		<WorkspaceLayoutProvider initialState={{ showScrollbars, layout: content.layout, derivations: content.derivations }}>
			<box width={viewport.terminalWidth} height={viewport.terminalHeight} flexDirection="column" backgroundColor={colors.background}>
				{showWorkspaceChrome ? (
					<>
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
								{header.right && (
									<TextLine width={header.right.length}>
										<span fg={colors.muted}>{header.right}</span>
									</TextLine>
								)}
							</box>
						</box>
						<Divider width={viewport.contentWidth} junctions={dividers.workspaceTopDividerJunctions} />
						{tabs.showWorkspaceTabs ? (
							<>
								<box paddingRight={1} flexShrink={0} backgroundColor={colors.background}>
									<WorkspaceTabs
										activePageId={tabs.activeWorkspacePageId}
										showTopLevelTabs={tabs.showTopLevelWorkspaceTabs}
										breadcrumbLabel={tabs.workspaceBreadcrumbLabel}
										onSelect={tabs.switchWorkspaceTopLevelPage}
										onSelectPage={tabs.activateWorkspacePage}
									/>
								</box>
								<Divider width={viewport.contentWidth} junctions={dividers.workspaceBottomDividerJunctions} />
							</>
						) : null}
					</>
				) : null}
				<WorkspaceContent {...content} />
				{showWorkspaceChrome ? (
					<>
						<Divider width={viewport.contentWidth} junctions={dividers.preFooterDividerJunctions} />
						<WorkspaceFooter {...footer} />
					</>
				) : null}
				<WorkspaceModals {...modals} />
			</box>
		</WorkspaceLayoutProvider>
	)
}
