import { describe, expect, test } from "bun:test"
import {
	buildSyntaxParserOptions,
	resolveInfoStringFiletype,
	resolvePathFiletype,
	SYNTAX_LANGUAGES,
	validateSyntaxRegistry,
	WEB_AND_SCRIPTING_SYNTAX_LANGUAGES,
} from "@/libs/syntax/index.js"

const EXPECTED_WEB_AND_SCRIPTING_FILETYPES = [
	"html",
	"css",
	"scss",
	"json",
	"jsonc",
	"astro",
	"svelte",
	"vue",
	"graphql",
	"python",
	"ruby",
	"php",
	"lua",
	"perl",
	"r",
	"julia",
	"bash",
	"fish",
	"powershell",
	"vim",
	"clojure",
	"groovy",
] as const

describe("WEB_AND_SCRIPTING_SYNTAX_LANGUAGES", () => {
	test("registers all web, markup, and scripting languages with pinned parser sources and zero registry issues", () => {
		expect(validateSyntaxRegistry(SYNTAX_LANGUAGES)).toEqual([])
		expect(WEB_AND_SCRIPTING_SYNTAX_LANGUAGES.map((entry) => entry.filetype)).toEqual([...EXPECTED_WEB_AND_SCRIPTING_FILETYPES])

		const parsersByFiletype = new Map(buildSyntaxParserOptions(SYNTAX_LANGUAGES).map((parser) => [parser.filetype, parser]))
		for (const filetype of EXPECTED_WEB_AND_SCRIPTING_FILETYPES) {
			const parser = parsersByFiletype.get(filetype)
			expect(parser).toBeDefined()
			expect(parser?.wasm.endsWith(".wasm")).toBe(true)
			expect(parser?.queries.highlights.length).toBeGreaterThan(0)
		}
	})

	test("preserves built-in js/ts/jsx/tsx/markdown parsers without shadowing and resolves mdx to markdown", () => {
		const builtins = ["javascript", "javascriptreact", "typescript", "typescriptreact", "markdown", "markdown_inline"] as const
		for (const filetype of builtins) {
			const entries = SYNTAX_LANGUAGES.filter((entry) => entry.filetype === filetype)
			expect(entries).toHaveLength(1)
			expect(entries[0]?.builtin).toBe(true)
			expect(entries[0]?.parser).toBeUndefined()
		}

		expect(resolvePathFiletype("src/index.js")).toBe("javascript")
		expect(resolvePathFiletype("src/index.mjs")).toBe("javascript")
		expect(resolvePathFiletype("src/index.cjs")).toBe("javascript")
		expect(resolvePathFiletype("src/Button.jsx")).toBe("javascriptreact")
		expect(resolvePathFiletype("src/app.ts")).toBe("typescript")
		expect(resolvePathFiletype("src/app.mts")).toBe("typescript")
		expect(resolvePathFiletype("src/app.cts")).toBe("typescript")
		expect(resolvePathFiletype("src/App.tsx")).toBe("typescriptreact")
		expect(resolvePathFiletype("src/App.mtsx")).toBe("typescriptreact")
		expect(resolvePathFiletype("src/App.ctsx")).toBe("typescriptreact")
		expect(resolvePathFiletype("README.md")).toBe("markdown")
		expect(resolvePathFiletype("docs/guide.mdx")).toBe("markdown")

		expect(resolveInfoStringFiletype("js")).toBe("javascript")
		expect(resolveInfoStringFiletype("jsx")).toBe("javascriptreact")
		expect(resolveInfoStringFiletype("ts")).toBe("typescript")
		expect(resolveInfoStringFiletype("tsx")).toBe("typescriptreact")
		expect(resolveInfoStringFiletype("md")).toBe("markdown")
		expect(resolveInfoStringFiletype("mdx")).toBe("markdown")
	})

	test("configures verified injection queries for embedded web languages and prepends HTML highlights for Vue and Svelte", () => {
		const parsersByFiletype = new Map(buildSyntaxParserOptions(WEB_AND_SCRIPTING_SYNTAX_LANGUAGES).map((parser) => [parser.filetype, parser]))
		const htmlHighlights = parsersByFiletype.get("html")?.queries.highlights[0]
		expect(htmlHighlights).toBeDefined()

		for (const filetype of ["html", "astro", "svelte", "vue"] as const) {
			const parser = parsersByFiletype.get(filetype)
			expect(parser?.queries.injections?.length).toBeGreaterThan(0)
		}

		expect(parsersByFiletype.get("svelte")?.queries.highlights[0]).toBe(htmlHighlights)
		expect(parsersByFiletype.get("svelte")?.queries.highlights).toHaveLength(2)
		expect(parsersByFiletype.get("svelte")?.injectionMapping?.infoStringMap?.ts).toBe("typescript")

		expect(parsersByFiletype.get("vue")?.queries.highlights[0]).toBe(htmlHighlights)
		expect(parsersByFiletype.get("vue")?.queries.highlights).toHaveLength(2)
		expect(parsersByFiletype.get("vue")?.injectionMapping?.infoStringMap?.ts).toBe("typescript")
	})

	test("resolves paths, extensions, and basenames for every web, markup, and scripting language", () => {
		const cases: readonly (readonly [string, string])[] = [
			["index.html", "html"],
			["legacy/page.htm", "html"],
			["styles/main.css", "css"],
			["styles/theme.scss", "scss"],
			["package.json", "json"],
			["tsconfig.jsonc", "jsonc"],
			["src/pages/index.astro", "astro"],
			["src/Counter.svelte", "svelte"],
			["src/App.vue", "vue"],
			["schema/api.graphql", "graphql"],
			["schema/query.gql", "graphql"],
			["scripts/run.py", "python"],
			["typings/api.pyi", "python"],
			["app/models/user.rb", "ruby"],
			["tasks/build.rake", "ruby"],
			["demo.gemspec", "ruby"],
			["config.ru", "ruby"],
			["Gemfile", "ruby"],
			["Rakefile", "ruby"],
			["ios/Podfile", "ruby"],
			["fastlane/Fastfile", "ruby"],
			["Brewfile", "ruby"],
			["Vagrantfile", "ruby"],
			["public/index.php", "php"],
			["views/layout.phtml", "php"],
			["init.lua", "lua"],
			["bin/parse.pl", "perl"],
			["lib/Util.pm", "perl"],
			["t/basic.t", "perl"],
			["analysis/model.r", "r"],
			["analysis/Model.R", "r"],
			["src/solver.jl", "julia"],
			["scripts/deploy.sh", "bash"],
			["scripts/setup.bash", "bash"],
			["scripts/env.zsh", "bash"],
			["scripts/compat.ksh", "bash"],
			[".bashrc", "bash"],
			[".bash_aliases", "bash"],
			[".zshrc", "bash"],
			[".zlogin", "bash"],
			["config/config.fish", "fish"],
			["scripts/deploy.ps1", "powershell"],
			["modules/Utils.psm1", "powershell"],
			["modules/Utils.psd1", "powershell"],
			["plugin/init.vim", "vim"],
			[".vimrc", "vim"],
			["gvimrc", "vim"],
			["src/core.clj", "clojure"],
			["src/app.cljs", "clojure"],
			["src/shared.cljc", "clojure"],
			["deps.edn", "clojure"],
			["build.gradle", "groovy"],
			["ci/deploy.groovy", "groovy"],
			["Jenkinsfile", "groovy"],
		]

		for (const [filePath, expected] of cases) {
			expect(resolvePathFiletype(filePath)).toBe(expected)
		}
	})

	test("resolves markdown fence aliases for web, markup, and scripting languages", () => {
		const cases: readonly (readonly [string, string])[] = [
			["html", "html"],
			["htm", "html"],
			["css", "css"],
			["scss", "scss"],
			["json", "json"],
			["jsonc", "jsonc"],
			["astro", "astro"],
			["svelte", "svelte"],
			["vue", "vue"],
			["graphql", "graphql"],
			["gql", "graphql"],
			["py", "python"],
			["python3", "python"],
			["rb", "ruby"],
			["ruby", "ruby"],
			["php", "php"],
			["lua", "lua"],
			["pl", "perl"],
			["pm", "perl"],
			["perl", "perl"],
			["r", "r"],
			["rlang", "r"],
			["jl", "julia"],
			["julia", "julia"],
			["sh", "bash"],
			["bash", "bash"],
			["zsh", "bash"],
			["ksh", "bash"],
			["shell", "bash"],
			["shellscript", "bash"],
			["fish", "fish"],
			["ps1", "powershell"],
			["pwsh", "powershell"],
			["powershell", "powershell"],
			["vim", "vim"],
			["vimscript", "vim"],
			["viml", "vim"],
			["clj", "clojure"],
			["cljs", "clojure"],
			["cljc", "clojure"],
			["edn", "clojure"],
			["clojure", "clojure"],
			["groovy", "groovy"],
			["gradle", "groovy"],
			["jenkinsfile", "groovy"],
		]

		for (const [infoString, expected] of cases) {
			expect(resolveInfoStringFiletype(infoString)).toBe(expected)
		}
	})
})
