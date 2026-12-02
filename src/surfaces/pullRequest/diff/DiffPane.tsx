import type { DiffRenderable, MouseEvent, ScrollBoxRenderable } from "@opentui/core"
import { memo, useMemo, type Ref } from "react"
import type { DiffCommentSide, PullRequestItem, PullRequestReviewComment } from "../../../domain.js"
import { colors, lineNumberTextColor, reviewedFileColor, type ThemeId } from "../../../ui/colors.js"
import { CommentBodyLine, commentCountText, commentMetaSegments, CommentSegmentsLine } from "../../../ui/comments.js"
import {
	createDiffSyntaxStyle,
	diffCommentAnchorLabel,
	diffCommentLineLabel,
	diffFileStats,
	diffFileStatsText,
	diffMergeConflictText,
	diffStatText,
	stackedDiffFileIndexAtLine,
	type DiffConflictFileSummary,
	type DiffFilePatch,
	type DiffFileStats,
	type DiffView,
	type DiffWhitespaceMode,
	type DiffWrapMode,
	type PullRequestDiffState,
	type StackedDiffCommentAnchor,
	type StackedDiffFilePatch,
} from "../../../ui/diff.js"
import { LoadingPane, StatusCard } from "../../../ui/DetailsPane.js"
import { DiffStats } from "../../../ui/diffStats.js"
import { Divider, fitCell, PaddedRow, TextLine } from "../../../ui/primitives.js"
import { shortRepoName } from "../../../ui/pullRequests.js"
import type { ReviewedFileState } from "../../../reviewTracking.js"

export interface DiffReviewActions {
	readonly reviewedFiles: readonly ReviewedFileState[]
	readonly collapsedPaths: ReadonlySet<string>
	readonly activeSession: boolean
	readonly onToggleViewed: (file: DiffFilePatch) => void
	readonly onToggleCollapsed: (path: string) => void
	readonly onStartReview: () => void
	readonly onEndReview: () => void
}

const ClickControl = ({ label, color, onClick }: { label: string; color: string; onClick: () => void }) => (
	<box
		onMouseDown={(event) => {
			event.stopPropagation()
			onClick()
		}}
	>
		<text>
			<span fg={color}>{label}</span>
		</text>
	</box>
)

const DiffPaneHeader = memo(
	({ pullRequest, paneWidth, loadingIndicator, review }: { pullRequest: PullRequestItem; paneWidth: number; loadingIndicator: string; review: DiffReviewActions }) => {
		const stats = diffStatText(pullRequest, loadingIndicator)
		const headerWidth = Math.max(24, paneWidth - 2)
		const leftHeader = `#${pullRequest.number} ${shortRepoName(pullRequest.repository)}`
		const headerGap = Math.max(2, headerWidth - leftHeader.length - stats.length)
		const reviewedCount = review.reviewedFiles.filter((file) => file.viewed).length
		const remainingCount = Math.max(0, review.reviewedFiles.length - reviewedCount)
		return (
			<box flexDirection="column">
				<PaddedRow>
					<TextLine>
						<span fg={colors.count}>#{pullRequest.number}</span>
						<span fg={colors.muted}> {shortRepoName(pullRequest.repository)}</span>
						<span fg={colors.muted}>{" ".repeat(headerGap)}</span>
						<DiffStats pullRequest={pullRequest} loadingIndicator={loadingIndicator} />
					</TextLine>
				</PaddedRow>
				<PaddedRow>
					<box flexDirection="row">
						<TextLine>
							<span fg={reviewedFileColor}>
								✓ {reviewedCount} reviewed · {remainingCount} remaining
							</span>
						</TextLine>
						<ClickControl
							label={review.activeSession ? "End review" : "Start review"}
							color={colors.primary}
							onClick={review.activeSession ? review.onEndReview : review.onStartReview}
						/>
					</box>
				</PaddedRow>
			</box>
		)
	},
)

const FileStats = ({ stats }: { stats: DiffFileStats }) => {
	return (
		<>
			{stats.additions > 0 ? <span fg={colors.status.passing}>{`+${stats.additions}`}</span> : null}
			{stats.additions > 0 && stats.deletions > 0 ? <span fg={colors.muted}> </span> : null}
			{stats.deletions > 0 ? <span fg={colors.status.failing}>{`-${stats.deletions}`}</span> : null}
		</>
	)
}

const FileHeader = ({
	file,
	index,
	count,
	width,
	suffix = "",
	suffixColor = colors.muted,
}: {
	file: StackedDiffFilePatch["file"]
	index: number
	count: number
	width: number
	suffix?: string
	suffixColor?: string
}) => {
	const counter = `${index + 1}/${count}`
	const stats = diffFileStats(file)
	const statsText = diffFileStatsText(stats)
	const nameWidth = Math.max(1, width - counter.length - statsText.length - suffix.length - 5)
	return (
		<TextLine>
			<span fg={colors.muted}>{counter} </span>
			<span fg={colors.text}>{fitCell(file.name, nameWidth)}</span>
			{statsText ? <span fg={colors.muted}> </span> : null}
			<FileStats stats={stats} />
			{suffix ? <span fg={suffixColor}>{suffix}</span> : null}
		</TextLine>
	)
}

const DiffFileContent = memo(
	({
		pullRequest,
		files,
		fileCount,
		paneWidth,
		view,
		wrapMode,
		mergeConflictPaths,
		review,
		syntaxStyle,
		lineNumberFg,
		setDiffRef,
	}: {
		pullRequest: PullRequestItem
		files: readonly StackedDiffFilePatch[]
		fileCount: number
		paneWidth: number
		view: DiffView
		wrapMode: DiffWrapMode
		mergeConflictPaths: ReadonlySet<string>
		review: DiffReviewActions
		syntaxStyle: ReturnType<typeof createDiffSyntaxStyle>
		lineNumberFg: string
		setDiffRef: (index: number, diff: DiffRenderable | null) => void
	}) => (
		<>
			{files.map((stackedFile) => {
				const isMergeConflictFile = mergeConflictPaths.has(stackedFile.file.name)
				const reviewed = review.reviewedFiles.some((file) => file.path === stackedFile.file.name && file.viewed)
				const collapsed = reviewed && review.collapsedPaths.has(stackedFile.file.name)
				return (
					<box key={`${pullRequest.url}-${stackedFile.index}-${view}-${wrapMode}`} flexDirection="column" flexShrink={0}>
						{stackedFile.index > 0 ? <Divider width={paneWidth} /> : null}
						<box flexDirection="row" height={1}>
							<box flexGrow={1}>
								<PaddedRow>
									<FileHeader
										file={stackedFile.file}
										index={stackedFile.index}
										count={fileCount}
										width={paneWidth}
										suffix={isMergeConflictFile ? "  ! conflict" : reviewed ? "  ✓ reviewed" : "  ○ remaining"}
										suffixColor={isMergeConflictFile ? colors.error : reviewedFileColor}
									/>
								</PaddedRow>
							</box>
							{reviewed ? (
								<ClickControl label={collapsed ? "expand" : "collapse"} color={reviewedFileColor} onClick={() => review.onToggleCollapsed(stackedFile.file.name)} />
							) : null}
							<ClickControl label={reviewed ? "unmark" : "mark"} color={reviewedFileColor} onClick={() => review.onToggleViewed(stackedFile.file)} />
						</box>
						<Divider width={paneWidth} />
						{collapsed ? null : (
							<diff
								ref={(diff: DiffRenderable | null) => setDiffRef(stackedFile.index, diff)}
								diff={stackedFile.file.patch}
								view={view}
								syncScroll
								filetype={stackedFile.file.filetype ?? "text"}
								syntaxStyle={syntaxStyle}
								fg={colors.text}
								showLineNumbers
								wrapMode={wrapMode}
								addedBg={colors.diff.addedBg}
								removedBg={colors.diff.removedBg}
								contextBg={colors.diff.contextBg}
								addedSignColor={colors.status.passing}
								removedSignColor={colors.status.failing}
								lineNumberFg={lineNumberFg}
								lineNumberBg={colors.diff.lineNumberBg}
								addedLineNumberBg={colors.diff.addedLineNumberBg}
								removedLineNumberBg={colors.diff.removedLineNumberBg}
								selectionBg={colors.selectedBg}
								selectionFg={colors.selectedText}
								height={stackedFile.diffHeight}
								style={{ flexShrink: 0 }}
							/>
						)}
					</box>
				)
			})}
		</>
	),
)

export interface PullRequestDiffPaneProps {
	identity: { pullRequest: PullRequestItem | null; loadingIndicator: string }
	layout: { paneWidth: number; height: number; showScrollbar: boolean }
	render: {
		diffState: PullRequestDiffState | undefined
		stackedFiles: readonly StackedDiffFilePatch[]
		scrollTop: number
		view: DiffView
		whitespaceMode: DiffWhitespaceMode
		wrapMode: DiffWrapMode
		mergeConflictSummaries?: readonly DiffConflictFileSummary[]
	}
	comments: {
		selectedAnchor: StackedDiffCommentAnchor | null
		selectedLabel: string | null
		thread: readonly PullRequestReviewComment[]
		selectLine: (renderLine: number, side: DiffCommentSide | null) => void
	}
	refs: { scroll: Ref<ScrollBoxRenderable>; setDiff: (index: number, diff: DiffRenderable | null) => void }
	theme: { id: ThemeId; generation: number }
	review: DiffReviewActions
}

export const PullRequestDiffPane = memo(({ identity, layout, render, comments, refs, theme, review }: PullRequestDiffPaneProps) => {
	const { pullRequest, loadingIndicator } = identity
	const { paneWidth, height, showScrollbar } = layout
	const { diffState, stackedFiles, scrollTop, view, whitespaceMode, wrapMode, mergeConflictSummaries = [] } = render
	const { selectedAnchor: selectedCommentAnchor, selectedLabel: selectedCommentLabel, thread: selectedCommentThread, selectLine: onSelectCommentLine } = comments
	const { scroll: scrollRef, setDiff: setDiffRef } = refs
	const { id: themeId, generation: themeGeneration } = theme
	const readyFiles = diffState?._tag === "Ready" ? diffState.files : []
	const syntaxStyle = useMemo(() => createDiffSyntaxStyle(), [themeId, themeGeneration])
	const mergeConflictPaths = useMemo(() => new Set(mergeConflictSummaries.map((summary) => summary.path)), [mergeConflictSummaries])

	if (!pullRequest) {
		return <LoadingPane content={{ title: "No pull request selected", hint: "Press esc to go back" }} width={paneWidth} height={height} />
	}

	const showMergeConflictAlert = pullRequest.mergeStatus === "conflicting" || mergeConflictSummaries.length > 0
	const diffChromeHeight = showMergeConflictAlert ? 4 : 3
	const mergeConflictAlert = showMergeConflictAlert ? (
		<PaddedRow>
			<TextLine>
				<span fg={colors.error}>{fitCell(diffMergeConflictText(mergeConflictSummaries), Math.max(1, paneWidth - 2))}</span>
			</TextLine>
		</PaddedRow>
	) : null

	if (!diffState || diffState._tag === "Loading") {
		return (
			<box width={paneWidth} height={height} flexDirection="column">
				<DiffPaneHeader pullRequest={pullRequest} paneWidth={paneWidth} loadingIndicator={loadingIndicator} review={review} />
				{mergeConflictAlert}
				<Divider width={paneWidth} />
				<LoadingPane
					content={{ title: `${loadingIndicator} Loading diff`, hint: "Fetching patch from GitHub" }}
					width={paneWidth}
					height={Math.max(1, height - diffChromeHeight)}
				/>
			</box>
		)
	}

	if (diffState._tag === "Error") {
		return (
			<box width={paneWidth} height={height} flexDirection="column">
				<DiffPaneHeader pullRequest={pullRequest} paneWidth={paneWidth} loadingIndicator={loadingIndicator} review={review} />
				{mergeConflictAlert}
				<Divider width={paneWidth} />
				<StatusCard content={{ title: "Could not load diff", hint: diffState.error }} width={paneWidth} />
			</box>
		)
	}

	if (readyFiles.length === 0 || stackedFiles.length === 0) {
		return (
			<box width={paneWidth} height={height} flexDirection="column">
				<DiffPaneHeader pullRequest={pullRequest} paneWidth={paneWidth} loadingIndicator={loadingIndicator} review={review} />
				{mergeConflictAlert}
				<Divider width={paneWidth} />
				<LoadingPane
					content={{
						title: whitespaceMode === "ignore" ? "No non-whitespace diff" : "No diff",
						hint: whitespaceMode === "ignore" ? "Use the command palette to show whitespace changes" : "This PR has no patch contents",
					}}
					width={paneWidth}
					height={Math.max(1, height - diffChromeHeight)}
				/>
			</box>
		)
	}

	const hasSelectedCommentAnchor = selectedCommentAnchor !== null
	const commentPeek = hasSelectedCommentAnchor && selectedCommentThread.length > 0 ? selectedCommentThread[selectedCommentThread.length - 1]! : null
	const commentPeekMeta =
		commentPeek && selectedCommentAnchor
			? commentMetaSegments({
					item: commentPeek,
					markerLabel: diffCommentLineLabel(selectedCommentAnchor),
					groups: [
						[{ text: commentCountText(selectedCommentThread.length), fg: colors.muted }],
						[
							{ text: "enter", fg: colors.text },
							{ text: " thread", fg: colors.muted },
						],
					],
				})
			: []
	const stickyScrollTop = Math.max(0, Math.floor(scrollTop))
	const stickyArrayIndex = stackedDiffFileIndexAtLine(stackedFiles, stickyScrollTop)
	const stickyFile = stickyArrayIndex >= 0 ? stackedFiles[stickyArrayIndex] : stackedFiles[0]
	const incomingStickyFile = stickyArrayIndex >= 0 ? stackedFiles[stickyArrayIndex + 1] : undefined
	const incomingHeaderDistance = incomingStickyFile ? incomingStickyFile.headerLine - stickyScrollTop : Number.POSITIVE_INFINITY
	const incomingFile = incomingHeaderDistance === 1 ? incomingStickyFile : undefined
	const stickyCommentLabelFor = (stackedFile: StackedDiffFilePatch | undefined) => {
		if (!selectedCommentAnchor) return "  no lines"
		if (selectedCommentAnchor.fileIndex !== stackedFile?.index) return ""
		return `  ${selectedCommentLabel ?? diffCommentAnchorLabel(selectedCommentAnchor)}`
	}
	const stickyCommentColor = selectedCommentAnchor?.side === "LEFT" ? colors.status.failing : colors.status.passing
	const diffLineNumberFg = lineNumberTextColor(colors.diff.lineNumberBg, colors.text)
	const handleDiffMouseDown = function (this: ScrollBoxRenderable, event: MouseEvent) {
		if (event.button !== 0) return
		const localY = event.y - this.viewport.y
		if (localY < 0 || localY >= this.viewport.height) return
		const localX = event.x - this.viewport.x
		const side = view === "split" ? (localX < Math.floor(paneWidth / 2) ? "LEFT" : "RIGHT") : null
		onSelectCommentLine(Math.max(0, Math.floor(this.scrollTop + localY)), side)
		event.preventDefault()
		event.stopPropagation()
	}

	return (
		<box width={paneWidth} height={height} flexDirection="column">
			<DiffPaneHeader pullRequest={pullRequest} paneWidth={paneWidth} loadingIndicator={loadingIndicator} review={review} />
			{mergeConflictAlert}
			<Divider width={paneWidth} />
			<scrollbox
				ref={scrollRef}
				focusable={false}
				flexGrow={1}
				scrollY
				scrollX={false}
				{...(showScrollbar ? {} : { verticalScrollbarOptions: { visible: false } })}
				onMouseDown={handleDiffMouseDown}
			>
				<DiffFileContent
					pullRequest={pullRequest}
					files={stackedFiles}
					fileCount={readyFiles.length}
					paneWidth={paneWidth}
					view={view}
					wrapMode={wrapMode}
					mergeConflictPaths={mergeConflictPaths}
					review={review}
					syntaxStyle={syntaxStyle}
					lineNumberFg={diffLineNumberFg}
					setDiffRef={setDiffRef}
				/>
			</scrollbox>
			{stickyFile ? (
				<box position="absolute" top={diffChromeHeight} left={0} width={paneWidth} height={2} zIndex={10} flexDirection="column" backgroundColor={colors.background}>
					{incomingFile ? (
						<>
							<Divider width={paneWidth} />
							<PaddedRow backgroundColor={colors.background}>
								<FileHeader
									file={incomingFile.file}
									index={incomingFile.index}
									count={readyFiles.length}
									width={paneWidth}
									suffix={stickyCommentLabelFor(incomingFile)}
									suffixColor={stickyCommentColor}
								/>
							</PaddedRow>
						</>
					) : (
						<>
							<PaddedRow backgroundColor={colors.background}>
								<FileHeader
									file={stickyFile.file}
									index={stickyFile.index}
									count={readyFiles.length}
									width={paneWidth}
									suffix={stickyCommentLabelFor(stickyFile)}
									suffixColor={stickyCommentColor}
								/>
							</PaddedRow>
							<Divider width={paneWidth} />
						</>
					)}
				</box>
			) : null}
			{commentPeek ? (
				<>
					<Divider width={paneWidth} />
					<PaddedRow>
						<CommentSegmentsLine segments={commentPeekMeta} />
					</PaddedRow>
					<PaddedRow>
						<CommentBodyLine body={commentPeek.body} width={Math.max(1, paneWidth - 2)} />
					</PaddedRow>
				</>
			) : null}
		</box>
	)
})
