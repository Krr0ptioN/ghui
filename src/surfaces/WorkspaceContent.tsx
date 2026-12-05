import type { ScrollBoxRenderable, DiffRenderable } from "@opentui/core"
import type { MutableRefObject } from "react"
import type { DiffCommentSide, IssueItem, RepositoryDetails } from "../domain.js"
import type { RepositoryListItem } from "../ui/RepoList.js"
import type { WorkspaceLayout } from "../workspace/layout.js"
import type { WorkspaceDerivations } from "../workspace/derivations.js"
import { IssueWorkspacePage } from "./issue/IssueWorkspacePage.js"
import { PullRequestWorkspacePage } from "./pullRequest/PullRequestWorkspacePage.js"
import type { ReviewSession } from "../reviewTracking.js"
import { RepoWorkspacePage } from "./repo/RepoWorkspacePage.js"
import { ReviewsWorkspacePage } from "./reviews/ReviewsWorkspacePage.js"
import { useWorkspaceLayout } from "../workspace/WorkspaceLayoutContext.js"
import { useAtomValue } from "@effect/atom-react"
import { commentsViewActiveAtom } from "../ui/comments/atoms.js"
import { detailFullViewAtom } from "../ui/detail/atoms.js"
import { diffFullViewAtom } from "../ui/diff/atoms.js"
import { Workspace } from "../workspace/Workspace.js"
import { activeWorkspacePageIdAtom, visibleWorkspacePagePathAtom } from "../workspace/pageRegistry.js"

export interface WorkspaceContentProps {
	readonly layout: WorkspaceLayout
	readonly derivations: WorkspaceDerivations
	readonly issueActiveFilterLabel: string | null
	readonly selectedRepositoryItem: RepositoryListItem | null
	readonly selectedRepositoryDetails: RepositoryDetails | null
	readonly selectedIssue: IssueItem | null
	readonly selectPullRequestByUrl: (url: string) => void
	readonly onSelectLoadMore: () => void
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
	readonly selectDiffFile: (index: number) => void
	readonly onResumeReviewSession: (session: ReviewSession) => void
}

export const WorkspaceContent = (props: WorkspaceContentProps) => {
	const activeWorkspacePageId = useAtomValue(activeWorkspacePageIdAtom)
	const activePath = useAtomValue(visibleWorkspacePagePathAtom)
	const commentsViewActive = useAtomValue(commentsViewActiveAtom)
	const diffFullView = useAtomValue(diffFullViewAtom)
	const detailFullView = useAtomValue(detailFullViewAtom)
	const derivations = useWorkspaceLayout((state) => state.derivations)
	const layout = useWorkspaceLayout((state) => state.layout)
	const activePage = activePath[0] ?? (commentsViewActive || diffFullView || (detailFullView && activeWorkspacePageId !== "issues") ? "pullRequests" : activeWorkspacePageId)
	return (
		<Workspace.Root activePage={activePage}>
			<Workspace.Page id="repos">
				<RepoWorkspacePage
					repoListProps={derivations.repoListProps}
					selectedRepositoryItem={props.selectedRepositoryItem}
					selectedRepositoryDetails={props.selectedRepositoryDetails}
					detailPreviewScrollRef={props.scrollRefs.detailPreviewScrollRef}
				/>
			</Workspace.Page>
			<Workspace.Page id="pullRequests">
				<PullRequestWorkspacePage
					selectPullRequestByUrl={props.selectPullRequestByUrl}
					onSelectLoadMore={props.onSelectLoadMore}
					selectDiffCommentLine={props.selectDiffCommentLine}
					setDiffRenderableRef={props.setDiffRenderableRef}
					loadingIndicator={props.loadingIndicator}
					systemThemeGeneration={props.systemThemeGeneration}
					scrollRefs={{
						prListScrollRef: props.scrollRefs.prListScrollRef,
						detailScrollRef: props.scrollRefs.detailScrollRef,
						detailPreviewScrollRef: props.scrollRefs.detailPreviewScrollRef,
						diffScrollRef: props.scrollRefs.diffScrollRef,
					}}
					openInlineLink={props.openInlineLink}
					selectDiffFile={props.selectDiffFile}
				/>
			</Workspace.Page>
			<Workspace.Page id="issues">
				<IssueWorkspacePage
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
			</Workspace.Page>
			<Workspace.Page id="reviews">
				<ReviewsWorkspacePage width={layout.contentWidth} height={layout.wideBodyHeight} onResume={props.onResumeReviewSession} />
			</Workspace.Page>
		</Workspace.Root>
	)
}
