import { Divider } from "@/ui/primitives.js"
import { PaneGroup } from "@/ui/paneLayout.js"
import { usePullRequestSurfaceStore } from "@/surfaces/pullRequest/store.js"
import { DetailsPreviewFeature } from "@/surfaces/pullRequest/details/DetailsPreviewFeature.js"
import { PullRequestListFeature } from "@/surfaces/pullRequest/list/PullRequestListFeature.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import { useAtomValue } from "@effect/atom-react"
import { visibleWorkspacePagePathAtom } from "@/app/router/pageRegistry.js"
import { useItemStateStore } from "@/surfaces/item/ItemState.js"
import { pullRequestChangesActiveAtom, pullRequestChecksActiveAtom, pullRequestSummaryActiveAtom } from "@/surfaces/pullRequest/pageState.js"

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
