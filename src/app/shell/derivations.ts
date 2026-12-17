import type { ComponentProps } from "react"
import type { IssueItem, LoadStatus, PullRequestComment, PullRequestItem } from "@/domain.js"
import type { DetailCommentsStatus } from "@/modules/items/detail/DetailsPane.js"
import type { IssueList } from "@/modules/issues/ui/IssueList.js"
import type { PullRequestGroups, PullRequestListRow } from "@/modules/pull-requests/ui/PullRequestList.js"
import type { PullRequestList } from "@/modules/pull-requests/ui/PullRequestList.js"
import type { RepoList, RepositoryListItem } from "@/modules/repositories/ui/RepoList.js"
import type { WorkspacePageId } from "@/app/router/pageRegistry.js"
import type { WorkspaceTopLevelPage } from "@/app/router/pageRegistry.js"
import { computeIssueDerivations } from "@/app/issues/derivations.js"
import { computePullRequestDerivations } from "@/app/pull-requests/derivations.js"
import { computeRepoDerivations } from "@/app/repos/derivations.js"

export interface WorkspaceDerivationsInput {
	readonly contentWidth: number
	readonly isWideLayout: boolean
	readonly leftPaneWidth: number
	readonly rightPaneWidth: number
	readonly rightContentWidth: number
	readonly fullscreenContentWidth: number
	readonly wideBodyHeight: number
	readonly dividerJunctionAt: number
	readonly showWorkspaceTabs: boolean
	readonly detailFullView: boolean
	readonly diffFullView: boolean
	readonly runsFullView: boolean
	readonly commentsViewActive: boolean
	readonly activeWorkspacePageId: WorkspacePageId
	readonly activePageMetadata: WorkspaceTopLevelPage
	readonly pageTabCounts: Partial<Record<WorkspacePageId, number | string>>
	readonly workspaceTabPageIds: readonly WorkspacePageId[]
	readonly workspaceTabPages: readonly WorkspaceTopLevelPage[]
	readonly selectedPullRequest: PullRequestItem | null
	readonly selectedIssue: IssueItem | null
	readonly selectedRepository: string | null
	readonly selectedComments: readonly PullRequestComment[]
	readonly selectedCommentsStatus: DetailCommentsStatus
	readonly isSelectedPullRequestDetailLoading: boolean
	readonly pullRequestStatus: LoadStatus
	readonly pullRequestError: string | null
	readonly pullRequestActiveFilterLabel: string | null
	readonly compactPullRequestRows: boolean
	readonly issueActiveFilterLabel: string | null
	readonly pullRequestListRows: readonly PullRequestListRow[]
	readonly visibleGroups: PullRequestGroups
	readonly visiblePullRequests: readonly PullRequestItem[]
	readonly issues: readonly IssueItem[]
	readonly showIssueRepositoryGroups: boolean
	readonly issuesStatus: LoadStatus
	readonly issuesError: string | null
	readonly repositoryItems: readonly RepositoryListItem[]
	readonly selectedIssueIndex: number
	readonly selectedRepositoryIndex: number
	readonly hasMorePullRequests: boolean
	readonly pullRequestLoadMoreSlotAvailable: boolean
	readonly isLoadingMorePullRequests: boolean
	readonly loadedPullRequestCount: number
	readonly loadingIndicator: string
	readonly filterMode: boolean
	readonly visibleFilterText: string
	readonly selectPullRequestByUrl: (url: string) => void
	readonly setSelectedIssueIndex: (index: number) => void
	readonly setSelectedRepositoryIndex: (index: number) => void
	readonly loadMoreSelected: boolean
	readonly onSelectLoadMore: () => void
	readonly hasMoreIssues: boolean
	readonly issueLoadMoreSlotAvailable: boolean
	readonly isLoadingMoreIssues: boolean
	readonly loadedIssueCount: number
	readonly loadMoreIssueRowSelected: boolean
	readonly onSelectLoadMoreIssues: () => void
	// Column index of the vertical divider between the docked diff file panel
	// and the diff pane; null when the panel is hidden. Used to thread `┬`/`┴`
	// junctions through the workspace's horizontal dividers so the rails join
	// cleanly instead of stopping at the corners.
	readonly diffFilePanelDividerColumn: number | null
}

export interface WorkspaceDerivations {
	readonly fullscreenDetailHeaderHeight: number
	readonly fullscreenDetailBodyScrollable: boolean
	readonly wideDetailHeaderHeight: number
	readonly wideDetailBodyScrollable: boolean
	readonly narrowPullRequestListHeight: number
	readonly narrowDetailsPaneHeight: number
	readonly narrowRepoListHeight: number
	readonly narrowRepoDetailHeight: number
	readonly narrowIssueListHeight: number
	readonly narrowIssueDetailHeight: number
	readonly narrowPreviewBodyHeight: number
	readonly narrowPreviewBodyScrollable: boolean
	readonly widePullRequestListHeight: number
	readonly narrowPullRequestRowsHeight: number
	readonly widePullRequestListNeedsScroll: boolean
	readonly narrowPullRequestListNeedsScroll: boolean
	readonly detailJunctions: readonly number[]
	readonly prListProps: Omit<ComponentProps<typeof PullRequestList>, "contentWidth">
	readonly issueListProps: Omit<ComponentProps<typeof IssueList>, "contentWidth">
	readonly repoListProps: Omit<ComponentProps<typeof RepoList>, "contentWidth">
	readonly showWideSplit: boolean
	readonly showRepoSplit: boolean
	readonly showIssueSplit: boolean
	readonly issueJunctions: readonly number[]
	readonly showPaneSplit: boolean
	readonly issueListNeedsScroll: boolean
	readonly narrowIssueListNeedsScroll: boolean
	readonly repoListNeedsScroll: boolean
	readonly narrowRepoListNeedsScroll: boolean
	readonly workspaceTabCounts: Partial<Record<WorkspacePageId, number | string>>
	readonly filterPlaceholder: string
	readonly workspaceTopDividerJunctions: readonly { readonly at: number; readonly char: string }[]
	readonly workspaceBottomDividerJunctions: readonly { readonly at: number; readonly char: string }[]
	readonly preFooterDividerJunctions: readonly { readonly at: number; readonly char: string }[]
	readonly diffFilePanelDividerColumn: number | null
}

export const computeWorkspaceDerivations = (input: WorkspaceDerivationsInput): WorkspaceDerivations => {
	const pullRequest = computePullRequestDerivations(input)
	const issue = computeIssueDerivations(input)
	const repo = computeRepoDerivations(input)
	const pageSplitCapabilities = { pullRequests: pullRequest.showWideSplit, issues: issue.showIssueSplit, repos: repo.showRepoSplit }
	const showPaneSplit = input.activePageMetadata.splitKey ? pageSplitCapabilities[input.activePageMetadata.splitKey] : false
	const workspaceTabCounts = input.workspaceTabPages.reduce<Partial<Record<WorkspacePageId, number | string>>>((counts, page) => {
		if (page.countKey === undefined) return counts
		const count = input.pageTabCounts[page.countKey]
		if (count !== undefined) counts[page.id] = count
		return counts
	}, {})
	const filterPlaceholder = input.activePageMetadata.filterPlaceholder ?? "filter items"
	const workspaceTopDividerJunctions = input.diffFilePanelDividerColumn !== null ? [{ at: input.diffFilePanelDividerColumn, char: "┬" }] : []
	const workspaceBottomDividerJunctions = input.showWorkspaceTabs && showPaneSplit ? [{ at: input.dividerJunctionAt, char: "┬" }] : []
	const preFooterDividerJunctions = [
		...(showPaneSplit ? [{ at: input.dividerJunctionAt, char: "┴" }] : []),
		...(input.diffFilePanelDividerColumn !== null ? [{ at: input.diffFilePanelDividerColumn, char: "┴" }] : []),
	]

	return {
		...pullRequest,
		...issue,
		...repo,
		showPaneSplit,
		workspaceTabCounts,
		filterPlaceholder,
		workspaceTopDividerJunctions,
		workspaceBottomDividerJunctions,
		preFooterDividerJunctions,
		diffFilePanelDividerColumn: input.diffFilePanelDividerColumn,
	}
}
