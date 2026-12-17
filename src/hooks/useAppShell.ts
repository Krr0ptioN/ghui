import { useAtom, useAtomSet, useAtomValue } from "@effect/atom-react"
import { useRenderer } from "@opentui/react"
import * as AsyncResult from "effect/unstable/reactivity/AsyncResult"
import { useEffect, useRef, useState } from "react"
import { useAtomRegistry } from "@/hooks/useAtomRegistry.js"
import type { AppCommand } from "@/libs/command-runner/commands/palette.js"
import { clampCommandIndex } from "@/libs/command-runner/index.js"
import type { WorkspacePageKeymapProps } from "@/app/shell/WorkspaceKeymap.js"
import { parseRepositoryInput } from "@/modules/pull-requests/pullRequestViews.js"

import { colors } from "@/libs/theme/index.js"
import {
	activeWorkspacePageIdAtom,
	setWorkspacePagePath,
	setWorkspaceTopLevelPage,
	visibleWorkspacePagePathAtom,
	visibleWorkspacePagesAtom,
	type WorkspacePageId,
	type WorkspaceTopLevelPageId,
} from "@/app/router/pageRegistry.js"
import { useRepoSurface } from "@/modules/repositories/hooks/useRepoSurface.js"
import { usePullRequestSurface } from "@/modules/pull-requests/hooks/usePullRequestSurface.js"
import { computeLayout, diffFilePanelWidthFor, workspaceTabRowsFor } from "@/app/shell/layout.js"
import { useWorkspaceChromeStore } from "@/app/shell/WorkspaceChromeContext.js"
import { getDetailPlaceholderContent, reviewStatusAfterSubmit } from "@/app/shell/placeholders.js"
import { computeModalLayouts } from "@/app/shell/modalLayouts.js"
import { computeWorkspaceDerivations } from "@/app/shell/derivations.js"
import { computeFooterProps } from "@/app/shell/footerProps.js"
import { computeHeaderDerivations } from "@/app/shell/headerDerivations.js"
import { useWorkspacePreferencesPersistence } from "@/app/shell/useWorkspacePreferencesPersistence.js"
import { pullRequestCommentsLoadedAtom } from "@/modules/items/comments/atoms.js"
import { useIssueSurface } from "@/modules/issues/hooks/useIssueSurface.js"
import { useFilterState } from "@/ui/filter/useFilterState.js"
import { noticeAtom } from "@/ui/notice/atoms.js"
import { useFlashNotice } from "@/ui/notice/useFlashNotice.js"
import { useCommentMutations } from "@/modules/items/comments/useCommentMutations.js"
import { pullRequestDetailKey, queueSelectionAtom, usernameAtom } from "@/modules/pull-requests/state/atoms.js"

import { useGitHubActions } from "@/hooks/useGitHubActions.js"
import { reviewSubmissionRestriction } from "@/modules/pull-requests/reviews/reviewSubmission.js"
import { expandReviewCompletionPaths, submitReviewModalForCompletion } from "@/modules/pull-requests/reviews/reviewCompletion.js"
import { useImperativeActions } from "@/hooks/useImperativeActions.js"
import { useScrollRefs } from "@/hooks/useScrollRefs.js"
import { useCommentsLoader } from "@/hooks/useCommentsLoader.js"
import { useCommentsViewActions } from "@/hooks/useCommentsViewActions.js"
import { useDiffLoader } from "@/hooks/useDiffLoader.js"
import { useRunsView } from "@/hooks/useRunsView.js"
import { useLinkNavigation } from "@/hooks/useLinkNavigation.js"
import { useLoadingStatus } from "@/hooks/useLoadingStatus.js"
import { useCommandRegistry } from "@/hooks/useCommandRegistry.js"
import type { CommandRuntimeSnapshot } from "@/app/shell/CommandRuntimeSync.js"
import { useModalStack } from "@/hooks/useModalStack.js"
import { useItemMutations } from "@/item/useItemMutations.js"
import { useSelectionDerivations } from "@/hooks/useSelectionDerivations.js"
import { useStartupTasks } from "@/hooks/useStartupTasks.js"
import { usePasteRouter } from "@/hooks/usePasteRouter.js"
import { useWorkspaceNavigation } from "@/hooks/useWorkspaceNavigation.js"
import { useDiffSelectionSync } from "@/hooks/useDiffSelectionSync.js"
import { useDiffViewState } from "@/hooks/useDiffViewState.js"
import { useViewModeState } from "@/hooks/useViewModeState.js"
import { useFilterModal } from "@/ui/filter/useFilterModal.js"
import { DIFF_FILE_PANEL_AUTO_THRESHOLD, diffFilePanelOverrideAtom, selectedDiffKeyAtom, selectedDiffStateAtom } from "@/modules/pull-requests/diff/atoms.js"
import { diffCommentThreadMapKey } from "@/modules/pull-requests/diff/comments.js"
import { diffFileCollapseOverridesAtom, useDiffFileCollapse } from "@/modules/pull-requests/ui/diff/fileCollapse.js"
import { useDiffLineColors } from "@/modules/pull-requests/diff/useDiffLineColors.js"
import { useDiffLocationPreservation } from "@/modules/pull-requests/diff/useDiffLocationPreservation.js"
import { useDiffPrefetch } from "@/modules/pull-requests/diff/useDiffPrefetch.js"
import { pullRequestCommitSelectionFor, pullRequestCommitsFor, pullRequestCommitsKey } from "@/modules/pull-requests/commits/atoms.js"
import { themeIdAtom, useThemeModal } from "@/libs/theme/ui/index.js"
import { useMergeFlow } from "@/modules/pull-requests/index.js"
import { initialCommentModalState, submitReviewOptions } from "@/ui/modals.js"
import { useClampedIndex } from "@/ui/useClampedIndex.js"
import { useCommandHandoffs } from "@/hooks/useCommandHandoffs.js"
import { useDiffCommentDerivations } from "@/hooks/useDiffCommentDerivations.js"
import { useDiffCommentNavigator } from "@/hooks/useDiffCommentNavigator.js"
import { useItemModalActions } from "@/item/useItemModalActions.js"
import { detectedRepository, mockRepositoryCatalog, mockWorkspacePreferencesPath } from "@/services/runtime.js"
import { useTerminalView } from "@/hooks/use-terminal-view.js"
import {
	loadReviewPullRequestAtom,
	loadReviewSessionsAtom,
	pullRequestReviewKey,
	reviewSessionsAtom,
	reviewedFilesForPullRequestAtom,
	setReviewedFileViewedAtom,
	startReviewSessionAtom,
	syncPendingReviewedFilesAtom,
} from "@/modules/pull-requests/reviews/atoms.js"
import { workspacePageCountsAtom } from "@/app/router/pageRegistry.js"
import { nextUnreviewedFileIndex, patchFingerprint, type ReviewSession } from "@/modules/pull-requests/reviews/reviewTracking.js"
import { markReviewedFileAndStartSession } from "@/modules/pull-requests/reviews/reviewMarking.js"

export interface UseAppShellInput {
	readonly systemThemeGeneration: number
}

export const useAppShell = ({ systemThemeGeneration }: UseAppShellInput) => {
	const renderer = useRenderer()
	const registry = useAtomRegistry()
	const registeredPageCounts = useAtomValue(workspacePageCountsAtom)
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
	const {
		detailFullView,
		setDetailFullView,
		setDetailScrollOffset,
		diffFullView,
		setDiffFullView,
		runsFullView,
		setRunsFullView,
		commentsViewActive,
		setCommentsViewActive,
		resetItemPageModes,
		resetPageModes,
		openIssueDetails,
		closeIssueDetails,
	} = useViewModeState()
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
		reviewCompletionModal,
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
		setReviewCompletionModal,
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
	const activeWorkspacePagePath = useAtomValue(visibleWorkspacePagePathAtom)
	const isChecksPage = activeWorkspacePagePath.at(-1) === "pullRequestChecks"
	const diffFullscreen = useWorkspaceChromeStore((state) => state.diffFullscreen)
	const toggleDiffFullscreen = useWorkspaceChromeStore((state) => state.toggleDiffFullscreen)
	const exitDiffFullscreen = useWorkspaceChromeStore((state) => state.exitDiffFullscreen)
	const showWorkspaceChrome = !(diffFullView && !commentsViewActive && !runsFullView && diffFullscreen)
	const showTopLevelWorkspaceTabs = showWorkspaceChrome && !commentsViewActive && (!runsFullView || isChecksPage)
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
		workspaceTabRows: workspaceTabRowsFor(showWorkspaceTabs, activeWorkspacePagePath.length > 1),
		hideWorkspaceChrome: !showWorkspaceChrome,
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

	const activeWorkspacePageId = useAtomValue(activeWorkspacePageIdAtom)
	const setActiveWorkspacePageId = (surface: WorkspaceTopLevelPageId) => {
		setWorkspaceTopLevelPage(registry, surface)
	}
	const activateWorkspacePage = (page: WorkspacePageId) => {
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
		activeWorkspacePageId,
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
		activeWorkspacePageId,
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
	const retryProgress = activeWorkspacePageId === "issues" ? issueRetryProgress : pullRequestRetryProgress
	const refreshIssuesIfIdle = () => {
		if (!issueFetchInFlight && !isLoadingMoreIssues) refreshIssues()
	}

	const workspaceTabPages = useAtomValue(visibleWorkspacePagesAtom)
	const workspaceTabPageIds: readonly WorkspaceTopLevelPageId[] = workspaceTabPages.map((page) => page.id)
	const repo = useRepoSurface({
		pullRequests,
		allIssues,
		activeWorkspacePageId,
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
	const reviewSessions = useAtomValue(reviewSessionsAtom)
	const setReviewedFileViewed = useAtomSet(setReviewedFileViewedAtom, { mode: "promise" })
	const startReviewSession = useAtomSet(startReviewSessionAtom, { mode: "promise" })
	const syncPendingReviewedFiles = useAtomSet(syncPendingReviewedFilesAtom, { mode: "promise" })
	const fileCollapse = useDiffFileCollapse(selectedReviewKey)
	const pendingShortcutReviewStart = useRef<{ key: string; promise: Promise<ReviewSession> } | null>(null)
	const promptedShortcutCompletionKey = useRef<string | null>(null)

	const { selectedCommentSubject, selectedItemLabels, selectedComments, selectedCommentsStatus, effectiveDiffRenderView, readyDiffFiles, changedFileResults } =
		useSelectionDerivations({
			diffRenderView,
			contentWidth,
			changedFilesModalActive,
			changedFilesQuery: changedFilesModal.query,
		})
	useEffect(() => {
		if (
			readyDiffFiles.length === 0 ||
			readyDiffFiles.some((file) => !reviewedFiles.some((reviewed) => reviewed.path === file.name && reviewed.patchHash === patchFingerprint(file.patch) && reviewed.viewed))
		) {
			promptedShortcutCompletionKey.current = null
		}
	}, [selectedReviewKey, selectedPullRequest?.headRefOid, readyDiffFiles, reviewedFiles])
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
		visibleDiffCommentAnchors,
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
		collapsedFilePaths: fileCollapse.collapsedPaths,
	})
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

	const { switchViewTo, switchQueueMode, switchWorkspaceTopLevelPage, cycleWorkspacePages, goUpWorkspaceScope } = useWorkspaceNavigation({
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
		resetPageModes,
		resetItemPageModes,
		activeWorkspacePageId,
		workspaceTabPageIds,
		setFilterDraft,
		setFilterMode,
		setNotice,
		cancelRefreshToast,
		filterQuery,
		filterMode,
		setRecentlyCompletedPullRequests,
		setActiveWorkspacePageId,
		selectedRepository,
		refreshGenerationRef,
		resetHydration,
		resetLoadingMore,
	})
	const resumeReviewSession = (session: import("@/modules/pull-requests/reviews/reviewTracking.js").ReviewSession) => {
		switchViewTo({ _tag: "Repository", repository: session.repository })
		switchWorkspaceTopLevelPage("pullRequests")
		setWorkspacePagePath(registry, "pullRequestChanges")
		void loadReviewPullRequest({ repository: session.repository, number: session.number })
			.then(() => setDiffFullView(true))
			.catch(() => flashNotice(`Could not resume review for ${session.repository}#${session.number}`))
	}
	const openSelectedRepository = () => repo.actions.openSelectedRepository((repository) => switchViewTo({ _tag: "Repository", repository }))
	const { openFilterModal, applySelectedFilter } = useFilterModal({
		activeWorkspacePageId,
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

	const { setDiffRenderableRef, moveDiffHorizontally, resetDiffLineColors } = useDiffLineColors({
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
	const { selectedPullRequestDetailError, isActiveSurfaceLoading, loadingIndicator } = useLoadingStatus({
		selectedPullRequestDetailKey,
		detailHydrationState,
		pullRequestResult,
		pullRequestLoad,
		pullRequestStatus,
		issuesStatus,
		isLoadingMorePullRequests,
		issueFetchInFlight,
		isLoadingMoreIssues,
		activeWorkspacePageId,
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
		skip: diffFullView || activeWorkspacePageId !== "pullRequests",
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
		setActiveWorkspacePage: activateWorkspacePage,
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
		visibleDiffCommentAnchors,
		diffCommentThreadAnchors,
		selectedDiffCommentAnchor,
		selectedDiffCommentAnchorIndex,
		selectedDiffCommentThread,
		diffCommentRangeActive,
		stackedDiffFiles,
		readyDiffFiles,
		wideBodyHeight,
		diffScrollRef,
		diffWrapMode,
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
		setActiveWorkspacePageId,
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
			const ensureReviewSession = () => {
				const existing = reviewSessions.find((session) => session.id === selectedReviewKey)
				if (existing) return Promise.resolve(existing)
				if (pendingShortcutReviewStart.current?.key === selectedReviewKey) return pendingShortcutReviewStart.current.promise
				const promise = startReviewSession({
					repository: selectedPullRequest.repository,
					number: selectedPullRequest.number,
					title: selectedPullRequest.title,
					url: selectedPullRequest.url,
					headRefOid: selectedPullRequest.headRefOid,
					lastFilePath: file.name,
				})
				pendingShortcutReviewStart.current = { key: selectedReviewKey, promise }
				const clearPending = () => {
					if (pendingShortcutReviewStart.current?.promise === promise) pendingShortcutReviewStart.current = null
				}
				void promise.then(clearPending, clearPending)
				return promise
			}
			void markReviewedFileAndStartSession({
				files: readyDiffFiles,
				reviewedFiles,
				currentFile: file,
				mark: () => setReviewedFileViewed({ repository: selectedPullRequest.repository, number: selectedPullRequest.number, path: file.name, patch: file.patch, viewed: true }),
				startSession: ensureReviewSession,
			})
				.then((allReviewed) => {
					if (!reviewedFiles.some((reviewed) => reviewed.path === file.name && reviewed.patchHash === patchFingerprint(file.patch) && reviewed.viewed)) {
						void syncPendingReviewedFiles({ repository: selectedPullRequest.repository, number: selectedPullRequest.number }).catch(() => undefined)
					}
					fileCollapse.reset(file.name)
					if (allReviewed) {
						const completionKey = `${selectedReviewKey}:${selectedPullRequest.headRefOid}`
						if (promptedShortcutCompletionKey.current !== completionKey) {
							promptedShortcutCompletionKey.current = completionKey
							setReviewCompletionModal({ repository: selectedPullRequest.repository, number: selectedPullRequest.number, paths: readyDiffFiles.map((candidate) => candidate.name) })
						}
					}
					const statuses = readyDiffFiles.map(
						(candidate) =>
							candidate.name === file.name || reviewedFiles.some((entry) => entry.path === candidate.name && entry.patchHash === patchFingerprint(candidate.patch) && entry.viewed),
					)
					const next = nextUnreviewedFileIndex(statuses, diffFileIndex)
					if (next !== null) selectDiffFile(next)
					else flashNotice(`Marked ${file.name} reviewed`)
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
		toggleDiffFullscreen,
		exitDiffFullscreen,
		jumpDiffFile,
		moveDiffCommentThread,
		openSelectedDiffComment,
		toggleDiffCommentRange,
		openDiffCommentModal,
		openReplyToSelectedComment,
		openEditSelectedComment,
		openDeleteSelectedComment,
		resetItemPageModes,
		openIssueDetails,
		closeIssueDetails,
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
	const keymapProps: WorkspacePageKeymapProps = {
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
		submitCompletedReview: () => {
			setSubmitReviewModal(
				submitReviewModalForCompletion(
					reviewCompletionModal,
					Math.max(
						0,
						submitReviewOptions.findIndex((option) => option.event === "APPROVE"),
					),
				),
			)
		},
		keepReviewingCompletedDiff: () => {
			registry.update(diffFileCollapseOverridesAtom(pullRequestReviewKey(reviewCompletionModal.repository, reviewCompletionModal.number)), (current) =>
				expandReviewCompletionPaths(current, reviewCompletionModal),
			)
			closeActiveModal()
		},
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
		changeDiffFileCollapse: (action) => {
			if (action !== "toggle") return fileCollapse.setAll(readyDiffFiles, action === "collapse-all")
			const file = readyDiffFiles[diffFileIndex]
			if (file) fileCollapse.toggle(file.name)
		},
		moveDiffHorizontally: (delta) => moveDiffHorizontally(diffFileIndex, delta),
		scrollDetailFullViewBy,
		scrollDetailFullViewTo,
		openSelectedCommentInBrowser,
		refreshSelectedComments,
		confirmCommentSelection,
		toggleFavoriteRepository,
		removeSelectedRepository,
		openFilterModal,
		goUpWorkspaceScope,
		switchQueueMode,
		switchWorkspaceTopLevelPage,
		switchWorkspacePage: activateWorkspacePage,
		cycleWorkspacePages,
		moveCommitSelection,
		scrollDetailPreviewBy,
		scrollDetailPreviewTo,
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
		activeWorkspacePageId,
		activePageMetadata: workspaceTabPages.find((page) => page.id === activeWorkspacePageId) ?? workspaceTabPages[0]!,
		pageTabCounts: {
			repos: repositoryItems.length,
			pullRequests: hasMorePullRequests ? `${visiblePullRequests.length}+` : visiblePullRequests.length,
			issues: hasMoreIssues ? `${issues.length}+` : issues.length,
			...registeredPageCounts,
		},
		workspaceTabPageIds,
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
		activeWorkspacePageId,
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
		commandRuntimeSnapshot,
		terminalWidth,
		terminalHeight,
		contentWidth,
		headerFooterWidth,
		headerRight,
		showWorkspaceChrome,
		showWorkspaceTabs,
		workspaceBreadcrumbLabel,
		showTopLevelWorkspaceTabs,
		workspaceTabPageIds,
		workspaceTabCounts,
		activeWorkspacePageId,
		activeWorkspacePagePath,
		switchWorkspaceTopLevelPage,
		activateWorkspacePage,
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
			keymapProps,
			onSelectLoadMoreIssues: () => {
				if (loadMoreIssues()) setSelectedIssueIndex(issues.length)
			},
			onOpenSelectedRepository: openSelectedRepository,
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
