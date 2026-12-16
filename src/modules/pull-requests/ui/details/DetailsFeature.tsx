import { DetailBody, DetailHeader, DetailsPane, DETAIL_BODY_SCROLL_LIMIT } from "@/modules/items/detail/DetailsPane.js"
import { Filler, PlainLine } from "@/ui/primitives.js"
import { colors } from "@/libs/theme/index.js"
import { usePullRequestSurfaceStore } from "@/modules/pull-requests/state/store.js"
import { useDiffConflictSummaries } from "@/modules/pull-requests/ui/diff/DiffFeature.js"
import { useDetailsState } from "@/modules/pull-requests/ui/details/useDetailsState.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import { useItemStateStore } from "@/modules/items/ItemState.js"
import { pullRequestChangesActiveAtom, pullRequestChecksActiveAtom } from "@/modules/pull-requests/state/pageState.js"
import { useAtomValue } from "@effect/atom-react"
import * as AsyncResult from "effect/unstable/reactivity/AsyncResult"
import { pullRequestCommitsFor, pullRequestCommitsKey } from "@/modules/pull-requests/commits/atoms.js"
import type { PullRequestTimelineEvent } from "@/modules/pull-requests/ui/PullRequestTimeline.js"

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
	const commits = useAtomValue(pullRequest ? pullRequestCommitsFor(pullRequestCommitsKey(pullRequest.repository, pullRequest.number)) : pullRequestCommitsFor(""))
	const timelineEvents: readonly PullRequestTimelineEvent[] = [
		...selectedComments.map((comment) => ({ _tag: "comment" as const, comment })),
		...(AsyncResult.isSuccess(commits) ? commits.value.map((commit) => ({ _tag: "commit" as const, commit })) : []),
	]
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
							comments={selectedComments}
							timelineEvents={timelineEvents}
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
