import type { PullRequestItem } from "@/domain.js"
import type { LoadStatus } from "@/domain.js"
import type { RetryProgress } from "@/libs/items/retry.js"
import type { CloseModalState, PullRequestStateModalState, SubmitReviewModalState } from "@/ui/modals/types.js"
import type { MergeModalState } from "@/modules/pull-requests/index.js"
import type { RepositoryListItem } from "@/modules/repositories/ui/RepoList.js"
import type { WorkspaceFooterProps } from "@/app/shell/WorkspaceFooter.js"
import type { WorkspacePageId } from "@/app/router/pageRegistry.js"

export interface ComputeFooterPropsInput {
	readonly footerNotice: string | null
	readonly filterPlaceholder: string
	readonly detailFullView: boolean
	readonly diffFullView: boolean
	readonly diffCommentRangeActive: boolean
	readonly runsFullView: boolean
	readonly runsInDetail: boolean
	readonly commentsViewActive: boolean
	readonly activeWorkspacePageId: WorkspacePageId
	readonly selectedRepositoryItem: RepositoryListItem | null
	readonly selectedRepository: string | null
	readonly selectedPullRequest: PullRequestItem | null
	readonly pullRequestStatus: LoadStatus
	readonly issuesStatus: LoadStatus
	readonly isActiveSurfaceLoading: boolean
	readonly closeModal: CloseModalState
	readonly pullRequestStateModal: PullRequestStateModalState
	readonly mergeModal: MergeModalState
	readonly submitReviewModal: SubmitReviewModalState
	readonly loadingIndicator: string
	readonly retryProgress: RetryProgress
}

/**
 * Collapses 20 inline boolean computations the footer needs into one
 * derivation step. Means App.tsx renders `<WorkspaceFooter {...footerProps} />`
 * instead of a 26-line attribute list with embedded expressions.
 */
export const computeFooterProps = (input: ComputeFooterPropsInput): WorkspaceFooterProps => ({
	footerNotice: input.footerNotice,
	filterPlaceholder: input.filterPlaceholder,
	detailFullView: input.detailFullView,
	diffFullView: input.diffFullView,
	diffRangeActive: input.diffCommentRangeActive,
	runsFullView: input.runsFullView,
	runsInDetail: input.runsInDetail,
	commentsViewActive: input.commentsViewActive,
	canOpenRepository: input.activeWorkspacePageId === "repos" && input.selectedRepositoryItem !== null,
	canAddRepository: input.activeWorkspacePageId === "repos",
	canRemoveRepository: input.activeWorkspacePageId === "repos" && input.selectedRepositoryItem !== null,
	canCycleScopeFilter: input.selectedRepository !== null && (input.activeWorkspacePageId === "pullRequests" || input.activeWorkspacePageId === "issues"),
	canOpenDiff: input.activeWorkspacePageId === "pullRequests" && input.selectedPullRequest !== null,
	hasError: (input.activeWorkspacePageId === "pullRequests" && input.pullRequestStatus === "error") || (input.activeWorkspacePageId === "issues" && input.issuesStatus === "error"),
	isLoading: input.isActiveSurfaceLoading || input.closeModal.running || input.pullRequestStateModal.running || input.mergeModal.running || input.submitReviewModal.running,
	loadingIndicator: input.loadingIndicator,
	retryProgress: input.retryProgress,
})
