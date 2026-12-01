import { ActiveFilterBar, ACTIVE_FILTER_BAR_HEIGHT } from "../../../ui/ActiveFilterBar.js"
import { Divider } from "../../../ui/primitives.js"
import { PullRequestList } from "../../../ui/PullRequestList.js"
import { usePullRequestSurfaceStore } from "../store.js"

export const PullRequestListFeature = () => {
	const viewport = usePullRequestSurfaceStore((state) => state.layout.viewport)
	const panes = usePullRequestSurfaceStore((state) => state.layout.panes)
	const listSizing = usePullRequestSurfaceStore((state) => state.layout.listSizing)
	const scrollRefs = usePullRequestSurfaceStore((state) => state.layout.scrollRefs)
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
	const height = viewport.isWideLayout ? listSizing.widePullRequestListHeight : listSizing.narrowPullRequestRowsHeight
	const needsScroll = viewport.isWideLayout ? listSizing.widePullRequestListNeedsScroll : listSizing.narrowPullRequestListNeedsScroll

	return (
		<box height={viewport.isWideLayout ? viewport.wideBodyHeight : listSizing.narrowPullRequestListHeight} flexDirection="column">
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
