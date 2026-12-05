import { DetailBody, DetailHeader, DetailsPane, DETAIL_BODY_SCROLL_LIMIT } from "@/ui/DetailsPane.js"
import { Filler, PlainLine } from "@/ui/primitives.js"
import { colors } from "@/libs/theme/index.js"
import { usePullRequestSurfaceStore } from "@/surfaces/pullRequest/store.js"
import { useDiffConflictSummaries } from "@/surfaces/pullRequest/diff/DiffFeature.js"
import { useDetailsState } from "@/surfaces/pullRequest/details/useDetailsState.js"
import { useWorkspaceLayout } from "@/workspace/WorkspaceLayoutContext.js"
import { useItemStateStore } from "@/surfaces/item/ItemState.js"
import { pullRequestChangesActiveAtom, pullRequestChecksActiveAtom } from "@/surfaces/pullRequest/pageState.js"
import { useAtomValue } from "@effect/atom-react"

export const DetailsFeature = () => {
	const layout = useWorkspaceLayout((state) => state.layout)
	const showScrollbars = useWorkspaceLayout((state) => state.showScrollbars)
	const fullscreenDetailHeaderHeight = useWorkspaceLayout((state) => state.derivations.fullscreenDetailHeaderHeight)
	const fullscreenDetailBodyScrollable = useWorkspaceLayout((state) => state.derivations.fullscreenDetailBodyScrollable)
	const viewport = { ...layout, showScrollbars }
	const appearance = usePullRequestSurfaceStore((state) => state.environment.appearance)
	const scrollRefs = usePullRequestSurfaceStore((state) => state.environment.scrollRefs)
	const links = usePullRequestSurfaceStore((state) => state.environment.links)
	const { details, placeholderContent, pullRequest, isFullScreen, isLoading, hasError } = useDetailsState()
	const comments = usePullRequestSurfaceStore((state) => state.comments)
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const diffFullView = useAtomValue(pullRequestChangesActiveAtom)
	const runsFullView = useAtomValue(pullRequestChecksActiveAtom)
	const { selectedComments, selectedCommentsStatus } = comments
	const mergeConflictSummaries = useDiffConflictSummaries()
	if (!isFullScreen || (commentsViewActive && comments.commentSubject !== null) || runsFullView || diffFullView) return null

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
				<Filler rows={Math.max(0, viewport.wideBodyHeight - fullscreenDetailHeaderHeight - 2)} prefix="detail-error-full" />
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
					bodyLines={Math.max(1, viewport.wideBodyHeight - fullscreenDetailHeaderHeight)}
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
						verticalScrollbarOptions={{ visible: viewport.showScrollbars && fullscreenDetailBodyScrollable }}
					>
						<DetailBody
							pullRequest={pullRequest}
							contentWidth={viewport.fullscreenContentWidth}
							bodyLines={layout.fullscreenBodyLines}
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
