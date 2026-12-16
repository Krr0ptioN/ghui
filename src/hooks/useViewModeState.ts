import { useAtomSet, useAtomValue } from "@effect/atom-react"
import { useAtomRegistry } from "@/hooks/useAtomRegistry.js"
import { detailScrollOffsetAtom } from "@/modules/items/detail/atoms.js"
import { activeWorkspacePageIdAtom, setWorkspacePagePath, visibleWorkspacePagePathAtom } from "@/app/router/pageRegistry.js"
import { pullRequestChecksActiveAtom, pullRequestChangesActiveAtom, pullRequestSummaryActiveAtom } from "@/modules/pull-requests/state/pageState.js"
import { useItemStateStore } from "@/modules/items/ItemState.js"
import { diffCommentRangeStartIndexAtom } from "@/modules/pull-requests/diff/atoms.js"

/**
 * The three full-screen view-mode flags plus the comments-view
 * selection cursor. Together they decide which sub-mode is showing
 * inside `PullRequestSurface` and which keymap layer is active.
 */
export const useViewModeState = () => {
	const registry = useAtomRegistry()
	if (!registry) throw new Error("Workspace page mode requires the Effect atom registry")
	const activePage = useAtomValue(activeWorkspacePageIdAtom)
	const issueDetail = useItemStateStore((state) => state.issueDetailFullView)
	const pullRequestSummaryActive = useAtomValue(pullRequestSummaryActiveAtom)
	const detailFullView = activePage === "pullRequests" ? pullRequestSummaryActive : issueDetail
	const setIssueDetail = useItemStateStore((state) => state.setIssueDetailFullView)
	const setDetailScrollOffset = useAtomSet(detailScrollOffsetAtom)
	const setDiffCommentRangeStartIndex = useAtomSet(diffCommentRangeStartIndexAtom)
	const diffFullView = useAtomValue(pullRequestChangesActiveAtom)
	const runsFullView = useAtomValue(pullRequestChecksActiveAtom)
	const setDiffFullView = (active: boolean) => {
		const currentPath = registry.get(visibleWorkspacePagePathAtom)
		if (active) setWorkspacePagePath(registry, "pullRequestChanges")
		else if (currentPath.at(-1) === "pullRequestChanges") setWorkspacePagePath(registry, "pullRequests")
	}
	const setRunsFullView = (active: boolean) => {
		const currentPath = registry.get(visibleWorkspacePagePathAtom)
		if (active) setWorkspacePagePath(registry, "pullRequestChecks")
		else if (currentPath.at(-1) === "pullRequestChecks") setWorkspacePagePath(registry, "pullRequests")
	}
	const setDetailFullView = (active: boolean) => {
		const currentPage = registry.get(activeWorkspacePageIdAtom)
		const currentPath = registry.get(visibleWorkspacePagePathAtom)
		if (currentPage === "pullRequests") {
			if (active) setWorkspacePagePath(registry, "pullRequestSummary")
			else if (currentPath.at(-1) === "pullRequestSummary") setWorkspacePagePath(registry, "pullRequests")
			return
		}
		setIssueDetail(active)
	}
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const setCommentsViewActive = useItemStateStore((state) => state.setCommentsViewActive)
	const resetItemPageModes = () => {
		setCommentsViewActive(false)
		setIssueDetail(false)
	}
	const resetPageModes = () => {
		resetItemPageModes()
		setDiffCommentRangeStartIndex(null)
		const currentPath = registry.get(visibleWorkspacePagePathAtom)
		if (currentPath[0] === "pullRequests" && currentPath.length > 1) setWorkspacePagePath(registry, "pullRequests")
	}
	return {
		detailFullView,
		setDetailFullView,
		setDetailScrollOffset,
		diffFullView,
		setDiffFullView,
		runsFullView,
		setRunsFullView,
		commentsViewActive,
		setCommentsViewActive,
		resetItemPageModes,
		resetPageModes,
		openIssueDetails: () => setIssueDetail(true),
		closeIssueDetails: () => setIssueDetail(false),
	}
}
