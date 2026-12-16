import { Divider } from "@/ui/primitives.js"
import { PaneGroup } from "@/ui/paneLayout.js"
import { usePullRequestSurfaceStore } from "@/modules/pull-requests/state/store.js"
import { DetailsPreviewFeature } from "@/modules/pull-requests/ui/details/DetailsPreviewFeature.js"
import { PullRequestListFeature } from "@/modules/pull-requests/ui/list/PullRequestListFeature.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import { useAtomValue } from "@effect/atom-react"
import { visibleWorkspacePagePathAtom } from "@/app/router/pageRegistry.js"
import { useItemStateStore } from "@/modules/items/ItemState.js"
import { pullRequestChangesActiveAtom, pullRequestChecksActiveAtom, pullRequestSummaryActiveAtom } from "@/modules/pull-requests/state/pageState.js"

export const SplitFeature = () => {
	const layout = useWorkspaceLayout((state) => state.layout)
	const detailJunctions = useWorkspaceLayout((state) => state.derivations.detailJunctions)
	const viewport = layout
	const panes = { ...layout, detailJunctions }
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const detailsFullView = useAtomValue(pullRequestSummaryActiveAtom)
	const diffFullView = useAtomValue(pullRequestChangesActiveAtom)
	const runsFullView = useAtomValue(pullRequestChecksActiveAtom)
	const activePage = useAtomValue(visibleWorkspacePagePathAtom).at(-1)
	if ((commentsViewActive && comments.commentSubject !== null) || runsFullView || diffFullView || detailsFullView || activePage === "pullRequestCommits") return null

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
