import { TextAttributes } from "@opentui/core"
import { colors } from "@/libs/theme/index.js"
import { Dialog, standardModalDims } from "@/ui/dialog/index.js"
import type { PullRequestStateModalState } from "@/ui/modals/types.js"
import { Filler, fitCell, HintRow, PlainLine, TextLine } from "@/ui/primitives/index.js"

export const PullRequestStateModal = ({
	state,
	modalWidth,
	modalHeight,
	offsetLeft,
	offsetTop,
}: {
	state: PullRequestStateModalState
	modalWidth: number
	modalHeight: number
	offsetLeft: number
	offsetTop: number
	loadingIndicator?: string
}) => {
	const { contentWidth, bodyHeight } = standardModalDims(modalWidth, modalHeight)
	const options = [
		{ isDraft: true, label: "Draft" },
		{ isDraft: false, label: "Ready for review" },
	] as const
	const bottomRows = Math.max(0, bodyHeight - options.length)

	return (
		<Dialog.Root left={offsetLeft} top={offsetTop} width={modalWidth} height={modalHeight} bodyHeight={bodyHeight} junctionRows={[2, modalHeight - 4]}>
			<Dialog.Header>
				<Dialog.Title right={state.running ? { text: "updating", pending: true, spinner: true } : null}>Pull Request State</Dialog.Title>
			</Dialog.Header>
			<Dialog.Description>Select the desired state for this PR.</Dialog.Description>
			<Dialog.Divider />
			<Dialog.Content padding={1}>
				{state.error ? (
					<PlainLine text={fitCell(state.error, contentWidth)} fg={colors.error} />
				) : (
					<>
						{options.map((option) => {
							const isSelected = option.isDraft === state.selectedIsDraft
							const isCurrent = option.isDraft === state.isDraft
							const marker = isSelected ? "›" : " "
							const stateMarker = isCurrent ? "●" : "○"
							const labelWidth = Math.max(1, contentWidth - marker.length - stateMarker.length - 3)
							return (
								<TextLine key={option.label} bg={isSelected ? colors.selectedBg : undefined} fg={isSelected ? colors.selectedText : colors.text}>
									<span fg={isSelected ? colors.count : colors.muted}>{marker}</span>
									<span fg={isCurrent ? colors.count : colors.muted}> {stateMarker}</span>
									{isCurrent ? <span attributes={TextAttributes.BOLD}> {fitCell(option.label, labelWidth)}</span> : <span> {fitCell(option.label, labelWidth)}</span>}
								</TextLine>
							)
						})}
						<Filler rows={bottomRows} prefix="bottom" />
					</>
				)}
			</Dialog.Content>
			<Dialog.Divider />
			<Dialog.Footer>
				<HintRow
					items={[
						{ key: "↑↓", label: "choose" },
						{ key: "enter", label: "apply" },
						{ key: "esc", label: "cancel" },
					]}
				/>
			</Dialog.Footer>
		</Dialog.Root>
	)
}
