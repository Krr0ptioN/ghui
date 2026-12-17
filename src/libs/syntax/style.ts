import { parseColor, SyntaxStyle, type NativeResourceOwner, type StyleDefinition } from "@opentui/core"
import { colors, type ResolvedColorPalette } from "@/libs/theme/index.js"

export const buildSyntaxStyleDefinitions = (palette: ResolvedColorPalette = colors): Record<string, StyleDefinition> => {
	const syntax = palette.syntax
	const keyword = parseColor(syntax?.keyword ?? palette.primary)
	const string = parseColor(syntax?.string ?? palette.inlineCode)
	const comment = parseColor(syntax?.comment ?? palette.muted)
	const primitive = parseColor(syntax?.primitive ?? palette.status.review)
	const constant = parseColor(syntax?.constant ?? palette.status.review)
	const fn = parseColor(syntax?.function ?? palette.status.passing)
	const type = parseColor(syntax?.type ?? palette.status.draft)
	const operator = parseColor(syntax?.operator ?? palette.status.failing)
	const variable = parseColor(syntax?.variable ?? palette.text)
	const property = parseColor(syntax?.property ?? palette.status.review)
	const punctuation = parseColor(syntax?.punctuation ?? palette.text)
	const text = parseColor(palette.text)
	const link = parseColor(palette.link)
	const accent = parseColor(palette.accent)
	const inlineCode = parseColor(palette.inlineCode)
	const passing = parseColor(palette.status.passing)
	const failing = parseColor(palette.status.failing)
	const pending = parseColor(palette.status.pending)
	const review = parseColor(palette.status.review)

	return {
		// Keywords
		keyword: { fg: keyword, bold: true },
		"keyword.import": { fg: keyword, bold: true },
		"keyword.return": { fg: keyword, bold: true },
		"keyword.function": { fg: keyword, bold: true },
		"keyword.operator": { fg: operator },
		"keyword.control": { fg: keyword, bold: true },
		"keyword.conditional": { fg: keyword, bold: true },
		"keyword.repeat": { fg: keyword, bold: true },
		"keyword.modifier": { fg: keyword, bold: true },
		"keyword.type": { fg: keyword, bold: true },
		"keyword.exception": { fg: keyword, bold: true },
		"keyword.directive": { fg: keyword, bold: true },
		"keyword.storage": { fg: keyword, bold: true },

		// Strings & characters
		string: { fg: string },
		"string.escape": { fg: constant },
		"string.regex": { fg: constant },
		"string.special": { fg: constant },
		"string.special.symbol": { fg: constant },
		"string.special.url": { fg: link, underline: true },
		character: { fg: string },

		// Comments
		comment: { fg: comment, italic: true },
		"comment.documentation": { fg: comment, italic: true },
		"comment.todo": { fg: pending, bold: true, italic: true },
		"comment.note": { fg: review, bold: true, italic: true },
		"comment.warning": { fg: pending, bold: true, italic: true },
		"comment.error": { fg: failing, bold: true, italic: true },

		// Numbers, booleans & constants
		number: { fg: primitive },
		"number.float": { fg: primitive },
		boolean: { fg: primitive },
		constant: { fg: constant },
		"constant.builtin": { fg: primitive },
		"constant.macro": { fg: constant, bold: true },

		// Functions & constructors
		function: { fg: fn },
		"function.call": { fg: fn },
		"function.builtin": { fg: fn },
		"function.method": { fg: fn },
		"function.method.call": { fg: fn },
		"function.macro": { fg: fn, bold: true },
		constructor: { fg: type },

		// Types
		type: { fg: type },
		"type.builtin": { fg: type },
		"type.definition": { fg: type, bold: true },
		"type.qualifier": { fg: keyword },

		// Variables, properties & fields
		variable: { fg: variable },
		"variable.builtin": { fg: primitive },
		"variable.parameter": { fg: variable, italic: true },
		"variable.member": { fg: property },
		property: { fg: property },
		field: { fg: property },

		// Attributes & tags
		attribute: { fg: type },
		"attribute.builtin": { fg: type },
		tag: { fg: keyword },
		"tag.attribute": { fg: property },
		"tag.delimiter": { fg: punctuation },
		"tag.builtin": { fg: keyword },

		// Operators & punctuation
		operator: { fg: operator },
		bracket: { fg: punctuation },
		punctuation: { fg: punctuation },
		"punctuation.bracket": { fg: punctuation },
		"punctuation.delimiter": { fg: punctuation },
		"punctuation.special": { fg: operator },

		// Namespaces, modules, labels & embedded
		namespace: { fg: type },
		module: { fg: type },
		label: { fg: constant },
		embedded: { fg: text },
		escape: { fg: constant },

		// Markup
		"markup.heading": { fg: accent, bold: true },
		"markup.bold": { fg: text, bold: true },
		"markup.strong": { fg: text, bold: true },
		"markup.italic": { fg: text, italic: true },
		"markup.link": { fg: link, underline: true },
		"markup.link.url": { fg: link, underline: true },
		"markup.link.label": { fg: accent },
		"markup.raw": { fg: inlineCode },
		"markup.raw.inline": { fg: inlineCode },
		"markup.raw.block": { fg: inlineCode },
		"markup.list": { fg: operator },
		"markup.quote": { fg: comment, italic: true },
		"markup.strikethrough": { fg: comment, strikethrough: true },

		// Diff
		"diff.plus": { fg: passing },
		"diff.minus": { fg: failing },
		"diff.delta": { fg: pending },

		// Default
		default: { fg: text },
	}
}

export const createSyntaxStyle = (owner: NativeResourceOwner, palette: ResolvedColorPalette = colors): SyntaxStyle =>
	SyntaxStyle.fromStyles(buildSyntaxStyleDefinitions(palette), owner)
