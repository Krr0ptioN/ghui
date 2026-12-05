import { RegistryContext, useAtom, useAtomSet, useAtomValue } from "@effect/atom-react"
import { useRenderer } from "@opentui/react"
import * as AsyncResult from "effect/unstable/reactivity/AsyncResult"
import { useContext, useEffect, useMemo, useRef, useState } from "react"
import { clampCommandIndex, type AppCommand } from "../commands.js"
import { parseRepositoryInput } from "../pullRequestViews.js"

import { colors } from "../ui/colors.js"
import { workspaceSurfaceAtom } from "../workspace/atoms.js"
import { setWorkspacePagePath, setWorkspaceTopLevelPage, visibleWorkspacePagePathAtom, type WorkspacePageId } from "../workspace/pageRegistry.js"
import { visibleWorkspacePagesAtom } from "../workspace/pageRegistry.js"
import { useRepoSurface } from "../surfaces/repo/useRepoSurface.js"
import { usePullRequestSurface } from "../surfaces/pullRequest/usePullRequestSurface.js"
import { computeLayout, diffFilePanelWidthFor } from "../workspace/layout.js"
import { getDetailPlaceholderContent, reviewStatusAfterSubmit } from "../workspace/placeholders.js"
import { computeModalLayouts } from "../workspace/modalLayouts.js"
import { computeWorkspaceDerivations } from "../workspace/derivations.js"
import { computeFooterProps } from "../workspace/footerProps.js"
import { computeHeaderDerivations, groupIndexAt } from "../workspace/headerDerivations.js"
import { useWorkspacePreferencesPersistence } from "../workspace/useWorkspacePreferencesPersistence.js"
import { pullRequestCommentsLoadedAtom } from "../ui/comments/atoms.js"
import { useIssueSurface } from "../surfaces/issue/useIssueSurface.js"
import { useFilterState } from "../ui/filter/useFilterState.js"
import { noticeAtom } from "../ui/notice/atoms.js"
import { useFlashNotice } from "../ui/notice/useFlashNotice.js"
import { useCommentMutations } from "../ui/comments/useCommentMutations.js"
import { pullRequestDetailKey, queueSelectionAtom, usernameAtom } from "../ui/pullRequests/atoms.js"

import { useGitHubActions } from "./useGitHubActions.js"
import { reviewSubmissionRestriction } from "../reviewSubmission.js"
import { useImperativeActions } from "./useImperativeActions.js"
import { useScrollRefs } from "./useScrollRefs.js"
import { useCommentsLoader } from "./useCommentsLoader.js"
import { useCommentsViewActions } from "./useCommentsViewActions.js"
import { useDiffLoader } from "./useDiffLoader.js"
import { useRunsView } from "./useRunsView.js"
import { useLinkNavigation } from "./useLinkNavigation.js"
import { useLoadingStatus } from "./useLoadingStatus.js"
import { useCommandRegistry } from "./useCommandRegistry.js"
import { useListSelectionStepping } from "./useListSelectionStepping.js"
import type { UseAppKeymapInput } from "./useAppKeymap.js"
import type { CommandRuntimeSnapshot } from "../surfaces/CommandRuntimeSync.js"
import { useModalStack } from "./useModalStack.js"
import { useItemMutations } from "../item/useItemMutations.js"
import { useSelectionDerivations } from "./useSelectionDerivations.js"
import { useStartupTasks } from "./useStartupTasks.js"
import { usePasteRouter } from "./usePasteRouter.js"
import { useWorkspaceNavigation } from "./useWorkspaceNavigation.js"
import { useDiffSelectionSync } from "./useDiffSelectionSync.js"
import { useDiffViewState } from "./useDiffViewState.js"
import { useViewModeState } from "./useViewModeState.js"
import { useFilterModal } from "../ui/filter/useFilterModal.js"
import { DIFF_FILE_PANEL_AUTO_THRESHOLD, diffFilePanelOverrideAtom, expandedReviewedFilePathsAtom, selectedDiffKeyAtom, selectedDiffStateAtom } from "../ui/diff/atoms.js"
import { runsFullViewAtom } from "../ui/runs/atoms.js"
import { diffCommentThreadMapKey } from "../ui/diff/comments.js"
import { useDiffLineColors } from "../ui/diff/useDiffLineColors.js"
import { useDiffLocationPreservation } from "../ui/diff/useDiffLocationPreservation.js"
import { useDiffPrefetch } from "../ui/diff/useDiffPrefetch.js"
import { pullRequestCommitSelectionFor, pullRequestCommitsFor, pullRequestCommitsKey } from "../ui/commits/atoms.js"
import { themeIdAtom } from "../ui/theme/atoms.js"
import { useThemeModal } from "../ui/theme/useThemeModal.js"
import { useMergeFlow } from "../ui/merge/useMergeFlow.js"
import { initialCommentModalState, submitReviewOptions } from "../ui/modals.js"
import { useClampedIndex } from "../ui/useClampedIndex.js"
import { useCommandHandoffs } from "./useCommandHandoffs.js"
import { useDiffCommentDerivations } from "./useDiffCommentDerivations.js"
import { useDiffCommentNavigator } from "./useDiffCommentNavigator.js"
import { useItemModalActions } from "../item/useItemModalActions.js"
import type { WorkspaceSurface } from "../workspaceSurfaces.js"
import { detectedRepository, mockRepositoryCatalog, mockWorkspacePreferencesPath } from "../services/runtime.js"
import { useTerminalView } from "./use-terminal-view.ts"
import { reviewedFilesForPullRequestAtom, setReviewedFileViewedAtom, syncPendingReviewedFilesAtom } from "../reviews/atoms.js"
import { loadReviewPullRequestAtom, loadReviewSessionsAtom, reviewSessionsAtom } from "../reviews/atoms.js"
import { nextUnreviewedFileIndex } from "../reviewTracking.js"

export interface UseAppShellInput {
	readonly systemThemeGeneration: number
}

const getActiveListLength = (surface: WorkspaceSurface, lengths: Readonly<Record<WorkspaceSurface, number>>) => lengths[surface]

export const useAppShell = ({ systemThemeGeneration }: UseAppShellInput) => {
	const renderer = useRenderer()
	const registry = useContext(RegistryContext)
	const reviewSessions = useAtomValue(reviewSessionsAtom)
	const loadReviewSessions = useAtomSet(loadReviewSessionsAtom, { mode: "promise" })
	const loadReviewPullRequest = useAtomSet(loadReviewPullRequestAtom, { mode: "promise" })
	useEffect(() => {
		void loadReviewSessions().catch(() => undefined)
	}, [loadReviewSessions])

	const setQueueSelection = useAtomSet(queueSelectionAtom)
	const [notice, setNotice] = useAtom(noticeAtom)
	// Every notice auto-expires, regardless of who set it — command-side writers
	// (`Atom.set(noticeAtom, …)`) don't go through `useFlashNotice`'s timer, so
	// without this they'd linger until the next overwrite. ~2.5s matches the hook.
	useEffect(() => {
		if (notice === null) return
		const handle = globalThis.setTimeout(() => setNotice((current) => (current === notice ? null : current)), 2500)
		return () => globalThis.clearTimeout(handle)
	}, [notice, setNotice])
	const { filterQuery, setFilterQuery, setFilterDraft, filterMode, setFilterMode, visibleFilterText } = useFilterState()
	const { detailFullView, setDetailFullView, setDetailScrollOffset, diffFullView, setDiffFullView, commentsViewActive, setCommentsViewActive } = useViewModeState()
	const {
		diffFileIndex,
		setDiffFileIndex,
		setDiffScrollTop,
		diffRenderView,
		setDiffRenderView,
		diffWrapMode,
		diffWhitespaceMode,
		diffCommentAnchorIndex,
		setDiffCommentAnchorIndex,
		diffPreferredSide,
		setDiffPreferredSide,
		diffCommentRangeStartIndex,
		setDiffCommentRangeStartIndex,
		diffCommentThreads,
		setDiffCommentThreads,
		setDiffCommentsLoaded,
		setPullRequestDiffCache,
	} = useDiffViewState()
	const themeId = useAtomValue(themeIdAtom)
	const {
		closeActiveModal,
		labelModalActive,
		commentModalActive,
		changedFilesModalActive,
		submitReviewModalActive,
		themeModalActive,
		commandPaletteActive,
		openRepositoryModalActive,
		labelModal,
		closeModal,
		pullRequestStateModal,
		mergeModal,
		commentModal,
		deleteCommentModal,
		changedFilesModal,
		filterModal,
		submitReviewModal,
		themeModal,
		commandPalette,
		openRepositoryModal,
		setLabelModal,
		setPullRequestStateModal,
		setMergeModal,
		setCommentModal,
		setDeleteCommentModal,
		setCommentThreadModal,
		setChangedFilesModal,
		setFilterModal,
		setSubmitReviewModal,
		setThemeModal,
		setCommandPalette,
		setOpenRepositoryModal,
	} = useModalStack()
	const [startupLoadComplete, setStartupLoadComplete] = useState(false)
	const usernameResult = useAtomValue(usernameAtom)
	const {
		addPullRequestLabel,
		removePullRequestLabel,
		addIssueLabel,
		removeIssueLabel,
		toggleDraftStatus,
		listPullRequestComments,
		listIssueComments,
		readWorkspacePreferences,
		writeWorkspacePreferences,
		pruneCache,
		prewarmRepositoryDetails,
		closePullRequest,
		closeIssue,
		refreshIssues,
		submitPullRequestReview,
		openUrl,
		readRepoRollup,
	} = useGitHubActions()
	const runsFullView = useAtomValue(runsFullViewAtom)
	const setRunsFullView = useAtomSet(runsFullViewAtom)
	const activeWorkspacePagePath = useAtomValue(visibleWorkspacePagePathAtom)
	const isChecksPage = activeWorkspacePagePath.at(-1) === "pullRequestChecks"
	const showTopLevelWorkspaceTabs = !commentsViewActive && (!runsFullView || isChecksPage)
	const showWorkspaceTabs = showTopLevelWorkspaceTabs
	const diffFilePanelOverride = useAtomValue(diffFilePanelOverrideAtom)
	const setDiffFilePanelOverride = useAtomSet(diffFilePanelOverrideAtom)
	// Effective panel visibility: the override (true/false) wins if set, else
	// auto-show whenever the terminal has room. Either way it only matters in
	// diffFullView — the panel doesn't exist outside of the diff surface.
	const { width: terminalWidth, height: terminalHeight, underSized: terminalUnderSized } = useTerminalView()
	const diffFilePanelAutoVisible = terminalWidth >= DIFF_FILE_PANEL_AUTO_THRESHOLD
	const diffFilePanelVisible = diffFullView && (diffFilePanelOverride ?? diffFilePanelAutoVisible)
	const layout = computeLayout({
		terminalWidth,
		terminalHeight,
		showWorkspaceTabs,
		workspaceTabRows: showWorkspaceTabs ? (activeWorkspacePagePath.length > 1 ? 4 : 2) : 0,
		showDiffFilePanel: diffFilePanelVisible,
		diffFilePanelWidth: diffFilePanelWidthFor(terminalWidth),
	})
	const {
		contentWidth,
		isWideLayout,
		leftPaneWidth,
		rightPaneWidth,
		rightContentWidth,
		dividerJunctionAt,
		wideBodyHeight,
		headerFooterWidth,
		fullscreenContentWidth,
		diffFilePanelEffectiveWidth,
		diffPaneWidth,
	} = layout
	const refreshGenerationRef = useRef(0)
	const {
		detailScrollRef,
		detailPreviewScrollRef,
		diffScrollRef,
		prListScrollRef,
		issueListScrollRef,
		prListScrollPersistedRef,
		issueListScrollPersistedRef,
		suppressNextDiffCommentScrollRef,
	} = useScrollRefs()

	const flashNotice = useFlashNotice()

	useEffect(() => {
		renderer.setBackgroundColor(colors.background)
	}, [renderer, themeId, systemThemeGeneration])

	const themeModalActions = useThemeModal({ themeModal, setThemeModal, closeActiveModal, flashNotice })

	useEffect(
		() => () => {
			refreshGenerationRef.current += 1
		},
		[],
	)

	const activeWorkspaceSurface = useAtomValue(workspaceSurfaceAtom)
	const setActiveWorkspaceSurface = (surface: WorkspaceSurface) => {
		setWorkspaceTopLevelPage(registry, surface)
	}
	const switchWorkspacePage = (page: WorkspacePageId) => {
		if (!setWorkspacePagePath(registry, page)) return
		setDetailFullView(page === "pullRequestSummary")
		setDiffFullView(page === "pullRequestChanges")
		setRunsFullView(page === "pullRequestChecks")
		setCommentsViewActive(false)
		setDiffCommentRangeStartIndex(null)
	}
	const username = AsyncResult.isSuccess(usernameResult) ? usernameResult.value : null

	const prSurface = usePullRequestSurface({
		renderer,
		refreshGenerationRef,
		username,
		setQueueSelection,
		activeWorkspaceSurface,
		detailFullView,
		diffFullView,
		commentsViewActive,
		flashNotice,
		prListScrollRef,
		prListScrollPersistedRef,
	})
	const {
		pullRequestResult,
		pullRequestStatus,
		pullRequestError,
		activeView,
		setActiveView,
		activeViews,
		currentQueueCacheKey,
		pullRequestLoad,
		hasMorePullRequests,
		loadedPullRequestCount,
		loadMoreRowSelected,
		loadMoreSlotAvailable,
		pullRequests,
		visiblePullRequests,
		selectedIndex,
		setSelectedIndex,
		visibleGroups,
		groupStarts,
		selectedPullRequest,
		selectedRepository,
		pullRequestActiveFilterLabel,
		compactPullRequestRows,
		pullRequestListRows,
		setPullRequestOverrides,
		setRecentlyCompletedPullRequests,
		retryProgress: pullRequestRetryProgress,
		loadMorePullRequests,
		isLoadingMorePullRequests,
		resetLoadingMore,
		cancelRefreshToast,
		refreshPullRequests,
		detailHydrationState,
		resetHydration,
		selectPullRequestByUrl,
	} = prSurface
	const isInitialLoading = !startupLoadComplete && pullRequestStatus === "loading" && pullRequests.length === 0

	const issueSurface = useIssueSurface({
		username,
		activeWorkspaceSurface,
		detailFullView,
		diffFullView,
		commentsViewActive,
		refreshGenerationRef,
		flashNotice,
		issueListScrollRef,
		issueListScrollPersistedRef,
	})
	const {
		issues,
		allIssues,
		issueLoad,
		issuesStatus,
		issuesError,
		selectedIssue,
		selectedIssueIndex,
		setSelectedIssueIndex,
		activeIssueView,
		setActiveIssueView,
		hasMoreIssues,
		loadedIssueCount,
		loadMoreIssueRowSelected,
		issueLoadMoreSlotAvailable,
		issueFetchInFlight,
		retryProgress: issueRetryProgress,
		issueActiveFilterLabel,
		setIssueOverrides,
		showIssueRepositoryGroups,
		loadMoreIssues,
		isLoadingMoreIssues,
		resetLoadingMoreIssues,
	} = issueSurface
	const retryProgress = activeWorkspaceSurface === "issues" ? issueRetryProgress : pullRequestRetryProgress
	const refreshIssuesIfIdle = () => {
		if (!issueFetchInFlight && !isLoadingMoreIssues) refreshIssues()
	}

	const workspaceTabPages = useAtomValue(visibleWorkspacePagesAtom)
	const workspaceTabSurfaces: readonly WorkspaceSurface[] = workspaceTabPages.map((page) => page.id)
	const repo = useRepoSurface({
		pullRequests,
		allIssues,
		activeWorkspaceSurface,
		detectedRepository,
		mockRepositoryCatalog,
		flashNotice,
	})
	const {
		repositoryItems,
		selectedRepositoryItem,
		selectedRepositoryDetails,
		selectedRepositoryIndex,
		setSelectedRepositoryIndex,
		favoriteRepositories,
		setFavoriteRepositories,
		recentRepositories,
		setRecentRepositories,
		setRepoRollup,
	} = repo
	const { toggleFavoriteRepository, removeSelectedRepository } = repo.actions
	const selectedDiffKey = useAtomValue(selectedDiffKeyAtom)
	const selectedDiffState = useAtomValue(selectedDiffStateAtom)
	const selectedReviewKey = selectedPullRequest ? `${selectedPullRequest.repository}#${selectedPullRequest.number}` : ""
	const reviewedFiles = useAtomValue(reviewedFilesForPullRequestAtom(selectedReviewKey))
	const setReviewedFileViewed = useAtomSet(setReviewedFileViewedAtom, { mode: "promise" })
	const syncPendingReviewedFiles = useAtomSet(syncPendingReviewedFilesAtom, { mode: "promise" })
	const expandedReviewedFilePaths = useAtomValue(expandedReviewedFilePathsAtom)
	const setExpandedReviewedFilePaths = useAtomSet(expandedReviewedFilePathsAtom)
	const collapsedReviewedFilePaths = useMemo(
		() => new Set(reviewedFiles.filter((file) => file.viewed && !(expandedReviewedFilePaths[selectedReviewKey] ?? []).includes(file.path)).map((file) => file.path)),
		[reviewedFiles, expandedReviewedFilePaths, selectedReviewKey],
	)
	const { selectedCommentSubject, selectedItemLabels, selectedComments, selectedCommentsStatus, effectiveDiffRenderView, readyDiffFiles, changedFileResults } =
		useSelectionDerivations({
			diffRenderView,
			contentWidth,
			changedFilesModalActive,
			changedFilesQuery: changedFilesModal.query,
		})
	const {
		stackedDiffFiles,
		diffCommentAnchors,
		selectedDiffCommentAnchorIndex,
		selectedDiffCommentAnchor,
		diffCommentRangeStartAnchor,
		selectedDiffCommentRangeAnchors,
		diffCommentRangeActive,
		selectedDiffCommentLabel,
		selectedDiffCommentThread,
		diffLineColorContextKey,
		diffCommentThreadAnchors,
	} = useDiffCommentDerivations({
		selectedDiffState,
		readyDiffFiles,
		effectiveDiffRenderView,
		diffWrapMode,
		diffWhitespaceMode,
		// When the docked file panel takes a slice, the diff renders at
		// `diffPaneWidth` — pass that so the split-view's OLD/NEW columns are
		// halved on the actual diff width, not the full terminal width.
		diffPaneWidth: diffFilePanelVisible ? diffPaneWidth : contentWidth,
		diffFullView,
		diffCommentAnchorIndex,
		diffCommentRangeStartIndex,
		selectedDiffKey,
		diffCommentThreads,
		collapsedFilePaths: collapsedReviewedFilePaths,
	})
	const getCurrentGroupIndex = (current: number) => groupIndexAt(groupStarts, current)
	const { headerRight, headerLeftWidth, footerNotice, homeCrumb, breadcrumbSeparatorText, headerRepoWidth } = computeHeaderDerivations({
		username,
		notice,
		headerFooterWidth,
		selectedRepository,
	})
	const { updatePullRequest, updateIssue, markPullRequestCompleted, restoreOptimisticPullRequest } = useItemMutations({
		pullRequests,
		issues,
		setPullRequestOverrides,
		setIssueOverrides,
		setRecentlyCompletedPullRequests,
	})

	const { switchViewTo, switchQueueMode, switchWorkspaceSurface, cycleWorkspaceSurface, goUpWorkspaceScope } = useWorkspaceNavigation({
		registry,
		activeView,
		activeViews,
		currentQueueCacheKey,
		selectedIndex,
		setSelectedIndex,
		setSelectedIssueIndex,
		setQueueSelection,
		setActiveView,
		setActiveIssueView,
		setDetailFullView,
		setDiffFullView,
		setRunsFullView,
		setCommentsViewActive,
		setDiffCommentRangeStartIndex,
		activeWorkspaceSurface,
		workspaceTabSurfaces,
		setFilterDraft,
		setFilterMode,
		setNotice,
		cancelRefreshToast,
		filterQuery,
		filterMode,
		setRecentlyCompletedPullRequests,
		setActiveWorkspaceSurface,
		selectedRepository,
		refreshGenerationRef,
		resetHydration,
		resetLoadingMore,
	})
	const resumeReviewSession = (session: import("../reviewTracking.js").ReviewSession) => {
		switchViewTo({ _tag: "Repository", repository: session.repository })
		switchWorkspaceSurface("pullRequests")
		setWorkspacePagePath(registry, "pullRequestChanges")
		void loadReviewPullRequest({ repository: session.repository, number: session.number })
			.then(() => setDiffFullView(true))
			.catch(() => flashNotice(`Could not resume review for ${session.repository}#${session.number}`))
	}
	const openSelectedRepository = () => {
		if (!selectedRepositoryItem) return
		switchViewTo({ _tag: "Repository", repository: selectedRepositoryItem.repository })
	}
	const { openFilterModal, applySelectedFilter } = useFilterModal({
		activeWorkspaceSurface,
		activeView,
		activeIssueView,
		selectedRepository,
		filterModal,
		setFilterModal,
		switchViewTo,
		setActiveIssueView,
		closeActiveModal,
		setSelectedIssueIndex,
		resetLoadingMoreIssues,
		bumpRefreshGeneration: () => {
			refreshGenerationRef.current += 1
		},
	})
	const { loadPullRequestComments, loadIssueComments } = useCommentsLoader({
		refreshGenerationRef,
		readCommentsLoadState: () => registry.get(pullRequestCommentsLoadedAtom),
		listPullRequestComments,
		listIssueComments,
		flashNotice,
	})
	// View-change refetch is now driven by `pullRequestsAtom`'s reactive
	// dependency on `activeViewAtom`. Display derivations read the in-memory
	// cache first, so the user sees the previous list instantly while the new
	// view's fetch lands.

	useClampedIndex(visiblePullRequests.length + (loadMoreSlotAvailable ? 1 : 0), setSelectedIndex)

	useWorkspacePreferencesPersistence({
		username,
		favoriteRepositories,
		recentRepositories,
		mockPath: mockWorkspacePreferencesPath,
		readPreferences: readWorkspacePreferences,
		writePreferences: writeWorkspacePreferences,
		setFavoriteRepositories,
		setRecentRepositories,
	})

	useStartupTasks({
		username,
		recentRepositories,
		favoriteRepositories,
		detectedRepository,
		pullRequestLoad,
		issueLoad,
		currentQueueCacheKey,
		selectedIndex,
		persistQueueSelection: !filterMode && filterQuery.length === 0,
		readRepoRollup,
		setRepoRollup,
		prewarmRepositoryDetails,
		pruneCache,
		setQueueSelection,
		issues,
		pullRequests,
	})

	// Keep list scroll position when toggling between surfaces. Each list's
	// scrollbox remounts on surface switch; without persistence it starts at
	// scrollTop=0 and useScrollFollowSelected snaps it back to the selected
	// row — reads as a jump.

	useDiffSelectionSync({
		selectedIndex,
		selectedIssueIndex,
		selectedRepositoryIndex,
		readyDiffFiles,
		diffCommentAnchors,
		diffFullView,
		selectedDiffCommentAnchor,
		detailPreviewScrollRef,
		setDiffFileIndex,
		setDiffScrollTop,
		setDiffCommentAnchorIndex,
		setDiffPreferredSide,
		setDiffCommentRangeStartIndex,
	})

	useDiffLocationPreservation({
		diffFullView,
		selectedDiffCommentAnchor,
		diffCommentAnchors,
		diffWhitespaceMode,
		diffScrollRef,
		wideBodyHeight,
		suppressNextDiffCommentScrollRef,
		setDiffCommentAnchorIndex,
		setDiffFileIndex,
		syncDiffScrollState: () => syncDiffScrollState(),
	})

	const { setDiffRenderableRef, resetDiffLineColors } = useDiffLineColors({
		diffLineColorContextKey,
		effectiveDiffRenderView,
		selectedDiffCommentAnchor,
		selectedDiffCommentRangeAnchors,
		diffCommentThreadAnchors,
		suppressNextDiffCommentScrollRef,
		ensureDiffLineVisible: (line) => ensureDiffLineVisible(line),
	})

	// Scroll the selected line into view when the diff view is opened. Previously
	// opentui's `focused` scrollbox did this auto-scroll on mount; with the keymap
	// migration the scrollbox is `focusable={false}` so we have to scroll explicitly.
	useEffect(() => {
		if (!diffFullView) return
		if (!selectedDiffCommentAnchor) return
		ensureDiffLineVisible(selectedDiffCommentAnchor.renderLine)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [diffFullView])
	const selectedPullRequestDetailKey = selectedPullRequest ? pullRequestDetailKey(selectedPullRequest) : null
	const commitsPageActive = activeWorkspacePagePath.at(-1) === "pullRequestCommits"
	const commitsKey = commitsPageActive && selectedPullRequest ? pullRequestCommitsKey(selectedPullRequest.repository, selectedPullRequest.number) : ""
	const commitsForSelection = useAtomValue(pullRequestCommitsFor(commitsKey))
	const [, setSelectedCommitIndex] = useAtom(pullRequestCommitSelectionFor(commitsKey))
	const moveCommitSelection = (delta: number) => {
		const count = AsyncResult.isSuccess(commitsForSelection) ? commitsForSelection.value.length : 0
		setSelectedCommitIndex((current) => Math.max(0, Math.min(Math.max(0, count - 1), current + delta)))
	}
	const workspaceBreadcrumbLabel = selectedPullRequest ? `‹ #${selectedPullRequest.number} ${selectedPullRequest.title}` : "‹ BACK"
	const submitReviewTarget =
		submitReviewModal.repository && submitReviewModal.number !== null
			? pullRequests.find((pullRequest) => pullRequest.repository === submitReviewModal.repository && pullRequest.number === submitReviewModal.number)
			: undefined
	const approveReviewDisabledReason = reviewSubmissionRestriction({
		event: "APPROVE",
		pullRequestAuthor: submitReviewTarget?.author ?? null,
		viewerLogin: username,
	})
	const { selectedPullRequestDetailError, isActiveSurfaceLoading, loadingFrame, loadingIndicator } = useLoadingStatus({
		selectedPullRequestDetailKey,
		detailHydrationState,
		pullRequestResult,
		pullRequestLoad,
		pullRequestStatus,
		issuesStatus,
		isLoadingMorePullRequests,
		issueFetchInFlight,
		isLoadingMoreIssues,
		activeWorkspaceSurface,
		selectedCommentsStatus,
		selectedDiffState,
		labelModal,
		closeModal,
		pullRequestStateModal,
		mergeModal,
		submitReviewModal,
		isInitialLoading,
		startupLoadComplete,
		setStartupLoadComplete,
		selectedPullRequest,
		loadPullRequestComments,
	})

	const detailPlaceholderContent = getDetailPlaceholderContent({
		status: pullRequestStatus,
		retryProgress: pullRequestRetryProgress,
		loadingIndicator,
		visibleCount: visiblePullRequests.length,
		filterText: visibleFilterText,
	})
	const isSelectedPullRequestDetailLoading = selectedPullRequest !== null && !selectedPullRequest.detailLoaded && selectedPullRequestDetailError === null
	const halfPage = Math.max(1, Math.floor(wideBodyHeight / 2))

	const runsView = useRunsView(selectedPullRequest, halfPage)

	const { loadPullRequestDiff } = useDiffLoader({
		registry,
		setPullRequestDiffCache,
		setDiffCommentsLoaded,
		setDiffCommentThreads,
		flashNotice,
	})

	useDiffPrefetch({
		pullRequest: selectedPullRequest,
		skip: diffFullView || activeWorkspaceSurface !== "pullRequests",
		onPrefetch: (pr) => loadPullRequestDiff(pr),
	})

	// j/k navigates the *visual* (threaded) order, not the raw load order — so
	// the comment under the cursor is the one immediately below the previously
	// highlighted row, regardless of where it lives in the flat array. Derived
	// in `ui/comments/atoms.ts` and read here as plain atom values.
	const { scrollDetailPreviewBy, scrollDetailPreviewTo, scrollDetailFullViewBy, scrollDetailFullViewTo, setCommentEditorValue, openDiffView } = useImperativeActions({
		contentWidth,
		detailScrollRef,
		detailPreviewScrollRef,
		diffScrollRef,
		setDetailScrollOffset,
		setCommentModal,
		setDiffFullView,
		setActiveWorkspacePage: switchWorkspacePage,
		setDetailFullView,
		setCommentsViewActive,
		setDiffFileIndex,
		setDiffScrollTop,
		setDiffCommentAnchorIndex,
		setDiffPreferredSide,
		setDiffCommentRangeStartIndex,
		setDiffRenderView,
		selectedPullRequest,
		resetDiffLineColors,
		loadPullRequestDiff,
	})

	const diffNav = useDiffCommentNavigator({
		diffFullView,
		diffFileIndex,
		setDiffFileIndex,
		setDiffScrollTop,
		diffCommentAnchorIndex,
		setDiffCommentAnchorIndex,
		diffPreferredSide,
		setDiffPreferredSide,
		diffCommentRangeStartAnchor,
		setDiffCommentRangeStartIndex,
		diffCommentAnchors,
		diffCommentThreadAnchors,
		selectedDiffCommentAnchor,
		selectedDiffCommentAnchorIndex,
		selectedDiffCommentThread,
		diffCommentRangeActive,
		stackedDiffFiles,
		readyDiffFiles,
		wideBodyHeight,
		diffScrollRef,
		suppressNextDiffCommentScrollRef,
		selectedPullRequest,
		changedFilesModal,
		changedFileResults,
		closeActiveModal,
		setChangedFilesModal,
		setCommentModal,
		setCommentThreadModal,
		initialCommentModalState,
		flashNotice,
	})
	const {
		syncDiffScrollState,
		ensureDiffLineVisible,
		jumpDiffFile,
		selectDiffFile,
		openChangedFilesModal,
		selectChangedFile,
		moveDiffCommentAnchor,
		moveDiffCommentToBoundary,
		alignSelectedDiffCommentAnchor,
		selectDiffCommentSide,
		selectDiffCommentLine,
		openDiffCommentModal,
		openSelectedDiffComment,
		toggleDiffCommentRange,
		moveDiffCommentThread,
	} = diffNav

	const { submitCommentModal, openNewIssueCommentModal, openReplyToSelectedComment, openEditSelectedComment, openDeleteSelectedComment, confirmDeleteComment } =
		useCommentMutations({
			username,
			diffCommentThreads,
			commentModal,
			deleteCommentModal,
			setCommentModal,
			setDeleteCommentModal,
			setDiffCommentThreads,
			setDiffCommentRangeStartIndex,
			closeActiveModal,
			flashNotice,
			updateIssue,
			diffCommentThreadMapKey,
		})

	const { openCommentsView, confirmCommentSelection, openSelectedCommentInBrowser, refreshSelectedComments } = useCommentsViewActions({
		loadPullRequestComments,
		loadIssueComments,
		openNewIssueCommentModal,
		openReplyToSelectedComment,
		openUrl,
		flashNotice,
	})

	const { movePullRequestStateSelection, confirmPullRequestStateChange, confirmCloseModal, toggleLabelAtIndex, confirmSubmitReview } = useItemModalActions({
		pullRequestStateModal,
		setPullRequestStateModal,
		closeModal,
		labelModal,
		setLabelModal,
		submitReviewModal,
		viewerLogin: username,
		setSubmitReviewModal,
		submitReviewOptions,
		reviewStatusAfterSubmit,
		pullRequests,
		allIssues,
		closeActiveModal,
		flashNotice,
		updatePullRequest,
		updateIssue,
		setIssueOverrides,
		markPullRequestCompleted,
		restoreOptimisticPullRequest,
		refreshPullRequests,
		refreshIssues: refreshIssuesIfIdle,
		toggleDraftStatus,
		closePullRequest,
		closeIssue,
		submitPullRequestReview,
		addPullRequestLabel,
		removePullRequestLabel,
		addIssueLabel,
		removeIssueLabel,
	})

	const { openInlineLink } = useLinkNavigation({
		issues,
		allIssues,
		pullRequests,
		selectedRepository,
		setActiveWorkspaceSurface,
		setSelectedIssueIndex,
		setDetailFullView,
		setFilterQuery,
		setFilterDraft,
		setFilterMode,
		selectPullRequestByUrl,
		switchViewTo,
		openUrl,
		flashNotice,
	})

	const { openThemeModal, closeThemeModal, moveThemeSelection, updateThemeQuery, toggleThemeTone, toggleThemeMode, editThemeQuery } = themeModalActions

	const { openMergeModal, cancelOrCloseMergeModal, confirmMergeAction, cycleMergeMethod, moveMergeSelection } = useMergeFlow({
		mergeModal,
		setMergeModal,
		selectedPullRequest,
		pullRequests,
		closeActiveModal,
		flashNotice,
		updatePullRequest,
		markPullRequestCompleted,
		restoreOptimisticPullRequest,
		refreshPullRequests,
	})

	const openRepositoryFromInput = () => {
		const repository = parseRepositoryInput(openRepositoryModal.query)
		if (!repository) {
			setOpenRepositoryModal((current) => ({ ...current, error: "Enter a repository as owner/name or a GitHub URL." }))
			return
		}
		closeActiveModal()
		switchViewTo({ _tag: "Repository", repository })
		flashNotice(`Opened ${repository}`)
	}
	usePasteRouter({
		renderer,
		commandPaletteActive,
		openRepositoryModalActive,
		themeModalActive,
		themeModal,
		commentModalActive,
		submitReviewModalActive,
		labelModalActive,
		changedFilesModalActive,
		filterMode,
		setCommandPalette,
		setOpenRepositoryModal,
		editThemeQuery,
		setSubmitReviewModal,
		setLabelModal,
		setChangedFilesModal,
		setFilterDraft,
	})

	const commandRuntimeSnapshot: CommandRuntimeSnapshot = {
		readyDiffFileCount: readyDiffFiles.length,
		diffFileIndex,
		selectedDiffCommentAnchorLabel: selectedDiffCommentLabel,
		selectedDiffCommentThreadCount: selectedDiffCommentThread.length,
		hasDiffCommentThreads: diffCommentThreadAnchors.length > 0,
		diffRangeActive: diffCommentRangeActive,
	}
	const { commandPaletteCommands, selectedCommandIndex, selectedCommand, runCommand, runCommandById } = useCommandRegistry({
		commandPaletteActive,
		commandPalette,
		selectedRepository,
		switchViewTo,
		commentsViewActive,
		diffFullView,
		detailFullView,
		closeActiveModal,
		flashNotice,
	})

	useCommandHandoffs({
		renderer,
		selectedPullRequest,
		selectedRepository,
		refreshPullRequests,
		refreshIssues: refreshIssuesIfIdle,
		loadMorePullRequests,
		loadPullRequestDiff,
		markCurrentDiffFileReviewed: () => {
			const file = readyDiffFiles[diffFileIndex]
			if (!selectedPullRequest || !file) return
			const alreadyReviewed = reviewedFiles.some((reviewedFile) => reviewedFile.path === file.name && reviewedFile.viewed)
			const markReviewed = alreadyReviewed
				? Promise.resolve()
				: setReviewedFileViewed({ repository: selectedPullRequest.repository, number: selectedPullRequest.number, path: file.name, patch: file.patch, viewed: true })
			void markReviewed
				.then(() => {
					if (!alreadyReviewed) void syncPendingReviewedFiles({ repository: selectedPullRequest.repository, number: selectedPullRequest.number }).catch(() => undefined)
					setExpandedReviewedFilePaths((current) => ({
						...current,
						[selectedReviewKey]: (current[selectedReviewKey] ?? []).filter((path) => path !== file.name),
					}))
					const statuses = readyDiffFiles.map((candidate) => candidate.name === file.name || reviewedFiles.some((entry) => entry.path === candidate.name && entry.viewed))
					const next = nextUnreviewedFileIndex(statuses, diffFileIndex)
					if (next !== null) selectDiffFile(next)
					else if (!alreadyReviewed) flashNotice(`Marked ${file.name} reviewed`)
				})
				.catch(() => flashNotice(`Could not mark ${file.name} reviewed`))
		},
		flashNotice,
		switchViewTo,
		openThemeModal,
		openMergeModal,
		openCommentsView,
		openDiffView,
		openChangedFilesModal,
		toggleDiffFilePanel: () => {
			// Flip whatever the user currently sees: if it's auto-on, set
			// explicit-off (and vice versa). Sticky from there.
			const currentlyVisible = diffFilePanelOverride ?? diffFilePanelAutoVisible
			setDiffFilePanelOverride(!currentlyVisible)
		},
		jumpDiffFile,
		moveDiffCommentThread,
		openSelectedDiffComment,
		toggleDiffCommentRange,
		openDiffCommentModal,
		openReplyToSelectedComment,
		openEditSelectedComment,
		openDeleteSelectedComment,
	})

	// === Helpers used by the keymap layers ===
	const selectCommandPaletteIndex = (index: number) =>
		setCommandPalette((current) => {
			const selectedIndex = clampCommandIndex(index, commandPaletteCommands)
			return selectedIndex === current.selectedIndex ? current : { ...current, selectedIndex }
		})
	const runCommandPaletteCommand = (command: AppCommand) => {
		runCommand(command, { notifyDisabled: true, closePalette: true })
	}
	const { stepSelected, stepSelectedDown, stepSelectedUp, stepSelectedDownWithLoadMore, stepSelectedUpWrap, moveSelectedToPreviousGroup, moveSelectedToNextGroup } =
		useListSelectionStepping({
			activeWorkspaceSurface,
			visiblePullRequests,
			issues,
			repositoryItems,
			loadMoreSlotAvailable,
			issueLoadMoreSlotAvailable,
			groupStarts,
			getCurrentGroupIndex,
			setSelectedIndex,
			setSelectedIssueIndex,
			setSelectedRepositoryIndex,
		})
	const activeListLengths: Record<WorkspaceSurface, number> = {
		repos: repositoryItems.length,
		pullRequests: visiblePullRequests.length,
		issues: issues.length,
		reviews: reviewSessions.length,
	}
	const openActiveListSelection = () => {
		if (activeWorkspaceSurface === "reviews") return
		if (activeWorkspaceSurface === "repos") openSelectedRepository()
		else if (activeWorkspaceSurface === "pullRequests" && loadMoreRowSelected) loadMorePullRequests()
		else if (activeWorkspaceSurface === "issues" && loadMoreIssueRowSelected) loadMoreIssues()
		else runCommandById("detail.open")
	}

	const keymapProps: UseAppKeymapInput = {
		disabled: terminalUnderSized,
		runsViewCtx: runsView.ctx,
		confirmCloseModal,
		confirmPullRequestStateChange,
		movePullRequestStateSelection,
		cancelOrCloseMergeModal,
		confirmMergeAction,
		cycleMergeMethod,
		moveMergeSelection,
		openDiffCommentModal,
		selectChangedFile,
		applySelectedFilter,
		confirmSubmitReview,
		toggleLabelAtIndex,
		closeThemeModal,
		updateThemeQuery,
		toggleThemeMode,
		toggleThemeTone,
		moveThemeSelection,
		openRepositoryFromInput,
		confirmDeleteComment,
		runCommandPaletteCommand,
		commandPaletteSelectedCommand: selectedCommand,
		commandPaletteCommandsLength: commandPaletteCommands.length,
		changedFileResultsLength: changedFileResults.length,
		submitReviewOptionsLength: submitReviewOptions.length,
		halfPage,
		diffCommentRangeActive,
		runCommandById,
		openSelectedDiffComment,
		moveDiffCommentAnchor,
		moveDiffCommentToBoundary,
		alignSelectedDiffCommentAnchor,
		selectDiffCommentSide,
		scrollDetailFullViewBy,
		scrollDetailFullViewTo,
		openSelectedCommentInBrowser,
		refreshSelectedComments,
		confirmCommentSelection,
		activeListLength: getActiveListLength(activeWorkspaceSurface, activeListLengths),
		canScrollRepositoryPreview: !isWideLayout && selectedRepositoryItem !== null,
		openActiveListSelection,
		toggleFavoriteRepository,
		removeSelectedRepository,
		openFilterModal,
		goUpWorkspaceScope,
		switchQueueMode,
		switchWorkspaceSurface,
		switchWorkspacePage,
		cycleWorkspaceSurface,
		moveCommitSelection,
		scrollDetailPreviewBy,
		scrollDetailPreviewTo,
		stepSelected,
		stepSelectedUp,
		stepSelectedDown,
		stepSelectedUpWrap,
		stepSelectedDownWithLoadMore,
		moveSelectedToPreviousGroup,
		moveSelectedToNextGroup,
		editThemeQuery,
	}

	if (isInitialLoading) {
		return {
			isInitialLoading: true as const,
			keymapProps,
			commandRuntimeSnapshot,
			terminalUnderSized,
			terminalWidth,
			terminalHeight,
			contentWidth,
			detailPlaceholderContent,
			loadingFrame,
		}
	}

	const derivations = computeWorkspaceDerivations({
		contentWidth,
		isWideLayout,
		leftPaneWidth,
		rightPaneWidth,
		rightContentWidth,
		fullscreenContentWidth,
		wideBodyHeight,
		dividerJunctionAt,
		showWorkspaceTabs,
		detailFullView,
		diffFullView,
		runsFullView,
		commentsViewActive,
		activeWorkspaceSurface,
		reviewSessionCount: reviewSessions.length,
		workspaceTabSurfaces,
		workspaceTabPages,
		selectedPullRequest,
		selectedIssue,
		selectedRepository,
		selectedComments,
		selectedCommentsStatus,
		isSelectedPullRequestDetailLoading,
		pullRequestStatus,
		pullRequestError,
		pullRequestActiveFilterLabel,
		compactPullRequestRows,
		issueActiveFilterLabel,
		pullRequestListRows,
		visibleGroups,
		visiblePullRequests,
		issues,
		showIssueRepositoryGroups,
		issuesStatus,
		issuesError,
		repositoryItems,
		selectedIssueIndex,
		selectedRepositoryIndex,
		hasMorePullRequests,
		pullRequestLoadMoreSlotAvailable: loadMoreSlotAvailable,
		isLoadingMorePullRequests,
		loadedPullRequestCount,
		loadingIndicator,
		filterMode,
		visibleFilterText,
		selectPullRequestByUrl,
		setSelectedIssueIndex,
		setSelectedRepositoryIndex,
		loadMoreSelected: loadMoreRowSelected,
		onSelectLoadMore: () => {
			if (loadMorePullRequests()) setSelectedIndex(visiblePullRequests.length)
		},
		hasMoreIssues,
		issueLoadMoreSlotAvailable,
		isLoadingMoreIssues,
		loadedIssueCount,
		loadMoreIssueRowSelected,
		onSelectLoadMoreIssues: () => {
			if (loadMoreIssues()) setSelectedIssueIndex(issues.length)
		},
		diffFilePanelDividerColumn: diffFilePanelVisible ? diffFilePanelEffectiveWidth : null,
	})
	const { showPaneSplit, workspaceTabCounts, filterPlaceholder, workspaceTopDividerJunctions, workspaceBottomDividerJunctions, preFooterDividerJunctions } = derivations

	const modalLayouts = computeModalLayouts({
		contentWidth,
		terminalHeight,
		longestLabelName: labelModal.availableLabels.reduce((max, label) => Math.max(max, label.name.length), 0),
		longestDiffFileName: changedFilesModalActive ? readyDiffFiles.reduce((max, file) => Math.max(max, file.name.length), 0) : 0,
		changedFilesModalActive,
	})
	const commentAnchorLabel = ((): string => {
		if (commentModalActive) {
			if (commentModal.target.kind === "issue") return selectedCommentSubject ? `New comment on #${selectedCommentSubject.number}` : "New comment"
			if (commentModal.target.kind === "reply") return `Reply on ${commentModal.target.anchorLabel}`
			if (commentModal.target.kind === "edit") return commentModal.target.anchorLabel
		}
		return selectedDiffCommentAnchor && selectedDiffCommentLabel ? `${selectedDiffCommentAnchor.path} ${selectedDiffCommentLabel}` : "No diff line selected"
	})()
	const footerProps = computeFooterProps({
		footerNotice,
		filterPlaceholder,
		detailFullView,
		diffFullView,
		diffCommentRangeActive,
		runsFullView,
		runsInDetail: runsView.inDetail,
		commentsViewActive,
		activeWorkspaceSurface,
		selectedRepositoryItem,
		selectedRepository,
		selectedPullRequest,
		pullRequestStatus,
		issuesStatus,
		isActiveSurfaceLoading,
		closeModal,
		pullRequestStateModal,
		mergeModal,
		submitReviewModal,
		loadingIndicator,
		retryProgress,
	})
	return {
		isInitialLoading: false as const,
		keymapProps,
		commandRuntimeSnapshot,
		terminalWidth,
		terminalHeight,
		contentWidth,
		headerFooterWidth,
		headerRight,
		showWorkspaceTabs,
		workspaceBreadcrumbLabel,
		showTopLevelWorkspaceTabs,
		workspaceTabSurfaces,
		workspaceTabCounts,
		activeWorkspaceSurface,
		activeWorkspacePagePath,
		switchWorkspacePage,
		switchWorkspaceSurface,
		workspaceTopDividerJunctions,
		workspaceBottomDividerJunctions,
		preFooterDividerJunctions,
		showPaneSplit,
		dividerJunctionAt,
		layout,
		derivations,
		headerProps: { selectedRepository, homeCrumb, breadcrumbSeparatorText, headerLeftWidth, headerRepoWidth, goUpWorkspaceScope },
		contentProps: {
			layout,
			derivations,
			issueActiveFilterLabel,
			selectedRepositoryItem,
			selectedRepositoryDetails,
			selectedIssue,
			selectPullRequestByUrl,
			selectDiffCommentLine,
			setDiffRenderableRef,
			onSelectLoadMore: () => {
				if (loadMorePullRequests()) setSelectedIndex(visiblePullRequests.length)
			},
			loadingIndicator,
			systemThemeGeneration,
			scrollRefs: { prListScrollRef, detailScrollRef, detailPreviewScrollRef, diffScrollRef, issueListScrollRef },
			openInlineLink,
			onResumeReviewSession: resumeReviewSession,
			selectDiffFile,
		},
		footerProps,
		modalsProps: {
			loadingIndicator,
			approveReviewDisabledReason,
			selectedItemLabels,
			commentAnchorLabel,
			selectedDiffCommentThread,
			changedFileResults,
			readyDiffFileCount: readyDiffFiles.length,
			commandPaletteCommands,
			selectedCommandIndex,
			onSelectCommandIndex: selectCommandPaletteIndex,
			onRunCommand: runCommandPaletteCommand,
			onCommentChange: setCommentEditorValue,
			onCommentSubmit: submitCommentModal,
			layouts: modalLayouts,
			// Picker takes over the docked panel when visible; suppressing the
			// modal here keeps both presentations from rendering at once.
			suppressChangedFilesModal: diffFilePanelVisible,
		},
	}
}
