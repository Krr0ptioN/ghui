import type React from "react"
import { colors } from "@/libs/theme/index.js"
import { Dialog } from "@/ui/dialog/Dialog.js"
import { PaddedRow } from "@/ui/primitives/layout.js"

export type StandardModalDims = {
	readonly innerWidth: number
	readonly contentWidth: number
	readonly bodyHeight: number
	readonly rowWidth: number
}

export const standardModalDims = (modalWidth: number, modalHeight: number, hasMiddleRow = false): StandardModalDims => {
	const innerWidth = Math.max(16, modalWidth - 2)
	const contentWidth = Math.max(14, innerWidth - 2)
	const fixedRows = hasMiddleRow ? 9 : 7
	const bodyHeight = Math.max(1, modalHeight - fixedRows)
	return { innerWidth, contentWidth, bodyHeight, rowWidth: innerWidth }
}

export const StandardModal = ({
	left,
	top,
	width,
	height,
	title,
	titleFg = colors.primary,
	headerRight,
	subtitle,
	middleRow,
	footer,
	bodyPadding = 0,
	children,
}: {
	left: number
	top: number
	width: number
	height: number
	title: string
	titleFg?: string
	headerRight?: { readonly text: string; readonly pending?: boolean }
	subtitle: React.ReactNode
	middleRow?: React.ReactNode
	footer: React.ReactNode
	bodyPadding?: number
	children: React.ReactNode
}) => {
	const hasMiddleRow = middleRow !== undefined && middleRow !== null && middleRow !== false
	const { bodyHeight } = standardModalDims(width, height, hasMiddleRow)
	const junctionRows = hasMiddleRow ? [2, 4, height - 4] : [2, height - 4]

	return (
		<Dialog.Root left={left} top={top} width={width} height={height} bodyHeight={bodyHeight} junctionRows={junctionRows}>
			<Dialog.Header>
				<Dialog.Title fg={titleFg} right={headerRight}>
					{title}
				</Dialog.Title>
			</Dialog.Header>
			<Dialog.Description>{subtitle}</Dialog.Description>
			<Dialog.Divider />
			{hasMiddleRow ? (
				<>
					<PaddedRow>{middleRow}</PaddedRow>
					<Dialog.Divider />
				</>
			) : null}
			<Dialog.Content padding={bodyPadding}>{children}</Dialog.Content>
			<Dialog.Divider />
			<Dialog.Footer>{footer}</Dialog.Footer>
		</Dialog.Root>
	)
}
