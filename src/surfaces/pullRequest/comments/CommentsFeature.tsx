import { useAtomValue } from "@effect/atom-react"
import { orderedCommentsAtom } from "../../../ui/comments/atoms.js"
import { CommentsPane } from "../../../ui/CommentsPane.js"
import { usePullRequestSurfaceStore } from "../store.js"

export const CommentsFeature = () => {
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const orderedComments = useAtomValue(orderedCommentsAtom)
	const viewport = usePullRequestSurfaceStore((state) => state.layout.viewport)
	const appearance = usePullRequestSurfaceStore((state) => state.layout.appearance)
	const isVisible = comments.commentsViewActive && comments.commentSubject !== null
	if (!isVisible) return null

	return (
		<CommentsPane
			item={comments.commentSubject!}
			comments={comments.selectedComments}
			orderedComments={orderedComments}
			loadState={comments.selectedCommentsLoadState}
			selectedIndex={comments.commentsViewSelection}
			contentWidth={viewport.fullscreenContentWidth}
			paneWidth={viewport.contentWidth}
			height={viewport.wideBodyHeight}
			loadingIndicator={appearance.loadingIndicator}
			themeGeneration={appearance.systemThemeGeneration}
			showScrollbar={viewport.showScrollbars}
		/>
	)
}
