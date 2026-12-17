import { TextAttributes } from "@opentui/core"
import { createContext, useContext, type ReactNode } from "react"
import { colors } from "@/libs/theme/index.js"
import { centerCell, trimCell } from "@/ui/primitives/cellFormat.js"
import { Divider, Filler, PaddedRow } from "@/ui/primitives/layout.js"
import { PlainLine, TextLine } from "@/ui/primitives/text.js"
import { Spinner } from "@/ui/spinner/index.js"

export interface PageContextValue {
	readonly width: number
	readonly height: number
	readonly contentWidth: number
	readonly paddingX: number
}

const PageContext = createContext<PageContextValue | null>(null)

export const usePage = (part = "Consumer"): PageContextValue => {
	const value = useContext(PageContext)
	if (!value) throw new Error(`Page.${part} must be rendered inside Page.Root`)
	return value
}

export interface PageRootProps {
	readonly width: number
	readonly height: number
	readonly paddingX?: number
	readonly backgroundColor?: string
	readonly children: ReactNode
}

const Root = ({ width, height, paddingX = 0, backgroundColor, children }: PageRootProps) => {
	const contentWidth = Math.max(1, width - paddingX * 2)
	return (
		<PageContext.Provider value={{ width, height, contentWidth, paddingX }}>
			<box width={width} height={height} flexDirection="column" paddingLeft={paddingX} paddingRight={paddingX} {...(backgroundColor === undefined ? {} : { backgroundColor })}>
				{children}
			</box>
		</PageContext.Provider>
	)
}

const Header = ({ children, height = 1, padded = false }: { readonly children: ReactNode; readonly height?: number; readonly padded?: boolean }) => {
	if (padded) {
		return (
			<PaddedRow>
				<box height={height} flexDirection="row" flexGrow={1}>
					{children}
				</box>
			</PaddedRow>
		)
	}
	return (
		<box height={height} flexDirection="row" flexShrink={0}>
			{children}
		</box>
	)
}

const Title = ({ children, fg = colors.primary, bold = false }: { readonly children: string; readonly fg?: string; readonly bold?: boolean }) => (
	<text wrapMode="none" truncate fg={fg} {...(bold ? { attributes: TextAttributes.BOLD } : {})}>
		{children}
	</text>
)

const Description = ({ children, fg = colors.muted }: { readonly children: string; readonly fg?: string }) => (
	<text wrapMode="none" truncate fg={fg}>
		{children}
	</text>
)

const Actions = ({ children }: { readonly children: ReactNode }) => (
	<box flexDirection="row" flexShrink={0} gap={1}>
		{children}
	</box>
)

const PageDivider = ({ width }: { readonly width?: number } = {}) => {
	const page = usePage("Divider")
	return <Divider width={width ?? page.width} />
}

const Content = ({ children, height }: { readonly children: ReactNode; readonly height?: number }) => (
	<box {...(height === undefined ? { flexGrow: 1 } : { height })} flexDirection="column">
		{children}
	</box>
)

const Footer = ({ children, padded = false }: { readonly children: ReactNode; readonly padded?: boolean }) => {
	if (padded) return <PaddedRow>{children}</PaddedRow>
	return (
		<box height={1} flexDirection="row" flexShrink={0}>
			{children}
		</box>
	)
}

const Empty = ({
	message,
	fg = colors.muted,
	centered = false,
	height,
	width,
}: {
	readonly message: string
	readonly fg?: string
	readonly centered?: boolean
	readonly height?: number
	readonly width?: number
}) => {
	const page = usePage("Empty")
	const availableWidth = width ?? page.contentWidth
	if (!centered) {
		return (
			<PaddedRow>
				<TextLine width={availableWidth}>
					<span fg={fg}>{message}</span>
				</TextLine>
			</PaddedRow>
		)
	}
	const availableHeight = height ?? page.height
	const topRows = Math.max(0, Math.floor((availableHeight - 1) / 2))
	const bottomRows = Math.max(0, availableHeight - topRows - 1)
	return (
		<>
			<Filler rows={topRows} prefix="page-empty-top" />
			<PlainLine text={centerCell(message, availableWidth)} fg={fg} />
			<Filler rows={bottomRows} prefix="page-empty-bottom" />
		</>
	)
}

const Loading = ({ message, fg = colors.muted, height, width }: { readonly message: string; readonly fg?: string; readonly height?: number; readonly width?: number }) => {
	const page = usePage("Loading")
	const availableHeight = height ?? page.height
	const availableWidth = width ?? page.contentWidth
	const trimmed = trimCell(message, Math.max(0, availableWidth - 2))
	const totalWidth = 2 + trimmed.length
	const leftPad = Math.max(0, Math.floor((availableWidth - totalWidth) / 2))
	const topRows = Math.max(0, Math.floor((availableHeight - 1) / 2))
	const bottomRows = Math.max(0, availableHeight - topRows - 1)
	return (
		<>
			<Filler rows={topRows} prefix="page-loading-top" />
			<box height={1} width={availableWidth} flexDirection="row">
				{leftPad > 0 ? <box width={leftPad} height={1} /> : null}
				<Spinner color={fg} />
				<text wrapMode="none" truncate fg={fg}>{` ${trimmed}`}</text>
			</box>
			<Filler rows={bottomRows} prefix="page-loading-bottom" />
		</>
	)
}

export { Content, Description, Empty, Footer, Header, Loading, PageDivider, Root, Title, Actions }
