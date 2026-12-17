import { describe, expect, test } from "bun:test"
import {
	buildSyntaxParserOptions,
	resolveInfoStringFiletype,
	resolvePathFiletype,
	SYNTAX_LANGUAGES,
	SYSTEMS_SYNTAX_LANGUAGES,
	validateSyntaxRegistry,
} from "@/libs/syntax/index.js"

const EXPECTED_SYSTEMS_FILETYPES = [
	"rust",
	"go",
	"gomod",
	"gosum",
	"c",
	"cpp",
	"csharp",
	"java",
	"kotlin",
	"swift",
	"dart",
	"scala",
	"objc",
	"haskell",
	"ocaml",
	"elixir",
	"erlang",
	"elm",
] as const

describe("SYSTEMS_SYNTAX_LANGUAGES", () => {
	test("registers all systems and compiled languages with pinned parser sources and zero registry issues", () => {
		expect(validateSyntaxRegistry(SYNTAX_LANGUAGES)).toEqual([])
		expect(SYSTEMS_SYNTAX_LANGUAGES.map((entry) => entry.filetype)).toEqual([...EXPECTED_SYSTEMS_FILETYPES])

		const parsersByFiletype = new Map(buildSyntaxParserOptions(SYNTAX_LANGUAGES).map((parser) => [parser.filetype, parser]))
		for (const filetype of EXPECTED_SYSTEMS_FILETYPES) {
			const parser = parsersByFiletype.get(filetype)
			expect(parser).toBeDefined()
			expect(parser?.wasm.endsWith(".wasm")).toBe(true)
			expect(parser?.queries.highlights.length).toBeGreaterThan(0)
		}
	})

	test("preserves built-in zig grammar without shadowing", () => {
		const zigEntries = SYNTAX_LANGUAGES.filter((entry) => entry.filetype === "zig")
		expect(zigEntries).toHaveLength(1)
		expect(zigEntries[0]?.builtin).toBe(true)
		expect(zigEntries[0]?.parser).toBeUndefined()
		expect(resolvePathFiletype("src/main.zig")).toBe("zig")
		expect(resolveInfoStringFiletype("zig")).toBe("zig")
	})

	test("includes base C highlights before C++ and Objective-C extension queries", () => {
		const parsersByFiletype = new Map(buildSyntaxParserOptions(SYSTEMS_SYNTAX_LANGUAGES).map((parser) => [parser.filetype, parser]))
		const cHighlights = parsersByFiletype.get("c")?.queries.highlights[0]
		expect(cHighlights).toBeDefined()
		expect(parsersByFiletype.get("cpp")?.queries.highlights[0]).toBe(cHighlights)
		expect(parsersByFiletype.get("cpp")?.queries.highlights).toHaveLength(2)
		expect(parsersByFiletype.get("objc")?.queries.highlights[0]).toBe(cHighlights)
		expect(parsersByFiletype.get("objc")?.queries.highlights).toHaveLength(2)
	})

	test("resolves paths for every systems and compiled language", () => {
		const cases: readonly (readonly [string, string])[] = [
			["src/lib.rs", "rust"],
			["cmd/server/main.go", "go"],
			["go.mod", "gomod"],
			["nested/service/go.mod", "gomod"],
			["go.sum", "gosum"],
			["nested/service/go.sum", "gosum"],
			["src/core.c", "c"],
			["src/engine.cpp", "cpp"],
			["src/engine.cc", "cpp"],
			["src/engine.cxx", "cpp"],
			["src/engine.c++", "cpp"],
			["include/engine.hpp", "cpp"],
			["include/engine.hh", "cpp"],
			["include/engine.hxx", "cpp"],
			["include/engine.h++", "cpp"],
			["include/engine.ipp", "cpp"],
			["src/Program.cs", "csharp"],
			["src/Main.java", "java"],
			["src/App.kt", "kotlin"],
			["build.gradle.kts", "kotlin"],
			["Sources/App/Main.swift", "swift"],
			["lib/main.dart", "dart"],
			["src/main/scala/App.scala", "scala"],
			["build.sbt", "scala"],
			["scripts/task.sc", "scala"],
			["Sources/Greeter.m", "objc"],
			["Sources/Bridge.mm", "objc"],
			["src/Main.hs", "haskell"],
			["lib/parser.ml", "ocaml"],
			["lib/parser.mli", "ocaml"],
			["lib/greeter.ex", "elixir"],
			["test/greeter_test.exs", "elixir"],
			["src/math_util.erl", "erlang"],
			["include/records.hrl", "erlang"],
			["bin/runner.escript", "erlang"],
			["src/Main.elm", "elm"],
		]

		for (const [filePath, expected] of cases) {
			expect(resolvePathFiletype(filePath)).toBe(expected)
		}
	})

	test("resolves ambiguous C/C++/Objective-C extensions deterministically", () => {
		expect(resolvePathFiletype("include/types.h")).toBe("c")
		expect(resolvePathFiletype("include/types.hpp")).toBe("cpp")
		expect(resolvePathFiletype("include/types.hh")).toBe("cpp")
		expect(resolvePathFiletype("include/types.hxx")).toBe("cpp")
		expect(resolvePathFiletype("include/types.h++")).toBe("cpp")
		expect(resolvePathFiletype("ios/AppDelegate.m")).toBe("objc")
		expect(resolvePathFiletype("ios/MetalBridge.mm")).toBe("objc")
	})

	test("resolves markdown fence aliases for systems and compiled languages", () => {
		const cases: readonly (readonly [string, string])[] = [
			["rs", "rust"],
			["rust", "rust"],
			["go", "go"],
			["golang", "go"],
			["go.mod", "gomod"],
			["go.sum", "gosum"],
			["c", "c"],
			["cpp", "cpp"],
			["c++", "cpp"],
			["cc", "cpp"],
			["cxx", "cpp"],
			["hpp", "cpp"],
			["h++", "cpp"],
			["cs", "csharp"],
			["c#", "csharp"],
			["csharp", "csharp"],
			["java", "java"],
			["kt", "kotlin"],
			["kts", "kotlin"],
			["kotlin", "kotlin"],
			["swift", "swift"],
			["dart", "dart"],
			["scala", "scala"],
			["sc", "scala"],
			["sbt", "scala"],
			["objc", "objc"],
			["objective-c", "objc"],
			["objectivec", "objc"],
			["obj-c", "objc"],
			["hs", "haskell"],
			["haskell", "haskell"],
			["ml", "ocaml"],
			["mli", "ocaml"],
			["ocaml", "ocaml"],
			["ex", "elixir"],
			["exs", "elixir"],
			["elixir", "elixir"],
			["erl", "erlang"],
			["hrl", "erlang"],
			["erlang", "erlang"],
			["elm", "elm"],
		]

		for (const [infoString, expected] of cases) {
			expect(resolveInfoStringFiletype(infoString)).toBe(expected)
		}
	})
})
