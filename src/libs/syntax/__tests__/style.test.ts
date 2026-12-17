import { afterEach, describe, expect, test } from "bun:test"
import type { RGBA } from "@opentui/core"
import { createTestRenderer } from "@opentui/core/testing"
import { buildSyntaxStyleDefinitions, createSyntaxStyle } from "@/libs/syntax/index.js"
import { setActiveTheme, setSystemThemeColors, themeDefinitions } from "@/libs/theme/index.js"

const CANONICAL_CAPTURES = [
	"keyword",
	"keyword.import",
	"keyword.return",
	"keyword.function",
	"keyword.operator",
	"keyword.control",
	"keyword.conditional",
	"keyword.repeat",
	"keyword.modifier",
	"keyword.type",
	"keyword.exception",
	"keyword.directive",
	"keyword.storage",
	"string",
	"string.escape",
	"string.regex",
	"string.special",
	"string.special.symbol",
	"string.special.url",
	"character",
	"comment",
	"comment.documentation",
	"comment.todo",
	"comment.note",
	"comment.warning",
	"comment.error",
	"number",
	"number.float",
	"boolean",
	"constant",
	"constant.builtin",
	"constant.macro",
	"function",
	"function.call",
	"function.builtin",
	"function.method",
	"function.method.call",
	"function.macro",
	"constructor",
	"type",
	"type.builtin",
	"type.definition",
	"type.qualifier",
	"variable",
	"variable.builtin",
	"variable.parameter",
	"variable.member",
	"property",
	"field",
	"attribute",
	"attribute.builtin",
	"tag",
	"tag.attribute",
	"tag.delimiter",
	"tag.builtin",
	"operator",
	"bracket",
	"punctuation",
	"punctuation.bracket",
	"punctuation.delimiter",
	"punctuation.special",
	"namespace",
	"module",
	"label",
	"embedded",
	"escape",
	"markup.heading",
	"markup.bold",
	"markup.strong",
	"markup.italic",
	"markup.link",
	"markup.link.url",
	"markup.link.label",
	"markup.raw",
	"markup.raw.inline",
	"markup.raw.block",
	"markup.list",
	"markup.quote",
	"markup.strikethrough",
	"diff.plus",
	"diff.minus",
	"diff.delta",
	"default",
] as const

const rgbaKey = (color: RGBA | undefined) => (color ? `${color.r.toFixed(3)},${color.g.toFixed(3)},${color.b.toFixed(3)},${color.a.toFixed(3)}` : "")

afterEach(() => {
	setActiveTheme("ghui")
})

describe("buildSyntaxStyleDefinitions", () => {
	test("includes all canonical base and dotted capture groups", () => {
		const definitions = buildSyntaxStyleDefinitions()
		for (const capture of CANONICAL_CAPTURES) {
			const style = definitions[capture]
			expect(style, `missing capture "${capture}"`).toBeDefined()
			expect(style?.fg, `missing foreground color for "${capture}"`).toBeDefined()
			expect(style?.fg?.a).toBeGreaterThan(0)
		}
	})

	test("produces valid, distinct foreground colors for every built-in theme", () => {
		for (const theme of themeDefinitions) {
			setActiveTheme(theme.id)
			const definitions = buildSyntaxStyleDefinitions()
			const distinctColors = new Set<string>()

			for (const capture of CANONICAL_CAPTURES) {
				const fg = definitions[capture]?.fg
				expect(fg, `theme "${theme.id}" missing fg for "${capture}"`).toBeDefined()
				expect(fg?.a, `theme "${theme.id}" transparent fg for "${capture}"`).toBeGreaterThan(0)
				distinctColors.add(rgbaKey(fg))
			}

			expect(distinctColors.size, `theme "${theme.id}" should distinguish syntax groups`).toBeGreaterThanOrEqual(5)
		}
	})

	test("updates generated colors when switching themes and updating system terminal colors", () => {
		setActiveTheme("vercel")
		const vercelDark = buildSyntaxStyleDefinitions()

		setActiveTheme("vercel-light")
		const vercelLight = buildSyntaxStyleDefinitions()

		expect(rgbaKey(vercelDark.keyword?.fg)).not.toBe(rgbaKey(vercelLight.keyword?.fg))
		expect(rgbaKey(vercelDark.default?.fg)).not.toBe(rgbaKey(vercelLight.default?.fg))

		setActiveTheme("ghui")
		const ghui = buildSyntaxStyleDefinitions()
		expect(rgbaKey(ghui.keyword?.fg)).not.toBe(rgbaKey(vercelDark.keyword?.fg))

		setActiveTheme("system")
		setSystemThemeColors({
			palette: [
				"#101010",
				"#cc2222",
				"#22aa44",
				"#ccaa22",
				"#2266cc",
				"#aa44aa",
				"#22aaaa",
				"#dddddd",
				"#666666",
				"#ff4444",
				"#44dd66",
				"#ffdd44",
				"#4488ff",
				"#dd66dd",
				"#44dddd",
				"#ffffff",
			],
			defaultForeground: "#f0f0f0",
			defaultBackground: "#101010",
			highlightBackground: null,
			highlightForeground: null,
		})
		const systemDark = buildSyntaxStyleDefinitions()

		setSystemThemeColors({
			palette: [
				"#ffffff",
				"#aa0000",
				"#008800",
				"#886600",
				"#0044aa",
				"#880088",
				"#008888",
				"#222222",
				"#888888",
				"#cc0000",
				"#00aa00",
				"#aa8800",
				"#0066cc",
				"#aa00aa",
				"#00aaaa",
				"#000000",
			],
			defaultForeground: "#111111",
			defaultBackground: "#ffffff",
			highlightBackground: null,
			highlightForeground: null,
		})
		const systemLight = buildSyntaxStyleDefinitions()

		expect(rgbaKey(systemDark.default?.fg)).not.toBe(rgbaKey(systemLight.default?.fg))
		expect(rgbaKey(systemDark.keyword?.fg)).not.toBe(rgbaKey(systemLight.keyword?.fg))
	})
})

describe("createSyntaxStyle", () => {
	test("builds and destroys native SyntaxStyle cleanly across every built-in theme", async () => {
		const setup = await createTestRenderer({ width: 40, height: 10 })
		try {
			for (const theme of themeDefinitions) {
				setActiveTheme(theme.id)
				const syntaxStyle = createSyntaxStyle(setup.renderer.nativeScene)
				try {
					expect(syntaxStyle.getStyleCount()).toBe(CANONICAL_CAPTURES.length)
					for (const capture of CANONICAL_CAPTURES) {
						expect(syntaxStyle.resolveStyleId(capture), `theme "${theme.id}" missing native style "${capture}"`).not.toBeNull()
					}
				} finally {
					syntaxStyle.destroy()
				}
			}
		} finally {
			setup.renderer.destroy()
		}
	})
})
