import { useAtomRegistry } from "@/hooks/useAtomRegistry.js"
import type { IssueItem, PullRequestItem } from "@/domain.js"
import { orderedCommentsAtom, selectedCommentsAtom } from "@/modules/items/comments/atoms.js"
import { selectedIssueAtom } from "@/modules/issues/state/atoms.js"
import { selectedPullRequestAtom } from "@/modules/pull-requests/state/atoms.js"
import { activeWorkspacePageIdAtom, setWorkspacePagePath } from "@/app/router/pageRegistry.js"
import { errorMessage } from "@/common/error/index.js"
import { useCommentsViewSelectionActions } from "@/modules/items/comments/useCommentsViewSelectionActions.js"
import { useItemStateApi, useItemStateStore } from "@/modules/items/ItemState.js"

export interface UseCommentsViewActionsInput {
	readonly loadPullRequestComments: (pr: PullRequestItem, force?: boolean) => void
	readonly loadIssueComments: (issue: IssueItem, force?: boolean) => void
	readonly openNewIssueCommentModal: () => void
	readonly openReplyToSelectedComment: () => void
	readonly openUrl: (url: string) => Promise<unknown>
	readonly flashNotice: (msg: string) => void
}

export interface CommentsViewActions {
	readonly openCommentsView: () => void
	readonly closeCommentsView: () => void
	readonly moveCommentsSelection: (delta: number) => void
	readonly setCommentsSelection: (index: number) => void
	readonly confirmCommentSelection: () => void
	readonly openSelectedCommentInBrowser: () => void
	readonly refreshSelectedComments: () => void
}

/**
 * Imperative actions for the full-screen comments view. The view shows
 * either a PR's or an issue's comments; each action picks the right
 * subject based on `activeWorkspacePageId`. j/k navigates the visual
 * (threaded) order via `commentsRowCount`, which accounts for reply
 * indentation and the trailing "new comment" placeholder row.
 */
export const useCommentsViewActions = ({
	loadPullRequestComments,
	loadIssueComments,
	openNewIssueCommentModal,
	openReplyToSelectedComment,
	openUrl,
	flashNotice,
}: UseCommentsViewActionsInput): CommentsViewActions => {
	const registry = useAtomRegistry()
	if (!registry) throw new Error("Comments actions require the Effect atom registry")
	const itemState = useItemStateApi()
	const setCommentsViewActive = useItemStateStore((state) => state.setCommentsViewActive)
	const setIssueDetailFullView = useItemStateStore((state) => state.setIssueDetailFullView)
	const { moveCommentsSelection, setCommentsSelection, closeCommentsView } = useCommentsViewSelectionActions()
	const openCommentsView = () => {
		const activeWorkspacePageId = registry.get(activeWorkspacePageIdAtom)
		if (activeWorkspacePageId === "issues") {
			const selectedIssue = registry.get(selectedIssueAtom)
			if (!selectedIssue) return
			loadIssueComments(selectedIssue, true)
		} else {
			const selectedPullRequest = registry.get(selectedPullRequestAtom)
			if (!selectedPullRequest) return
			loadPullRequestComments(selectedPullRequest, true)
		}
		setCommentsViewActive(true)
		setIssueDetailFullView(false)
		setWorkspacePagePath(registry, activeWorkspacePageId === "pullRequests" ? "pullRequests" : "issues")
		setCommentsSelection(0)
	}

	const confirmCommentSelection = () => {
		if (itemState.getState().commentsViewSelection >= registry.get(selectedCommentsAtom).length) {
			openNewIssueCommentModal()
			return
		}
		openReplyToSelectedComment()
	}

	const openSelectedCommentInBrowser = () => {
		const comment = registry.get(orderedCommentsAtom)[itemState.getState().commentsViewSelection]?.comment
		if (!comment?.url) return
		void openUrl(comment.url)
			.then(() => flashNotice(`Opened ${comment.url}`))
			.catch((error) => flashNotice(errorMessage(error)))
	}

	const refreshSelectedComments = () => {
		const activeWorkspacePageId = registry.get(activeWorkspacePageIdAtom)
		if (activeWorkspacePageId === "issues") {
			const selectedIssue = registry.get(selectedIssueAtom)
			if (selectedIssue) loadIssueComments(selectedIssue, true)
		} else {
			const selectedPullRequest = registry.get(selectedPullRequestAtom)
			if (selectedPullRequest) loadPullRequestComments(selectedPullRequest, true)
		}
	}

	return { openCommentsView, closeCommentsView, moveCommentsSelection, setCommentsSelection, confirmCommentSelection, openSelectedCommentInBrowser, refreshSelectedComments }
}
