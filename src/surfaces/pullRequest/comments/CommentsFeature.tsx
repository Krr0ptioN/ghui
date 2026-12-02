import { useAtomValue } from "@effect/atom-react"
import { commentsViewSelectionAtom, orderedCommentsAtom } from "../../../ui/comments/atoms.js"
import { CommentsPane } from "../../../ui/CommentsPane.js"
import { usePullRequestSurfaceStore } from "../store.js"
import { useWorkspaceLayout } from "../../../workspace/WorkspaceLayoutContext.js"

export const CommentsFeature = () => {
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const orderedComments = useAtomValue(orderedCommentsAtom)
	const selectedIndex = useAtomValue(commentsViewSelectionAtom)
	const layout = useWorkspaceLayout((state) => state.layout)
	const showScrollbars = useWorkspaceLayout((state) => state.showScrollbars)
	const viewport = { ...layout, showScrollbars }
	const appearance = usePullRequestSurfaceStore((state) => state.environment.appearance)
	const isVisible = comments.commentsViewActive && comments.commentSubject !== null
	if (!isVisible) return null

	return (
		<CommentsPane
			item={comments.commentSubject!}
			comments={comments.selectedComments}
			orderedComments={orderedComments}
			loadState={comments.selectedCommentsLoadState}
			selectedIndex={selectedIndex}
			contentWidth={viewport.fullscreenContentWidth}
			paneWidth={viewport.contentWidth}
			height={viewport.wideBodyHeight}
			loadingIndicator={appearance.loadingIndicator}
			themeGeneration={appearance.systemThemeGeneration}
			showScrollbar={viewport.showScrollbars}
		/>
	)
}
