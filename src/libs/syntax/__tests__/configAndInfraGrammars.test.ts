import { describe, expect, test } from "bun:test"
import {
	buildSyntaxParserOptions,
	CONFIG_AND_INFRA_SYNTAX_LANGUAGES,
	resolveInfoStringFiletype,
	resolvePathFiletype,
	SYNTAX_LANGUAGES,
	validateSyntaxRegistry,
} from "@/libs/syntax/index.js"

const EXPECTED_CONFIG_AND_INFRA_FILETYPES = [
	"yaml",
	"toml",
	"xml",
	"sql",
	"dockerfile",
	"make",
	"hcl",
	"nix",
	"proto",
	"cmake",
	"ini",
	"diff",
	"latex",
	"prisma",
	"solidity",
] as const

describe("CONFIG_AND_INFRA_SYNTAX_LANGUAGES", () => {
	test("registers all config, data, and infrastructure formats with pinned parser sources and zero registry issues", () => {
		expect(validateSyntaxRegistry(SYNTAX_LANGUAGES)).toEqual([])
		expect(CONFIG_AND_INFRA_SYNTAX_LANGUAGES.map((entry) => entry.filetype)).toEqual([...EXPECTED_CONFIG_AND_INFRA_FILETYPES])

		const parsersByFiletype = new Map(buildSyntaxParserOptions(SYNTAX_LANGUAGES).map((parser) => [parser.filetype, parser]))
		for (const filetype of EXPECTED_CONFIG_AND_INFRA_FILETYPES) {
			const parser = parsersByFiletype.get(filetype)
			expect(parser).toBeDefined()
			expect(parser?.wasm.endsWith(".wasm")).toBe(true)
			expect(parser?.queries.highlights.length).toBeGreaterThan(0)
		}
	})

	test("resolves paths for every config, data, and infrastructure format", () => {
		const cases: readonly (readonly [string, string])[] = [
			["ci/workflow.yml", "yaml"],
			["config/app.yaml", "yaml"],
			["Cargo.toml", "toml"],
			["config/pom.xml", "xml"],
			["assets/logo.svg", "xml"],
			["macos/Info.plist", "xml"],
			["templates/transform.xsl", "xml"],
			["src/App.csproj", "xml"],
			["db/migrations/001_init.sql", "sql"],
			["Dockerfile", "dockerfile"],
			["deploy/Dockerfile.prod", "dockerfile"],
			["Containerfile", "dockerfile"],
			["deploy/Containerfile.dev", "dockerfile"],
			["docker/app.dockerfile", "dockerfile"],
			["docker/service.containerfile", "dockerfile"],
			["Makefile", "make"],
			["GNUmakefile", "make"],
			["mk/rules.mk", "make"],
			["mk/common.mak", "make"],
			["infra/main.tf", "hcl"],
			["infra/vars.tfvars", "hcl"],
			["infra/config.hcl", "hcl"],
			["flake.nix", "nix"],
			["proto/service.proto", "proto"],
			["CMakeLists.txt", "cmake"],
			["nested/CMakeLists.txt", "cmake"],
			["cmake/foo.cmake", "cmake"],
			["config/app.ini", "ini"],
			["setup.cfg", "ini"],
			["etc/nginx.conf", "ini"],
			["src/main/resources/application.properties", "ini"],
			[".env", "ini"],
			[".env.local", "ini"],
			[".env.production", "ini"],
			["changes.diff", "diff"],
			["patches/fix.patch", "diff"],
			["paper/main.tex", "latex"],
			["paper/macros.sty", "latex"],
			["paper/article.cls", "latex"],
			["prisma/schema.prisma", "prisma"],
			["contracts/Token.sol", "solidity"],
		]

		for (const [filePath, expected] of cases) {
			expect(resolvePathFiletype(filePath)).toBe(expected)
		}
	})

	test("resolves markdown fence aliases for config, data, and infrastructure formats", () => {
		const cases: readonly (readonly [string, string])[] = [
			["yaml", "yaml"],
			["yml", "yaml"],
			["toml", "toml"],
			["xml", "xml"],
			["svg", "xml"],
			["plist", "xml"],
			["xsl", "xml"],
			["csproj", "xml"],
			["sql", "sql"],
			["dockerfile", "dockerfile"],
			["docker", "dockerfile"],
			["containerfile", "dockerfile"],
			["make", "make"],
			["makefile", "make"],
			["mk", "make"],
			["hcl", "hcl"],
			["terraform", "hcl"],
			["tf", "hcl"],
			["tfvars", "hcl"],
			["nix", "nix"],
			["proto", "proto"],
			["protobuf", "proto"],
			["cmake", "cmake"],
			["ini", "ini"],
			["cfg", "ini"],
			["conf", "ini"],
			["properties", "ini"],
			["dotenv", "ini"],
			["env", "ini"],
			["diff", "diff"],
			["patch", "diff"],
			["latex", "latex"],
			["tex", "latex"],
			["prisma", "prisma"],
			["solidity", "solidity"],
			["sol", "solidity"],
		]

		for (const [infoString, expected] of cases) {
			expect(resolveInfoStringFiletype(infoString)).toBe(expected)
		}
	})
})
