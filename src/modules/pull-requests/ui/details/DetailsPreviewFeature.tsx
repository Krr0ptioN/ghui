import { DETAIL_BODY_SCROLL_LIMIT, DetailBody, DetailHeader, DetailPlaceholder, DetailsPane } from "@/modules/items/detail/DetailsPane.js"
import { colors } from "@/libs/theme/index.js"
import { Filler, PlainLine } from "@/ui/primitives.js"
import { usePullRequestSurfaceStore } from "@/modules/pull-requests/state/store.js"
import { useDiffConflictSummaries } from "@/modules/pull-requests/ui/diff/DiffFeature.js"
import { useDetailsState } from "@/modules/pull-requests/ui/details/useDetailsState.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import { useAtomValue } from "@effect/atom-react"
import { useItemStateStore } from "@/modules/items/ItemState.js"
import { pullRequestChangesActiveAtom, pullRequestChecksActiveAtom } from "@/modules/pull-requests/state/pageState.js"

export const DetailsPreviewFeature = () => {
	const layout = useWorkspaceLayout((state) => state.layout)
	const showScrollbars = useWorkspaceLayout((state) => state.showScrollbars)
	const wideDetailHeaderHeight = useWorkspaceLayout((state) => state.derivations.wideDetailHeaderHeight)
	const wideDetailBodyScrollable = useWorkspaceLayout((state) => state.derivations.wideDetailBodyScrollable)
	const narrowDetailsPaneHeight = useWorkspaceLayout((state) => state.derivations.narrowDetailsPaneHeight)
	const narrowPreviewBodyHeight = useWorkspaceLayout((state) => state.derivations.narrowPreviewBodyHeight)
	const narrowPreviewBodyScrollable = useWorkspaceLayout((state) => state.derivations.narrowPreviewBodyScrollable)
	const viewport = { ...layout, showScrollbars }
	const panes = layout
	const appearance = usePullRequestSurfaceStore((state) => state.environment.appearance)
	const scrollRefs = usePullRequestSurfaceStore((state) => state.environment.scrollRefs)
	const links = usePullRequestSurfaceStore((state) => state.environment.links)
	const { details, placeholderContent, pullRequest: selectedPullRequest, isFullScreen, isLoading, hasError } = useDetailsState()
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const runsFullView = useAtomValue(pullRequestChecksActiveAtom)
	const diffFullView = useAtomValue(pullRequestChangesActiveAtom)
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const { selectedComments, selectedCommentsStatus } = comments
	const mergeConflictSummaries = useDiffConflictSummaries()
	if ((commentsViewActive && comments.commentSubject !== null) || runsFullView || diffFullView || isFullScreen) return null

	const header = (contentWidth: number, paneWidth: number, showChecks: boolean) =>
		selectedPullRequest && (
			<DetailHeader
				pullRequest={selectedPullRequest}
				contentWidth={contentWidth}
				paneWidth={paneWidth}
				loadingIndicator={appearance.loadingIndicator}
				showChecks={showChecks}
				comments={selectedComments}
				commentsStatus={selectedCommentsStatus}
				mergeConflictSummaries={mergeConflictSummaries}
			/>
		)

	const errorMessage = (
		<>
			<PlainLine text="- Could not load pull request details." fg={colors.error} />
			<PlainLine text={`- ${details.hydrationError ?? ""}`} fg={colors.muted} />
		</>
	)

	if (viewport.isWideLayout) {
		if (hasError && selectedPullRequest) {
			return (
				<>
					{header(panes.rightContentWidth, panes.rightPaneWidth, false)}
					{errorMessage}
					<Filler rows={Math.max(0, viewport.wideBodyHeight - wideDetailHeaderHeight - 2)} prefix="detail-error-preview" />
				</>
			)
		}
		if (isLoading && selectedPullRequest) {
			return (
				<>
					{header(panes.rightContentWidth, panes.rightPaneWidth, true)}
					<DetailBody
						pullRequest={selectedPullRequest}
						contentWidth={panes.rightContentWidth}
						bodyLines={Math.max(1, viewport.wideBodyHeight - wideDetailHeaderHeight)}
						loadingIndicator={appearance.loadingIndicator}
						themeId={appearance.themeId}
						themeGeneration={appearance.systemThemeGeneration}
					/>
				</>
			)
		}
		if (!selectedPullRequest) return <DetailPlaceholder content={placeholderContent} paneWidth={panes.rightPaneWidth} />
		return (
			<>
				{header(panes.rightContentWidth, panes.rightPaneWidth, true)}
				<scrollbox ref={scrollRefs.detailPreviewScrollRef} flexGrow={1} verticalScrollbarOptions={{ visible: viewport.showScrollbars && wideDetailBodyScrollable }}>
					<DetailBody
						pullRequest={selectedPullRequest}
						contentWidth={panes.rightContentWidth}
						comments={selectedComments}
						bodyLines={layout.wideDetailLines}
						bodyLineLimit={DETAIL_BODY_SCROLL_LIMIT}
						loadingIndicator={appearance.loadingIndicator}
						themeId={appearance.themeId}
						themeGeneration={appearance.systemThemeGeneration}
						{...(links.onLinkOpen ? { onLinkOpen: links.onLinkOpen } : {})}
					/>
				</scrollbox>
			</>
		)
	}

	return (
		<box height={narrowDetailsPaneHeight} flexDirection="column">
			{hasError && selectedPullRequest ? (
				<box flexDirection="column">
					{header(viewport.fullscreenContentWidth, viewport.contentWidth, false)}
					{errorMessage}
				</box>
			) : selectedPullRequest ? (
				<>
					{header(viewport.fullscreenContentWidth, viewport.contentWidth, true)}
					<scrollbox
						ref={scrollRefs.detailPreviewScrollRef}
						focusable={false}
						height={narrowPreviewBodyHeight}
						flexGrow={0}
						verticalScrollbarOptions={{ visible: viewport.showScrollbars && narrowPreviewBodyScrollable }}
					>
						<DetailBody
							pullRequest={selectedPullRequest}
							contentWidth={viewport.fullscreenContentWidth}
							comments={selectedComments}
							bodyLines={narrowPreviewBodyHeight}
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
