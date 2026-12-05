import { RegistryContext } from "@effect/atom-react"
import { useContext } from "react"
import type { IssueItem, PullRequestItem } from "@/domain.js"
import { orderedCommentsAtom, selectedCommentsAtom } from "@/ui/comments/atoms.js"
import { selectedIssueAtom } from "@/ui/issues/atoms.js"
import { selectedPullRequestAtom } from "@/ui/pullRequests/atoms.js"
import { activeWorkspacePageIdAtom, setWorkspacePagePath } from "@/workspace/pageRegistry.js"
import { errorMessage } from "@/common/error/index.js"
import { useCommentsViewSelectionActions } from "@/ui/comments/useCommentsViewSelectionActions.js"
import { useItemStateApi, useItemStateStore } from "@/surfaces/item/ItemState.js"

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
	const registry = useContext(RegistryContext)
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
