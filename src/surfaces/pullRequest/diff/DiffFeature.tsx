import { useEffect, useMemo, useRef } from "react"
import { useAtom, useAtomSet, useAtomValue } from "@effect/atom-react"
import type { DiffFeatureState } from "./store.js"
import { DiffFeatureProvider, useDiffFeatureStore } from "./store.js"
import { analyzeDiffConflicts, stackedDiffFileIndexAtLine } from "../../../ui/diff.js"
import { DiffFilePanel, diffFilePanelDividerRows } from "../../../ui/diff/DiffFilePanel.js"
import { PullRequestDiffPane, type DiffReviewActions, type PullRequestDiffPaneProps } from "./DiffPane.js"
import { SeparatorColumn } from "../../../ui/primitives.js"
import { usePullRequestSurfaceStore } from "../store.js"
import { useWorkspaceLayout } from "../../../workspace/WorkspaceLayoutContext.js"
import { expandedReviewedFilePathsAtom } from "../../../ui/diff/atoms.js"
import {
	loadReviewSessionsAtom,
	pullRequestReviewKey,
	removeReviewSessionAtom,
	reviewSessionsAtom,
	reviewedFilesForPullRequestAtom,
	startReviewSessionAtom,
	syncPendingReviewedFilesAtom,
	syncPullRequestReviewDataAtom,
	toggleReviewedFileAtom,
	updateReviewSessionAtom,
} from "../../../reviews/atoms.js"
import { nextUnreviewedFileIndex } from "../../../reviewTracking.js"

const useDiffReviewActions = (): DiffReviewActions => {
	const pullRequest = usePullRequestSurfaceStore((state) => state.pullRequest.selection.selectedPullRequest)
	const diffState = useDiffFeatureStore((state) => state.displayedDiffState)
	const filePanel = useDiffFeatureStore((state) => state.filePanel)
	const scrollTop = useDiffFeatureStore((state) => state.diffScrollTop)
	const scrollRef = useDiffFeatureStore((state) => state.diffScrollRef)
	const reviewKey = pullRequest ? pullRequestReviewKey(pullRequest.repository, pullRequest.number) : ""
	const reviewedFiles = useAtomValue(reviewedFilesForPullRequestAtom(reviewKey))
	const sessions = useAtomValue(reviewSessionsAtom)
	const [expandedPaths, setExpandedPaths] = useAtom(expandedReviewedFilePathsAtom)
	const sync = useAtomSet(syncPullRequestReviewDataAtom, { mode: "promise" })
	const toggleViewed = useAtomSet(toggleReviewedFileAtom, { mode: "promise" })
	const syncPending = useAtomSet(syncPendingReviewedFilesAtom, { mode: "promise" })
	const start = useAtomSet(startReviewSessionAtom, { mode: "promise" })
	const remove = useAtomSet(removeReviewSessionAtom, { mode: "promise" })
	const loadSessions = useAtomSet(loadReviewSessionsAtom, { mode: "promise" })
	const updateSession = useAtomSet(updateReviewSessionAtom, { mode: "promise" })
	const restoredSessionId = useRef<string | null>(null)
	const selectFileRef = useRef(filePanel.onSelectFile)
	selectFileRef.current = filePanel.onSelectFile
	const activeSession = sessions.find((session) => session.id === reviewKey) ?? null
	const expanded = expandedPaths[reviewKey] ?? []
	const collapsedPaths = useMemo(() => new Set(reviewedFiles.filter((file) => file.viewed && !expanded.includes(file.path)).map((file) => file.path)), [reviewedFiles, expanded])

	useEffect(() => {
		void loadSessions().catch(() => undefined)
	}, [loadSessions])
	useEffect(() => {
		if (!pullRequest || diffState?._tag !== "Ready") return
		void sync({ repository: pullRequest.repository, number: pullRequest.number, headRefOid: pullRequest.headRefOid, files: diffState.files }).catch(() => undefined)
	}, [pullRequest?.repository, pullRequest?.number, pullRequest?.headRefOid, diffState, sync])
	useEffect(() => {
		if (!activeSession || diffState?._tag !== "Ready" || restoredSessionId.current === activeSession.id) return
		restoredSessionId.current = activeSession.id
		const index = filePanel.files.findIndex((file) => file.name === activeSession.lastFilePath)
		if (index >= 0) filePanel.onSelectFile(index)
		const timeout = globalThis.setTimeout(() => scrollRef.current?.scrollTo({ x: 0, y: activeSession.scrollTop }), 0)
		return () => globalThis.clearTimeout(timeout)
	}, [activeSession?.id, diffState, filePanel.files, filePanel.onSelectFile, activeSession?.lastFilePath, activeSession?.scrollTop, scrollRef])
	useEffect(() => {
		if (!activeSession) return
		const timeout = globalThis.setTimeout(() => {
			void updateSession({ id: activeSession.id, lastFilePath: filePanel.files[filePanel.currentFileIndex]?.name ?? null, scrollTop }).catch(() => undefined)
		}, 750)
		return () => globalThis.clearTimeout(timeout)
	}, [activeSession?.id, filePanel.files, filePanel.currentFileIndex, scrollTop, updateSession])

	return {
		reviewedFiles,
		collapsedPaths,
		activeSession: activeSession !== null,
		onToggleViewed: (file) => {
			if (!pullRequest) return
			const wasViewed = reviewedFiles.some((entry) => entry.path === file.name && entry.viewed)
			void toggleViewed({ repository: pullRequest.repository, number: pullRequest.number, path: file.name, patch: file.patch })
				.then(() => {
					setExpandedPaths((current) => ({ ...current, [reviewKey]: (current[reviewKey] ?? []).filter((path) => path !== file.name) }))
					void syncPending({ repository: pullRequest.repository, number: pullRequest.number }).catch(() => undefined)
					if (!wasViewed) {
						const statuses = filePanel.files.map((candidate) => reviewedFiles.some((entry) => entry.path === candidate.name && entry.viewed) || candidate.name === file.name)
						const next = nextUnreviewedFileIndex(statuses, filePanel.currentFileIndex)
						if (next !== null) globalThis.setTimeout(() => selectFileRef.current(next), 0)
					}
				})
				.catch(() => undefined)
		},
		onToggleCollapsed: (path) =>
			setExpandedPaths((current) => {
				const currentPaths = current[reviewKey] ?? []
				return { ...current, [reviewKey]: currentPaths.includes(path) ? currentPaths.filter((entry) => entry !== path) : [...currentPaths, path] }
			}),
		onStartReview: () => {
			if (!pullRequest || activeSession) return
			const currentFile = filePanel.files[filePanel.currentFileIndex]
			void start({
				repository: pullRequest.repository,
				number: pullRequest.number,
				title: pullRequest.title,
				url: pullRequest.url,
				headRefOid: pullRequest.headRefOid,
				lastFilePath: currentFile?.name ?? null,
			}).catch(() => undefined)
		},
		onEndReview: () => {
			if (!activeSession) return
			void remove({ id: activeSession.id }).catch(() => undefined)
		},
	}
}

export const useDiffConflictSummaries = () => {
	const diffState = useDiffFeatureStore((state) => state.displayedDiffState)
	return useMemo(() => (diffState?._tag === "Ready" ? analyzeDiffConflicts(diffState.files) : []), [diffState])
}

const DiffPaneSlot = ({ review }: { review: DiffReviewActions }) => {
	const pullRequest = usePullRequestSurfaceStore((state) => state.pullRequest.selection.selectedPullRequest)
	const panelVisible = useDiffFeatureStore((state) => state.filePanel.visible)
	const panelWidth = useDiffFeatureStore((state) => state.filePanel.diffPaneWidth)
	const layout = useWorkspaceLayout((state) => state.layout)
	const showScrollbars = useWorkspaceLayout((state) => state.showScrollbars)
	const contentWidth = layout.contentWidth
	const state = useDiffFeatureStore((snapshot) => snapshot.displayedDiffState)
	const stackedFiles = useDiffFeatureStore((snapshot) => snapshot.stackedDiffFiles)
	const scrollTop = useDiffFeatureStore((snapshot) => snapshot.diffScrollTop)
	const view = useDiffFeatureStore((snapshot) => snapshot.effectiveDiffRenderView)
	const whitespaceMode = useDiffFeatureStore((snapshot) => snapshot.diffWhitespaceMode)
	const wrapMode = useDiffFeatureStore((snapshot) => snapshot.diffWrapMode)
	const selectedAnchor = useDiffFeatureStore((snapshot) => snapshot.selectedDiffCommentAnchor)
	const selectedLabel = useDiffFeatureStore((snapshot) => snapshot.selectedDiffCommentLabel)
	const thread = useDiffFeatureStore((snapshot) => snapshot.selectedDiffCommentThread)
	const selectLine = useDiffFeatureStore((snapshot) => snapshot.selectDiffCommentLine)
	const scroll = useDiffFeatureStore((snapshot) => snapshot.diffScrollRef)
	const setDiff = useDiffFeatureStore((snapshot) => snapshot.setDiffRenderableRef)
	const loadingIndicator = useDiffFeatureStore((snapshot) => snapshot.loadingIndicator)
	const themeId = useDiffFeatureStore((snapshot) => snapshot.themeId)
	const themeGeneration = useDiffFeatureStore((snapshot) => snapshot.themeGeneration)
	const showScrollbar = showScrollbars
	const height = layout.wideBodyHeight
	const summaries = useDiffConflictSummaries()
	const pane: PullRequestDiffPaneProps = {
		identity: { pullRequest, loadingIndicator },
		layout: { paneWidth: panelVisible ? panelWidth : contentWidth, height, showScrollbar },
		render: { diffState: state, stackedFiles, scrollTop, view, whitespaceMode, wrapMode, mergeConflictSummaries: summaries },
		comments: { selectedAnchor, selectedLabel, thread, selectLine },
		refs: { scroll, setDiff },
		theme: { id: themeId, generation: themeGeneration },
		review,
	}
	return <PullRequestDiffPane {...pane} />
}

const DiffFileRail = ({ review }: { review: DiffReviewActions }) => {
	const panel = useDiffFeatureStore((state) => state.filePanel)
	const files = useDiffFeatureStore((state) => state.stackedDiffFiles)
	const scrollTop = useDiffFeatureStore((state) => state.diffScrollTop)
	const layout = useWorkspaceLayout((state) => state.layout)
	const height = layout.wideBodyHeight
	const pullRequest = usePullRequestSurfaceStore((state) => state.pullRequest.selection.selectedPullRequest)
	const summaries = useDiffConflictSummaries()
	const railJunctions = useMemo(() => {
		const chromeOffset = 3 + (pullRequest?.mergeStatus === "conflicting" || summaries.length > 0 ? 1 : 0)
		const scrollLine = Math.floor(scrollTop)
		const fileRows: number[] = []
		for (const file of files) {
			if (file.index > 0) {
				const row = chromeOffset + file.headerLine - 1 - scrollLine
				if (row >= chromeOffset && row < height) fileRows.push(row)
			}
			const rowBelow = chromeOffset + file.headerLine + 1 - scrollLine
			if (rowBelow >= chromeOffset && rowBelow < height) fileRows.push(rowBelow)
		}
		if (files.length > 0) {
			const index = stackedDiffFileIndexAtLine(files, scrollLine)
			const incoming = files[(index >= 0 ? index : 0) + 1]
			const stickyRow = chromeOffset + (incoming && incoming.headerLine - scrollLine === 1 ? 0 : 1)
			if (stickyRow >= chromeOffset && stickyRow < height) fileRows.push(stickyRow)
		}
		const panelRows = diffFilePanelDividerRows(panel.pickerActive)
		const rightRows = new Set([1 + (pullRequest?.mergeStatus === "conflicting" || summaries.length > 0 ? 1 : 0), ...fileRows])
		return [...new Set([...panelRows, ...rightRows])].map((row) => {
			const left = panelRows.includes(row)
			const right = rightRows.has(row)
			return { row, char: left && right ? "┼" : left ? "┤" : "├" }
		})
	}, [panel.pickerActive, files, scrollTop, height, pullRequest?.mergeStatus, summaries])
	return (
		<>
			<DiffFilePanel
				files={panel.files}
				currentFileIndex={panel.currentFileIndex}
				width={panel.width}
				height={height}
				pickerActive={panel.pickerActive}
				pickerQuery={panel.pickerQuery}
				pickerSelectedIndex={panel.pickerSelectedIndex}
				pickerResults={panel.pickerResults}
				mergeConflictSummaries={summaries}
				reviewedPaths={review.reviewedFiles.filter((file) => file.viewed).map((file) => file.path)}
				reviewedCount={review.reviewedFiles.filter((file) => file.viewed).length}
				onSelectFile={panel.onSelectFile}
			/>
			<SeparatorColumn height={height} junctions={railJunctions} />
			<DiffPaneSlot review={review} />
		</>
	)
}

export const DiffFeature = () => {
	const review = useDiffReviewActions()
	const isFullView = useDiffFeatureStore((state) => state.diffFullView)
	const commentsActive = usePullRequestSurfaceStore((state) => state.comments.commentsViewActive && state.comments.commentSubject !== null)
	const runsFullView = usePullRequestSurfaceStore((state) => state.runs.fullScreenActive)
	const visible = useDiffFeatureStore((state) => state.filePanel.visible)
	const layout = useWorkspaceLayout((state) => state.layout)
	const height = layout.wideBodyHeight
	const contentWidth = layout.contentWidth
	if (commentsActive || runsFullView || !isFullView) return null
	return visible ? (
		<box flexDirection="row" height={height} width={contentWidth}>
			<DiffFileRail review={review} />
		</box>
	) : (
		<DiffPaneSlot review={review} />
	)
}

export const DiffFeatureCompound = Object.assign(DiffFeature, { Provider: DiffFeatureProvider })
export type { DiffFeatureState }
