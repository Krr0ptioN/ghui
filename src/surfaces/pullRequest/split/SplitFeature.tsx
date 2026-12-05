import { Divider } from "../../../ui/primitives.js"
import { PaneGroup } from "../../../ui/paneLayout.js"
import { usePullRequestSurfaceStore } from "../store.js"
import { useDiffFeatureStore } from "../diff/store.js"
import { DetailsPreviewFeature } from "../details/DetailsPreviewFeature.js"
import { PullRequestListFeature } from "../list/PullRequestListFeature.js"
import { useWorkspaceLayout } from "../../../workspace/WorkspaceLayoutContext.js"
import { useAtomValue } from "@effect/atom-react"
import { visibleWorkspacePagePathAtom } from "../../../workspace/pageRegistry.js"

export const SplitFeature = () => {
	const layout = useWorkspaceLayout((state) => state.layout)
	const detailJunctions = useWorkspaceLayout((state) => state.derivations.detailJunctions)
	const viewport = layout
	const panes = { ...layout, detailJunctions }
	const detailsFullView = usePullRequestSurfaceStore((state) => state.pullRequest.detailView.fullScreen)
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const diffFullView = useDiffFeatureStore((state) => state.diffFullView)
	const runsFullView = usePullRequestSurfaceStore((state) => state.runs.fullScreenActive)
	const activePage = useAtomValue(visibleWorkspacePagePathAtom).at(-1)
	if ((comments.commentsViewActive && comments.commentSubject !== null) || runsFullView || diffFullView || detailsFullView || activePage === "pullRequestCommits") return null

	if (viewport.isWideLayout) {
		return (
			<PaneGroup direction="horizontal" height={viewport.wideBodyHeight} width={viewport.contentWidth}>
				<PaneGroup.Pane size={panes.leftPaneWidth}>
					<PullRequestListFeature />
				</PaneGroup.Pane>
				<PaneGroup.Separator junctionRows={panes.detailJunctions} />
				<PaneGroup.Pane size={panes.rightPaneWidth}>
					<DetailsPreviewFeature />
				</PaneGroup.Pane>
			</PaneGroup>
		)
	}

	return (
		<box key="narrow-main" height={viewport.wideBodyHeight} flexDirection="column">
			<PullRequestListFeature />
			<Divider width={viewport.contentWidth} />
			<DetailsPreviewFeature />
		</box>
	)
}
