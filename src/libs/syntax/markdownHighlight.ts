import { rgbToHex, type SimpleHighlight, type StyleDefinition } from "@opentui/core"
import { getSyntaxTreeSitterClient, type SyntaxHighlightResult } from "@/libs/syntax/client.js"
import { resolveInfoStringFiletype } from "@/libs/syntax/resolver.js"
import { buildSyntaxStyleDefinitions } from "@/libs/syntax/style.js"
import { colors, type ResolvedColorPalette } from "@/libs/theme/index.js"

export interface HighlightedCodeSegment {
	readonly text: string
	readonly fg: string
	readonly bold?: boolean
	readonly italic?: boolean
	readonly underline?: boolean
	readonly strikethrough?: boolean
}

export interface MarkdownFenceOpen {
	readonly markerChar: "`" | "~"
	readonly markerLength: number
	readonly filetype: string | undefined
}

export interface MarkdownCodeFence {
	readonly code: string
	readonly filetype: string
}

export interface MarkdownHighlightClient {
	readonly highlightOnce: (content: string, filetype: string) => Promise<SyntaxHighlightResult>
}

interface ResolvedCaptureStyle {
	readonly fg: string
	readonly bold?: boolean
	readonly italic?: boolean
	readonly underline?: boolean
	readonly strikethrough?: boolean
}

interface HighlightBoundary {
	readonly offset: number
	readonly type: "start" | "end"
	readonly highlightIndex: number
}

const MAX_CACHE_ENTRIES = 256
const FENCE_OPEN_PATTERN = /^(`{3,}|~{3,})\s*(.*)$/

const rawHighlightCache = new Map<string, readonly SimpleHighlight[]>()
const inFlightHighlights = new Map<string, Promise<readonly SimpleHighlight[]>>()
const themedLinesCache = new Map<string, readonly (readonly HighlightedCodeSegment[])[]>()

const paletteSignature = (palette: ResolvedColorPalette): string =>
	`${palette.text}\0${palette.primary}\0${palette.inlineCode}\0${palette.muted}\0${palette.syntax?.keyword ?? ""}\0${palette.syntax?.string ?? ""}\0${palette.syntax?.function ?? ""}\0${palette.syntax?.type ?? ""}`

const rawCacheKey = (code: string, filetype: string) => `${filetype}\0${code}`
const themedCacheKey = (code: string, filetype: string, themeKey: string | undefined, palette: ResolvedColorPalette) =>
	`${themeKey ?? ""}\0${paletteSignature(palette)}\0${filetype}\0${code}`

const setBounded = <Key, Value>(cache: Map<Key, Value>, key: Key, value: Value): void => {
	if (cache.has(key)) {
		cache.delete(key)
	} else if (cache.size >= MAX_CACHE_ENTRIES) {
		const oldest = cache.keys().next().value
		if (oldest !== undefined) cache.delete(oldest)
	}
	cache.set(key, value)
}

const normalizeFenceLine = (line: string) => line.trim().replace(/\\`/g, "`")

export const parseMarkdownFenceOpen = (line: string): MarkdownFenceOpen | null => {
	const match = normalizeFenceLine(line).match(FENCE_OPEN_PATTERN)
	if (!match) return null
	const marker = match[1]!
	const info = (match[2] ?? "").trim()
	const markerChar = marker[0] === "~" ? "~" : "`"
	if (markerChar === "`" && info.includes("`")) return null
	return {
		markerChar,
		markerLength: marker.length,
		filetype: info.length > 0 ? resolveInfoStringFiletype(info) : undefined,
	}
}

export const isMarkdownFenceClose = (line: string, markerChar: "`" | "~", markerLength: number): boolean => {
	const trimmed = normalizeFenceLine(line)
	if (trimmed.length < markerLength) return false
	for (let index = 0; index < trimmed.length; index++) {
		if (trimmed[index] !== markerChar) return false
	}
	return true
}

export const normalizeCodeLine = (line: string): string => line.replace(/\t/g, "  ")

export const extractMarkdownCodeFences = (markdown: string): readonly MarkdownCodeFence[] => {
	const sourceLines = markdown.replace(/\r/g, "").split("\n")
	const fences: MarkdownCodeFence[] = []
	const seen = new Set<string>()
	let openFence: MarkdownFenceOpen | null = null
	let blockLines: string[] = []

	const flushBlock = () => {
		if (!openFence) return
		const filetype = openFence.filetype
		const code = blockLines.join("\n")
		openFence = null
		blockLines = []
		if (!filetype || code.length === 0) return
		const key = rawCacheKey(code, filetype)
		if (seen.has(key)) return
		seen.add(key)
		fences.push({ code, filetype })
	}

	for (const rawLine of sourceLines) {
		if (openFence) {
			if (isMarkdownFenceClose(rawLine, openFence.markerChar, openFence.markerLength)) {
				flushBlock()
				continue
			}
			blockLines.push(normalizeCodeLine(rawLine))
			continue
		}

		const opened = parseMarkdownFenceOpen(rawLine)
		if (opened) {
			openFence = opened
			blockLines = []
		}
	}

	flushBlock()
	return fences
}

const toResolvedStyle = (definition: StyleDefinition | undefined, fallbackFg: string): ResolvedCaptureStyle => ({
	fg: definition?.fg ? rgbToHex(definition.fg) : fallbackFg,
	...(definition?.bold ? { bold: true } : {}),
	...(definition?.italic ? { italic: true } : {}),
	...(definition?.underline ? { underline: true } : {}),
	...(definition?.strikethrough ? { strikethrough: true } : {}),
})

const resolveCaptureStyle = (group: string, definitions: Record<string, StyleDefinition>, fallbackFg: string): ResolvedCaptureStyle => {
	let candidate = group
	while (candidate.length > 0) {
		const definition = definitions[candidate]
		if (definition) return toResolvedStyle(definition, fallbackFg)
		const dotIndex = candidate.lastIndexOf(".")
		if (dotIndex <= 0) break
		candidate = candidate.slice(0, dotIndex)
	}
	return toResolvedStyle(definitions.default, fallbackFg)
}

const captureSpecificity = (group: string): number => {
	let count = 1
	for (let index = 0; index < group.length; index++) {
		if (group[index] === ".") count += 1
	}
	return count
}

const sameSegmentStyle = (left: HighlightedCodeSegment, right: ResolvedCaptureStyle): boolean =>
	left.fg === right.fg &&
	Boolean(left.bold) === Boolean(right.bold) &&
	Boolean(left.italic) === Boolean(right.italic) &&
	Boolean(left.underline) === Boolean(right.underline) &&
	Boolean(left.strikethrough) === Boolean(right.strikethrough)

const appendStyledText = (lines: HighlightedCodeSegment[][], text: string, style: ResolvedCaptureStyle): void => {
	if (text.length === 0) return
	const parts = text.split("\n")
	for (let partIndex = 0; partIndex < parts.length; partIndex++) {
		if (partIndex > 0) lines.push([])
		const part = parts[partIndex]!
		if (part.length === 0) continue
		const currentLine = lines[lines.length - 1]!
		const previous = currentLine[currentLine.length - 1]
		if (previous && sameSegmentStyle(previous, style)) {
			currentLine[currentLine.length - 1] = { ...previous, text: previous.text + part }
			continue
		}
		currentLine.push({ text: part, ...style })
	}
}

export const highlightsToLineSegments = (
	code: string,
	highlights: readonly SimpleHighlight[],
	palette: ResolvedColorPalette = colors,
): readonly (readonly HighlightedCodeSegment[])[] => {
	const definitions = buildSyntaxStyleDefinitions(palette)
	const defaultStyle = toResolvedStyle(definitions.default, palette.text)
	const resolvedStyles = new Map<string, ResolvedCaptureStyle>()
	const styleForGroup = (group: string): ResolvedCaptureStyle => {
		const cached = resolvedStyles.get(group)
		if (cached) return cached
		const resolved = resolveCaptureStyle(group, definitions, defaultStyle.fg)
		resolvedStyles.set(group, resolved)
		return resolved
	}

	const boundaries: HighlightBoundary[] = []
	for (let index = 0; index < highlights.length; index++) {
		const [start, end] = highlights[index]!
		const clampedStart = Math.max(0, Math.min(start, code.length))
		const clampedEnd = Math.max(0, Math.min(end, code.length))
		if (clampedEnd <= clampedStart) continue
		boundaries.push({ offset: clampedStart, type: "start", highlightIndex: index })
		boundaries.push({ offset: clampedEnd, type: "end", highlightIndex: index })
	}

	boundaries.sort((left, right) => {
		if (left.offset !== right.offset) return left.offset - right.offset
		if (left.type !== right.type) return left.type === "end" ? -1 : 1
		return left.highlightIndex - right.highlightIndex
	})

	const lines: HighlightedCodeSegment[][] = [[]]
	const active = new Set<number>()
	let cursor = 0

	const activeStyle = (): ResolvedCaptureStyle => {
		if (active.size === 0) return defaultStyle
		let winnerGroup = ""
		let winnerSpecificity = -1
		let winnerIndex = -1
		for (const index of active) {
			const group = highlights[index]![2]
			const specificity = captureSpecificity(group)
			if (specificity > winnerSpecificity || (specificity === winnerSpecificity && index > winnerIndex)) {
				winnerGroup = group
				winnerSpecificity = specificity
				winnerIndex = index
			}
		}
		return winnerGroup.length > 0 ? styleForGroup(winnerGroup) : defaultStyle
	}

	for (const boundary of boundaries) {
		if (boundary.offset > cursor) {
			appendStyledText(lines, code.slice(cursor, boundary.offset), activeStyle())
			cursor = boundary.offset
		}
		if (boundary.type === "start") {
			active.add(boundary.highlightIndex)
		} else {
			active.delete(boundary.highlightIndex)
		}
	}

	if (cursor < code.length) {
		appendStyledText(lines, code.slice(cursor), activeStyle())
	}

	return lines.map((line) => (line.length > 0 ? line : [{ text: "", fg: defaultStyle.fg }]))
}

export const sliceSegments = (segments: readonly HighlightedCodeSegment[], start: number, end: number, fallbackFg = colors.text): readonly HighlightedCodeSegment[] => {
	if (end <= start) return [{ text: "", fg: fallbackFg }]
	const sliced: HighlightedCodeSegment[] = []
	let offset = 0

	for (const segment of segments) {
		const segmentEnd = offset + segment.text.length
		if (segmentEnd > start && offset < end) {
			const localStart = Math.max(0, start - offset)
			const localEnd = Math.min(segment.text.length, end - offset)
			if (localEnd > localStart) {
				sliced.push({ ...segment, text: segment.text.slice(localStart, localEnd) })
			}
		}
		offset = segmentEnd
		if (offset >= end) break
	}

	return sliced.length > 0 ? sliced : [{ text: "", fg: fallbackFg }]
}

export const getCachedCodeHighlights = (code: string, filetype: string): readonly SimpleHighlight[] | undefined => rawHighlightCache.get(rawCacheKey(code, filetype))

export const requestCodeHighlights = (code: string, filetype: string, client?: MarkdownHighlightClient): Promise<readonly SimpleHighlight[]> => {
	const key = rawCacheKey(code, filetype)
	const cached = rawHighlightCache.get(key)
	if (cached) return Promise.resolve(cached)

	const existing = inFlightHighlights.get(key)
	if (existing) return existing

	const targetClient = client ?? getSyntaxTreeSitterClient()
	const pending = targetClient
		.highlightOnce(code, filetype)
		.then((result) => {
			const highlights = result.highlights ?? []
			setBounded(rawHighlightCache, key, highlights)
			return highlights
		})
		.catch(() => {
			const empty: readonly SimpleHighlight[] = []
			setBounded(rawHighlightCache, key, empty)
			return empty
		})
		.finally(() => {
			inFlightHighlights.delete(key)
		})

	inFlightHighlights.set(key, pending)
	return pending
}

export const getHighlightedCodeLines = (
	code: string,
	filetype: string | undefined,
	options?: { readonly themeKey?: string; readonly palette?: ResolvedColorPalette },
): readonly (readonly HighlightedCodeSegment[])[] | null => {
	if (!filetype || code.length === 0) return null
	const raw = rawHighlightCache.get(rawCacheKey(code, filetype))
	if (!raw || raw.length === 0) return null

	const palette = options?.palette ?? colors
	const themedKey = themedCacheKey(code, filetype, options?.themeKey, palette)
	const cached = themedLinesCache.get(themedKey)
	if (cached) return cached

	const computed = highlightsToLineSegments(code, raw, palette)
	setBounded(themedLinesCache, themedKey, computed)
	return computed
}

export const resetMarkdownHighlightCacheForTests = (): void => {
	rawHighlightCache.clear()
	inFlightHighlights.clear()
	themedLinesCache.clear()
}
