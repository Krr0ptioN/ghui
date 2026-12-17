import { colors } from "@/libs/theme/index.js"
import { diffFileStats, diffFileStatsText } from "@/modules/pull-requests/diff/diff.js"
import { Dialog, searchModalDims, SearchModalFrame } from "@/ui/dialog/index.js"
import type { ChangedFileSearchResult } from "@/ui/modals/shared.js"
import type { ChangedFilesModalState } from "@/ui/modals/types.js"
import { fitCell, HintRow, MatchedCell, TextLine } from "@/ui/primitives/index.js"

export const ChangedFilesModal = ({
	state,
	results,
	totalCount,
	modalWidth,
	modalHeight,
	offsetLeft,
	offsetTop,
}: {
	state: ChangedFilesModalState
	results: readonly ChangedFileSearchResult[]
	totalCount: number
	modalWidth: number
	modalHeight: number
	offsetLeft: number
	offsetTop: number
}) => {
	const { bodyHeight: maxVisible, rowWidth } = searchModalDims(modalWidth, modalHeight)
	const filtered = results
	const selectedIndex = filtered.length === 0 ? 0 : Math.max(0, Math.min(state.selectedIndex, filtered.length - 1))
	const scrollStart = Math.min(Math.max(0, filtered.length - maxVisible), Math.max(0, selectedIndex - maxVisible + 1))
	const visibleFiles = filtered.slice(scrollStart, scrollStart + maxVisible)
	const countText = `${filtered.length}/${totalCount}`

	return (
		<SearchModalFrame
			left={offsetLeft}
			top={offsetTop}
			width={modalWidth}
			height={modalHeight}
			title="Files"
			query={state.query}
			placeholder="Filter"
			countText={countText}
			footer={
				<HintRow
					items={[
						{ key: "↑↓", label: "move" },
						{ key: "enter", label: "jump" },
						{ key: "esc", label: "close" },
					]}
				/>
			}
		>
			{visibleFiles.length === 0 ? (
				<Dialog.Empty message={state.query.length > 0 ? "No matching files" : "No changed files"} />
			) : (
				visibleFiles.map((entry, index) => {
					const actualIndex = scrollStart + index
					const isSelected = actualIndex === selectedIndex
					const stats = diffFileStatsText(diffFileStats(entry.file)) || "0"
					const statsWidth = Math.min(10, Math.max(3, stats.length))
					const nameWidth = Math.max(1, rowWidth - statsWidth)
					return (
						<TextLine
							key={`${entry.index}:${entry.file.name}`}
							width={rowWidth}
							bg={isSelected ? colors.selectedBg : undefined}
							fg={isSelected ? colors.selectedText : colors.text}
						>
							<MatchedCell text={entry.file.name} width={nameWidth} query={state.query} matchIndexes={entry.matchIndexes} />
							<span fg={colors.muted}>{fitCell(stats, statsWidth, "right")}</span>
						</TextLine>
					)
				})
			)}
		</SearchModalFrame>
	)
}
