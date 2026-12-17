import type { SyntaxLanguageDefinition } from "@/libs/syntax/types.js"

/**
 * Version-pinned Tree-sitter grammars for Config, Data, DevOps, and Infrastructure formats.
 *
 * Deterministic canonical mappings:
 * - Terraform (`*.tf`, `*.tfvars`) and HCL (`*.hcl`) share the `hcl` grammar and canonical ID.
 * - INI, properties, and dotenv (`*.ini`, `*.cfg`, `*.conf`, `*.properties`, `.env`, `.env.*`)
 *   share the `ini` grammar and canonical ID.
 */
export const CONFIG_AND_INFRA_SYNTAX_LANGUAGES: readonly SyntaxLanguageDefinition[] = [
	{
		filetype: "yaml",
		aliases: ["yml"],
		extensions: ["yaml", "yml"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-yaml@0.26.5/tree-sitter-yaml.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter-grammars/tree-sitter-yaml/f1790f0a8246a650466bfd342b1c2c373c14b76c/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "toml",
		extensions: ["toml"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-toml@0.26.4/tree-sitter-toml.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter-grammars/tree-sitter-toml/64b56832c2cffe41758f28e05c756a3a98d16f41/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "xml",
		aliases: ["svg", "plist", "xsl", "csproj"],
		extensions: ["xml", "svg", "plist", "xsl", "csproj"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-xml@0.26.6/tree-sitter-xml.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter-grammars/tree-sitter-xml/87cc03f6576036feb5ff083be6e03ad7885e06cd/queries/xml/highlights.scm"],
			},
		},
	},
	{
		filetype: "sql",
		extensions: ["sql"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-sql@0.26.8/tree-sitter-sql.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/DerekStride/tree-sitter-sql/4cd7224bfcf1fee23227c4d626760341c9b26772/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "dockerfile",
		aliases: ["docker", "containerfile"],
		extensions: ["dockerfile", "containerfile"],
		basenames: ["dockerfile", "containerfile"],
		filenamePatterns: [
			{ kind: "prefix", value: "dockerfile." },
			{ kind: "suffix", value: ".dockerfile" },
			{ kind: "prefix", value: "containerfile." },
			{ kind: "suffix", value: ".containerfile" },
		],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-dockerfile@0.26.5/tree-sitter-dockerfile.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/camdencheek/tree-sitter-dockerfile/868e44ce378deb68aac902a9db68ff82d2299dd0/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "make",
		aliases: ["makefile", "mk"],
		extensions: ["mk", "mak"],
		basenames: ["makefile", "gnumakefile"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-make@0.26.4/tree-sitter-make.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter-grammars/tree-sitter-make/5e9e8f8ff3387b0edcaa90f46ddf3629f4cfeb1d/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "hcl",
		aliases: ["terraform", "tf", "tfvars"],
		extensions: ["hcl", "tf", "tfvars"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/tree-sitter-wasm@2.0.5/out/hcl/tree-sitter-hcl.wasm",
			queries: {
				highlights: ["https://cdn.jsdelivr.net/npm/tree-sitter-wasm@2.0.5/out/hcl/highlights.scm"],
			},
		},
	},
	{
		filetype: "nix",
		extensions: ["nix"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-nix@0.26.4/tree-sitter-nix.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/nix-community/tree-sitter-nix/ea1d87f7996be1329ef6555dcacfa63a69bd55c6/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "proto",
		aliases: ["protobuf"],
		extensions: ["proto"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/tree-sitter-wasm@2.0.5/out/proto/tree-sitter-proto.wasm",
			queries: {
				highlights: ["https://cdn.jsdelivr.net/npm/tree-sitter-wasm@2.0.5/out/proto/highlights.scm"],
			},
		},
	},
	{
		filetype: "cmake",
		extensions: ["cmake"],
		basenames: ["cmakelists.txt"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-cmake@0.26.8/tree-sitter-cmake.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/uyha/tree-sitter-cmake/a3ec2b2144daf7132e7ee824d8cab9610523d10f/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "ini",
		aliases: ["cfg", "conf", "properties", "dotenv", "env"],
		extensions: ["ini", "cfg", "conf", "properties", "env"],
		basenames: [".env"],
		filenamePatterns: [{ kind: "prefix", value: ".env." }],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-ini@0.26.5/tree-sitter-ini.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/justinmk/tree-sitter-ini/f0285fe577ad298ad79f8633e643ad60646e3027/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "diff",
		aliases: ["patch"],
		extensions: ["diff", "patch"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-diff@0.26.7/tree-sitter-diff.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/the-mikedavis/tree-sitter-diff/ada384ac7bfc1307f32de474620120add29998fb/queries/highlights.scm"],
			},
		},
	},
	{
		filetype: "latex",
		aliases: ["tex"],
		extensions: ["tex", "sty", "cls"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-latex@0.26.5/tree-sitter-latex.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/leandrocp/lumis/66a233810004912ee447eafe7b0751cf5b58a174/queries/processed/latex/highlights.scm"],
			},
		},
	},
	{
		filetype: "prisma",
		extensions: ["prisma"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/tree-sitter-wasm@2.0.5/out/prisma/tree-sitter-prisma.wasm",
			queries: {
				highlights: ["https://cdn.jsdelivr.net/npm/tree-sitter-wasm@2.0.5/out/prisma/highlights.scm"],
			},
		},
	},
	{
		filetype: "solidity",
		aliases: ["sol"],
		extensions: ["sol"],
		parser: {
			wasm: "https://cdn.jsdelivr.net/npm/@lumis-sh/wasm-solidity@0.26.5/tree-sitter-solidity.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/JoranHonig/tree-sitter-solidity/048fe686cb1fde267243739b8bdbec8fc3a55272/queries/highlights.scm"],
			},
		},
	},
]
