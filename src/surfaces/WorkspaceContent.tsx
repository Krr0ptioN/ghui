import type { ScrollBoxRenderable, DiffRenderable } from "@opentui/core"
import type { MutableRefObject } from "react"
import type { DiffCommentSide, IssueItem, PullRequestComment, PullRequestItem, PullRequestReviewComment, RepositoryDetails } from "../domain.js"
import type { DetailCommentsStatus, DetailPlaceholderContent } from "../ui/DetailsPane.js"
import type { DiffView, DiffWhitespaceMode, DiffWrapMode, PullRequestDiffState, StackedDiffCommentAnchor, StackedDiffFilePatch } from "../ui/diff.js"
import type { CommentLoadState } from "../ui/comments/loadState.js"
import type { RepositoryListItem } from "../ui/RepoList.js"
import type { WorkspaceLayout } from "../workspace/layout.js"
import type { WorkspaceDerivations } from "../workspace/derivations.js"
import { IssueSurface } from "./IssueSurface.js"
import { PullRequestSurface } from "./PullRequestSurface.js"
import type { RunsViewModel } from "../hooks/useRunsView.js"
import { ReviewsSurface } from "./ReviewsSurface.js"
import type { ReviewSession } from "../reviewTracking.js"
import { RepoSurface } from "./RepoSurface.js"
import type { DiffFilePanelState } from "./pullRequest/diff/store.js"
import { WorkspaceLayoutProvider, useWorkspaceLayout } from "../workspace/WorkspaceLayoutContext.js"
import { useAtomValue } from "@effect/atom-react"
import { workspaceSurfaceAtom } from "../workspace/atoms.js"
import { commentsViewActiveAtom } from "../ui/comments/atoms.js"
import { detailFullViewAtom } from "../ui/detail/atoms.js"
import { diffFullViewAtom } from "../ui/diff/atoms.js"
import { showScrollbarsAtom, themeIdAtom } from "../ui/theme/atoms.js"

export interface WorkspaceContentProps {
	readonly runsView: RunsViewModel
	readonly layout: WorkspaceLayout
	readonly derivations: WorkspaceDerivations
	readonly issueActiveFilterLabel: string | null
	readonly pullRequestActiveFilterLabel: string | null
	readonly selectedRepositoryItem: RepositoryListItem | null
	readonly selectedRepositoryDetails: RepositoryDetails | null
	readonly selectedIssue: IssueItem | null
	readonly selectedPullRequest: PullRequestItem | null
	readonly selectedComments: readonly PullRequestComment[]
	readonly selectedCommentsStatus: DetailCommentsStatus
	readonly selectedCommentsLoadState: CommentLoadState
	readonly detailPlaceholderContent: DetailPlaceholderContent
	readonly selectedPullRequestDetailError: string | null
	readonly selectedCommentSubject: IssueItem | PullRequestItem | null
	readonly displayedDiffState: PullRequestDiffState | undefined
	readonly stackedDiffFiles: readonly StackedDiffFilePatch[]
	readonly diffScrollTop: number
	readonly effectiveDiffRenderView: DiffView
	readonly diffWhitespaceMode: DiffWhitespaceMode
	readonly diffWrapMode: DiffWrapMode
	readonly selectedDiffCommentAnchor: StackedDiffCommentAnchor | null
	readonly selectedDiffCommentLabel: string | null
	readonly selectedDiffCommentThread: readonly PullRequestReviewComment[]
	readonly selectDiffCommentLine: (renderLine: number, side: DiffCommentSide | null) => void
	readonly setDiffRenderableRef: (index: number, diff: DiffRenderable | null) => void
	readonly loadingIndicator: string
	readonly systemThemeGeneration: number
	readonly scrollRefs: {
		readonly prListScrollRef: MutableRefObject<ScrollBoxRenderable | null>
		readonly detailScrollRef: MutableRefObject<ScrollBoxRenderable | null>
		readonly detailPreviewScrollRef: MutableRefObject<ScrollBoxRenderable | null>
		readonly diffScrollRef: MutableRefObject<ScrollBoxRenderable | null>
		readonly issueListScrollRef: MutableRefObject<ScrollBoxRenderable | null>
	}
	readonly openInlineLink: (url: string) => void
	readonly diffFilePanel: DiffFilePanelState
	readonly onResumeReviewSession: (session: ReviewSession) => void
}

const WorkspaceSurfaceContent = (props: WorkspaceContentProps) => {
	const activeWorkspaceSurface = useAtomValue(workspaceSurfaceAtom)
	const commentsViewActive = useAtomValue(commentsViewActiveAtom)
	const diffFullView = useAtomValue(diffFullViewAtom)
	const detailFullView = useAtomValue(detailFullViewAtom)
	const themeId = useAtomValue(themeIdAtom)
	const derivations = useWorkspaceLayout((state) => state.derivations)
	const layout = useWorkspaceLayout((state) => state.layout)
	if (activeWorkspaceSurface === "repos" && !commentsViewActive && !diffFullView && !detailFullView) {
		return (
			<RepoSurface
				repoListProps={derivations.repoListProps}
				selectedRepositoryItem={props.selectedRepositoryItem}
				selectedRepositoryDetails={props.selectedRepositoryDetails}
				detailPreviewScrollRef={props.scrollRefs.detailPreviewScrollRef}
			/>
		)
	}
	if (activeWorkspaceSurface === "issues" && !commentsViewActive && !diffFullView) {
		return (
			<IssueSurface
				activeFilterLabel={props.issueActiveFilterLabel}
				issueJunctions={derivations.issueJunctions}
				issueListProps={derivations.issueListProps}
				selectedIssue={props.selectedIssue}
				issueListScrollRef={props.scrollRefs.issueListScrollRef}
				detailScrollRef={props.scrollRefs.detailScrollRef}
				detailPreviewScrollRef={props.scrollRefs.detailPreviewScrollRef}
				detailFullView={detailFullView}
				onLinkOpen={props.openInlineLink}
			/>
		)
	}
	if (activeWorkspaceSurface === "reviews" && !commentsViewActive && !diffFullView && !detailFullView) {
		return <ReviewsSurface width={layout.contentWidth} height={layout.wideBodyHeight} onResume={props.onResumeReviewSession} />
	}
	return (
		<PullRequestSurface.Provider
			initialState={{
				environment: {
					appearance: { loadingIndicator: props.loadingIndicator, themeId, systemThemeGeneration: props.systemThemeGeneration },
					scrollRefs: {
						prListScrollRef: props.scrollRefs.prListScrollRef,
						detailScrollRef: props.scrollRefs.detailScrollRef,
						detailPreviewScrollRef: props.scrollRefs.detailPreviewScrollRef,
						diffScrollRef: props.scrollRefs.diffScrollRef,
					},
					links: { onLinkOpen: props.openInlineLink },
				},
				pullRequest: {
					list: { activeFilterLabel: props.pullRequestActiveFilterLabel, prListProps: derivations.prListProps },
					selection: { selectedPullRequest: props.selectedPullRequest },
					detailView: { fullScreen: detailFullView },
					placeholder: { detail: props.detailPlaceholderContent },
				},
				details: { hydrationError: props.selectedPullRequestDetailError },
				comments: {
					commentsViewActive,
					selectedComments: props.selectedComments,
					selectedCommentsStatus: props.selectedCommentsStatus,
					selectedCommentsLoadState: props.selectedCommentsLoadState,
					commentSubject: props.selectedCommentSubject,
				},
				runs: { fullScreenActive: props.runsView.runsFullView },
			}}
		>
			<PullRequestSurface.Diff.Provider
				initialState={{
					diffFullView,
					displayedDiffState: props.displayedDiffState,
					stackedDiffFiles: props.stackedDiffFiles,
					diffScrollTop: props.diffScrollTop,
					effectiveDiffRenderView: props.effectiveDiffRenderView,
					diffWhitespaceMode: props.diffWhitespaceMode,
					diffWrapMode: props.diffWrapMode,
					selectedDiffCommentAnchor: props.selectedDiffCommentAnchor,
					selectedDiffCommentLabel: props.selectedDiffCommentLabel,
					selectedDiffCommentThread: props.selectedDiffCommentThread,
					selectDiffCommentLine: props.selectDiffCommentLine,
					setDiffRenderableRef: props.setDiffRenderableRef,
					filePanel: props.diffFilePanel,
					loadingIndicator: props.loadingIndicator,
					themeId,
					themeGeneration: props.systemThemeGeneration,
					diffScrollRef: props.scrollRefs.diffScrollRef,
				}}
			>
				<PullRequestSurface>
					<PullRequestSurface.Comments />
					<PullRequestSurface.Runs.Provider initialState={props.runsView}>
						<PullRequestSurface.Runs />
					</PullRequestSurface.Runs.Provider>
					<PullRequestSurface.Diff />
					<PullRequestSurface.Details />
					<PullRequestSurface.Split />
				</PullRequestSurface>
			</PullRequestSurface.Diff.Provider>
		</PullRequestSurface.Provider>
	)
}

export const WorkspaceContent = (props: WorkspaceContentProps) => {
	const showScrollbars = useAtomValue(showScrollbarsAtom)
	return (
		<WorkspaceLayoutProvider initialState={{ showScrollbars, layout: props.layout, derivations: props.derivations }}>
			<WorkspaceSurfaceContent {...props} />
		</WorkspaceLayoutProvider>
	)
}
