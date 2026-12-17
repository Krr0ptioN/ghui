import { afterEach, describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import {
	assertValidSyntaxRegistry,
	buildSyntaxParserOptions,
	buildSyntaxStyleDefinitions,
	canonicalizeFiletype,
	createSyntaxStyle,
	resolveInfoStringFiletype,
	resolvePathFiletype,
	SYNTAX_LANGUAGES,
	validateSyntaxRegistry,
} from "@/libs/syntax/index.js"
import { setActiveTheme, setSystemThemeColors, themeDefinitions } from "@/libs/theme/index.js"

const MIN_REQUIRED_LANGUAGES = 50
const LOOKUP_BENCHMARK_ITERATIONS = 2000
const LOOKUP_BENCHMARK_BUDGET_MS = 250

const REPRESENTATIVE_BASENAME_CASES: readonly (readonly [string, string])[] = [
	["CMakeLists.txt", "cmake"],
	["nested/dir/CMakeLists.txt", "cmake"],
	["Makefile", "make"],
	["GNUmakefile", "make"],
	["Gemfile", "ruby"],
	["go.mod", "gomod"],
	["go.sum", "gosum"],
	["justfile", "just"],
	["Dockerfile", "dockerfile"],
	["Containerfile", "dockerfile"],
]

const REPRESENTATIVE_DOTFILE_CASES: readonly (readonly [string, string])[] = [
	[".zshrc", "bash"],
	[".bashrc", "bash"],
	[".bash_profile", "bash"],
	[".env", "ini"],
	["/home/user/.zshrc", "bash"],
	["config/.env", "ini"],
]

const REPRESENTATIVE_COMPOUND_CASES: readonly (readonly [string, string])[] = [
	["Dockerfile.prod", "dockerfile"],
	["deploy/Dockerfile.staging", "dockerfile"],
	["Containerfile.dev", "dockerfile"],
	["app.dockerfile", "dockerfile"],
	["worker.containerfile", "dockerfile"],
	[".env.local", "ini"],
	[".env.production", "ini"],
	["services/api/.env.test", "ini"],
]

const REPRESENTATIVE_INFO_STRING_CASES: readonly (readonly [string, string])[] = [
	["cpp", "cpp"],
	["c++", "cpp"],
	["c", "c"],
	["ts", "typescript"],
	["tsx", "typescriptreact"],
	["js", "javascript"],
	["jsx", "javascriptreact"],
	["rs", "rust"],
	["py", "python"],
	["go", "go"],
	["golang", "go"],
	["sh", "bash"],
	["zsh", "bash"],
	["yml", "yaml"],
	["tf", "hcl"],
	["terraform", "hcl"],
	["cs", "csharp"],
	["c#", "csharp"],
	["rb", "ruby"],
	["kt", "kotlin"],
	["hs", "haskell"],
	["ml", "ocaml"],
	["ex", "elixir"],
	["erl", "erlang"],
	["gql", "graphql"],
	["docker", "dockerfile"],
	["makefile", "make"],
	["protobuf", "proto"],
	["dotenv", "ini"],
	["patch", "diff"],
	["tex", "latex"],
	["sol", "solidity"],
	['ts title="index.ts"', "typescript"],
	["{.cpp}", "cpp"],
	["language-rust", "rust"],
]

const REPRESENTATIVE_EXTENSION_CASES: readonly (readonly [string, string])[] = [
	["src/main.rs", "rust"],
	["cmd/server.go", "go"],
	["src/core.c", "c"],
	["include/core.h", "c"],
	["src/engine.cpp", "cpp"],
	["include/engine.hpp", "cpp"],
	["src/Program.cs", "csharp"],
	["src/Main.java", "java"],
	["src/App.kt", "kotlin"],
	["Sources/App.swift", "swift"],
	["lib/main.dart", "dart"],
	["src/Main.scala", "scala"],
	["src/Bridge.mm", "objc"],
	["src/Lib.hs", "haskell"],
	["src/lib.ml", "ocaml"],
	["lib/app.ex", "elixir"],
	["src/worker.erl", "erlang"],
	["src/Main.elm", "elm"],
	["src/index.zig", "zig"],
	["src/app.ts", "typescript"],
	["src/App.tsx", "typescriptreact"],
	["src/index.js", "javascript"],
	["src/View.jsx", "javascriptreact"],
	["README.md", "markdown"],
	["public/index.html", "html"],
	["styles/main.css", "css"],
	["styles/theme.scss", "scss"],
	["package.json", "json"],
	["tsconfig.jsonc", "jsonc"],
	["src/pages/index.astro", "astro"],
	["src/App.svelte", "svelte"],
	["src/App.vue", "vue"],
	["schema/api.graphql", "graphql"],
	["scripts/build.py", "python"],
	["app/models/user.rb", "ruby"],
	["public/index.php", "php"],
	["init.lua", "lua"],
	["scripts/parse.pl", "perl"],
	["analysis/model.r", "r"],
	["src/solver.jl", "julia"],
	["scripts/deploy.sh", "bash"],
	["config.fish", "fish"],
	["scripts/setup.ps1", "powershell"],
	["plugin/init.vim", "vim"],
	["src/core.clj", "clojure"],
	["build.gradle", "groovy"],
	[".github/workflows/ci.yml", "yaml"],
	["Cargo.toml", "toml"],
	["src/App.csproj", "xml"],
	["db/migrations/001.sql", "sql"],
	["infra/main.tf", "hcl"],
	["infra/prod.tfvars", "hcl"],
	["flake.nix", "nix"],
	["proto/service.proto", "proto"],
	["cmake/Options.cmake", "cmake"],
	["config/app.ini", "ini"],
	["changes/fix.patch", "diff"],
	["paper/main.tex", "latex"],
	["prisma/schema.prisma", "prisma"],
	["contracts/Vault.sol", "solidity"],
]

afterEach(() => {
	setActiveTheme("ghui")
})

describe("50-language syntax verification suite (offline)", () => {
	test("registers at least 50 distinct highlightable languages with zero registry issues", () => {
		expect(validateSyntaxRegistry(SYNTAX_LANGUAGES)).toEqual([])
		expect(() => assertValidSyntaxRegistry(SYNTAX_LANGUAGES)).not.toThrow()

		const uniqueFiletypes = new Set(SYNTAX_LANGUAGES.map((entry) => entry.filetype))
		expect(uniqueFiletypes.size).toBe(SYNTAX_LANGUAGES.length)
		expect(uniqueFiletypes.size).toBeGreaterThanOrEqual(MIN_REQUIRED_LANGUAGES)

		const highlightableLanguages = SYNTAX_LANGUAGES.filter((entry) => entry.builtin === true || entry.parser !== undefined)
		expect(highlightableLanguages.length).toBeGreaterThanOrEqual(MIN_REQUIRED_LANGUAGES)

		const parserOptions = buildSyntaxParserOptions(SYNTAX_LANGUAGES)
		const externalEntries = SYNTAX_LANGUAGES.filter((entry) => entry.parser !== undefined)
		expect(parserOptions.length).toBe(externalEntries.length)
	})

	test("resolves every registered extension, basename, compound pattern, and alias back to its canonical filetype", () => {
		for (const entry of SYNTAX_LANGUAGES) {
			expect(canonicalizeFiletype(entry.filetype), `canonicalize "${entry.filetype}"`).toBe(entry.filetype)
			expect(resolveInfoStringFiletype(entry.filetype), `info string "${entry.filetype}"`).toBe(entry.filetype)

			for (const alias of entry.aliases ?? []) {
				expect(canonicalizeFiletype(alias), `alias "${alias}" -> "${entry.filetype}"`).toBe(entry.filetype)
				expect(resolveInfoStringFiletype(alias), `info string alias "${alias}" -> "${entry.filetype}"`).toBe(entry.filetype)
			}

			for (const extension of entry.extensions ?? []) {
				expect(resolvePathFiletype(`sample/file.${extension}`), `extension ".${extension}" -> "${entry.filetype}"`).toBe(entry.filetype)
			}

			for (const basename of entry.basenames ?? []) {
				expect(resolvePathFiletype(`sample/${basename}`), `basename "${basename}" -> "${entry.filetype}"`).toBe(entry.filetype)
			}

			for (const pattern of entry.filenamePatterns ?? []) {
				const sampleName = pattern.kind === "prefix" ? `${pattern.value}sample` : `sample${pattern.value}`
				expect(resolvePathFiletype(`sample/${sampleName}`), `pattern ${pattern.kind}:"${pattern.value}" -> "${entry.filetype}"`).toBe(entry.filetype)
			}
		}
	})

	test("resolves representative extensions, basenames, dotfiles, compound filenames, and markdown info strings", () => {
		for (const [filePath, expected] of REPRESENTATIVE_EXTENSION_CASES) {
			expect(resolvePathFiletype(filePath), filePath).toBe(expected)
		}

		for (const [filePath, expected] of REPRESENTATIVE_BASENAME_CASES) {
			expect(resolvePathFiletype(filePath), filePath).toBe(expected)
		}

		for (const [filePath, expected] of REPRESENTATIVE_DOTFILE_CASES) {
			expect(resolvePathFiletype(filePath), filePath).toBe(expected)
		}

		for (const [filePath, expected] of REPRESENTATIVE_COMPOUND_CASES) {
			expect(resolvePathFiletype(filePath), filePath).toBe(expected)
		}

		for (const [infoString, expected] of REPRESENTATIVE_INFO_STRING_CASES) {
			expect(resolveInfoStringFiletype(infoString), infoString).toBe(expected)
		}
	})

	test("generates complete canonical SyntaxStyle across every built-in dark, light, and system theme", async () => {
		const darkThemes = themeDefinitions.filter((theme) => theme.tone === "dark" && theme.id !== "system")
		const lightThemes = themeDefinitions.filter((theme) => theme.tone === "light" && theme.id !== "system")
		const systemTheme = themeDefinitions.find((theme) => theme.id === "system")

		expect(darkThemes.length).toBeGreaterThan(0)
		expect(lightThemes.length).toBeGreaterThan(0)
		expect(systemTheme).toBeDefined()

		const baselineKeys = Object.keys(buildSyntaxStyleDefinitions())
		expect(baselineKeys.length).toBeGreaterThan(50)

		const setup = await createTestRenderer({ width: 40, height: 10 })
		try {
			for (const theme of themeDefinitions) {
				setActiveTheme(theme.id)
				if (theme.id === "system") {
					setSystemThemeColors({
						palette: [
							"#111111",
							"#cc3333",
							"#33aa55",
							"#ccaa33",
							"#3377cc",
							"#aa44aa",
							"#33aaaa",
							"#dddddd",
							"#666666",
							"#ff5555",
							"#55dd77",
							"#ffdd55",
							"#5599ff",
							"#dd66dd",
							"#55dddd",
							"#ffffff",
						],
						defaultForeground: "#eeeeee",
						defaultBackground: "#111111",
						highlightBackground: null,
						highlightForeground: null,
					})
				}

				const definitions = buildSyntaxStyleDefinitions()
				expect(Object.keys(definitions).length, `theme "${theme.id}" capture count`).toBe(baselineKeys.length)

				const syntaxStyle = createSyntaxStyle(setup.renderer.nativeScene)
				try {
					expect(syntaxStyle.getStyleCount(), `theme "${theme.id}" native style count`).toBe(baselineKeys.length)
					for (const capture of baselineKeys) {
						expect(syntaxStyle.resolveStyleId(capture), `theme "${theme.id}" missing "${capture}"`).not.toBeNull()
					}
				} finally {
					syntaxStyle.destroy()
				}
			}
		} finally {
			setup.renderer.destroy()
		}
	})

	test("resolves 2,000+ path and markdown info-string lookups within performance budget", () => {
		const pathInputs = [
			...REPRESENTATIVE_EXTENSION_CASES.map(([filePath]) => filePath),
			...REPRESENTATIVE_BASENAME_CASES.map(([filePath]) => filePath),
			...REPRESENTATIVE_DOTFILE_CASES.map(([filePath]) => filePath),
			...REPRESENTATIVE_COMPOUND_CASES.map(([filePath]) => filePath),
		]
		const infoInputs = REPRESENTATIVE_INFO_STRING_CASES.map(([infoString]) => infoString)

		let resolvedCount = 0
		const start = performance.now()
		for (let index = 0; index < LOOKUP_BENCHMARK_ITERATIONS; index += 1) {
			const filePath = pathInputs[index % pathInputs.length]
			const infoString = infoInputs[index % infoInputs.length]
			if (filePath && resolvePathFiletype(filePath)) resolvedCount += 1
			if (infoString && resolveInfoStringFiletype(infoString)) resolvedCount += 1
		}
		const elapsedMs = performance.now() - start

		expect(resolvedCount).toBe(LOOKUP_BENCHMARK_ITERATIONS * 2)
		expect(elapsedMs).toBeLessThan(LOOKUP_BENCHMARK_BUDGET_MS)
	})
})
