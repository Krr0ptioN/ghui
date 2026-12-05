import { colors } from "@/libs/theme/index.js"
import { HintRow, PlainLine, StandardModal, TextLine, fitCell, standardModalDims } from "@/ui/primitives.js"
import type { ReviewCompletionModalState } from "@/ui/modals/types.js"

export const ReviewCompletionModal = ({
	state,
	modalWidth,
	modalHeight,
	offsetLeft,
	offsetTop,
}: {
	state: ReviewCompletionModalState
	modalWidth: number
	modalHeight: number
	offsetLeft: number
	offsetTop: number
}) => {
	const { contentWidth, bodyHeight } = standardModalDims(modalWidth, modalHeight)
	return (
		<StandardModal
			left={offsetLeft}
			top={offsetTop}
			width={modalWidth}
			height={modalHeight}
			title="Review complete"
			subtitle={<PlainLine text={fitCell(`All ${state.paths.length} changed files are reviewed. Submit your review now?`, contentWidth)} fg={colors.muted} />}
			bodyPadding={1}
			footer={
				<HintRow
					items={[
						{ key: "y", label: "submit review" },
						{ key: "n", label: "keep reviewing" },
						{ key: "esc", label: "keep reviewing" },
					]}
				/>
			}
		>
			<TextLine fg={colors.text}>Yes opens the existing submit review form.</TextLine>
			<TextLine fg={colors.muted}>No expands the reviewed files and keeps their marks.</TextLine>
			{bodyHeight > 2 ? <TextLine fg={colors.muted}>Pull request #{state.number}</TextLine> : null}
		</StandardModal>
	)
}
