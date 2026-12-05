import type { ScrollBoxRenderable, DiffRenderable } from "@opentui/core"
import type { MutableRefObject } from "react"
import type { DiffCommentSide, IssueItem, RepositoryDetails } from "@/domain.js"
import type { RepositoryListItem } from "@/ui/RepoList.js"
import type { WorkspaceLayout } from "@/workspace/layout.js"
import type { WorkspaceDerivations } from "@/workspace/derivations.js"
import { IssueWorkspacePage } from "@/surfaces/issue/IssueWorkspacePage.js"
import { PullRequestWorkspacePage } from "@/surfaces/pullRequest/PullRequestWorkspacePage.js"
import type { ReviewSession } from "@/modules/pull-requests/reviews/reviewTracking.js"
import { RepoWorkspacePage } from "@/surfaces/repo/RepoWorkspacePage.js"
import { ReviewsWorkspacePage } from "@/surfaces/reviews/ReviewsWorkspacePage.js"
import { useWorkspaceLayout } from "@/workspace/WorkspaceLayoutContext.js"
import { useAtomValue } from "@effect/atom-react"
import { Workspace } from "@/workspace/Workspace.js"
import { activeWorkspacePageIdAtom, visibleWorkspacePagePathAtom } from "@/workspace/pageRegistry.js"
import type { WorkspacePageKeymapProps } from "@/surfaces/WorkspaceKeymap.js"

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
	readonly keymapProps: WorkspacePageKeymapProps
	readonly onSelectLoadMoreIssues: () => void
	readonly onOpenSelectedRepository: () => void
}

export const WorkspaceContent = (props: WorkspaceContentProps) => {
	const activeWorkspacePageId = useAtomValue(activeWorkspacePageIdAtom)
	const activePath = useAtomValue(visibleWorkspacePagePathAtom)
	const derivations = useWorkspaceLayout((state) => state.derivations)
	const layout = useWorkspaceLayout((state) => state.layout)
	const activePage = activePath[0] ?? activeWorkspacePageId
	return (
		<Workspace.Root activePage={activePage}>
			<Workspace.Page id="repos">
				<RepoWorkspacePage
					keymapProps={props.keymapProps}
					onOpenSelected={props.onOpenSelectedRepository}
					repoListProps={derivations.repoListProps}
					selectedRepositoryItem={props.selectedRepositoryItem}
					selectedRepositoryDetails={props.selectedRepositoryDetails}
					detailPreviewScrollRef={props.scrollRefs.detailPreviewScrollRef}
				/>
			</Workspace.Page>
			<Workspace.Page id="pullRequests">
				<PullRequestWorkspacePage
					keymapProps={props.keymapProps}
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
					keymapProps={props.keymapProps}
					onSelectLoadMore={props.onSelectLoadMoreIssues}
					activeFilterLabel={props.issueActiveFilterLabel}
					issueJunctions={derivations.issueJunctions}
					issueListProps={derivations.issueListProps}
					selectedIssue={props.selectedIssue}
					issueListScrollRef={props.scrollRefs.issueListScrollRef}
					detailScrollRef={props.scrollRefs.detailScrollRef}
					detailPreviewScrollRef={props.scrollRefs.detailPreviewScrollRef}
					onLinkOpen={props.openInlineLink}
				/>
			</Workspace.Page>
			<Workspace.Page id="reviews">
				<ReviewsWorkspacePage keymapProps={props.keymapProps} width={layout.contentWidth} height={layout.wideBodyHeight} onResume={props.onResumeReviewSession} />
			</Workspace.Page>
		</Workspace.Root>
	)
}
