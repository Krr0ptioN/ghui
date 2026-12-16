import { ActiveFilterBar, ACTIVE_FILTER_BAR_HEIGHT } from "@/ui/ActiveFilterBar.js"
import { Divider } from "@/ui/primitives.js"
import { PullRequestList } from "@/modules/pull-requests/ui/PullRequestList.js"
import { usePullRequestSurfaceStore } from "@/modules/pull-requests/state/store.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"

export const PullRequestListFeature = () => {
	const layout = useWorkspaceLayout((state) => state.layout)
	const widePullRequestListHeight = useWorkspaceLayout((state) => state.derivations.widePullRequestListHeight)
	const narrowPullRequestListHeight = useWorkspaceLayout((state) => state.derivations.narrowPullRequestListHeight)
	const narrowPullRequestRowsHeight = useWorkspaceLayout((state) => state.derivations.narrowPullRequestRowsHeight)
	const widePullRequestListNeedsScroll = useWorkspaceLayout((state) => state.derivations.widePullRequestListNeedsScroll)
	const narrowPullRequestListNeedsScroll = useWorkspaceLayout((state) => state.derivations.narrowPullRequestListNeedsScroll)
	const showScrollbars = useWorkspaceLayout((state) => state.showScrollbars)
	const viewport = { ...layout, showScrollbars }
	const panes = layout
	const scrollRefs = usePullRequestSurfaceStore((state) => state.environment.scrollRefs)
	const pullRequestList = usePullRequestSurfaceStore((state) => state.pullRequest.list)
	const filterBar = pullRequestList.activeFilterLabel ? (
		<box height={ACTIVE_FILTER_BAR_HEIGHT} flexDirection="column">
			<box paddingLeft={viewport.sectionPadding} paddingRight={viewport.isWideLayout ? 0 : viewport.sectionPadding}>
				<ActiveFilterBar label={pullRequestList.activeFilterLabel} width={viewport.isWideLayout ? panes.leftContentWidth : viewport.fullscreenContentWidth} />
			</box>
			<Divider width={viewport.isWideLayout ? panes.leftPaneWidth : viewport.contentWidth} />
		</box>
	) : null
	const contentWidth = viewport.isWideLayout ? panes.leftContentWidth : viewport.fullscreenContentWidth
	const rows = (
		<box paddingLeft={viewport.sectionPadding} paddingRight={viewport.isWideLayout ? 0 : viewport.sectionPadding}>
			<PullRequestList key={`${viewport.isWideLayout ? "wide" : "narrow"}-${contentWidth}`} {...pullRequestList.prListProps} contentWidth={contentWidth} />
		</box>
	)
	const height = viewport.isWideLayout ? widePullRequestListHeight : narrowPullRequestRowsHeight
	const needsScroll = viewport.isWideLayout ? widePullRequestListNeedsScroll : narrowPullRequestListNeedsScroll

	return (
		<box height={viewport.isWideLayout ? viewport.wideBodyHeight : narrowPullRequestListHeight} flexDirection="column">
			{filterBar}
			{needsScroll ? (
				<scrollbox ref={scrollRefs.prListScrollRef} focusable={false} height={height} flexGrow={0} verticalScrollbarOptions={{ visible: viewport.showScrollbars }}>
					{rows}
				</scrollbox>
			) : (
				<box height={height} flexDirection="column">
					{rows}
				</box>
			)}
		</box>
	)
}
