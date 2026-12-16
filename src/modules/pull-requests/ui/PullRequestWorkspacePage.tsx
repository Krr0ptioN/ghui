import type { DiffRenderable } from "@opentui/core"
import type { MutableRefObject } from "react"
import type { DiffCommentSide, LoadStatus } from "@/domain.js"
import type { DiffView } from "@/modules/pull-requests/diff/diff.js"
import type { DiffFilePanelState } from "@/modules/pull-requests/ui/diff/store.js"
import type { ScrollBoxRenderable } from "@opentui/core"
import { PullRequestSurface } from "@/modules/pull-requests/ui/PullRequestSurface.js"
import { useAtom, useAtomValue } from "@effect/atom-react"
import * as AsyncResult from "effect/unstable/reactivity/AsyncResult"
import { Cause } from "effect"
import { useMemo } from "react"
import { selectedCommentsAtom, selectedCommentsLoadStateAtom, selectedCommentsStatusAtom, selectedCommentSubjectAtom } from "@/modules/items/comments/atoms.js"
import { themeIdAtom } from "@/libs/theme/ui/index.js"
import { activeViewAtom, selectedPullRequestAtom } from "@/modules/pull-requests/state/atoms.js"
import {
	isLoadingMorePullRequestsAtom,
	loadMoreRowSelectedAtom,
	loadedPullRequestCountAtom,
	pullRequestLoadMoreSlotAvailableAtom,
	pullRequestsAtom,
	queueLoadCacheAtom,
	resolveLoad,
	visiblePullRequestsAtom,
	retryProgressAtom,
	detailHydrationStateAtom,
	pullRequestDetailKey,
	visibleGroupsAtom,
	selectedIndexAtom,
	groupStartsAtom,
} from "@/modules/pull-requests/state/atoms.js"
import { useVisibleFilterText } from "@/ui/filter/useFilterState.js"
import { errorMessage } from "@/common/error/index.js"
import { getDetailPlaceholderContent } from "@/app/shell/placeholders.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import {
	diffCommentAnchorIndexAtom,
	diffCommentRangeStartIndexAtom,
	diffCommentThreadsAtom,
	diffFileIndexAtom,
	diffRenderViewAtom,
	diffWhitespaceModeAtom,
	diffWrapModeAtom,
	expandedReviewedFilePathsAtom,
	readyDiffFilesAtom,
	selectedDiffKeyAtom,
	selectedDiffStateAtom,
	diffScrollTopAtom,
} from "@/modules/pull-requests/diff/atoms.js"
import { useDiffCommentDerivations } from "@/hooks/useDiffCommentDerivations.js"
import { pullRequestReviewKey, reviewedFilesForPullRequestAtom } from "@/modules/pull-requests/reviews/atoms.js"
import { selectedRepositoryAtom } from "@/app/router/atoms.js"
import { useRunsView } from "@/hooks/useRunsView.js"
import { useModalStack } from "@/hooks/useModalStack.js"
import { filterChangedFiles } from "@/ui/modals/shared.js"
import { PullRequestCommitsPane } from "@/modules/pull-requests/commits/CommitsPane.js"
import { pullRequestChangesActiveAtom } from "@/modules/pull-requests/state/pageState.js"
import { pullRequestSummaryActiveAtom } from "@/modules/pull-requests/state/pageState.js"
import { WorkspaceKeymap } from "@/app/shell/WorkspaceKeymap.js"
import type { WorkspacePageKeymapProps } from "@/app/shell/WorkspaceKeymap.js"
import { useListSelectionStepping } from "@/hooks/useListSelectionStepping.js"
import { groupIndexAt } from "@/app/shell/headerDerivations.js"
import { visibleWorkspacePagesAtom, visibleWorkspacePagePathAtom, workspacePageChildrenAtom } from "@/app/router/pageRegistry.js"
import { workspaceShortcutIndex } from "@/app/keymap/workspace/index.js"
import { pullRequestDetailKeymap, pullRequestKeymap } from "@/modules/pull-requests/keymap/index.js"
export { pullRequestWorkspacePage } from "@/modules/pull-requests/page.js"

export interface PullRequestWorkspacePageProps {
	readonly keymapProps?: WorkspacePageKeymapProps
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
	}
	readonly openInlineLink: (url: string) => void
	readonly selectDiffFile: (index: number) => void
}

/** Pull Requests declares its workspace identity and owns its body composition. */
export const PullRequestWorkspacePage = (props: PullRequestWorkspacePageProps) => {
	const layout = useWorkspaceLayout((state) => state.layout)
	const selectedPullRequest = useAtomValue(selectedPullRequestAtom)
	const [, setSelectedIndex] = useAtom(selectedIndexAtom)
	const groupStarts = useAtomValue(groupStartsAtom)
	const pullRequestDetailPages = useAtomValue(workspacePageChildrenAtom("pullRequests")).map((page) => page.id)
	const activePagePath = useAtomValue(visibleWorkspacePagePathAtom)
	const workspacePages = useAtomValue(visibleWorkspacePagesAtom)
	const detailHydrationState = useAtomValue(detailHydrationStateAtom)
	const selectedDetailHydrationKey = selectedPullRequest ? pullRequestDetailKey(selectedPullRequest) : null
	const selectedDetailHydration = selectedDetailHydrationKey ? detailHydrationState[selectedDetailHydrationKey] : null
	const hydrationError = selectedDetailHydration?._tag === "Error" ? selectedDetailHydration.message : null
	const runsView = useRunsView(selectedPullRequest, Math.max(1, Math.floor(layout.wideBodyHeight / 2)))
	const selectedComments = useAtomValue(selectedCommentsAtom)
	const selectedCommentsStatus = useAtomValue(selectedCommentsStatusAtom)
	const selectedCommentsLoadState = useAtomValue(selectedCommentsLoadStateAtom)
	const selectedCommentSubject = useAtomValue(selectedCommentSubjectAtom)
	const diffFullView = useAtomValue(pullRequestChangesActiveAtom)
	const detailFullView = useAtomValue(pullRequestSummaryActiveAtom)
	const onWorkspaceShortcut = (key: string) => {
		const index = workspaceShortcutIndex(key, true)
		if (index === null) return false
		if (activePagePath.length > 1) {
			const page = pullRequestDetailPages[index]
			if (page) props.keymapProps?.switchWorkspacePage(page)
			return true
		}
		const page = workspacePages[index]
		if (page) props.keymapProps?.switchWorkspaceTopLevelPage(page.id)
		return true
	}
	const themeId = useAtomValue(themeIdAtom)
	const activeView = useAtomValue(activeViewAtom)
	const selectedRepository = useAtomValue(selectedRepositoryAtom)
	const pullRequestActiveFilterLabel = selectedRepository !== null && activeView._tag === "Queue" && activeView.mode === "authored" ? "author:@me" : null
	const pullRequestResult = useAtomValue(pullRequestsAtom)
	const visiblePullRequests = useAtomValue(visiblePullRequestsAtom)
	const retryProgress = useAtomValue(retryProgressAtom)
	const queueLoadCache = useAtomValue(queueLoadCacheAtom)
	const pullRequestLoad = useMemo(() => resolveLoad(activeView, queueLoadCache, pullRequestResult), [activeView, queueLoadCache, pullRequestResult])
	const visibleGroups = useAtomValue(visibleGroupsAtom)
	const loadMoreRowSelected = useAtomValue(loadMoreRowSelectedAtom)
	const isLoadingMorePullRequests = useAtomValue(isLoadingMorePullRequestsAtom)
	const loadedPullRequestCount = useAtomValue(loadedPullRequestCountAtom)
	const loadMoreSlotAvailable = useAtomValue(pullRequestLoadMoreSlotAvailableAtom)
	const listNavigation = useListSelectionStepping({
		activeWorkspacePageId: "pullRequests",
		visiblePullRequests,
		issues: [],
		repositoryItems: [],
		loadMoreSlotAvailable,
		issueLoadMoreSlotAvailable: false,
		groupStarts,
		getCurrentGroupIndex: (index) => groupIndexAt(groupStarts, index),
		setSelectedIndex,
		setSelectedIssueIndex: () => {},
		setSelectedRepositoryIndex: () => {},
	})
	const visibleFilterText = useVisibleFilterText()
	const pullRequestStatus: LoadStatus =
		pullRequestResult.waiting && pullRequestLoad === null ? "loading" : AsyncResult.isFailure(pullRequestResult) && pullRequestLoad === null ? "error" : "ready"
	const pullRequestError = AsyncResult.isFailure(pullRequestResult) ? errorMessage(Cause.squash(pullRequestResult.cause)) : null
	const detailPlaceholderContent = getDetailPlaceholderContent({
		status: pullRequestStatus,
		retryProgress,
		loadingIndicator: props.loadingIndicator,
		visibleCount: visiblePullRequests.length,
		filterText: visibleFilterText,
	})
	const compactPullRequestRows = activeView._tag === "Queue" && activeView.mode === "authored"
	const prListProps = useMemo(
		() => ({
			groups: visibleGroups,
			selectedUrl: selectedPullRequest?.url ?? null,
			loadMoreSelected: loadMoreRowSelected,
			status: pullRequestStatus,
			error: pullRequestError,
			filterText: visibleFilterText,
			loadedCount: loadedPullRequestCount,
			hasMore: loadMoreSlotAvailable,
			isLoadingMore: isLoadingMorePullRequests,
			loadingIndicator: props.loadingIndicator,
			onSelectPullRequest: props.selectPullRequestByUrl,
			onSelectLoadMore: props.onSelectLoadMore,
			showTitle: false,
			showRepositoryGroups: selectedRepository === null,
			compact: compactPullRequestRows,
		}),
		[
			visibleGroups,
			selectedPullRequest,
			loadMoreRowSelected,
			pullRequestStatus,
			pullRequestError,
			visibleFilterText,
			loadedPullRequestCount,
			loadMoreSlotAvailable,
			isLoadingMorePullRequests,
			props.loadingIndicator,
			props.selectPullRequestByUrl,
			props.onSelectLoadMore,
			selectedRepository,
			compactPullRequestRows,
		],
	)
	const selectedDiffState = useAtomValue(selectedDiffStateAtom)
	const readyDiffFiles = useAtomValue(readyDiffFilesAtom)
	const selectedDiffKey = useAtomValue(selectedDiffKeyAtom)
	const diffFileIndex = useAtomValue(diffFileIndexAtom)
	const diffRenderView = useAtomValue(diffRenderViewAtom)
	const diffWhitespaceMode = useAtomValue(diffWhitespaceModeAtom)
	const diffWrapMode = useAtomValue(diffWrapModeAtom)
	const diffCommentAnchorIndex = useAtomValue(diffCommentAnchorIndexAtom)
	const diffCommentRangeStartIndex = useAtomValue(diffCommentRangeStartIndexAtom)
	const diffCommentThreads = useAtomValue(diffCommentThreadsAtom)
	const expandedReviewedFilePaths = useAtomValue(expandedReviewedFilePathsAtom)
	const selectedReviewKey = selectedPullRequest ? pullRequestReviewKey(selectedPullRequest.repository, selectedPullRequest.number) : ""
	const reviewedFiles = useAtomValue(reviewedFilesForPullRequestAtom(selectedReviewKey))
	const collapsedFilePaths = useMemo(
		() => new Set(reviewedFiles.filter((file) => file.viewed && !(expandedReviewedFilePaths[selectedReviewKey] ?? []).includes(file.path)).map((file) => file.path)),
		[reviewedFiles, expandedReviewedFilePaths, selectedReviewKey],
	)
	const effectiveDiffRenderView: DiffView = layout.contentWidth >= 100 ? diffRenderView : "unified"
	const diffPaneWidth = diffFullView && layout.diffFilePanelEffectiveWidth > 0 ? layout.diffPaneWidth : layout.contentWidth
	const diffCommentDerivations = useDiffCommentDerivations({
		selectedDiffState,
		readyDiffFiles,
		effectiveDiffRenderView,
		diffWrapMode,
		diffWhitespaceMode,
		diffPaneWidth,
		diffFullView,
		diffCommentAnchorIndex,
		diffCommentRangeStartIndex,
		selectedDiffKey,
		diffCommentThreads,
		collapsedFilePaths,
	})
	const diffScrollTop = useAtomValue(diffScrollTopAtom)
	const { changedFilesModal, changedFilesModalActive } = useModalStack()
	const changedFileResults = useMemo(
		() => (changedFilesModalActive ? filterChangedFiles(readyDiffFiles, changedFilesModal.query) : []),
		[changedFilesModalActive, readyDiffFiles, changedFilesModal.query],
	)
	const filePanel: DiffFilePanelState = {
		visible: diffFullView && layout.diffFilePanelEffectiveWidth > 0,
		width: layout.diffFilePanelEffectiveWidth,
		diffPaneWidth: layout.diffPaneWidth,
		files: readyDiffFiles,
		currentFileIndex: diffFileIndex,
		pickerActive: changedFilesModalActive,
		pickerQuery: changedFilesModal.query,
		pickerSelectedIndex: changedFilesModal.selectedIndex,
		pickerResults: changedFileResults,
		onSelectFile: props.selectDiffFile,
	}
	return (
		<PullRequestSurface.Provider
			initialState={{
				environment: {
					appearance: { loadingIndicator: props.loadingIndicator, themeId, systemThemeGeneration: props.systemThemeGeneration },
					scrollRefs: props.scrollRefs,
					links: { onLinkOpen: props.openInlineLink },
				},
				pullRequest: {
					list: { activeFilterLabel: pullRequestActiveFilterLabel, prListProps },
					selection: { selectedPullRequest },
					placeholder: { detail: detailPlaceholderContent },
				},
				details: { hydrationError },
				comments: {
					selectedComments,
					selectedCommentsStatus,
					selectedCommentsLoadState,
					commentSubject: selectedCommentSubject,
				},
			}}
		>
			{props.keymapProps ? (
				<WorkspaceKeymap
					{...props.keymapProps}
					pageKeymap={pullRequestKeymap}
					pageDetailKeymap={pullRequestDetailKeymap}
					pageCapabilities={{
						detailFullView,
						canScrollDetailPreview: selectedPullRequest !== null,
						setSelectedIndex,
						pullRequestCommitsActive: activePagePath.at(-1) === "pullRequestCommits",
						nestedPage: activePagePath.length > 1,
						diffFullView,
						runsFullView: activePagePath.at(-1) === "pullRequestChecks",
						suppressWorkspaceShortcuts: activePagePath.length === 1 && (detailFullView || diffFullView || activePagePath.at(-1) === "pullRequestChecks"),
						onWorkspaceShortcut,
					}}
					activeListLength={visiblePullRequests.length}
					openActiveListSelection={() => (loadMoreRowSelected ? props.onSelectLoadMore() : props.keymapProps!.runCommandById("detail.open"))}
					{...listNavigation}
				/>
			) : null}
			<PullRequestSurface.Diff.Provider
				initialState={{
					displayedDiffState: diffCommentDerivations.displayedDiffState,
					stackedDiffFiles: diffCommentDerivations.stackedDiffFiles,
					diffScrollTop,
					effectiveDiffRenderView,
					diffWhitespaceMode,
					diffWrapMode,
					selectedDiffCommentAnchor: diffCommentDerivations.selectedDiffCommentAnchor,
					selectedDiffCommentLabel: diffCommentDerivations.selectedDiffCommentLabel,
					selectedDiffCommentThread: diffCommentDerivations.selectedDiffCommentThread,
					selectDiffCommentLine: props.selectDiffCommentLine,
					setDiffRenderableRef: props.setDiffRenderableRef,
					filePanel,
					themeId,
					themeGeneration: props.systemThemeGeneration,
					diffScrollRef: props.scrollRefs.diffScrollRef,
				}}
			>
				<PullRequestSurface>
					<PullRequestSurface.Comments />
					<PullRequestSurface.Runs.Provider initialState={runsView}>
						<PullRequestSurface.Runs />
					</PullRequestSurface.Runs.Provider>
					<PullRequestSurface.Diff />
					<PullRequestSurface.Details />
					<PullRequestSurface.Split />
					<PullRequestCommitsPane />
				</PullRequestSurface>
			</PullRequestSurface.Diff.Provider>
		</PullRequestSurface.Provider>
	)
}
