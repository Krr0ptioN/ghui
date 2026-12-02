import { DetailBody, DetailHeader, DetailsPane, DETAIL_BODY_SCROLL_LIMIT } from "../../../ui/DetailsPane.js"
import { Filler, PlainLine } from "../../../ui/primitives.js"
import { colors } from "../../../ui/colors.js"
import { usePullRequestSurfaceStore } from "../store.js"
import { useDiffFeatureStore } from "../diff/store.js"
import { useDiffConflictSummaries } from "../diff/DiffFeature.js"
import { useDetailsState } from "./useDetailsState.js"

export const DetailsFeature = () => {
	const viewport = usePullRequestSurfaceStore((state) => state.layout.viewport)
	const detailSizing = usePullRequestSurfaceStore((state) => state.layout.detailSizing)
	const appearance = usePullRequestSurfaceStore((state) => state.layout.appearance)
	const scrollRefs = usePullRequestSurfaceStore((state) => state.layout.scrollRefs)
	const links = usePullRequestSurfaceStore((state) => state.layout.links)
	const { details, placeholderContent, pullRequest, isFullScreen, isLoading, hasError } = useDetailsState()
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const diffFullView = useDiffFeatureStore((state) => state.diffFullView)
	const runsFullView = usePullRequestSurfaceStore((state) => state.runs.fullScreenActive)
	const { selectedComments, selectedCommentsStatus } = comments
	const mergeConflictSummaries = useDiffConflictSummaries()
	if (!isFullScreen || (comments.commentsViewActive && comments.commentSubject !== null) || runsFullView || diffFullView) return null

	if (hasError && pullRequest) {
		return (
			<box flexGrow={1} flexDirection="column">
				<DetailHeader
					pullRequest={pullRequest}
					contentWidth={viewport.fullscreenContentWidth}
					paneWidth={viewport.contentWidth}
					loadingIndicator={appearance.loadingIndicator}
					showChecks={false}
					comments={selectedComments}
					commentsStatus={selectedCommentsStatus}
					mergeConflictSummaries={mergeConflictSummaries}
				/>
				<PlainLine text="- Could not load pull request details." fg={colors.error} />
				<PlainLine text={`- ${details.hydrationError ?? ""}`} fg={colors.muted} />
				<Filler rows={Math.max(0, viewport.wideBodyHeight - detailSizing.fullscreenDetailHeaderHeight - 2)} prefix="detail-error-full" />
			</box>
		)
	}

	if (isLoading && pullRequest) {
		return (
			<box flexGrow={1} flexDirection="column">
				<DetailHeader
					pullRequest={pullRequest}
					contentWidth={viewport.fullscreenContentWidth}
					paneWidth={viewport.contentWidth}
					loadingIndicator={appearance.loadingIndicator}
					showChecks={viewport.isWideLayout}
					comments={selectedComments}
					commentsStatus={selectedCommentsStatus}
					mergeConflictSummaries={mergeConflictSummaries}
				/>
				<DetailBody
					pullRequest={pullRequest}
					contentWidth={viewport.fullscreenContentWidth}
					bodyLines={Math.max(1, viewport.wideBodyHeight - detailSizing.fullscreenDetailHeaderHeight)}
					loadingIndicator={appearance.loadingIndicator}
					themeId={appearance.themeId}
					themeGeneration={appearance.systemThemeGeneration}
				/>
			</box>
		)
	}

	return (
		<box flexGrow={1} flexDirection="column">
			{pullRequest ? (
				<>
					<DetailHeader
						pullRequest={pullRequest}
						contentWidth={viewport.fullscreenContentWidth}
						paneWidth={viewport.contentWidth}
						loadingIndicator={appearance.loadingIndicator}
						comments={selectedComments}
						commentsStatus={selectedCommentsStatus}
						mergeConflictSummaries={mergeConflictSummaries}
					/>
					<scrollbox
						ref={scrollRefs.detailScrollRef}
						focusable={false}
						flexGrow={1}
						verticalScrollbarOptions={{ visible: viewport.showScrollbars && detailSizing.fullscreenDetailBodyScrollable }}
					>
						<DetailBody
							pullRequest={pullRequest}
							contentWidth={viewport.fullscreenContentWidth}
							bodyLines={detailSizing.fullscreenBodyLines}
							bodyLineLimit={DETAIL_BODY_SCROLL_LIMIT}
							loadingIndicator={appearance.loadingIndicator}
							themeId={appearance.themeId}
							themeGeneration={appearance.systemThemeGeneration}
							{...(links.onLinkOpen ? { onLinkOpen: links.onLinkOpen } : {})}
						/>
					</scrollbox>
				</>
			) : (
				<DetailsPane
					pullRequest={null}
					contentWidth={viewport.fullscreenContentWidth}
					paneWidth={viewport.contentWidth}
					placeholderContent={placeholderContent}
					loadingIndicator={appearance.loadingIndicator}
					themeId={appearance.themeId}
					themeGeneration={appearance.systemThemeGeneration}
					{...(links.onLinkOpen ? { onLinkOpen: links.onLinkOpen } : {})}
				/>
			)}
		</box>
	)
}
