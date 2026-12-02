import { RegistryContext, useAtomSet } from "@effect/atom-react"
import { useContext } from "react"
import type { IssueItem, PullRequestItem } from "../domain.js"
import { commentsRowCountAtom, commentsViewActiveAtom, commentsViewSelectionAtom, selectedCommentsAtom, selectedOrderedCommentAtom } from "../ui/comments/atoms.js"
import { detailFullViewAtom } from "../ui/detail/atoms.js"
import { diffFullViewAtom } from "../ui/diff/atoms.js"
import { selectedIssueAtom } from "../ui/issues/atoms.js"
import { selectedPullRequestAtom } from "../ui/pullRequests/atoms.js"
import { workspaceSurfaceAtom } from "../workspace/atoms.js"
import { errorMessage } from "../errors.js"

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
 * subject based on `activeWorkspaceSurface`. j/k navigates the visual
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
	const setCommentsViewSelection = useAtomSet(commentsViewSelectionAtom)
	const setCommentsViewActive = useAtomSet(commentsViewActiveAtom)
	const setDetailFullView = useAtomSet(detailFullViewAtom)
	const setDiffFullView = useAtomSet(diffFullViewAtom)
	const openCommentsView = () => {
		const activeWorkspaceSurface = registry.get(workspaceSurfaceAtom)
		if (activeWorkspaceSurface === "issues") {
			const selectedIssue = registry.get(selectedIssueAtom)
			if (!selectedIssue) return
			loadIssueComments(selectedIssue, true)
		} else {
			const selectedPullRequest = registry.get(selectedPullRequestAtom)
			if (!selectedPullRequest) return
			loadPullRequestComments(selectedPullRequest, true)
		}
		setCommentsViewActive(true)
		setDetailFullView(false)
		setDiffFullView(false)
		setCommentsViewSelection(0)
	}

	const closeCommentsView = () => setCommentsViewActive(false)

	const moveCommentsSelection = (delta: number) =>
		setCommentsViewSelection((current) => {
			const max = registry.get(commentsRowCountAtom) - 1
			return Math.max(0, Math.min(max, current + delta))
		})

	const setCommentsSelection = (index: number) => {
		const max = registry.get(commentsRowCountAtom) - 1
		setCommentsViewSelection(Math.max(0, Math.min(max, index)))
	}

	const confirmCommentSelection = () => {
		if (registry.get(commentsViewSelectionAtom) >= registry.get(selectedCommentsAtom).length) {
			openNewIssueCommentModal()
			return
		}
		openReplyToSelectedComment()
	}

	const openSelectedCommentInBrowser = () => {
		const comment = registry.get(selectedOrderedCommentAtom)
		if (!comment?.url) return
		void openUrl(comment.url)
			.then(() => flashNotice(`Opened ${comment.url}`))
			.catch((error) => flashNotice(errorMessage(error)))
	}

	const refreshSelectedComments = () => {
		const activeWorkspaceSurface = registry.get(workspaceSurfaceAtom)
		if (activeWorkspaceSurface === "issues") {
			const selectedIssue = registry.get(selectedIssueAtom)
			if (selectedIssue) loadIssueComments(selectedIssue, true)
		} else {
			const selectedPullRequest = registry.get(selectedPullRequestAtom)
			if (selectedPullRequest) loadPullRequestComments(selectedPullRequest, true)
		}
	}

	return { openCommentsView, closeCommentsView, moveCommentsSelection, setCommentsSelection, confirmCommentSelection, openSelectedCommentInBrowser, refreshSelectedComments }
}
