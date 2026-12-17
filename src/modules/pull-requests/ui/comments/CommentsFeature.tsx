import { useAtomValue } from "@effect/atom-react"
import { orderedCommentsAtom } from "@/modules/items/comments/atoms.js"
import { CommentsPane } from "@/modules/items/comments/CommentsPane.js"
import { usePullRequestSurfaceStore } from "@/modules/pull-requests/state/store.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import { useItemStateStore } from "@/modules/items/ItemState.js"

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
