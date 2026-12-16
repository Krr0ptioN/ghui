import { PullRequestRunsPane } from "@/modules/pull-requests/runs/RunsPane.js"
import { usePullRequestSurfaceStore } from "@/modules/pull-requests/state/store.js"
import { RunsFeatureProvider, useRunsFeatureStore } from "@/modules/pull-requests/ui/runs/store.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import { useAtomValue } from "@effect/atom-react"
import { useItemStateStore } from "@/modules/items/ItemState.js"
import { pullRequestChecksActiveAtom } from "@/modules/pull-requests/state/pageState.js"

export const RunsFeature = () => {
	const runs = useRunsFeatureStore((state) => state)
	const runsFullView = useAtomValue(pullRequestChecksActiveAtom)
	const pullRequest = usePullRequestSurfaceStore((state) => state.pullRequest.selection.selectedPullRequest)
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const layout = useWorkspaceLayout((state) => state.layout)
	const showScrollbars = useWorkspaceLayout((state) => state.showScrollbars)
	const viewport = { ...layout, showScrollbars }
	const appearance = usePullRequestSurfaceStore((state) => state.environment.appearance)
	if ((commentsViewActive && comments.commentSubject !== null) || !runsFullView || !pullRequest) return null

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
