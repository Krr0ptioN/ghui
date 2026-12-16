import type { MouseEvent } from "@opentui/core"
import type React from "react"
import { Dialog, SearchModalHeader, searchModalTitleText } from "@/ui/dialog/Dialog.js"
import type { StandardModalDims } from "@/ui/dialog/StandardModal.js"

export type SearchModalDims = StandardModalDims

export const searchModalDims = (modalWidth: number, modalHeight: number): SearchModalDims => {
	const innerWidth = Math.max(16, modalWidth - 2)
	const contentWidth = Math.max(14, innerWidth - 2)
	const bodyHeight = Math.max(1, modalHeight - 6)
	return { innerWidth, contentWidth, bodyHeight, rowWidth: innerWidth }
}

export const SearchModalFrame = ({
	left,
	top,
	width,
	height,
	title,
	query,
	placeholder,
	countText = "",
	footer,
	bodyPadding = 0,
	onBodyMouseScroll,
	children,
}: {
	left: number
	top: number
	width: number
	height: number
	title: string
	query: string
	placeholder: string
	countText?: string
	footer: React.ReactNode
	bodyPadding?: number
	onBodyMouseScroll?: (event: MouseEvent) => void
	children: React.ReactNode
}) => {
	const { contentWidth, bodyHeight } = searchModalDims(width, height)
	const titleText = searchModalTitleText(title, contentWidth, countText)
	const dividerColumn = 1 + titleText.length + 1

	return (
		<Dialog.Root left={left} top={top} width={width} height={height} bodyHeight={bodyHeight} junctionRows={[1, height - 4]} topJunctionColumns={[dividerColumn]}>
			<Dialog.Header>
				<SearchModalHeader title={title} query={query} placeholder={placeholder} countText={countText} contentWidth={contentWidth} />
			</Dialog.Header>
			<Dialog.Divider junctionAt={dividerColumn} junctionChar="┴" />
			<Dialog.Content padding={bodyPadding} {...(onBodyMouseScroll ? { onMouseScroll: onBodyMouseScroll } : {})}>
				{children}
			</Dialog.Content>
			<Dialog.Divider />
			<Dialog.Footer>{footer}</Dialog.Footer>
		</Dialog.Root>
	)
}
