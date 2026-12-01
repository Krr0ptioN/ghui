import { PullRequestRunsPane } from "../../../ui/runs/RunsPane.js"
import { usePullRequestSurfaceStore } from "../store.js"

export const RunsFeature = () => {
	const runs = usePullRequestSurfaceStore((state) => state.runs.runsView)
	const pullRequest = usePullRequestSurfaceStore((state) => state.pullRequest.selection.selectedPullRequest)
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const viewport = usePullRequestSurfaceStore((state) => state.layout.viewport)
	const appearance = usePullRequestSurfaceStore((state) => state.layout.appearance)
	if ((comments.commentsViewActive && comments.commentSubject !== null) || !runs.runsFullView || !pullRequest) return null

	return (
		<PullRequestRunsPane
			pullRequest={pullRequest}
			inDetail={runs.inDetail}
			runsState={runs.runsState}
			detailState={runs.detailState}
			runsSelection={runs.runsSelection}
			detailSelection={runs.detailSelection}
			detailRows={runs.detailRows}
			onSelectRow={runs.selectRow}
			onActivateRow={runs.activateRow}
			contentWidth={viewport.fullscreenContentWidth}
			height={viewport.wideBodyHeight}
			loadingIndicator={appearance.loadingIndicator}
			showScrollbar={viewport.showScrollbars}
		/>
	)
}
