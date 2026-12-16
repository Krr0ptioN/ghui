import { colors } from "@/libs/theme/index.js"
import { Dialog, standardModalDims } from "@/ui/dialog/index.js"
import type { DeleteCommentModalState } from "@/ui/modals/types.js"
import { Filler, fitCell, HintRow, PlainLine } from "@/ui/primitives/index.js"

export const DeleteCommentModal = ({
	state,
	modalWidth,
	modalHeight,
	offsetLeft,
	offsetTop,
}: {
	state: DeleteCommentModalState
	modalWidth: number
	modalHeight: number
	offsetLeft: number
	offsetTop: number
	loadingIndicator?: string
}) => {
	const { contentWidth, bodyHeight } = standardModalDims(modalWidth, modalHeight)
	const previewLine = state.preview.length > 0 ? state.preview : "(empty body)"
	const titleLines = [fitCell(`@${state.author}`, contentWidth), fitCell(previewLine, contentWidth)]
	const topRows = Math.max(0, Math.floor((bodyHeight - titleLines.length - 2) / 2))
	const bottomRows = Math.max(0, bodyHeight - topRows - titleLines.length - 2)

	return (
		<Dialog.Root left={offsetLeft} top={offsetTop} width={modalWidth} height={modalHeight} bodyHeight={bodyHeight} junctionRows={[2, modalHeight - 4]}>
			<Dialog.Header>
				<Dialog.Title fg={colors.error} right={{ text: state.running ? "deleting" : "confirm", pending: state.running, spinner: state.running }}>
					Delete comment
				</Dialog.Title>
			</Dialog.Header>
			<Dialog.Description>This permanently removes the comment on GitHub.</Dialog.Description>
			<Dialog.Divider />
			<Dialog.Content padding={1}>
				{state.error ? (
					<PlainLine text={fitCell(state.error, contentWidth)} fg={colors.error} />
				) : (
					<>
						<Filler rows={topRows} prefix="top" />
						<PlainLine text={titleLines[0]!} fg={colors.muted} />
						<PlainLine text={titleLines[1]!} fg={colors.text} />
						<Filler rows={bottomRows} prefix="bottom" />
					</>
				)}
			</Dialog.Content>
			<Dialog.Divider />
			<Dialog.Footer>
				<HintRow
					items={[
						{ key: "enter", label: "delete" },
						{ key: "esc", label: "cancel" },
					]}
				/>
			</Dialog.Footer>
		</Dialog.Root>
	)
}
