import { TextAttributes, type MouseEvent } from "@opentui/core"
import type React from "react"
import { colors, reviewedFileColor } from "@/libs/theme/index.js"
import { fitCell } from "@/ui/primitives/cellFormat.js"

export const PlainLine = ({ text, fg = colors.text, bold = false }: { text: string; fg?: string; bold?: boolean }) => (
	<box height={1}>
		{bold ? (
			<text wrapMode="none" truncate fg={fg} attributes={TextAttributes.BOLD}>
				{text}
			</text>
		) : (
			<text wrapMode="none" truncate fg={fg}>
				{text}
			</text>
		)}
	</box>
)

export type TextLineProps = {
	children: React.ReactNode
	fg?: string
	bg?: string | undefined
	width?: number
	onMouseDown?: (event: MouseEvent) => void
	onMouseOver?: (event: MouseEvent) => void
	onMouseOut?: (event: MouseEvent) => void
}

export const TextLine = ({ children, fg = colors.text, bg, width, onMouseDown, onMouseOver, onMouseOut }: TextLineProps) => {
	const mouseProps = {
		...(onMouseDown ? { onMouseDown } : {}),
		...(onMouseOver ? { onMouseOver } : {}),
		...(onMouseOut ? { onMouseOut } : {}),
	}

	return (
		<box height={1} {...(width === undefined ? {} : { width })} {...mouseProps}>
			{bg ? (
				<text wrapMode="none" truncate fg={fg} bg={bg}>
					{children}
				</text>
			) : (
				<text wrapMode="none" truncate fg={fg}>
					{children}
				</text>
			)}
		</box>
	)
}

export type ActionLineVariant = "primary" | "reviewed" | "remaining" | "muted" | "danger"

const actionLineColors: Record<ActionLineVariant, () => string> = {
	primary: () => colors.primary,
	reviewed: () => reviewedFileColor,
	remaining: () => reviewedFileColor,
	muted: () => colors.muted,
	danger: () => colors.error,
}

export const ActionLine = ({ label, variant = "primary", onClick }: { label: string; variant?: ActionLineVariant; onClick: () => void }) => (
	<TextLine
		width={label.length}
		onMouseDown={(event) => {
			event.stopPropagation()
			onClick()
		}}
	>
		<span fg={actionLineColors[variant]()}>{label}</span>
	</TextLine>
)

export const MatchedCell = ({
	text,
	width,
	query,
	align = "left",
	matchIndexes,
}: {
	text: string
	width: number
	query: string
	align?: "left" | "right"
	matchIndexes?: readonly number[]
}) => {
	const fitted = fitCell(text, width, align)
	if (matchIndexes && matchIndexes.length > 0) {
		const highlighted = new Set(matchIndexes.filter((index) => index >= 0 && index < fitted.length))
		if (highlighted.size > 0) {
			const segments: Array<{ text: string; highlight: boolean }> = []
			for (let index = 0; index < fitted.length; index++) {
				const char = fitted[index]!
				const highlight = highlighted.has(index)
				const previous = segments[segments.length - 1]
				if (previous && previous.highlight === highlight) previous.text += char
				else segments.push({ text: char, highlight })
			}
			return (
				<>
					{segments.map((segment, index) =>
						segment.highlight ? (
							<span key={index} fg={colors.primary} attributes={TextAttributes.BOLD}>
								{segment.text}
							</span>
						) : (
							<span key={index}>{segment.text}</span>
						),
					)}
				</>
			)
		}
	}
	const needle = query.trim().toLowerCase()
	const index = needle.length > 0 ? fitted.toLowerCase().indexOf(needle) : -1
	if (index < 0) return <span>{fitted}</span>

	const end = Math.min(fitted.length, index + needle.length)
	return (
		<>
			{index > 0 ? <span>{fitted.slice(0, index)}</span> : null}
			<span fg={colors.primary} attributes={TextAttributes.BOLD}>
				{fitted.slice(index, end)}
			</span>
			{end < fitted.length ? <span>{fitted.slice(end)}</span> : null}
		</>
	)
}

export const SectionTitle = ({ title }: { title: string }) => (
	<TextLine>
		<span fg={colors.primary} attributes={TextAttributes.BOLD}>
			{title}
		</span>
	</TextLine>
)

export type Token = {
	readonly text: string
	readonly fg: string
	readonly bg?: string
	readonly bold?: boolean
}

export const TokenLine = ({ tokens, separator = "  " }: { tokens: readonly Token[]; separator?: string }) => (
	<TextLine>
		{tokens.flatMap((token, idx) => {
			const item = (
				<span key={`tok-${idx}`} fg={token.fg} {...(token.bg === undefined ? {} : { bg: token.bg })} attributes={token.bold ? TextAttributes.BOLD : 0}>
					{token.text}
				</span>
			)
			return idx < tokens.length - 1 && separator.length > 0 ? [item, <span key={`sep-${idx}`}>{separator}</span>] : [item]
		})}
	</TextLine>
)
