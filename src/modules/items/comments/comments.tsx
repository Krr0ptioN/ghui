import { TextAttributes } from "@opentui/core"
import { formatRelativeDate } from "@/common/date.js"
import type { DiffCommentSide } from "@/domain.js"
import { getHighlightedCodeLines, isMarkdownFenceClose, normalizeCodeLine, parseMarkdownFenceOpen, sliceSegments, type MarkdownFenceOpen } from "@/libs/syntax/index.js"
import { colors } from "@/libs/theme/index.js"
import { fitCell, TextLine } from "@/ui/primitives.js"

export interface CommentSegment {
	readonly text: string
	readonly fg: string
	readonly bold?: boolean
	readonly italic?: boolean
	readonly underline?: boolean
	readonly strikethrough?: boolean
	readonly url?: string
}

export interface CommentDisplayLine {
	readonly key: string
	readonly segments: readonly CommentSegment[]
}

export interface CommentDisplayItem {
	readonly id: string
	readonly author: string
	readonly body: string
	readonly createdAt: Date | null
	readonly side?: DiffCommentSide | null
}

export const commentCountText = (count: number) => (count === 1 ? "1 comment" : `${count} comments`)

export const commentSideColor = (side: DiffCommentSide | null | undefined) => (side === "LEFT" ? colors.status.failing : side === "RIGHT" ? colors.status.passing : colors.count)

const commentTimestamp = (date: Date | null) => {
	if (!date) return ""
	const ageMs = Date.now() - date.getTime()
	const minuteMs = 60_000
	const hourMs = 60 * minuteMs
	if (ageMs < minuteMs) return "just now"
	if (ageMs < hourMs) return `${Math.max(1, Math.floor(ageMs / minuteMs))}m ago`
	if (ageMs < 24 * hourMs) return `${Math.max(1, Math.floor(ageMs / hourMs))}h ago`
	return formatRelativeDate(date)
}

const inlineCommentSegments = (text: string, fg = colors.text): readonly CommentSegment[] =>
	text
		.split(/(`[^`]+`)/g)
		.filter((part) => part.length > 0)
		.map((part) => (part.startsWith("`") && part.endsWith("`") ? { text: part.slice(1, -1), fg: colors.inlineCode } : { text: part, fg }))

interface CommentCodeBlock {
	readonly kind: "code"
	readonly filetype: string | undefined
	readonly lines: readonly string[]
}

interface CommentTextLine {
	readonly kind: "text"
	readonly text: string
	readonly quote: boolean
}

type ParsedCommentPart = CommentCodeBlock | CommentTextLine

const QUOTE_PREFIX = /^>\s?/

const parseCommentBodyParts = (body: string): readonly ParsedCommentPart[] => {
	if (body.trim().length === 0) return [{ kind: "text", text: "(empty comment)", quote: false }]

	const sourceLines = body.replace(/\r/g, "").trim().split("\n")
	const parts: ParsedCommentPart[] = []
	let openFence: MarkdownFenceOpen | null = null
	let codeLines: string[] = []

	const flushCodeBlock = () => {
		if (!openFence) return
		parts.push({ kind: "code", filetype: openFence.filetype, lines: codeLines })
		openFence = null
		codeLines = []
	}

	for (const raw of sourceLines) {
		if (openFence) {
			if (isMarkdownFenceClose(raw, openFence.markerChar, openFence.markerLength)) {
				flushCodeBlock()
				continue
			}
			codeLines.push(normalizeCodeLine(raw))
			continue
		}

		const opened = parseMarkdownFenceOpen(raw)
		if (opened) {
			openFence = opened
			codeLines = []
			continue
		}

		const trimmed = raw.trim()
		if (trimmed.length === 0) continue
		const isQuote = QUOTE_PREFIX.test(trimmed)
		parts.push({ kind: "text", text: isQuote ? trimmed.replace(QUOTE_PREFIX, "") : trimmed, quote: isQuote })
	}

	flushCodeBlock()
	return parts.length > 0 ? parts : [{ kind: "text", text: "(empty comment)", quote: false }]
}

const wrapCodeBlockRows = (block: CommentCodeBlock, safeWidth: number, themeKey: string | undefined): readonly (readonly CommentSegment[])[] => {
	const code = block.lines.join("\n")
	const highlighted = getHighlightedCodeLines(code, block.filetype, themeKey ? { themeKey } : undefined)
	const rows: (readonly CommentSegment[])[] = []

	for (let lineIndex = 0; lineIndex < block.lines.length; lineIndex++) {
		const line = block.lines[lineIndex]!
		if (line.length === 0) continue
		const segments = highlighted?.[lineIndex] ?? [{ text: line, fg: colors.text }]
		for (let offset = 0; offset < line.length; offset += safeWidth) {
			rows.push([{ text: COMMENT_BODY_INDENT, fg: colors.muted }, ...sliceSegments(segments, offset, offset + safeWidth, colors.text)])
		}
	}

	return rows
}

const appendMetaGroup = (segments: CommentSegment[], group: readonly CommentSegment[]) => {
	if (group.length === 0) return
	segments.push({ text: " · ", fg: colors.muted }, ...group)
}

export const commentMetaSegments = ({
	item,
	markerLabel,
	groups = [],
	marker,
}: {
	readonly item: CommentDisplayItem
	readonly markerLabel?: string | null | undefined
	readonly groups?: readonly (readonly CommentSegment[])[] | undefined
	// Override the leading glyph + color (e.g. "↳" in muted for a thread reply).
	readonly marker?: { readonly text: string; readonly fg: string } | undefined
}): readonly CommentSegment[] => {
	const sideColor = commentSideColor(item.side)
	const timestamp = commentTimestamp(item.createdAt)
	const m = marker ?? { text: "●", fg: colors.count }
	const segments: CommentSegment[] = [
		{ text: m.text, fg: m.fg, bold: true },
		...(markerLabel ? [{ text: ` ${markerLabel}`, fg: sideColor, bold: true }] : []),
		{ text: " ", fg: colors.muted },
		{ text: item.author, fg: colors.count, bold: true },
	]
	if (timestamp) appendMetaGroup(segments, [{ text: timestamp, fg: colors.muted }])
	for (const group of groups) appendMetaGroup(segments, group)
	return segments
}

// Body indent aligns content under the author name in the meta line above.
export const COMMENT_BODY_INDENT = "  "
const COMMENT_QUOTE_PREFIX = `${COMMENT_BODY_INDENT}▎ `

export const commentBodyRows = ({
	keyPrefix,
	body,
	width,
	themeKey,
}: {
	readonly keyPrefix: string
	readonly body: string
	readonly width: number
	readonly themeKey?: string | undefined
}): readonly CommentDisplayLine[] => {
	const safeWidth = Math.max(1, width - COMMENT_BODY_INDENT.length)
	const rows: (readonly CommentSegment[])[] = []

	for (const part of parseCommentBodyParts(body)) {
		if (part.kind === "code") {
			rows.push(...wrapCodeBlockRows(part, safeWidth, themeKey))
			continue
		}

		const effectiveWidth = part.quote ? Math.max(1, safeWidth - 2) : safeWidth
		const prefix = part.quote ? { text: COMMENT_QUOTE_PREFIX, fg: colors.separator } : { text: COMMENT_BODY_INDENT, fg: colors.muted }
		const fg = part.quote ? colors.muted : colors.text
		if (part.text.length === 0) {
			rows.push([prefix, ...inlineCommentSegments("", fg)])
			continue
		}
		for (let offset = 0; offset < part.text.length; offset += effectiveWidth) {
			rows.push([prefix, ...inlineCommentSegments(part.text.slice(offset, offset + effectiveWidth), fg)])
		}
	}

	if (rows.length === 0) {
		rows.push([
			{ text: COMMENT_BODY_INDENT, fg: colors.muted },
			{ text: "(empty comment)", fg: colors.text },
		])
	}

	return rows.map((segments, index) => ({
		key: `${keyPrefix}:body:${index}`,
		segments,
	}))
}

export const commentDisplayRows = ({
	item,
	width,
	markerLabel,
	groups,
	themeKey,
}: {
	readonly item: CommentDisplayItem
	readonly width: number
	readonly markerLabel?: string | null | undefined
	readonly groups?: readonly (readonly CommentSegment[])[] | undefined
	readonly themeKey?: string | undefined
}): readonly CommentDisplayLine[] => [
	{ key: `${item.id}:meta`, segments: commentMetaSegments({ item, markerLabel, groups }) },
	...commentBodyRows({ keyPrefix: item.id, body: item.body, width, themeKey }),
]

// `quotedReplyBody` and `QUOTE_HEADER_RE` are paired — the producer's exact
// header shape is what the matcher relies on to detect a quote-reply. Keep
// them here so changes are one edit and the contract is obvious.
const QUOTE_BODY_LIMIT = 480

export const quotedReplyBody = (author: string, body: string): string => {
	const trimmed = body.trim().slice(0, QUOTE_BODY_LIMIT)
	const quoted =
		trimmed.length > 0
			? trimmed
					.split("\n")
					.map((line) => `> ${line}`)
					.join("\n")
			: ""
	return `> @${author} wrote:\n${quoted}\n\n`
}

export const QUOTE_HEADER_RE = /^>\s*@(\S+)\s+wrote:\s*\n((?:>[^\n]*(?:\n|$))+)/

// Strip the leading `> @author wrote:` block; used when nesting a quote-reply
// under its parent so the redundant quote text doesn't render.
export const stripQuoteHeader = (body: string): string => {
	const match = QUOTE_HEADER_RE.exec(body)
	if (!match) return body
	return body.slice(match[0].length).replace(/^\n+/, "")
}

export const firstCommentBodyLine = (body: string) => {
	const text = body.trim().length > 0 ? body : "(empty comment)"
	const newlineIndex = text.indexOf("\n")
	return (newlineIndex >= 0 ? text.slice(0, newlineIndex) : text).trim() || "(empty comment)"
}

// `selected` lifts every segment to bold + accent fg so the row reads as the
// active focus without painting a background bar.
export const CommentSegments = ({
	segments,
	hoveredUrl,
	selected,
}: {
	segments: readonly CommentSegment[]
	hoveredUrl?: string | null | undefined
	selected?: boolean | undefined
}) => (
	<>
		{segments.map((segment, index) => {
			const attributes =
				(segment.bold || selected ? TextAttributes.BOLD : 0) |
				(segment.italic ? TextAttributes.ITALIC : 0) |
				(segment.underline ? TextAttributes.UNDERLINE : 0) |
				(segment.strikethrough ? TextAttributes.STRIKETHROUGH : 0)
			const isHovered = segment.url !== undefined && segment.url === hoveredUrl
			const fg = selected ? colors.primary : isHovered ? colors.primary : segment.fg
			return (
				<span key={index} fg={fg} {...(attributes !== 0 ? { attributes } : {})} {...(segment.url !== undefined ? { link: { url: segment.url } } : {})}>
					{segment.text}
				</span>
			)
		})}
	</>
)

export const CommentSegmentsLine = ({
	segments,
	hoveredUrl,
	bg,
	selected,
}: {
	segments: readonly CommentSegment[]
	hoveredUrl?: string | null | undefined
	bg?: string
	selected?: boolean | undefined
}) => (
	<TextLine bg={bg}>
		<CommentSegments segments={segments} hoveredUrl={hoveredUrl} selected={selected} />
	</TextLine>
)

export const CommentBodyLine = ({ body, width }: { body: string; width: number }) => (
	<CommentSegmentsLine
		segments={[
			{ text: COMMENT_BODY_INDENT, fg: colors.muted },
			{ text: fitCell(firstCommentBodyLine(body), Math.max(1, width - COMMENT_BODY_INDENT.length)), fg: colors.text },
		]}
	/>
)
