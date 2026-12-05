import { useAtomValue } from "@effect/atom-react"
import { orderedCommentsAtom } from "@/ui/comments/atoms.js"
import { CommentsPane } from "@/ui/CommentsPane.js"
import { usePullRequestSurfaceStore } from "@/surfaces/pullRequest/store.js"
import { useWorkspaceLayout } from "@/workspace/WorkspaceLayoutContext.js"
import { useItemStateStore } from "@/surfaces/item/ItemState.js"

export const CommentsFeature = () => {
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const selectedIndex = useItemStateStore((state) => state.commentsViewSelection)
	const orderedComments = useAtomValue(orderedCommentsAtom)
	const layout = useWorkspaceLayout((state) => state.layout)
	const showScrollbars = useWorkspaceLayout((state) => state.showScrollbars)
	const viewport = { ...layout, showScrollbars }
	const appearance = usePullRequestSurfaceStore((state) => state.environment.appearance)
	const isVisible = commentsViewActive && comments.commentSubject !== null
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
