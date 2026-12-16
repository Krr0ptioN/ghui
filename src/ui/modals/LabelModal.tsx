import type { PullRequestLabel } from "@/domain.js"
import { colors } from "@/libs/theme/index.js"
import { Dialog, searchModalDims, SearchModalFrame } from "@/ui/dialog/index.js"
import { filterLabels } from "@/ui/modals/shared.js"
import type { LabelModalState } from "@/ui/modals/types.js"
import { fitCell, TextLine } from "@/ui/primitives/index.js"
import { labelColor } from "@/modules/pull-requests/ui/pullRequests.js"

export const LabelModal = ({
	state,
	currentLabels,
	modalWidth,
	modalHeight,
	offsetLeft,
	offsetTop,
}: {
	state: LabelModalState
	currentLabels: readonly PullRequestLabel[]
	modalWidth: number
	modalHeight: number
	offsetLeft: number
	offsetTop: number
	loadingIndicator?: string
}) => {
	const { bodyHeight: maxVisible, rowWidth } = searchModalDims(modalWidth, modalHeight)
	const currentNames = new Set(currentLabels.map((l) => l.name.toLowerCase()))
	const filtered = filterLabels(state.availableLabels, state.query)
	const selectedIndex = filtered.length === 0 ? 0 : Math.max(0, Math.min(state.selectedIndex, filtered.length - 1))
	const scrollStart = Math.min(Math.max(0, filtered.length - maxVisible), Math.max(0, selectedIndex - maxVisible + 1))
	const visibleLabels = filtered.slice(scrollStart, scrollStart + maxVisible)
	const countText = state.loading ? "loading" : `${filtered.length}/${state.availableLabels.length}`

	return (
		<SearchModalFrame
			left={offsetLeft}
			top={offsetTop}
			width={modalWidth}
			height={modalHeight}
			title="Labels"
			query={state.query}
			placeholder="filter labels"
			countText={countText}
			footer={
				<TextLine>
					<span fg={colors.count}>↑↓</span>
					<span fg={colors.muted}> move </span>
					<span fg={colors.count}>esc</span>
					<span fg={colors.muted}> close</span>
				</TextLine>
			}
		>
			{state.loading ? (
				<Dialog.Loading message="Loading labels" />
			) : visibleLabels.length === 0 ? (
				<Dialog.Empty message={state.query.length > 0 ? "No matching labels" : "No labels found"} />
			) : (
				visibleLabels.map((label, index) => {
					const actualIndex = scrollStart + index
					const isActive = currentNames.has(label.name.toLowerCase())
					const isSelected = actualIndex === selectedIndex
					const marker = isActive ? "✓" : " "
					const nameWidth = Math.max(1, rowWidth - 5)
					return (
						<box key={label.name} height={1}>
							<TextLine bg={isSelected ? colors.selectedBg : undefined} fg={isSelected ? colors.selectedText : colors.text}>
								<span fg={isActive ? colors.status.passing : colors.muted}>{marker}</span>
								<span> </span>
								<span bg={labelColor(label)}> </span>
								<span> {fitCell(label.name, nameWidth)}</span>
							</TextLine>
						</box>
					)
				})
			)}
		</SearchModalFrame>
	)
}
