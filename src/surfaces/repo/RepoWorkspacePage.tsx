import type { ScrollBoxRenderable } from "@opentui/core"
import type { ComponentProps, MutableRefObject } from "react"
import type { RepositoryDetails } from "@/domain.js"
import { DETAIL_BODY_SCROLL_LIMIT } from "@/ui/DetailsPane.js"
import { SplitPane } from "@/ui/paneLayout.js"
import { Divider } from "@/ui/primitives.js"
import { getRepoDetailJunctionRows, RepoDetailPane, RepoList, type RepositoryListItem } from "@/ui/RepoList.js"
import { useWorkspaceLayout } from "@/workspace/WorkspaceLayoutContext.js"
import { WorkspaceKeymap } from "@/surfaces/WorkspaceKeymap.js"
import type { WorkspacePageKeymapProps } from "@/surfaces/WorkspaceKeymap.js"
import { useAtom, useAtomValue } from "@effect/atom-react"
import { selectedRepositoryIndexAtom } from "@/workspace/atoms.js"
import { useListSelectionStepping } from "@/hooks/useListSelectionStepping.js"
import { repoKeymap } from "@/modules/repositories/keymap/index.js"
import { visibleWorkspacePagesAtom } from "@/workspace/pageRegistry.js"
import { selectWorkspaceTabShortcut } from "@/workspace/pageShortcuts.js"

export interface RepoWorkspacePageProps {
	readonly keymapProps?: WorkspacePageKeymapProps
	readonly onOpenSelected: () => void
	readonly repoListProps: Omit<ComponentProps<typeof RepoList>, "contentWidth">
	readonly selectedRepositoryItem: RepositoryListItem | null
	readonly selectedRepositoryDetails: RepositoryDetails | null
	readonly detailPreviewScrollRef: MutableRefObject<ScrollBoxRenderable | null>
}

export const RepoWorkspacePage = ({
	keymapProps,
	onOpenSelected,
	repoListProps,
	selectedRepositoryItem,
	selectedRepositoryDetails,
	detailPreviewScrollRef,
}: RepoWorkspacePageProps) => {
	const workspacePages = useAtomValue(visibleWorkspacePagesAtom)
	const onWorkspaceShortcut = (key: string) =>
		selectWorkspaceTabShortcut(
			key,
			workspacePages.map((page) => page.id),
			keymapProps?.switchWorkspaceTopLevelPage ?? (() => {}),
		)
	const showScrollbars = useWorkspaceLayout((state) => state.showScrollbars)
	const layout = useWorkspaceLayout((state) => state.layout)
	const derivations = useWorkspaceLayout((state) => state.derivations)
	const { isWideLayout, wideBodyHeight, contentWidth, leftPaneWidth, rightPaneWidth, leftContentWidth, fullscreenContentWidth, sectionPadding } = layout
	const { narrowRepoListHeight, narrowRepoDetailHeight, repoListNeedsScroll, narrowRepoListNeedsScroll } = derivations
	const [, setSelectedRepositoryIndex] = useAtom(selectedRepositoryIndexAtom)
	const listNavigation = useListSelectionStepping({
		activeWorkspacePageId: "repos",
		visiblePullRequests: [],
		issues: [],
		repositoryItems: repoListProps.repositories,
		loadMoreSlotAvailable: false,
		issueLoadMoreSlotAvailable: false,
		groupStarts: [],
		getCurrentGroupIndex: () => 0,
		setSelectedIndex: () => {},
		setSelectedIssueIndex: () => {},
		setSelectedRepositoryIndex,
	})
	const keymap = keymapProps ? (
		<WorkspaceKeymap
			{...keymapProps}
			pageKeymap={repoKeymap}
			pageCapabilities={{
				detailFullView: false,
				canScrollDetailPreview: selectedRepositoryItem !== null,
				setSelectedIndex: setSelectedRepositoryIndex,
				pullRequestCommitsActive: false,
				nestedPage: false,
				diffFullView: false,
				runsFullView: false,
				suppressWorkspaceShortcuts: false,
				onWorkspaceShortcut,
			}}
			activeListLength={repoListProps.repositories.length}
			openActiveListSelection={onOpenSelected}
			{...listNavigation}
		/>
	) : null
	if (isWideLayout) {
		return (
			<>
				{keymap}
				<SplitPane
					key="wide-repos"
					height={wideBodyHeight}
					leftWidth={leftPaneWidth}
					rightWidth={rightPaneWidth}
					junctionRows={getRepoDetailJunctionRows(selectedRepositoryItem, selectedRepositoryDetails)}
					left={
						repoListNeedsScroll ? (
							<scrollbox focusable={false} height={wideBodyHeight} flexGrow={0} verticalScrollbarOptions={{ visible: showScrollbars }}>
								<box flexDirection="column" paddingLeft={sectionPadding}>
									<RepoList {...repoListProps} contentWidth={leftContentWidth} />
								</box>
							</scrollbox>
						) : (
							<box height={wideBodyHeight} flexDirection="column" paddingLeft={sectionPadding}>
								<RepoList {...repoListProps} contentWidth={leftContentWidth} />
							</box>
						)
					}
					right={
						<RepoDetailPane repository={selectedRepositoryItem} details={selectedRepositoryDetails} width={rightPaneWidth} height={wideBodyHeight} showScrollbar={showScrollbars} />
					}
				/>
			</>
		)
	}

	return (
		<>
			{keymap}
			<box key="narrow-repos" height={wideBodyHeight} flexDirection="column">
				{narrowRepoListNeedsScroll ? (
					<scrollbox focusable={false} height={narrowRepoListHeight} flexGrow={0} verticalScrollbarOptions={{ visible: showScrollbars }}>
						<box flexDirection="column" paddingLeft={sectionPadding} paddingRight={sectionPadding}>
							<RepoList {...repoListProps} contentWidth={fullscreenContentWidth} />
						</box>
					</scrollbox>
				) : (
					<box height={narrowRepoListHeight} flexDirection="column" paddingLeft={sectionPadding} paddingRight={sectionPadding}>
						<RepoList {...repoListProps} contentWidth={fullscreenContentWidth} />
					</box>
				)}
				<Divider width={contentWidth} />
				<RepoDetailPane
					repository={selectedRepositoryItem}
					details={selectedRepositoryDetails}
					width={contentWidth}
					height={narrowRepoDetailHeight}
					descriptionLineLimit={DETAIL_BODY_SCROLL_LIMIT}
					descriptionScrollRef={detailPreviewScrollRef}
					showScrollbar={showScrollbars}
				/>
			</box>
		</>
	)
}
