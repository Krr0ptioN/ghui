import { useMemo } from "react"
import type { DiffFeatureState } from "@/modules/pull-requests/ui/diff/store.js"
import { DiffFeatureProvider, useDiffFeatureStore } from "@/modules/pull-requests/ui/diff/store.js"
import { analyzeDiffConflicts, stackedDiffFileIndexAtLine } from "@/modules/pull-requests/diff/diff.js"
import { DiffFilePanel, diffFilePanelDividerRows } from "@/modules/pull-requests/diff/DiffFilePanel.js"
import { PullRequestDiffPane, type PullRequestDiffPaneProps } from "@/modules/pull-requests/ui/diff/DiffPane.js"
import { DiffReview, useDiffReview } from "@/modules/pull-requests/diff/DiffReview.js"
import { SeparatorColumn } from "@/ui/primitives.js"
import { usePullRequestSurfaceStore } from "@/modules/pull-requests/state/store.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import { useDiffReviewController } from "@/modules/pull-requests/ui/diff/useDiffReviewController.js"
import { SPINNER_FRAMES } from "@/ui/spinner.js"
import { useSpinnerFrame } from "@/ui/useSpinnerFrame.js"
import { useAtomValue } from "@effect/atom-react"
import { useItemStateStore } from "@/modules/items/ItemState.js"
import { pullRequestChangesActiveAtom, pullRequestChecksActiveAtom } from "@/modules/pull-requests/state/pageState.js"

export const useDiffConflictSummaries = () => {
	const diffState = useDiffFeatureStore((state) => state.displayedDiffState)
	return useMemo(() => (diffState?._tag === "Ready" ? analyzeDiffConflicts(diffState.files) : []), [diffState])
}

const DiffPaneSlot = () => {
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
	const themeId = useDiffFeatureStore((snapshot) => snapshot.themeId)
	const themeGeneration = useDiffFeatureStore((snapshot) => snapshot.themeGeneration)
	const showScrollbar = showScrollbars
	const height = layout.wideBodyHeight
	const summaries = useDiffConflictSummaries()
	const loadingFrame = useSpinnerFrame({ active: state?._tag === "Loading", reset: state?._tag !== "Loading" })
	const loadingIndicator = SPINNER_FRAMES[loadingFrame % SPINNER_FRAMES.length]!
	const pane: PullRequestDiffPaneProps = {
		identity: { pullRequest, loadingIndicator },
		layout: { paneWidth: panelVisible ? panelWidth : contentWidth, height, showScrollbar },
		render: { diffState: state, stackedFiles, scrollTop, view, whitespaceMode, wrapMode, mergeConflictSummaries: summaries },
		comments: { selectedAnchor, selectedLabel, thread, selectLine },
		refs: { scroll, setDiff },
		theme: { id: themeId, generation: themeGeneration },
	}
	return <PullRequestDiffPane {...pane} />
}

const DiffFileRail = () => {
	const review = useDiffReview()
	const reviewedPaths = useMemo(() => review.reviewedFiles.filter((file) => file.viewed).map((file) => file.path), [review.reviewedFiles])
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
				collapsedPaths={review.collapsedPaths}
				reviewedPaths={reviewedPaths}
				reviewedCount={reviewedPaths.length}
				onSelectFile={panel.onSelectFile}
			/>
			<SeparatorColumn height={height} junctions={railJunctions} />
			<DiffPaneSlot />
		</>
	)
}

const DiffFeatureContent = () => {
	const isFullView = useAtomValue(pullRequestChangesActiveAtom)
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const commentSubject = usePullRequestSurfaceStore((state) => state.comments.commentSubject)
	const commentsActive = commentsViewActive && commentSubject !== null
	const runsFullView = useAtomValue(pullRequestChecksActiveAtom)
	const visible = useDiffFeatureStore((state) => state.filePanel.visible)
	const layout = useWorkspaceLayout((state) => state.layout)
	const height = layout.wideBodyHeight
	const contentWidth = layout.contentWidth
	if (commentsActive || runsFullView || !isFullView) return null
	return visible ? (
		<box flexDirection="row" height={height} width={contentWidth}>
			<DiffFileRail />
		</box>
	) : (
		<DiffPaneSlot />
	)
}

export const DiffFeature = () => {
	const isFullView = useAtomValue(pullRequestChangesActiveAtom)
	const commentsViewActive = useItemStateStore((state) => state.commentsViewActive)
	const commentSubject = usePullRequestSurfaceStore((state) => state.comments.commentSubject)
	const commentsActive = commentsViewActive && commentSubject !== null
	const runsFullView = useAtomValue(pullRequestChecksActiveAtom)
	const reviewEnabled = isFullView && !commentsActive && !runsFullView

	return (
		<DiffReview.Provider value={useDiffReviewController(reviewEnabled)}>
			<DiffFeatureContent />
		</DiffReview.Provider>
	)
}

export const DiffFeatureCompound = Object.assign(DiffFeature, { Provider: DiffFeatureProvider })
export type { DiffFeatureState }
