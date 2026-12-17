import { afterEach, describe, expect, test } from "bun:test"
import type { FiletypeParserOptions } from "@opentui/core"
import {
	assertValidSyntaxRegistry,
	buildSyntaxParserOptions,
	registerSyntaxParsers,
	resetSyntaxParserRegistrationForTests,
	resolveInfoStringFiletype,
	resolvePathFiletype,
	SYNTAX_LANGUAGES,
	validateSyntaxRegistry,
	type SyntaxLanguageDefinition,
} from "@/libs/syntax/index.js"

afterEach(() => {
	resetSyntaxParserRegistrationForTests()
})

describe("resolvePathFiletype", () => {
	test("resolves standard and extended language extensions", () => {
		expect(resolvePathFiletype("src/app.ts")).toBe("typescript")
		expect(resolvePathFiletype("src/App.tsx")).toBe("typescriptreact")
		expect(resolvePathFiletype("src/index.js")).toBe("javascript")
		expect(resolvePathFiletype("src/Button.jsx")).toBe("javascriptreact")
		expect(resolvePathFiletype("scripts/run.py")).toBe("python")
		expect(resolvePathFiletype("src/lib.rs")).toBe("rust")
		expect(resolvePathFiletype("cmd/main.go")).toBe("go")
		expect(resolvePathFiletype("include/core.h")).toBe("c")
		expect(resolvePathFiletype("src/core.c")).toBe("c")
		expect(resolvePathFiletype("src/engine.cpp")).toBe("cpp")
		expect(resolvePathFiletype("src/engine.hpp")).toBe("cpp")
		expect(resolvePathFiletype("src/engine.cc")).toBe("cpp")
		expect(resolvePathFiletype("src/Program.cs")).toBe("csharp")
		expect(resolvePathFiletype("scripts/deploy.zsh")).toBe("bash")
		expect(resolvePathFiletype("scripts/init.fish")).toBe("fish")
		expect(resolvePathFiletype("config/settings.jsonc")).toBe("jsonc")
		expect(resolvePathFiletype("infra/main.tf")).toBe("terraform")
		expect(resolvePathFiletype("infra/prod.tfvars")).toBe("terraform")
		expect(resolvePathFiletype("flake.nix")).toBe("nix")
		expect(resolvePathFiletype("api/service.proto")).toBe("proto")
		expect(resolvePathFiletype("api/schema.graphql")).toBe("graphql")
		expect(resolvePathFiletype("api/query.gql")).toBe("graphql")
		expect(resolvePathFiletype("prisma/schema.prisma")).toBe("prisma")
		expect(resolvePathFiletype("contracts/Token.sol")).toBe("solidity")
		expect(resolvePathFiletype("cmake/FindFoo.cmake")).toBe("cmake")
		expect(resolvePathFiletype("tasks/build.just")).toBe("just")
	})

	test("resolves exact basenames and dotfiles case-insensitively", () => {
		expect(resolvePathFiletype("CMakeLists.txt")).toBe("cmake")
		expect(resolvePathFiletype("nested/dir/CMakeLists.txt")).toBe("cmake")
		expect(resolvePathFiletype("justfile")).toBe("just")
		expect(resolvePathFiletype("Justfile")).toBe("just")
		expect(resolvePathFiletype("go.mod")).toBe("gomod")
		expect(resolvePathFiletype("go.sum")).toBe("gosum")
		expect(resolvePathFiletype("Dockerfile")).toBe("dockerfile")
		expect(resolvePathFiletype("Makefile")).toBe("make")
		expect(resolvePathFiletype("GNUmakefile")).toBe("make")
		expect(resolvePathFiletype("Jenkinsfile")).toBe("groovy")
		expect(resolvePathFiletype(".zshrc")).toBe("bash")
		expect(resolvePathFiletype(".bashrc")).toBe("bash")
		expect(resolvePathFiletype(".bash_profile")).toBe("bash")
		expect(resolvePathFiletype(".env")).toBe("dotenv")
	})

	test("resolves compound filename patterns and windows paths", () => {
		expect(resolvePathFiletype("Dockerfile.prod")).toBe("dockerfile")
		expect(resolvePathFiletype("deploy/Dockerfile.dev")).toBe("dockerfile")
		expect(resolvePathFiletype("app.dockerfile")).toBe("dockerfile")
		expect(resolvePathFiletype("service.containerfile")).toBe("dockerfile")
		expect(resolvePathFiletype(".env.local")).toBe("dotenv")
		expect(resolvePathFiletype(".env.production")).toBe("dotenv")
		expect(resolvePathFiletype("src\\native\\engine.cpp")).toBe("cpp")
		expect(resolvePathFiletype("infra\\Dockerfile.prod")).toBe("dockerfile")
	})

	test("returns undefined for empty paths, directory paths, and incomplete compound names", () => {
		expect(resolvePathFiletype("")).toBeUndefined()
		expect(resolvePathFiletype("src/")).toBeUndefined()
		expect(resolvePathFiletype("Dockerfile.")).toBeUndefined()
		expect(resolvePathFiletype(".env.")).toBeUndefined()
	})
})

describe("resolveInfoStringFiletype", () => {
	test("normalizes common fence aliases and metadata suffixes", () => {
		expect(resolveInfoStringFiletype("ts")).toBe("typescript")
		expect(resolveInfoStringFiletype("tsx")).toBe("typescriptreact")
		expect(resolveInfoStringFiletype("js")).toBe("javascript")
		expect(resolveInfoStringFiletype("jsx")).toBe("javascriptreact")
		expect(resolveInfoStringFiletype("py")).toBe("python")
		expect(resolveInfoStringFiletype("rs")).toBe("rust")
		expect(resolveInfoStringFiletype("sh")).toBe("bash")
		expect(resolveInfoStringFiletype("zsh")).toBe("bash")
		expect(resolveInfoStringFiletype("shell")).toBe("bash")
		expect(resolveInfoStringFiletype("yml")).toBe("yaml")
		expect(resolveInfoStringFiletype("tf")).toBe("terraform")
		expect(resolveInfoStringFiletype("cs")).toBe("csharp")
		expect(resolveInfoStringFiletype("c#")).toBe("csharp")
		expect(resolveInfoStringFiletype("cpp")).toBe("cpp")
		expect(resolveInfoStringFiletype("c++")).toBe("cpp")
		expect(resolveInfoStringFiletype("cc")).toBe("cpp")
		expect(resolveInfoStringFiletype("cxx")).toBe("cpp")
		expect(resolveInfoStringFiletype("hpp")).toBe("cpp")
		expect(resolveInfoStringFiletype("c")).toBe("c")
		expect(resolveInfoStringFiletype("golang")).toBe("go")
		expect(resolveInfoStringFiletype("docker")).toBe("dockerfile")
		expect(resolveInfoStringFiletype('ts title="foo.ts"')).toBe("typescript")
		expect(resolveInfoStringFiletype(".ts")).toBe("typescript")
		expect(resolveInfoStringFiletype("{.tsx}")).toBe("typescriptreact")
		expect(resolveInfoStringFiletype("language-rust")).toBe("rust")
		expect(resolveInfoStringFiletype("  CPP  ")).toBe("cpp")
	})

	test("returns undefined for empty or whitespace info strings", () => {
		expect(resolveInfoStringFiletype("")).toBeUndefined()
		expect(resolveInfoStringFiletype("   \t\n  ")).toBeUndefined()
	})

	test("produces consistent canonical IDs across path and fence resolvers", () => {
		expect(resolvePathFiletype("Component.tsx")).toBe(resolveInfoStringFiletype("tsx"))
		expect(resolvePathFiletype("main.ts")).toBe(resolveInfoStringFiletype("ts"))
		expect(resolvePathFiletype("main.cpp")).toBe(resolveInfoStringFiletype("c++"))
		expect(resolvePathFiletype("main.hpp")).toBe(resolveInfoStringFiletype("cpp"))
		expect(resolvePathFiletype("main.cc")).toBe(resolveInfoStringFiletype("cc"))
		expect(resolvePathFiletype("lib.rs")).toBe(resolveInfoStringFiletype("rs"))
		expect(resolvePathFiletype("lib.rs")).toBe(resolveInfoStringFiletype("rust"))
		expect(resolvePathFiletype("main.c")).toBe(resolveInfoStringFiletype("c"))
		expect(resolvePathFiletype("main.h")).toBe(resolveInfoStringFiletype("c"))
		expect(resolvePathFiletype("script.zsh")).toBe(resolveInfoStringFiletype("sh"))
	})
})

describe("validateSyntaxRegistry", () => {
	test("accepts the built-in SYNTAX_LANGUAGES registry with no issues", () => {
		expect(validateSyntaxRegistry(SYNTAX_LANGUAGES)).toEqual([])
		expect(() => assertValidSyntaxRegistry(SYNTAX_LANGUAGES)).not.toThrow()
	})

	test("detects duplicate canonical filetypes and malformed IDs", () => {
		const entries: readonly SyntaxLanguageDefinition[] = [{ filetype: "rust", extensions: ["rs"] }, { filetype: "rust", aliases: ["rs"] }, { filetype: "Bad ID" }, { filetype: "" }]

		const codes = validateSyntaxRegistry(entries).map((issue) => issue.code)
		expect(codes).toContain("duplicate-filetype")
		expect(codes).toContain("invalid-filetype")
	})

	test("detects conflicting aliases, extensions, basenames, and filename patterns", () => {
		const entries: readonly SyntaxLanguageDefinition[] = [
			{
				filetype: "alpha",
				aliases: ["shared", "beta"],
				extensions: ["ext", ".dotted"],
				basenames: ["sharedfile"],
				filenamePatterns: [{ kind: "prefix", value: "foo." }],
			},
			{
				filetype: "beta",
				aliases: ["shared"],
				extensions: ["ext"],
				basenames: ["sharedfile"],
				filenamePatterns: [{ kind: "prefix", value: "foo." }],
			},
		]

		const codes = validateSyntaxRegistry(entries).map((issue) => issue.code)
		expect(codes).toContain("conflicting-alias")
		expect(codes).toContain("invalid-extension")
		expect(codes).toContain("conflicting-extension")
		expect(codes).toContain("conflicting-basename")
		expect(codes).toContain("conflicting-filename-pattern")
	})

	test("detects malformed and unpinned parser sources", () => {
		const entries: readonly SyntaxLanguageDefinition[] = [
			{
				filetype: "unpinned",
				parser: {
					wasm: "https://github.com/org/repo/releases/latest/download/tree-sitter-foo.wasm",
					queries: {
						highlights: ["https://raw.githubusercontent.com/org/repo/main/queries/highlights.scm"],
						injections: ["https://raw.githubusercontent.com/org/repo/master/queries/injections.scm"],
					},
				},
			},
			{
				filetype: "malformed",
				parser: {
					wasm: "",
					queries: {
						highlights: [],
					},
				},
			},
		]

		const issues = validateSyntaxRegistry(entries)
		expect(issues.filter((issue) => issue.code === "unpinned-parser-source")).toHaveLength(3)
		expect(issues.filter((issue) => issue.code === "invalid-parser-source")).toHaveLength(2)
	})
})

describe("registerSyntaxParsers", () => {
	test("builds OpenTUI parser options only for entries with explicit parser descriptors", () => {
		const expectedCount = SYNTAX_LANGUAGES.filter((entry) => entry.parser !== undefined).length
		const parsers = buildSyntaxParserOptions(SYNTAX_LANGUAGES)
		expect(parsers).toHaveLength(expectedCount)
		expect(parsers.find((parser) => parser.filetype === "bash")).toEqual({
			filetype: "bash",
			aliases: ["sh", "shell", "zsh", "ksh", "shellscript"],
			wasm: "https://github.com/tree-sitter/tree-sitter-bash/releases/download/v0.25.1/tree-sitter-bash.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-bash/v0.25.1/queries/highlights.scm"],
			},
		})
	})

	test("delegates cleanly to addParsers without duplicate default registrations", () => {
		const expectedCount = SYNTAX_LANGUAGES.filter((entry) => entry.parser !== undefined).length
		const calls: FiletypeParserOptions[][] = []
		const registered = registerSyntaxParsers({
			addParsers: (parsers) => {
				calls.push(parsers)
			},
		})

		expect(calls).toHaveLength(1)
		expect(registered).toHaveLength(expectedCount)
		expect(calls[0]?.some((parser) => parser.filetype === "bash")).toBe(true)

		const firstDefault = registerSyntaxParsers()
		const secondDefault = registerSyntaxParsers()
		expect(firstDefault).toHaveLength(expectedCount)
		expect(secondDefault).toEqual([])
	})

	test("throws before registering when given an invalid custom registry", () => {
		let called = false
		expect(() =>
			registerSyntaxParsers({
				languages: [
					{
						filetype: "broken",
						parser: {
							wasm: "https://raw.githubusercontent.com/org/repo/main/broken.wasm",
							queries: { highlights: ["https://raw.githubusercontent.com/org/repo/v1.0.0/highlights.scm"] },
						},
					},
				],
				addParsers: () => {
					called = true
				},
			}),
		).toThrow(/unpinned-parser-source/)
		expect(called).toBe(false)
	})
})
