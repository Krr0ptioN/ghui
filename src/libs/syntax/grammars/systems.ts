import type { SyntaxLanguageDefinition } from "@/libs/syntax/types.js"

const C_HIGHLIGHTS_URL = "https://raw.githubusercontent.com/tree-sitter/tree-sitter-c/v0.24.2/queries/highlights.scm"

/**
 * Version-pinned Tree-sitter grammars for Systems and Compiled languages.
 *
 * Deterministic ambiguous extension rules:
 * - `.h` resolves to `c` (C++ headers use `.hpp`, `.hh`, `.hxx`, `.h++`, `.ipp`).
 * - `.m` and `.mm` resolve to `objc` (Objective-C / Objective-C++).
 */
export const SYSTEMS_SYNTAX_LANGUAGES: readonly SyntaxLanguageDefinition[] = [
	{
		filetype: "rust",
		aliases: ["rs"],
		extensions: ["rs"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-rust/releases/download/v0.24.2/tree-sitter-rust.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-rust/v0.24.2/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "go",
		aliases: ["golang"],
		extensions: ["go"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-go/releases/download/v0.25.0/tree-sitter-go.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-go/v0.25.0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "gomod",
		aliases: ["go.mod"],
		basenames: ["go.mod"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/tree-sitter-gomod-orchard@0.5.8/tree-sitter-gomod_orchard.wasm",
			queries: {
				highlights: ["https://cdn.jsdelivr.net/npm/tree-sitter-gomod-orchard@0.5.8/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "gosum",
		aliases: ["go.sum"],
		basenames: ["go.sum"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/tree-sitter-gosum-orchard@0.3.4/tree-sitter-gosum_orchard.wasm",
			queries: {
				highlights: ["https://cdn.jsdelivr.net/npm/tree-sitter-gosum-orchard@0.3.4/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "c",
		// Deterministic mapping: `.h` resolves to C; C++ headers use `.hpp`/`.hh`/`.hxx`/`.h++`.
		extensions: ["c", "h"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-c/releases/download/v0.24.2/tree-sitter-c.wasm",
			queries: {
				highlights: [C_HIGHLIGHTS_URL],
			},
		},
	},
	{
		filetype: "cpp",
		aliases: ["c++", "cc", "cxx", "hpp", "hh", "hxx", "h++"],
		extensions: ["cpp", "cc", "cxx", "c++", "hpp", "hh", "hxx", "h++", "ipp"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-cpp/releases/download/v0.23.4/tree-sitter-cpp.wasm",
			queries: {
				highlights: [C_HIGHLIGHTS_URL, "https://raw.githubusercontent.com/tree-sitter/tree-sitter-cpp/v0.23.4/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "csharp",
		aliases: ["cs", "c#"],
		extensions: ["cs"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-csharp@0.26.7/tree-sitter-csharp.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-c-sharp/d4bbe18103c3380c6454085e589d2610938da142/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "java",
		extensions: ["java"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-java/releases/download/v0.23.5/tree-sitter-java.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-java/v0.23.5/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "kotlin",
		aliases: ["kt", "kts"],
		extensions: ["kt", "kts"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-kotlin@0.26.7/tree-sitter-kotlin.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/fwcd/tree-sitter-kotlin/e1a2d5ad1f61f5740677183cd4125bb071cd2f30/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "swift",
		extensions: ["swift"],
		parser: {
			wasm: "https://github.com/alex-pinkus/tree-sitter-swift/releases/download/0.7.3/tree-sitter-swift.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/alex-pinkus/tree-sitter-swift/0.7.3/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "dart",
		extensions: ["dart"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-dart@0.26.8/tree-sitter-dart.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/UserNobody14/tree-sitter-dart/0038280b774b65c1b89ba7fec50624d8baed9fe1/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "scala",
		aliases: ["sc", "sbt"],
		extensions: ["scala", "sc", "sbt"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-scala@0.26.12/tree-sitter-scala.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-scala/v0.26.15/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "objc",
		aliases: ["objective-c", "objectivec", "obj-c"],
		// Deterministic mapping: both `.m` (Objective-C) and `.mm` (Objective-C++) resolve to `objc`.
		extensions: ["m", "mm"],
		parser: {
			wasm: "https://github.com/tree-sitter-grammars/tree-sitter-objc/releases/download/v3.0.2/tree-sitter-objc.wasm",
			queries: {
				highlights: [C_HIGHLIGHTS_URL, "https://raw.githubusercontent.com/tree-sitter-grammars/tree-sitter-objc/v3.0.2/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "haskell",
		aliases: ["hs"],
		extensions: ["hs"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-haskell/releases/download/v0.24.1/tree-sitter-haskell.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-haskell/v0.24.1/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "ocaml",
		aliases: ["ml", "mli"],
		extensions: ["ml", "mli"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-ocaml/releases/download/v0.26.0/tree-sitter-ocaml.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-ocaml/v0.26.0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "elixir",
		aliases: ["ex", "exs"],
		extensions: ["ex", "exs"],
		parser: {
			wasm: "https://github.com/elixir-lang/tree-sitter-elixir/releases/download/v0.3.5/tree-sitter-elixir.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/elixir-lang/tree-sitter-elixir/v0.3.5/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "erlang",
		aliases: ["erl", "hrl"],
		extensions: ["erl", "hrl", "escript"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-erlang@0.26.10/tree-sitter-erlang.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/WhatsApp/tree-sitter-erlang/0.23.0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "elm",
		extensions: ["elm"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-elm@0.26.5/tree-sitter-elm.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/elm-tooling/tree-sitter-elm/v5.9.4/queries/highlights.scm"],
			},
		},
	},
]
