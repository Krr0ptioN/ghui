import type { ComponentProps } from "react"
import type { IssueItem, LoadStatus, PullRequestComment, PullRequestItem } from "../domain.js"
import type { DetailCommentsStatus } from "../ui/DetailsPane.js"
import type { IssueList } from "../ui/IssueList.js"
import type { PullRequestGroups, PullRequestListRow } from "../ui/PullRequestList.js"
import type { PullRequestList } from "../ui/PullRequestList.js"
import type { RepoList, RepositoryListItem } from "../ui/RepoList.js"
import { workspaceTabSeparatorColumns } from "../ui/WorkspaceTabs.js"
import type { WorkspaceSurface } from "../workspaceSurfaces.js"
import type { WorkspaceTopLevelPage } from "./pageRegistry.js"
import { computeIssueDerivations } from "./issueDerivations.js"
import { computePullRequestDerivations } from "./pullRequestDerivations.js"
import { computeRepoDerivations } from "./repoDerivations.js"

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
	readonly activeWorkspaceSurface: WorkspaceSurface
	readonly reviewSessionCount: number
	readonly workspaceTabSurfaces: readonly WorkspaceSurface[]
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
	readonly workspaceTabCounts: { readonly repos: number; readonly pullRequests: number | string; readonly issues: number | string; readonly reviews: number }
	readonly filterPlaceholder: string
	readonly workspaceTabJunctions: readonly number[]
	readonly workspaceTopDividerJunctions: readonly { readonly at: number; readonly char: string }[]
	readonly workspaceBottomDividerJunctions: readonly { readonly at: number; readonly char: string }[]
	readonly preFooterDividerJunctions: readonly { readonly at: number; readonly char: string }[]
	readonly diffFilePanelDividerColumn: number | null
}

export const computeWorkspaceDerivations = (input: WorkspaceDerivationsInput): WorkspaceDerivations => {
	const pullRequest = computePullRequestDerivations(input)
	const issue = computeIssueDerivations(input)
	const repo = computeRepoDerivations(input)
	const showPaneSplit =
		(input.activeWorkspaceSurface === "pullRequests" && pullRequest.showWideSplit) ||
		(input.activeWorkspaceSurface === "issues" && issue.showIssueSplit) ||
		(input.activeWorkspaceSurface === "repos" && repo.showRepoSplit)
	const workspaceTabCounts = {
		repos: input.repositoryItems.length,
		pullRequests: input.hasMorePullRequests ? `${input.visiblePullRequests.length}+` : input.visiblePullRequests.length,
		issues: input.hasMoreIssues ? `${input.issues.length}+` : input.issues.length,
		reviews: input.reviewSessionCount,
	}
	const filterPlaceholder =
		input.activeWorkspaceSurface === "pullRequests"
			? "filter pull requests"
			: input.activeWorkspaceSurface === "issues"
				? "filter issues"
				: input.activeWorkspaceSurface === "reviews"
					? "filter reviews"
					: "filter repositories"
	const workspaceTabJunctions = workspaceTabSeparatorColumns(
		workspaceTabCounts,
		input.workspaceTabPages.map(({ id }) => id),
		undefined,
		input.workspaceTabPages,
	)
	const workspaceTopDividerJunctions = [
		...(input.showWorkspaceTabs ? workspaceTabJunctions.map((at) => ({ at, char: "┬" })) : []),
		...(input.diffFilePanelDividerColumn !== null ? [{ at: input.diffFilePanelDividerColumn, char: "┬" }] : []),
	]
	const workspaceBottomDividerJunctions = input.showWorkspaceTabs
		? [...workspaceTabJunctions.map((at) => ({ at, char: "┴" })), ...(showPaneSplit ? [{ at: input.dividerJunctionAt, char: "┬" }] : [])]
		: []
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
		workspaceTabJunctions,
		workspaceTopDividerJunctions,
		workspaceBottomDividerJunctions,
		preFooterDividerJunctions,
		diffFilePanelDividerColumn: input.diffFilePanelDividerColumn,
	}
}
