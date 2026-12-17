import { afterEach, describe, expect, test } from "bun:test"
import { rgbToHex } from "@opentui/core"
import type { PullRequestComment, PullRequestItem } from "@/domain.js"
import {
	buildSyntaxStyleDefinitions,
	extractMarkdownCodeFences,
	requestCodeHighlights,
	resetMarkdownHighlightCacheForTests,
	type MarkdownHighlightClient,
} from "@/libs/syntax/index.js"
import { colors, setActiveTheme } from "@/libs/theme/index.js"
import { commentBodyRows } from "@/modules/items/comments/comments.js"
import { bodyPreview, getDetailHeaderHeight, getDetailJunctionRows, getScrollableDetailBodyHeight, truncateConversationPath } from "@/modules/items/detail/DetailsPane.js"
import { diffStatText } from "@/modules/pull-requests/diff/diff.js"

const pullRequest = (body: string): PullRequestItem => ({
	repository: "owner/repo",
	author: "kitlangton",
	headRefOid: "abc123",
	headRefName: "feature/title",
	baseRefName: "main",
	defaultBranchName: "main",
	number: 1,
	title: "Title",
	body,
	labels: [],
	additions: 1,
	deletions: 1,
	changedFiles: 1,
	state: "open",
	reviewStatus: "none",
	checkStatus: "none",
	checkSummary: null,
	checks: [],
	autoMergeEnabled: false,
	mergeStatus: "unknown",
	detailLoaded: true,
	createdAt: new Date("2026-01-01T00:00:00Z"),
	updatedAt: new Date("2026-01-01T00:00:00Z"),
	closedAt: null,
	url: "https://github.com/owner/repo/pull/1",
})

describe("diffStatText", () => {
	test("uses the active spinner frame while details load", () => {
		expect(diffStatText({ ...pullRequest(""), detailLoaded: false }, "⠹")).toBe("⠹ Loading details")
	})
})

describe("truncateConversationPath", () => {
	test("preserves package and repository segments plus the filename", () => {
		expect(truncateConversationPath("packages/opencode/src/project/bootstrap-service.ts", 45)).toBe("packages/opencode/…/bootstrap-service.ts")
	})

	test("keeps useful trailing directories when they fit", () => {
		expect(truncateConversationPath("packages/opencode/src/project/bootstrap-service.ts", 48)).toBe("packages/opencode/…/project/bootstrap-service.ts")
	})

	test("keeps narrow paths inside the target width", () => {
		const truncated = truncateConversationPath("very-long-top-level-directory/src/file.ts", 12)
		expect(truncated).toHaveLength(12)
		expect(truncated).toBe("…src/file.ts")
	})
})

describe("bodyPreview markdown tables", () => {
	const lineText = (line: ReturnType<typeof bodyPreview>[number]) => line.segments.map((segment) => segment.text).join("")

	test("renders pipe tables without raw markdown separator rows", () => {
		const rows = bodyPreview("| Consumer | Sketch accommodation |\n|---|---|\n| `Session.Service.get` | **typed errors** |", 80, 10)
		const text = rows.map(lineText)

		expect(text[0]).toContain("Consumer")
		expect(text[0]).toContain("Sketch accommodation")
		expect(text[1]).toContain("─┼─")
		expect(text).not.toContain("|---|---|")
		expect(text.join("\n")).toContain("Session.Service.get")
		expect(text.join("\n")).not.toContain("`Session.Service.get`")
		expect(text.join("\n")).not.toContain("**typed errors**")
	})

	test("only parses tables with a separator row", () => {
		const rows = bodyPreview("A | B\nnot a table", 40, 10)
		expect(rows.map(lineText)).toEqual(["A | B", "not a table"])
	})

	test("can truncate table cells instead of wrapping them", () => {
		const rows = bodyPreview("| MCP Server Type | Instances | Process |\n|---|---|---|\n| zai-mcp-server node.exe (via npx) | 10x | cmd.exe -> node.exe |", 42, 10, {
			tableMode: "truncate",
		})
		const text = rows.map(lineText)

		expect(text.slice(0, 3)).toHaveLength(3)
		expect(text[0]).toContain("MCP Server …")
		expect(text[2]).toContain("zai-mcp-ser…")
		expect(text.join("\n")).not.toContain("node.exe (via npx)\n")
	})
})

const comments: readonly PullRequestComment[] = [
	{
		_tag: "comment",
		id: "comment-1",
		author: "kitlangton",
		body: "hello",
		createdAt: new Date("2026-01-01T01:00:00Z"),
		url: null,
	},
]

describe("detail pane junction rows", () => {
	test("keeps comments in the metadata row without adding dividers", () => {
		const pr = pullRequest("Line A\nLine B\nLine C")
		const headerDividerRow = 3

		expect(getDetailJunctionRows({ pullRequest: pr, paneWidth: 60, comments, commentsStatus: "ready" })).toEqual([headerDividerRow])
	})

	test("conflicting pull requests add one compact alert row", () => {
		const base = pullRequest("Line A\nLine B")
		const conflicting = { ...base, mergeStatus: "conflicting" as const }

		expect(getDetailHeaderHeight(conflicting, 60)).toBe(getDetailHeaderHeight(base, 60) + 1)
		expect(getDetailJunctionRows({ pullRequest: conflicting, paneWidth: 60 })).toEqual([4])
	})

	test("conflict alert keeps junction rows aligned with labels, checks, and comments", () => {
		const pr = {
			...pullRequest("Line A\nLine B"),
			mergeStatus: "conflicting" as const,
			labels: [{ name: "bug", color: "#d73a4a" }],
			checks: [{ name: "ci", status: "completed" as const, conclusion: "success" as const }],
		}

		expect(getDetailJunctionRows({ pullRequest: pr, paneWidth: 60, showChecks: true, comments, commentsStatus: "ready" })).toEqual([5, 8])
	})

	test("does not reserve comments space while loading or empty", () => {
		const pr = pullRequest("Line A\nLine B")
		const baseJunctionRows = getDetailJunctionRows({ pullRequest: pr, paneWidth: 60 })
		const baseBodyHeight = getScrollableDetailBodyHeight(pr, 58)

		expect(getDetailJunctionRows({ pullRequest: pr, paneWidth: 60, comments: [], commentsStatus: "loading" })).toEqual(baseJunctionRows)
		expect(getDetailJunctionRows({ pullRequest: pr, paneWidth: 60, comments: [], commentsStatus: "ready" })).toEqual(baseJunctionRows)
		expect(getScrollableDetailBodyHeight(pr, 58)).toBe(baseBodyHeight)
	})

	test("comment metadata does not grow header or body height", () => {
		const pr = pullRequest("Line A\nLine B")
		const baseHeaderHeight = getDetailHeaderHeight(pr, 60, true)
		const baseBodyHeight = getScrollableDetailBodyHeight(pr, 58)

		expect(getDetailHeaderHeight(pr, 60, true, comments, "ready")).toBe(baseHeaderHeight)
		expect(getScrollableDetailBodyHeight(pr, 58)).toBe(baseBodyHeight)
	})
})

describe("markdown code fence syntax highlighting", () => {
	afterEach(() => {
		resetMarkdownHighlightCacheForTests()
		setActiveTheme("ghui")
	})

	const lineText = (line: { readonly segments: readonly { readonly text: string }[] }) => line.segments.map((segment) => segment.text).join("")

	test("renders plain text on first paint and applies language-aware highlights without shifting wrapped layout", async () => {
		const rustCode = 'fn greet_user(name: &str) -> String { format!("hello {}", name) }'
		const markdown = ["Intro paragraph", "", '```rs title="demo.rs"', rustCode, "```"].join("\n")

		const fences = extractMarkdownCodeFences(markdown)
		expect(fences).toEqual([{ code: rustCode, filetype: "rust" }])

		const before = bodyPreview(markdown, 28, 20, { themeKey: "ghui:0" })
		const beforeCodeLines = before.slice(1)
		expect(beforeCodeLines.length).toBeGreaterThan(1)
		expect(beforeCodeLines.every((line) => line.segments.every((segment) => segment.fg === colors.text))).toBe(true)

		let calls = 0
		const mockClient: MarkdownHighlightClient = {
			highlightOnce: async (content, filetype) => {
				calls += 1
				expect(filetype).toBe("rust")
				const fnStart = content.indexOf("fn")
				const strStart = content.indexOf('"hello {}"')
				return {
					highlights: [
						[fnStart, fnStart + 2, "keyword.function"],
						[strStart, strStart + '"hello {}"'.length, "string"],
					],
				}
			},
		}

		await Promise.all([requestCodeHighlights(rustCode, "rust", mockClient), requestCodeHighlights(rustCode, "rust", mockClient)])
		expect(calls).toBe(1)

		const after = bodyPreview(markdown, 28, 20, { themeKey: "ghui:0" })
		const afterCodeLines = after.slice(1)
		expect(afterCodeLines.map(lineText)).toEqual(beforeCodeLines.map(lineText))

		const ghuiStyles = buildSyntaxStyleDefinitions(colors)
		const keywordSegment = afterCodeLines.flatMap((line) => line.segments).find((segment) => segment.text === "fn")
		const stringSegment = afterCodeLines.flatMap((line) => line.segments).find((segment) => segment.text.includes("hello"))
		expect(keywordSegment?.fg).toBe(rgbToHex(ghuiStyles["keyword.function"]!.fg!))
		expect(keywordSegment?.bold).toBe(true)
		expect(stringSegment?.fg).toBe(rgbToHex(ghuiStyles.string!.fg!))

		setActiveTheme("tokyo-night")
		const rethemed = bodyPreview(markdown, 28, 20, { themeKey: "tokyo-night:0" })
		const tokyoStyles = buildSyntaxStyleDefinitions(colors)
		const rethemedKeyword = rethemed
			.slice(1)
			.flatMap((line) => line.segments)
			.find((segment) => segment.text === "fn")
		expect(rethemedKeyword?.fg).toBe(rgbToHex(tokyoStyles["keyword.function"]!.fg!))
		expect(rethemedKeyword?.fg).not.toBe(keywordSegment?.fg)
		expect(calls).toBe(1)
	})

	test("falls back cleanly to plain text for untagged fences, unknown languages, and offline/unavailable grammars", async () => {
		const untagged = ["```", "const x = 1", "```"].join("\n")
		const unknown = ["```totallyunknownlang", "let y = 2", "```"].join("\n")
		const offlineCode = "int main() { return 0; }"
		const offline = ["```cpp", offlineCode, "```"].join("\n")

		expect(extractMarkdownCodeFences(untagged)).toEqual([])

		const untaggedRows = bodyPreview(untagged, 60, 10)
		expect(untaggedRows.map(lineText)).toEqual(["const x = 1"])
		expect(untaggedRows[0]?.segments).toEqual([{ text: "const x = 1", fg: colors.text }])

		const offlineClient: MarkdownHighlightClient = {
			highlightOnce: async () => ({ highlights: [] }),
		}
		await requestCodeHighlights(offlineCode, "cpp", offlineClient)

		const unknownRows = bodyPreview(unknown, 60, 10)
		expect(unknownRows.map(lineText)).toEqual(["let y = 2"])
		expect(unknownRows[0]?.segments).toEqual([{ text: "let y = 2", fg: colors.text }])

		const offlineRows = bodyPreview(offline, 60, 10)
		expect(offlineRows.map(lineText)).toEqual([offlineCode])
		expect(offlineRows[0]?.segments).toEqual([{ text: offlineCode, fg: colors.text }])
	})

	test("highlights fenced code blocks in comment bodies while preserving indentation and wrapping", async () => {
		const code = "  const answer = 42"
		const commentBody = ["Check this snippet:", "```ts", code, "```"].join("\n")

		const before = commentBodyRows({ keyPrefix: "c1", body: commentBody, width: 32, themeKey: "ghui:0" })
		expect(before.map(lineText)).toEqual(["  Check this snippet:", `  ${code}`])

		const mockClient: MarkdownHighlightClient = {
			highlightOnce: async (content, filetype) => {
				expect(filetype).toBe("typescript")
				const kwStart = content.indexOf("const")
				const numStart = content.indexOf("42")
				return {
					highlights: [
						[kwStart, kwStart + 5, "keyword"],
						[numStart, numStart + 2, "number"],
					],
				}
			},
		}

		await requestCodeHighlights(code, "typescript", mockClient)

		const after = commentBodyRows({ keyPrefix: "c1", body: commentBody, width: 32, themeKey: "ghui:0" })
		expect(after.map(lineText)).toEqual(before.map(lineText))

		const styles = buildSyntaxStyleDefinitions(colors)
		const kwSegment = after[1]?.segments.find((segment) => segment.text === "const")
		const numSegment = after[1]?.segments.find((segment) => segment.text === "42")
		expect(kwSegment?.fg).toBe(rgbToHex(styles.keyword!.fg!))
		expect(kwSegment?.bold).toBe(true)
		expect(numSegment?.fg).toBe(rgbToHex(styles.number!.fg!))
	})
})
