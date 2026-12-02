import { PullRequestRunsPane } from "../../../ui/runs/RunsPane.js"
import { usePullRequestSurfaceStore } from "../store.js"
import { RunsFeatureProvider, useRunsFeatureStore } from "./store.js"

export const RunsFeature = () => {
	const runs = useRunsFeatureStore((state) => state)
	const runsFullView = usePullRequestSurfaceStore((state) => state.runs.fullScreenActive)
	const pullRequest = usePullRequestSurfaceStore((state) => state.pullRequest.selection.selectedPullRequest)
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const viewport = usePullRequestSurfaceStore((state) => state.layout.viewport)
	const appearance = usePullRequestSurfaceStore((state) => state.layout.appearance)
	if ((comments.commentsViewActive && comments.commentSubject !== null) || !runsFullView || !pullRequest) return null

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

export const RunsFeatureCompound = Object.assign(RunsFeature, { Provider: RunsFeatureProvider })
