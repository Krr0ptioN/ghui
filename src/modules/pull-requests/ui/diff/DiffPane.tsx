import type { DiffRenderable, MouseEvent, ScrollBoxRenderable, SyntaxStyle, TreeSitterClient } from "@opentui/core"
import { useRenderer } from "@opentui/react"
import { memo, useEffect, useMemo, type ReactNode, type Ref } from "react"
import type { DiffCommentSide, PullRequestItem, PullRequestReviewComment } from "@/domain.js"
import { createSyntaxStyle, getSyntaxTreeSitterClient } from "@/libs/syntax/index.js"
import { colors, lineNumberTextColor, type ThemeId } from "@/libs/theme/index.js"
import { DiffFileHeading } from "@/modules/pull-requests/diff/DiffFileHeading.js"
import { DiffReview, diffReviewFileActionsWidth, useDiffReview } from "@/modules/pull-requests/diff/DiffReview.js"
import { CommentBodyLine, commentCountText, commentMetaSegments, CommentSegmentsLine } from "@/modules/items/comments/comments.js"
import {
	diffCommentAnchorLabel,
	diffCommentLineLabel,
	diffMergeConflictText,
	diffStatText,
	stackedDiffFileAtLine,
	stackedDiffFileIndexAtLine,
	type DiffConflictFileSummary,
	type DiffView,
	type DiffWhitespaceMode,
	type DiffWrapMode,
	type PullRequestDiffState,
	type StackedDiffCommentAnchor,
	type StackedDiffFilePatch,
} from "@/modules/pull-requests/diff/diff.js"
import { LoadingPane, StatusCard } from "@/modules/items/detail/DetailsPane.js"
import { DiffStats } from "@/modules/pull-requests/diff/diffStats.js"
import { Divider, fitCell, PaddedRow, TextLine } from "@/ui/primitives.js"
import { shortRepoName } from "@/modules/pull-requests/ui/pullRequests.js"

const DiffPaneHeader = memo(({ pullRequest, paneWidth, loadingIndicator }: { pullRequest: PullRequestItem; paneWidth: number; loadingIndicator: string }) => {
	const stats = diffStatText(pullRequest, loadingIndicator)
	const headerWidth = Math.max(24, paneWidth - 2)
	const leftHeader = `#${pullRequest.number} ${shortRepoName(pullRequest.repository)}`
	const headerGap = Math.max(2, headerWidth - leftHeader.length - stats.length)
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
				<box flexDirection="row" backgroundColor={colors.background}>
					<DiffReview.Progress />
					<box flexGrow={1} />
					<DiffReview.SessionAction />
				</box>
			</PaddedRow>
		</box>
	)
})

const DiffPaneFrame = ({
	pullRequest,
	paneWidth,
	height,
	loadingIndicator,
	mergeConflictSummaries,
	children,
}: {
	pullRequest: PullRequestItem
	paneWidth: number
	height: number
	loadingIndicator: string
	mergeConflictSummaries: readonly DiffConflictFileSummary[]
	children: ReactNode
}) => (
	<box width={paneWidth} height={height} flexDirection="column">
		<DiffPaneHeader pullRequest={pullRequest} paneWidth={paneWidth} loadingIndicator={loadingIndicator} />
		{pullRequest.mergeStatus === "conflicting" || mergeConflictSummaries.length > 0 ? (
			<PaddedRow>
				<TextLine>
					<span fg={colors.error}>{fitCell(diffMergeConflictText(mergeConflictSummaries), Math.max(1, paneWidth - 2))}</span>
				</TextLine>
			</PaddedRow>
		) : null}
		<Divider width={paneWidth} />
		{children}
	</box>
)

const DiffFileHeader = ({
	stackedFile,
	fileCount,
	paneWidth,
	reviewed,
	conflict,
	annotation = "",
	annotationColor = colors.muted,
}: {
	stackedFile: StackedDiffFilePatch
	fileCount: number
	paneWidth: number
	reviewed: boolean
	conflict: boolean
	annotation?: string
	annotationColor?: string
}) => {
	const review = useDiffReview()
	const collapsed = review.collapsedPaths.has(stackedFile.file.name)
	const selected = collapsed && review.currentFileIndex === stackedFile.index
	const variant = reviewed ? "reviewed" : "remaining"
	return (
		<box flexDirection="row" height={1} backgroundColor={colors.background}>
			<box flexGrow={1}>
				<PaddedRow backgroundColor={selected ? colors.selectedBg : colors.background}>
					<DiffFileHeading
						file={stackedFile.file}
						index={stackedFile.index}
						count={fileCount}
						width={Math.max(1, paneWidth - diffReviewFileActionsWidth(variant, collapsed) - 2)}
						variant={conflict ? "conflict" : variant}
						collapsed={collapsed}
						annotation={annotation}
						annotationColor={annotationColor}
					/>
				</PaddedRow>
			</box>
			<DiffReview.FileActions file={stackedFile.file} variant={variant} />
		</box>
	)
}

const DiffFileContent = memo(
	({
		pullRequest,
		files,
		fileCount,
		paneWidth,
		wrapMode,
		mergeConflictPaths,
		reviewedPaths,
		syntaxStyle,
		treeSitterClient,
		lineNumberFg,
		setDiffRef,
	}: {
		pullRequest: PullRequestItem
		files: readonly StackedDiffFilePatch[]
		fileCount: number
		paneWidth: number
		wrapMode: DiffWrapMode
		mergeConflictPaths: ReadonlySet<string>
		reviewedPaths: ReadonlySet<string>
		syntaxStyle: SyntaxStyle
		treeSitterClient: TreeSitterClient
		lineNumberFg: string
		setDiffRef: (index: number, diff: DiffRenderable | null) => void
	}) => {
		const review = useDiffReview()
		return (
			<>
				{files.map((stackedFile) => {
					const isMergeConflictFile = mergeConflictPaths.has(stackedFile.file.name)
					const reviewed = reviewedPaths.has(stackedFile.file.name)
					const collapsed = review.collapsedPaths.has(stackedFile.file.name)
					const fileView = stackedFile.view
					return (
						<box key={`${pullRequest.url}-${stackedFile.index}-${fileView}-${wrapMode}`} flexDirection="column" flexShrink={0}>
							{stackedFile.index > 0 ? <Divider width={paneWidth} /> : null}
							<DiffFileHeader stackedFile={stackedFile} fileCount={fileCount} paneWidth={paneWidth} reviewed={reviewed} conflict={isMergeConflictFile} />
							<Divider width={paneWidth} />
							{collapsed ? null : (
								<diff
									ref={(diff: DiffRenderable | null) => setDiffRef(stackedFile.index, diff)}
									diff={stackedFile.file.patch}
									view={fileView}
									syncScroll
									filetype={stackedFile.file.filetype ?? "text"}
									syntaxStyle={syntaxStyle}
									treeSitterClient={treeSitterClient}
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
		)
	},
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
}

export const PullRequestDiffPane = memo(({ identity, layout, render, comments, refs, theme }: PullRequestDiffPaneProps) => {
	const { pullRequest, loadingIndicator } = identity
	const { paneWidth, height, showScrollbar } = layout
	const { diffState, stackedFiles, scrollTop, view, whitespaceMode, wrapMode, mergeConflictSummaries = [] } = render
	const { selectedAnchor: selectedCommentAnchor, selectedLabel: selectedCommentLabel, thread: selectedCommentThread, selectLine: onSelectCommentLine } = comments
	const { scroll: scrollRef, setDiff: setDiffRef } = refs
	const { id: themeId, generation: themeGeneration } = theme
	const renderer = useRenderer()
	const review = useDiffReview()
	const reviewedPaths = useMemo(() => new Set(review.reviewedFiles.filter((file) => file.viewed).map((file) => file.path)), [review.reviewedFiles])
	const readyFiles = diffState?._tag === "Ready" ? diffState.files : []
	const syntaxStyle = useMemo(() => createSyntaxStyle(renderer.nativeScene), [renderer, themeId, themeGeneration])
	const treeSitterClient = useMemo(() => getSyntaxTreeSitterClient(), [])
	useEffect(() => () => syntaxStyle.destroy(), [syntaxStyle])
	const mergeConflictPaths = useMemo(() => new Set(mergeConflictSummaries.map((summary) => summary.path)), [mergeConflictSummaries])

	if (!pullRequest) {
		return <LoadingPane content={{ title: "No pull request selected", hint: "Press esc to go back" }} width={paneWidth} height={height} />
	}

	const showMergeConflictAlert = pullRequest.mergeStatus === "conflicting" || mergeConflictSummaries.length > 0
	const diffChromeHeight = showMergeConflictAlert ? 4 : 3
	const frame = { pullRequest, paneWidth, height, loadingIndicator, mergeConflictSummaries }

	if (!diffState || diffState._tag === "Loading") {
		return (
			<DiffPaneFrame {...frame}>
				<LoadingPane
					content={{ title: `${loadingIndicator} Loading diff`, hint: "Fetching patch from GitHub" }}
					width={paneWidth}
					height={Math.max(1, height - diffChromeHeight)}
				/>
			</DiffPaneFrame>
		)
	}

	if (diffState._tag === "Error") {
		return (
			<DiffPaneFrame {...frame}>
				<StatusCard content={{ title: "Could not load diff", hint: diffState.error }} width={paneWidth} />
			</DiffPaneFrame>
		)
	}

	if (readyFiles.length === 0 || stackedFiles.length === 0) {
		return (
			<DiffPaneFrame {...frame}>
				<LoadingPane
					content={{
						title: whitespaceMode === "ignore" ? "No non-whitespace diff" : "No diff",
						hint: whitespaceMode === "ignore" ? "Use the command palette to show whitespace changes" : "This PR has no patch contents",
					}}
					width={paneWidth}
					height={Math.max(1, height - diffChromeHeight)}
				/>
			</DiffPaneFrame>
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
	const heading = incomingFile ?? stickyFile
	const stickyCommentLabelFor = (stackedFile: StackedDiffFilePatch) => {
		if (review.collapsedPaths.has(stackedFile.file.name)) return ""
		if (!selectedCommentAnchor) return "no lines"
		if (selectedCommentAnchor.fileIndex !== stackedFile.index) return ""
		return selectedCommentLabel ?? diffCommentAnchorLabel(selectedCommentAnchor)
	}
	const stickyCommentColor = selectedCommentAnchor?.side === "LEFT" ? colors.status.failing : colors.status.passing
	const diffLineNumberFg = lineNumberTextColor(colors.diff.lineNumberBg, colors.text)
	const handleDiffMouseDown = function (this: ScrollBoxRenderable, event: MouseEvent) {
		if (event.button !== 0) return
		const localY = event.y - this.viewport.y
		if (localY < 0 || localY >= this.viewport.height) return
		const localX = event.x - this.viewport.x
		const renderLine = Math.max(0, Math.floor(this.scrollTop + localY))
		const clickedView = stackedDiffFileAtLine(stackedFiles, renderLine)?.view ?? view
		const side = clickedView === "split" ? (localX < Math.floor(paneWidth / 2) ? "LEFT" : "RIGHT") : null
		onSelectCommentLine(renderLine, side)
		event.preventDefault()
		event.stopPropagation()
	}

	return (
		<DiffPaneFrame {...frame}>
			<scrollbox
				ref={scrollRef}
				focusable={false}
				flexGrow={1}
				flexBasis={0}
				scrollY
				scrollX={false}
				verticalScrollbarOptions={{
					visible: showScrollbar,
					trackOptions: { width: 1 },
				}}
				onMouseDown={handleDiffMouseDown}
			>
				<DiffFileContent
					pullRequest={pullRequest}
					files={stackedFiles}
					fileCount={readyFiles.length}
					paneWidth={paneWidth}
					wrapMode={wrapMode}
					mergeConflictPaths={mergeConflictPaths}
					reviewedPaths={reviewedPaths}
					syntaxStyle={syntaxStyle}
					treeSitterClient={treeSitterClient}
					lineNumberFg={diffLineNumberFg}
					setDiffRef={setDiffRef}
				/>
			</scrollbox>
			{heading ? (
				<box
					position="absolute"
					top={diffChromeHeight}
					left={0}
					width={paneWidth}
					height={2}
					zIndex={2_147_483_647}
					flexDirection="column"
					backgroundColor={colors.background}
					shouldFill
				>
					{incomingFile ? <Divider width={paneWidth} /> : null}
					<DiffFileHeader
						stackedFile={heading}
						fileCount={readyFiles.length}
						paneWidth={paneWidth}
						reviewed={reviewedPaths.has(heading.file.name)}
						conflict={mergeConflictPaths.has(heading.file.name)}
						annotation={stickyCommentLabelFor(heading)}
						annotationColor={stickyCommentColor}
					/>
					{incomingFile ? null : <Divider width={paneWidth} />}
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
		</DiffPaneFrame>
	)
})
