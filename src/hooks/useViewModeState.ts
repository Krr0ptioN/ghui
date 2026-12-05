import { RegistryContext, useAtomSet, useAtomValue } from "@effect/atom-react"
import { useContext } from "react"
import { detailScrollOffsetAtom } from "../ui/detail/atoms.js"
import { activeWorkspacePageIdAtom, setWorkspacePagePath, visibleWorkspacePagePathAtom } from "../workspace/pageRegistry.js"
import { pullRequestChecksActiveAtom, pullRequestChangesActiveAtom, pullRequestSummaryActiveAtom } from "../surfaces/pullRequest/pageState.js"
import { useItemStateStore } from "../surfaces/item/ItemState.js"
import { diffCommentRangeStartIndexAtom } from "../ui/diff/atoms.js"

/**
 * The three full-screen view-mode flags plus the comments-view
 * selection cursor. Together they decide which sub-mode is showing
 * inside `PullRequestSurface` and which keymap layer is active.
 */
export const useViewModeState = () => {
	const registry = useContext(RegistryContext)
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
