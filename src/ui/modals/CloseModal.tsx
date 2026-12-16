import { colors } from "@/libs/theme/index.js"
import { Dialog, standardModalDims } from "@/ui/dialog/index.js"
import type { CloseModalState } from "@/ui/modals/types.js"
import { Filler, fitCell, HintRow, PlainLine } from "@/ui/primitives/index.js"
import { shortRepoName } from "@/modules/pull-requests/ui/pullRequests.js"

export const CloseModal = ({
	state,
	modalWidth,
	modalHeight,
	offsetLeft,
	offsetTop,
}: {
	state: CloseModalState
	modalWidth: number
	modalHeight: number
	offsetLeft: number
	offsetTop: number
	loadingIndicator?: string
}) => {
	const { contentWidth, bodyHeight } = standardModalDims(modalWidth, modalHeight)
	const isIssue = state.kind === "issue"
	const kindLabel = isIssue ? "issue" : "pull request"
	const title = state.number ? `Close  #${state.number}` : `Close ${kindLabel}`
	const subtitleText = isIssue ? "This will close the issue without resolving it." : "This will close the pull request without merging it."
	const confirmLabel = isIssue ? "close issue" : "close"
	const repo = state.repository ? shortRepoName(state.repository) : ""
	const titleLines = [fitCell(repo, contentWidth), fitCell(state.title, contentWidth)]
	const topRows = Math.max(0, Math.floor((bodyHeight - titleLines.length - 2) / 2))
	const bottomRows = Math.max(0, bodyHeight - topRows - titleLines.length - 2)

	return (
		<Dialog.Root left={offsetLeft} top={offsetTop} width={modalWidth} height={modalHeight} bodyHeight={bodyHeight} junctionRows={[2, modalHeight - 4]}>
			<Dialog.Header>
				<Dialog.Title fg={colors.error} right={{ text: state.running ? "closing" : "confirm", pending: state.running, spinner: state.running }}>
					{title}
				</Dialog.Title>
			</Dialog.Header>
			<Dialog.Description>{subtitleText}</Dialog.Description>
			<Dialog.Divider />
			<Dialog.Content padding={1}>
				{state.error ? (
					<PlainLine text={fitCell(state.error, contentWidth)} fg={colors.error} />
				) : (
					<>
						<Filler rows={topRows} prefix="top" />
						<PlainLine text={titleLines[0]!} fg={colors.muted} />
						<PlainLine text={titleLines[1]!} fg={colors.text} bold />
						<Filler rows={bottomRows} prefix="bottom" />
					</>
				)}
			</Dialog.Content>
			<Dialog.Divider />
			<Dialog.Footer>
				<HintRow
					items={[
						{ key: "enter", label: confirmLabel },
						{ key: "esc", label: "cancel" },
					]}
				/>
			</Dialog.Footer>
		</Dialog.Root>
	)
}
