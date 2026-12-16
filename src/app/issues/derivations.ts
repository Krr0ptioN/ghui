import { ACTIVE_FILTER_BAR_HEIGHT } from "@/ui/ActiveFilterBar.js"
import { getIssueDetailJunctionRows, issueListVisualLineCount } from "@/modules/issues/ui/IssueList.js"
import type { WorkspaceDerivations, WorkspaceDerivationsInput } from "@/app/shell/derivations.js"
import { showsSplit, type ViewInput } from "@/app/shell/surfaceSplit.js"

type IssueInput = Pick<
	WorkspaceDerivationsInput,
	| "wideBodyHeight"
	| "issueActiveFilterLabel"
	| "issues"
	| "showIssueRepositoryGroups"
	| "issueLoadMoreSlotAvailable"
	| "issuesStatus"
	| "selectedIssue"
	| "rightPaneWidth"
	| "selectedIssueIndex"
	| "issuesError"
	| "selectedRepository"
	| "visibleFilterText"
	| "filterMode"
	| "setSelectedIssueIndex"
	| "isLoadingMoreIssues"
	| "loadedIssueCount"
	| "loadingIndicator"
	| "loadMoreIssueRowSelected"
	| "onSelectLoadMoreIssues"
> &
	ViewInput

type IssueOutput = Pick<
	WorkspaceDerivations,
	"narrowIssueListHeight" | "narrowIssueDetailHeight" | "issueListProps" | "showIssueSplit" | "issueJunctions" | "issueListNeedsScroll" | "narrowIssueListNeedsScroll"
>

export const computeIssueDerivations = (input: IssueInput): IssueOutput => {
	const narrowIssueListHeight = Math.max(1, Math.ceil((input.wideBodyHeight - 1) / 2))
	const narrowIssueDetailHeight = Math.max(1, input.wideBodyHeight - narrowIssueListHeight - 1)
	const issueFilterBarHeight = input.issueActiveFilterLabel ? ACTIVE_FILTER_BAR_HEIGHT : 0
	const wideIssueRowsHeight = Math.max(1, input.wideBodyHeight - issueFilterBarHeight)
	const narrowIssueRowsHeight = Math.max(1, narrowIssueListHeight - issueFilterBarHeight)
	const issueVisualLineCount = issueListVisualLineCount(input.issues, input.showIssueRepositoryGroups, input.issueLoadMoreSlotAvailable)
	const showIssueSplit = showsSplit(input, "issues")
	return {
		narrowIssueListHeight,
		narrowIssueDetailHeight,
		issueListProps: {
			issues: input.issues,
			selectedIndex: input.selectedIssueIndex,
			status: input.issuesStatus,
			error: input.issuesError,
			repository: input.selectedRepository,
			filterText: input.visibleFilterText,
			showFilterBar: false,
			isFilterEditing: input.filterMode,
			onSelectIssue: input.setSelectedIssueIndex,
			hasMore: input.issueLoadMoreSlotAvailable,
			isLoadingMore: input.isLoadingMoreIssues,
			loadedCount: input.loadedIssueCount,
			loadingIndicator: input.loadingIndicator,
			loadMoreSelected: input.loadMoreIssueRowSelected,
			onSelectLoadMore: input.onSelectLoadMoreIssues,
		},
		showIssueSplit,
		issueJunctions: showIssueSplit ? getIssueDetailJunctionRows(input.selectedIssue, input.rightPaneWidth) : [],
		issueListNeedsScroll: input.issuesStatus === "ready" && issueVisualLineCount > wideIssueRowsHeight,
		narrowIssueListNeedsScroll: input.issuesStatus === "ready" && issueVisualLineCount > narrowIssueRowsHeight,
	}
}
