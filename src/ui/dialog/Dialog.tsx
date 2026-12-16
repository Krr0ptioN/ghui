import { TextAttributes, type MouseEvent } from "@opentui/core"
import { createContext, useContext, type ReactNode } from "react"
import { colors } from "@/libs/theme/index.js"
import { ModalFrame } from "@/ui/dialog/DialogFrame.js"
import { centerCell, fitCell, trimCell } from "@/ui/primitives/cellFormat.js"
import { Divider, Filler, PaddedRow } from "@/ui/primitives/layout.js"
import { PlainLine, TextLine } from "@/ui/primitives/text.js"
import { Spinner } from "@/ui/spinner/index.js"

export interface DialogContextValue {
	readonly width: number
	readonly height: number
	readonly innerWidth: number
	readonly contentWidth: number
	readonly bodyHeight: number
	readonly rowWidth: number
}

const DialogContext = createContext<DialogContextValue | null>(null)

export const useDialog = (part = "Consumer"): DialogContextValue => {
	const value = useContext(DialogContext)
	if (!value) throw new Error(`Dialog.${part} must be rendered inside Dialog.Root`)
	return value
}

export interface DialogRootProps {
	readonly left: number
	readonly top: number
	readonly width: number
	readonly height: number
	readonly bodyHeight?: number
	readonly junctionRows?: readonly number[]
	readonly topJunctionColumns?: readonly number[]
	readonly backgroundColor?: string
	readonly children: ReactNode
}

const Root = ({ left, top, width, height, bodyHeight, junctionRows = [], topJunctionColumns = [], backgroundColor = colors.modalBackground, children }: DialogRootProps) => {
	const innerWidth = Math.max(16, width - 2)
	const contentWidth = Math.max(14, innerWidth - 2)
	const resolvedBodyHeight = bodyHeight ?? Math.max(1, height - 7)
	const value: DialogContextValue = {
		width,
		height,
		innerWidth,
		contentWidth,
		bodyHeight: resolvedBodyHeight,
		rowWidth: innerWidth,
	}

	return (
		<DialogContext.Provider value={value}>
			<ModalFrame left={left} top={top} width={width} height={height} junctionRows={junctionRows} topJunctionColumns={topJunctionColumns} backgroundColor={backgroundColor}>
				{children}
			</ModalFrame>
		</DialogContext.Provider>
	)
}

const Header = ({ children }: { readonly children: ReactNode }) => <PaddedRow>{children}</PaddedRow>

export interface DialogTitleRight {
	readonly text: string
	readonly pending?: boolean
	readonly spinner?: boolean
}

const Title = ({ children, fg = colors.primary, right }: { readonly children: string; readonly fg?: string; readonly right?: DialogTitleRight | null | undefined }) => {
	const dialog = useDialog("Title")
	const showSpinner = Boolean(right?.pending && right?.spinner)
	const rightText = right?.text ?? ""
	const rightWidth = rightText.length + (showSpinner ? 2 : 0)
	const headerGap = Math.max(1, dialog.contentWidth - children.length - rightWidth)

	if (showSpinner && right) {
		return (
			<box height={1} width={dialog.contentWidth} flexDirection="row">
				<text wrapMode="none" truncate fg={fg} attributes={TextAttributes.BOLD}>
					{children}
				</text>
				<box width={headerGap} height={1} />
				<Spinner color={colors.status.pending} />
				<text wrapMode="none" truncate fg={colors.status.pending}>{` ${right.text}`}</text>
			</box>
		)
	}

	return (
		<TextLine>
			<span fg={fg} attributes={TextAttributes.BOLD}>
				{children}
			</span>
			{right ? (
				<>
					<span fg={colors.muted}>{" ".repeat(headerGap)}</span>
					<span fg={right.pending ? colors.status.pending : colors.muted}>{right.text}</span>
				</>
			) : null}
		</TextLine>
	)
}

const Description = ({ children }: { readonly children: ReactNode }) => {
	const dialog = useDialog("Description")
	if (typeof children === "string") {
		return (
			<PaddedRow>
				<PlainLine text={fitCell(children, dialog.contentWidth)} fg={colors.muted} />
			</PaddedRow>
		)
	}
	return <PaddedRow>{children}</PaddedRow>
}

const DialogDivider = ({ junctionAt, junctionChar }: { readonly junctionAt?: number; readonly junctionChar?: string } = {}) => {
	const dialog = useDialog("Divider")
	return <Divider width={dialog.innerWidth} {...(junctionAt === undefined ? {} : { junctionAt })} {...(junctionChar === undefined ? {} : { junctionChar })} />
}

const Content = ({
	children,
	padding = 0,
	height,
	onMouseScroll,
}: {
	readonly children: ReactNode
	readonly padding?: number
	readonly height?: number
	readonly onMouseScroll?: (event: MouseEvent) => void
}) => {
	const dialog = useDialog("Content")
	return (
		<box height={height ?? dialog.bodyHeight} flexDirection="column" paddingLeft={padding} paddingRight={padding} {...(onMouseScroll ? { onMouseScroll } : {})}>
			{children}
		</box>
	)
}

const Footer = ({ children }: { readonly children: ReactNode }) => <PaddedRow>{children}</PaddedRow>

const Empty = ({ message, fg = colors.muted, height, width }: { readonly message: string; readonly fg?: string; readonly height?: number; readonly width?: number }) => {
	const dialog = useDialog("Empty")
	const availableHeight = height ?? dialog.bodyHeight
	const availableWidth = width ?? dialog.rowWidth
	const topRows = Math.max(0, Math.floor((availableHeight - 1) / 2))
	const bottomRows = Math.max(0, availableHeight - topRows - 1)
	return (
		<>
			<Filler rows={topRows} prefix="dialog-empty-top" />
			<PlainLine text={centerCell(message, availableWidth)} fg={fg} />
			<Filler rows={bottomRows} prefix="dialog-empty-bottom" />
		</>
	)
}

const Loading = ({ message, fg = colors.muted, height, width }: { readonly message: string; readonly fg?: string; readonly height?: number; readonly width?: number }) => {
	const dialog = useDialog("Loading")
	const availableHeight = height ?? dialog.bodyHeight
	const availableWidth = width ?? dialog.rowWidth
	const trimmedMessage = trimCell(message, Math.max(0, availableWidth - 2))
	const totalWidth = 2 + trimmedMessage.length
	const leftPad = Math.max(0, Math.floor((availableWidth - totalWidth) / 2))
	const topRows = Math.max(0, Math.floor((availableHeight - 1) / 2))
	const bottomRows = Math.max(0, availableHeight - topRows - 1)
	return (
		<>
			<Filler rows={topRows} prefix="dialog-loading-top" />
			<box height={1} width={availableWidth} flexDirection="row">
				{leftPad > 0 ? <box width={leftPad} height={1} /> : null}
				<Spinner color={fg} />
				<text wrapMode="none" truncate fg={fg}>{` ${trimmedMessage}`}</text>
			</box>
			<Filler rows={bottomRows} prefix="dialog-loading-bottom" />
		</>
	)
}

export const searchModalTitleText = (title: string, contentWidth: number, countText: string) => {
	const reserved = 1 + 1 + 1 + 8 + (countText.length > 0 ? countText.length + 2 : 0)
	return trimCell(title, Math.max(6, Math.min(title.length, contentWidth - reserved)))
}

export const SearchModalHeader = ({
	title,
	query,
	placeholder,
	countText = "",
	contentWidth,
}: {
	title: string
	query: string
	placeholder: string
	countText?: string
	contentWidth: number
}) => {
	const titleText = searchModalTitleText(title, contentWidth, countText)
	const headerGap = 1
	const headerDivider = "│"
	const searchGap = 1
	const searchStart = titleText.length + headerGap + headerDivider.length + searchGap
	const countGap = countText.length > 0 ? 2 : 0
	const searchWidth = Math.max(1, contentWidth - searchStart - countGap - countText.length)
	const queryText = trimCell(query, Math.max(0, searchWidth - 1))
	const queryPadding = Math.max(0, searchWidth - queryText.length - 1)
	const caretFg = colors.background === "transparent" ? colors.text : colors.background

	return (
		<TextLine>
			<span fg={colors.primary} attributes={TextAttributes.BOLD}>
				{titleText}
			</span>
			<span>{" ".repeat(headerGap)}</span>
			<span fg={colors.separator}>{headerDivider}</span>
			<span>{" ".repeat(searchGap)}</span>
			{query.length > 0 ? (
				<>
					<span fg={colors.text}>{queryText}</span>
					<span bg={colors.muted} fg={caretFg}>
						{" "}
					</span>
					{queryPadding > 0 ? <span>{" ".repeat(queryPadding)}</span> : null}
				</>
			) : (
				<>
					<span bg={colors.muted} fg={caretFg}>
						{placeholder[0] ?? " "}
					</span>
					<span fg={colors.muted}>{fitCell(placeholder.slice(1), Math.max(0, searchWidth - 1))}</span>
				</>
			)}
			{countText.length > 0 && searchWidth > placeholder.length ? (
				<>
					<span>{" ".repeat(countGap)}</span>
					<span fg={colors.muted}>{countText}</span>
				</>
			) : null}
		</TextLine>
	)
}

export const Dialog = Object.assign(Root, {
	Root,
	Header,
	Title,
	Description,
	SearchHeader: SearchModalHeader,
	Divider: DialogDivider,
	Content,
	Footer,
	Empty,
	Loading,
})
