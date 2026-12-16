import type { ScrollBoxRenderable } from "@opentui/core"
import { useAtom } from "@effect/atom-react"
import type { ComponentProps, MutableRefObject } from "react"
import type { RepositoryDetails } from "@/domain.js"
import { useListSelectionStepping } from "@/hooks/useListSelectionStepping.js"
import { repoKeymap } from "@/modules/repositories/keymap/index.js"
import type { WorkspacePageKeymapProps } from "@/app/shell/WorkspaceKeymap.js"
import { DETAIL_BODY_SCROLL_LIMIT } from "@/modules/items/detail/DetailsPane.js"
import { getRepoDetailJunctionRows, RepoDetailPane, RepoList, type RepositoryListItem } from "@/modules/repositories/ui/RepoList.js"
import { selectedRepositoryIndexAtom } from "@/app/router/atoms.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import { WorkspacePage } from "@/app/router/WorkspacePage.js"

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
	const showScrollbars = useWorkspaceLayout((state) => state.showScrollbars)
	const layout = useWorkspaceLayout((state) => state.layout)
	const derivations = useWorkspaceLayout((state) => state.derivations)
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

	const listHeight = layout.isWideLayout ? layout.wideBodyHeight : derivations.narrowRepoListHeight
	const listNeedsScroll = layout.isWideLayout ? derivations.repoListNeedsScroll : derivations.narrowRepoListNeedsScroll
	const listContentWidth = layout.isWideLayout ? layout.leftContentWidth : layout.fullscreenContentWidth
	const detailWidth = layout.isWideLayout ? layout.rightPaneWidth : layout.contentWidth
	const detailHeight = layout.isWideLayout ? layout.wideBodyHeight : derivations.narrowRepoDetailHeight

	return (
		<WorkspacePage.Root>
			<WorkspacePage.Keymap
				keymapProps={keymapProps}
				pageKeymap={repoKeymap}
				capabilities={{
					canScrollDetailPreview: selectedRepositoryItem !== null,
					setSelectedIndex: setSelectedRepositoryIndex,
				}}
				activeListLength={repoListProps.repositories.length}
				openActiveListSelection={onOpenSelected}
				listNavigation={listNavigation}
			/>
			<WorkspacePage.Split
				junctionRows={getRepoDetailJunctionRows(selectedRepositoryItem, selectedRepositoryDetails)}
				primary={
					<WorkspacePage.Pane
						height={listHeight}
						scrollable={listNeedsScroll}
						showScrollbar={showScrollbars}
						paddingLeft={layout.sectionPadding}
						paddingRight={layout.isWideLayout ? 0 : layout.sectionPadding}
					>
						<RepoList {...repoListProps} contentWidth={listContentWidth} />
					</WorkspacePage.Pane>
				}
				secondary={
					<RepoDetailPane
						repository={selectedRepositoryItem}
						details={selectedRepositoryDetails}
						width={detailWidth}
						height={detailHeight}
						{...(layout.isWideLayout ? {} : { descriptionLineLimit: DETAIL_BODY_SCROLL_LIMIT, descriptionScrollRef: detailPreviewScrollRef })}
						showScrollbar={showScrollbars}
					/>
				}
			/>
		</WorkspacePage.Root>
	)
}
