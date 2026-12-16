import type { IssueItem, PullRequestItem } from "@/domain.js"
import type { WorkspaceTopLevelPageId } from "@/app/router/pageRegistry.js"
import type { RepositoryListItem } from "@/modules/repositories/ui/RepoList.js"

export interface UseListSelectionSteppingInput {
	readonly activeWorkspacePageId: WorkspaceTopLevelPageId
	readonly visiblePullRequests: readonly PullRequestItem[]
	readonly issues: readonly IssueItem[]
	readonly repositoryItems: readonly RepositoryListItem[]
	readonly loadMoreSlotAvailable: boolean
	readonly issueLoadMoreSlotAvailable: boolean
	readonly groupStarts: readonly number[]
	readonly getCurrentGroupIndex: (current: number) => number
	readonly setSelectedIndex: (next: number | ((current: number) => number)) => void
	readonly setSelectedIssueIndex: (next: number | ((current: number) => number)) => void
	readonly setSelectedRepositoryIndex: (next: number | ((current: number) => number)) => void
}

export interface ListSelectionStepping {
	readonly stepSelected: (delta: number) => void
	readonly stepSelectedDown: (count?: number) => void
	readonly stepSelectedUp: (count?: number) => void
	readonly stepSelectedDownWithLoadMore: () => void
	readonly stepSelectedUpWrap: () => void
	readonly moveSelectedToPreviousGroup: () => void
	readonly moveSelectedToNextGroup: () => void
}

/**
 * Movement helpers shared across surfaces. Each helper routes to the right
 * list (repo/issue/PR) based on `activeWorkspacePageId`.
 *
 * For the PR list, when `loadMoreSlotAvailable` is true the valid index range
 * is `[0, visiblePullRequests.length]` — one past the last PR represents the
 * load-more pseudo-row. Stepping down past the tail lands on it; pressing
 * Enter there triggers `loadMorePullRequests` via the keymap layer (not from
 * here). j-wrap behaviour at the very bottom wraps to 0 like before.
 *
 * Up-stepping never wraps — PR/Issue lists are long and load lazily, so wrap-
 * to-bottom would jump past unloaded rows.
 */
export const useListSelectionStepping = ({
	activeWorkspacePageId,
	visiblePullRequests,
	issues,
	repositoryItems,
	loadMoreSlotAvailable,
	issueLoadMoreSlotAvailable,
	groupStarts,
	getCurrentGroupIndex,
	setSelectedIndex,
	setSelectedIssueIndex,
	setSelectedRepositoryIndex,
}: UseListSelectionSteppingInput): ListSelectionStepping => {
	const prMaxIndex = () => Math.max(0, visiblePullRequests.length - 1 + (loadMoreSlotAvailable ? 1 : 0))
	const issueMaxIndex = () => Math.max(0, issues.length - 1 + (issueLoadMoreSlotAvailable ? 1 : 0))
	const moveSelectedToPreviousGroup = () =>
		setSelectedIndex((current) => {
			if (activeWorkspacePageId !== "pullRequests") return current
			if (visiblePullRequests.length === 0 || groupStarts.length === 0) return 0
			const currentGroup = getCurrentGroupIndex(current)
			if (currentGroup <= 0) return groupStarts[groupStarts.length - 1]!
			return groupStarts[currentGroup - 1]!
		})
	const moveSelectedToNextGroup = () =>
		setSelectedIndex((current) => {
			if (activeWorkspacePageId !== "pullRequests") return current
			if (visiblePullRequests.length === 0 || groupStarts.length === 0) return 0
			const currentGroup = getCurrentGroupIndex(current)
			if (currentGroup >= groupStarts.length - 1) return groupStarts[0]!
			return groupStarts[currentGroup + 1]!
		})
	const wrapDown = (length: number, maxIndex: number, setIndex: (next: (current: number) => number) => void) => {
		setIndex((current) => (length === 0 ? 0 : current >= maxIndex ? 0 : current + 1))
	}
	const selectionActionsBySurface = {
		repos: {
			step: (delta: number) => setSelectedRepositoryIndex((current) => (repositoryItems.length === 0 ? 0 : Math.max(0, Math.min(repositoryItems.length - 1, current + delta)))),
			stepDownWithWrap: () => wrapDown(repositoryItems.length, repositoryItems.length - 1, setSelectedRepositoryIndex),
			stepUpWithClamp: () => setSelectedRepositoryIndex((current) => Math.max(0, current - 1)),
		},
		pullRequests: {
			step: (delta: number) => setSelectedIndex((current) => (visiblePullRequests.length === 0 ? 0 : Math.max(0, Math.min(prMaxIndex(), current + delta)))),
			stepDownWithWrap: () => wrapDown(visiblePullRequests.length, prMaxIndex(), setSelectedIndex),
			stepUpWithClamp: () => setSelectedIndex((current) => Math.max(0, current - 1)),
		},
		issues: {
			step: (delta: number) => setSelectedIssueIndex((current) => (issues.length === 0 ? 0 : Math.max(0, Math.min(issueMaxIndex(), current + delta)))),
			stepDownWithWrap: () => wrapDown(issues.length, issueMaxIndex(), setSelectedIssueIndex),
			stepUpWithClamp: () => setSelectedIssueIndex((current) => Math.max(0, current - 1)),
		},
		reviews: { step: () => {}, stepDownWithWrap: () => {}, stepUpWithClamp: () => {} },
	} satisfies Record<WorkspaceTopLevelPageId, { step: (delta: number) => void; stepDownWithWrap: () => void; stepUpWithClamp: () => void }>
	const selectionActions = selectionActionsBySurface[activeWorkspacePageId]
	const stepSelected = (delta: number) => selectionActions.step(delta)
	const stepSelectedDown = (count = 1) => stepSelected(count)
	const stepSelectedUp = (count = 1) => stepSelected(-count)
	const stepSelectedDownWithLoadMore = () => selectionActions.stepDownWithWrap()
	const stepSelectedUpWrap = () => selectionActions.stepUpWithClamp()

	return { stepSelected, stepSelectedDown, stepSelectedUp, stepSelectedDownWithLoadMore, stepSelectedUpWrap, moveSelectedToPreviousGroup, moveSelectedToNextGroup }
}
