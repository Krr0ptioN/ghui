import { ACTIVE_FILTER_BAR_HEIGHT } from "@/ui/ActiveFilterBar.js"
import { getDetailHeaderHeight, getDetailJunctionRows, getScrollableDetailBodyHeight } from "@/modules/items/detail/DetailsPane.js"
import { pullRequestListVisualLineCount } from "@/modules/pull-requests/ui/PullRequestList.js"
import type { WorkspaceDerivations, WorkspaceDerivationsInput } from "@/app/shell/derivations.js"
import { showsSplit, type ViewInput } from "@/app/shell/surfaceSplit.js"

type PullRequestInput = Pick<
	WorkspaceDerivationsInput,
	| "contentWidth"
	| "rightPaneWidth"
	| "rightContentWidth"
	| "fullscreenContentWidth"
	| "wideBodyHeight"
	| "selectedPullRequest"
	| "selectedComments"
	| "selectedCommentsStatus"
	| "isSelectedPullRequestDetailLoading"
	| "pullRequestActiveFilterLabel"
	| "pullRequestListRows"
	| "pullRequestStatus"
	| "visibleGroups"
	| "loadMoreSelected"
	| "pullRequestError"
	| "visibleFilterText"
	| "loadedPullRequestCount"
	| "pullRequestLoadMoreSlotAvailable"
	| "isLoadingMorePullRequests"
	| "loadingIndicator"
	| "selectPullRequestByUrl"
	| "onSelectLoadMore"
	| "selectedRepository"
	| "compactPullRequestRows"
> &
	ViewInput

type PullRequestOutput = Pick<
	WorkspaceDerivations,
	| "fullscreenDetailHeaderHeight"
	| "fullscreenDetailBodyScrollable"
	| "wideDetailHeaderHeight"
	| "wideDetailBodyScrollable"
	| "narrowPullRequestListHeight"
	| "narrowDetailsPaneHeight"
	| "narrowPreviewBodyHeight"
	| "narrowPreviewBodyScrollable"
	| "widePullRequestListHeight"
	| "narrowPullRequestRowsHeight"
	| "widePullRequestListNeedsScroll"
	| "narrowPullRequestListNeedsScroll"
	| "detailJunctions"
	| "prListProps"
	| "showWideSplit"
>

export const computePullRequestDerivations = (input: PullRequestInput): PullRequestOutput => {
	const fullscreenDetailHeaderHeight = getDetailHeaderHeight(
		input.selectedPullRequest,
		input.contentWidth,
		input.isWideLayout,
		input.selectedComments,
		input.selectedCommentsStatus,
	)
	const fullscreenDetailBodyViewportHeight = Math.max(1, input.wideBodyHeight - fullscreenDetailHeaderHeight)
	const fullscreenDetailBodyHeight = getScrollableDetailBodyHeight(input.selectedPullRequest, input.fullscreenContentWidth, input.selectedComments)
	const fullscreenDetailBodyScrollable = fullscreenDetailBodyHeight > fullscreenDetailBodyViewportHeight
	const wideDetailHeaderHeight = getDetailHeaderHeight(input.selectedPullRequest, input.rightPaneWidth, true, input.selectedComments, input.selectedCommentsStatus)
	const wideDetailBodyViewportHeight = Math.max(1, input.wideBodyHeight - wideDetailHeaderHeight)
	const wideDetailBodyHeight = getScrollableDetailBodyHeight(input.selectedPullRequest, input.rightContentWidth, input.selectedComments)
	const wideDetailBodyScrollable = wideDetailBodyHeight > wideDetailBodyViewportHeight
	const narrowPullRequestListHeight = Math.max(1, Math.ceil((input.wideBodyHeight - 1) / 2))
	const narrowDetailsPaneHeight = Math.max(1, input.wideBodyHeight - narrowPullRequestListHeight - 1)
	const narrowPreviewHeaderHeight = getDetailHeaderHeight(input.selectedPullRequest, input.contentWidth, false, input.selectedComments, input.selectedCommentsStatus)
	const narrowPreviewBodyHeight = Math.max(1, narrowDetailsPaneHeight - narrowPreviewHeaderHeight)
	const narrowPreviewBodyScrollable = getScrollableDetailBodyHeight(input.selectedPullRequest, input.fullscreenContentWidth, input.selectedComments) > narrowPreviewBodyHeight
	const pullRequestFilterBarHeight = input.pullRequestActiveFilterLabel ? ACTIVE_FILTER_BAR_HEIGHT : 0
	const widePullRequestListHeight = Math.max(1, input.wideBodyHeight - pullRequestFilterBarHeight)
	const narrowPullRequestRowsHeight = Math.max(1, narrowPullRequestListHeight - pullRequestFilterBarHeight)
	const pullRequestVisualLineCount = pullRequestListVisualLineCount(input.pullRequestListRows)
	return {
		fullscreenDetailHeaderHeight,
		fullscreenDetailBodyScrollable,
		wideDetailHeaderHeight,
		wideDetailBodyScrollable,
		narrowPullRequestListHeight,
		narrowDetailsPaneHeight,
		narrowPreviewBodyHeight,
		narrowPreviewBodyScrollable,
		widePullRequestListHeight,
		narrowPullRequestRowsHeight,
		widePullRequestListNeedsScroll: input.pullRequestStatus === "ready" && pullRequestVisualLineCount > widePullRequestListHeight,
		narrowPullRequestListNeedsScroll: input.pullRequestStatus === "ready" && pullRequestVisualLineCount > narrowPullRequestRowsHeight,
		detailJunctions: input.isSelectedPullRequestDetailLoading
			? []
			: getDetailJunctionRows({
					pullRequest: input.selectedPullRequest,
					paneWidth: input.rightPaneWidth,
					showChecks: true,
					comments: input.selectedComments,
					commentsStatus: input.selectedCommentsStatus,
				}),
		prListProps: {
			groups: input.visibleGroups,
			selectedUrl: input.selectedPullRequest?.url ?? null,
			loadMoreSelected: input.loadMoreSelected,
			status: input.pullRequestStatus,
			error: input.pullRequestError,
			filterText: input.visibleFilterText,
			loadedCount: input.loadedPullRequestCount,
			hasMore: input.pullRequestLoadMoreSlotAvailable,
			isLoadingMore: input.isLoadingMorePullRequests,
			loadingIndicator: input.loadingIndicator,
			onSelectPullRequest: input.selectPullRequestByUrl,
			onSelectLoadMore: input.onSelectLoadMore,
			showTitle: false,
			showRepositoryGroups: input.selectedRepository === null,
			compact: input.compactPullRequestRows,
		},
		showWideSplit: showsSplit(input, "pullRequests"),
	}
}
