import { TextAttributes } from "@opentui/core"
import { colors, mixHex } from "@/libs/theme/index.js"
import type { DetailPlaceholderContent } from "@/modules/items/detail/DetailsPane.js"
import { Filler, TextLine, trimCell } from "@/ui/primitives.js"
import { Spinner } from "@/ui/spinner/index.js"

type LoadingLogoContent = Pick<DetailPlaceholderContent, "hint">

const GHUI_LOGO = ["█▀▀▀ █  █ █  █ ▀█▀", "█ ▀█ █▀▀█ █  █  █ ", "▀▀▀▀ ▀  ▀ ▀▀▀▀ ▀▀▀"] as const

const LEFT_WORD_WIDTH = 9
const LOGO_WIDTH = Math.max(...GHUI_LOGO.map((line) => line.length))
const LOGO_HEIGHT = GHUI_LOGO.length
const LOGO_BLOCK_HEIGHT = LOGO_HEIGHT + 2

const logoColor = (x: number) => (x < LEFT_WORD_WIDTH ? mixHex(colors.primary, colors.text, 0.14) : mixHex(colors.primary, colors.text, 0.52))

const LOGO_COLORS = Array.from({ length: LOGO_WIDTH }, (_, index) => logoColor(index))
const LOGO_ROWS = GHUI_LOGO.map((line) => Array.from(line.padEnd(LOGO_WIDTH, " "), (char, index) => ({ char, color: LOGO_COLORS[index]! })))

const LogoRow = ({ row, left }: { row: (typeof LOGO_ROWS)[number]; left: number }) => (
	<TextLine>
		<span fg={colors.muted}>{" ".repeat(left)}</span>
		{row.map(({ char, color }, index) =>
			char === " " ? (
				<span key={index}> </span>
			) : (
				<span key={index} fg={color} attributes={TextAttributes.BOLD}>
					{char}
				</span>
			),
		)}
	</TextLine>
)

const SpinnerHintRow = ({ hint, width }: { readonly hint: string; readonly width: number }) => {
	const trimmedHint = trimCell(hint, Math.max(0, width - 2))
	const totalWidth = 2 + trimmedHint.length
	const leftPad = Math.max(0, Math.floor((width - totalWidth) / 2))
	return (
		<box height={1} width={width} flexDirection="row">
			{leftPad > 0 ? <box width={leftPad} height={1} /> : null}
			<Spinner color={colors.muted} />
			<text wrapMode="none" truncate fg={colors.muted}>{` ${trimmedHint}`}</text>
		</box>
	)
}

export const LoadingLogo = ({ content, width }: { content: LoadingLogoContent; width: number }) => {
	const logoLeft = Math.max(0, Math.floor((width - LOGO_WIDTH) / 2))

	return (
		<box flexDirection="column" width={width}>
			{LOGO_ROWS.map((row, index) => (
				<LogoRow key={index} row={row} left={logoLeft} />
			))}
			<box height={1} />
			<SpinnerHintRow hint={content.hint} width={width} />
		</box>
	)
}

export const LoadingLogoPane = ({ content, width, height }: { content: LoadingLogoContent; width: number; height: number }) => {
	if (width < LOGO_WIDTH + 2 || height < LOGO_BLOCK_HEIGHT) {
		const topRows = Math.max(0, Math.floor((height - 1) / 2))
		const bottomRows = Math.max(0, height - topRows - 1)
		return (
			<box height={height} flexDirection="column">
				<Filler rows={topRows} prefix="loading-logo-compact-top" />
				<SpinnerHintRow hint={content.hint} width={width} />
				<Filler rows={bottomRows} prefix="loading-logo-compact-bottom" />
			</box>
		)
	}

	const topRows = Math.max(0, Math.floor((height - LOGO_BLOCK_HEIGHT) / 2))
	const bottomRows = Math.max(0, height - topRows - LOGO_BLOCK_HEIGHT)

	return (
		<box height={height} flexDirection="column">
			<Filler rows={topRows} prefix="loading-logo-top" />
			<LoadingLogo content={content} width={width} />
			<Filler rows={bottomRows} prefix="loading-logo-bottom" />
		</box>
	)
}
