import type { FiletypeParserOptions } from "@opentui/core"
import type { SyntaxLanguageDefinition, SyntaxParserDescriptor, SyntaxRegistryIssue } from "@/libs/syntax/types.js"

const CANONICAL_FILETYPE_PATTERN = /^[a-z0-9][a-z0-9_-]*$/
const WHITESPACE_PATTERN = /\s/
const UNPINNED_URL_SEGMENTS = ["/main/", "/master/", "/head/", "/latest/", "/refs/heads/main/", "/refs/heads/master/", "/releases/latest/"]

export const SYNTAX_LANGUAGES: readonly SyntaxLanguageDefinition[] = [
	// OpenTUI built-in grammars
	{
		filetype: "javascript",
		builtin: true,
		aliases: ["js", "mjs", "cjs", "node"],
		extensions: ["js", "mjs", "cjs"],
	},
	{
		filetype: "javascriptreact",
		builtin: true,
		aliases: ["jsx"],
		extensions: ["jsx"],
	},
	{
		filetype: "typescript",
		builtin: true,
		aliases: ["ts", "mts", "cts"],
		extensions: ["ts", "mts", "cts"],
	},
	{
		filetype: "typescriptreact",
		builtin: true,
		aliases: ["tsx"],
		extensions: ["tsx"],
	},
	{
		filetype: "markdown",
		builtin: true,
		aliases: ["md", "mkd"],
		extensions: ["md", "markdown", "mkd"],
	},
	{
		filetype: "markdown_inline",
		builtin: true,
	},
	{
		filetype: "zig",
		builtin: true,
		extensions: ["zig"],
	},

	// Registered external grammars (bulk batches added in #61, #62, #63)
	{
		filetype: "bash",
		aliases: ["sh", "shell", "zsh", "ksh", "shellscript"],
		extensions: ["sh", "bash", "zsh", "ksh"],
		basenames: [".bashrc", ".bash_profile", ".bash_logout", ".zshrc", ".zprofile", ".zshenv", ".profile", ".kshrc", ".shrc"],
		parser: {
			wasm: "https://github.com/tree-sitter/tree-sitter-bash/releases/download/v0.25.1/tree-sitter-bash.wasm",
			queries: {
				highlights: ["https://raw.githubusercontent.com/tree-sitter/tree-sitter-bash/v0.25.1/queries/highlights.scm"],
			},
		},
	},

	// Declarative language metadata & resolver mappings (grammars attached in #61, #62, #63)
	{
		filetype: "python",
		aliases: ["py", "python3"],
		extensions: ["py", "pyi", "pyw"],
	},
	{
		filetype: "rust",
		aliases: ["rs"],
		extensions: ["rs"],
	},
	{
		filetype: "go",
		aliases: ["golang"],
		extensions: ["go"],
	},
	{
		filetype: "gomod",
		aliases: ["go.mod"],
		basenames: ["go.mod"],
	},
	{
		filetype: "gosum",
		aliases: ["go.sum"],
		basenames: ["go.sum"],
	},
	{
		filetype: "c",
		extensions: ["c", "h"],
	},
	{
		filetype: "cpp",
		aliases: ["c++", "cc", "cxx", "hpp", "hh", "hxx"],
		extensions: ["cpp", "cc", "cxx", "hpp", "hh", "hxx", "ipp"],
	},
	{
		filetype: "csharp",
		aliases: ["cs", "c#"],
		extensions: ["cs"],
	},
	{
		filetype: "java",
		extensions: ["java"],
	},
	{
		filetype: "kotlin",
		aliases: ["kt", "kts"],
		extensions: ["kt", "kts"],
	},
	{
		filetype: "swift",
		extensions: ["swift"],
	},
	{
		filetype: "ruby",
		aliases: ["rb"],
		extensions: ["rb", "rake", "gemspec"],
		basenames: ["gemfile", "rakefile"],
	},
	{
		filetype: "php",
		extensions: ["php"],
	},
	{
		filetype: "lua",
		extensions: ["lua"],
	},
	{
		filetype: "fish",
		extensions: ["fish"],
	},
	{
		filetype: "html",
		aliases: ["htm"],
		extensions: ["html", "htm"],
	},
	{
		filetype: "css",
		extensions: ["css"],
	},
	{
		filetype: "scss",
		extensions: ["scss"],
	},
	{
		filetype: "xml",
		extensions: ["xml", "svg", "plist"],
	},
	{
		filetype: "json",
		extensions: ["json"],
	},
	{
		filetype: "jsonc",
		extensions: ["jsonc"],
	},
	{
		filetype: "yaml",
		aliases: ["yml"],
		extensions: ["yaml", "yml"],
	},
	{
		filetype: "toml",
		extensions: ["toml"],
	},
	{
		filetype: "sql",
		extensions: ["sql"],
	},
	{
		filetype: "mdx",
		extensions: ["mdx"],
	},
	{
		filetype: "dockerfile",
		aliases: ["docker"],
		extensions: ["dockerfile"],
		basenames: ["dockerfile", "containerfile"],
		filenamePatterns: [
			{ kind: "prefix", value: "dockerfile." },
			{ kind: "suffix", value: ".dockerfile" },
			{ kind: "prefix", value: "containerfile." },
			{ kind: "suffix", value: ".containerfile" },
		],
	},
	{
		filetype: "make",
		aliases: ["makefile", "mk"],
		extensions: ["mk", "mak"],
		basenames: ["makefile", "gnumakefile"],
	},
	{
		filetype: "cmake",
		extensions: ["cmake"],
		basenames: ["cmakelists.txt"],
	},
	{
		filetype: "just",
		aliases: ["justfile"],
		extensions: ["just"],
		basenames: ["justfile", ".justfile"],
	},
	{
		filetype: "terraform",
		aliases: ["tf", "tfvars"],
		extensions: ["tf", "tfvars"],
	},
	{
		filetype: "hcl",
		extensions: ["hcl"],
	},
	{
		filetype: "nix",
		extensions: ["nix"],
	},
	{
		filetype: "proto",
		aliases: ["protobuf"],
		extensions: ["proto"],
	},
	{
		filetype: "graphql",
		aliases: ["gql"],
		extensions: ["graphql", "gql"],
	},
	{
		filetype: "prisma",
		extensions: ["prisma"],
	},
	{
		filetype: "solidity",
		aliases: ["sol"],
		extensions: ["sol"],
	},
	{
		filetype: "groovy",
		aliases: ["jenkinsfile"],
		extensions: ["groovy", "gradle"],
		basenames: ["jenkinsfile"],
	},
	{
		filetype: "dotenv",
		aliases: ["env"],
		extensions: ["env"],
		basenames: [".env"],
		filenamePatterns: [{ kind: "prefix", value: ".env." }],
	},
]

const isRemoteUrl = (source: string) => source.startsWith("http://") || source.startsWith("https://")

const hasUnpinnedUrlSegment = (source: string) => {
	const lowered = source.toLowerCase()
	return UNPINNED_URL_SEGMENTS.some((segment) => lowered.includes(segment))
}

const stripUrlQueryAndHash = (source: string) => {
	const queryIndex = source.indexOf("?")
	const hashIndex = source.indexOf("#")
	const endIndex = queryIndex >= 0 && hashIndex >= 0 ? Math.min(queryIndex, hashIndex) : queryIndex >= 0 ? queryIndex : hashIndex
	return endIndex >= 0 ? source.slice(0, endIndex) : source
}

const validateSourceLocation = (filetype: string, field: string, source: string, expectedExtension: ".wasm" | ".scm"): SyntaxRegistryIssue | null => {
	const trimmed = source.trim()
	if (trimmed.length === 0 || trimmed !== source) {
		return {
			code: "invalid-parser-source",
			filetype,
			message: `${field} must be a non-empty trimmed path or URL`,
		}
	}

	const pathWithoutQuery = stripUrlQueryAndHash(source).toLowerCase()
	if (!pathWithoutQuery.endsWith(expectedExtension)) {
		return {
			code: "invalid-parser-source",
			filetype,
			message: `${field} must end with ${expectedExtension}: ${source}`,
		}
	}

	if (isRemoteUrl(source) && hasUnpinnedUrlSegment(source)) {
		return {
			code: "unpinned-parser-source",
			filetype,
			message: `${field} must reference a pinned tag or commit rather than a moving branch or latest release: ${source}`,
		}
	}

	return null
}

const validateParserDescriptor = (filetype: string, parser: SyntaxParserDescriptor): readonly SyntaxRegistryIssue[] => {
	const issues: SyntaxRegistryIssue[] = []
	const wasmIssue = validateSourceLocation(filetype, "parser.wasm", parser.wasm, ".wasm")
	if (wasmIssue) issues.push(wasmIssue)

	if (parser.queries.highlights.length === 0) {
		issues.push({
			code: "invalid-parser-source",
			filetype,
			message: "parser.queries.highlights must include at least one highlight query source",
		})
	}

	for (const query of parser.queries.highlights) {
		const issue = validateSourceLocation(filetype, "parser.queries.highlights", query, ".scm")
		if (issue) issues.push(issue)
	}

	if (parser.queries.injections) {
		for (const query of parser.queries.injections) {
			const issue = validateSourceLocation(filetype, "parser.queries.injections", query, ".scm")
			if (issue) issues.push(issue)
		}
	}

	return issues
}

const isValidToken = (value: string) => value.length > 0 && value === value.trim() && value === value.toLowerCase() && !WHITESPACE_PATTERN.test(value)

export const validateSyntaxRegistry = (entries: readonly SyntaxLanguageDefinition[]): readonly SyntaxRegistryIssue[] => {
	const issues: SyntaxRegistryIssue[] = []
	const canonicalFiletypes = new Set<string>()
	const aliasOwners = new Map<string, string>()
	const extensionOwners = new Map<string, string>()
	const basenameOwners = new Map<string, string>()
	const patternOwners = new Map<string, string>()

	for (const entry of entries) {
		const filetype = entry.filetype
		if (!CANONICAL_FILETYPE_PATTERN.test(filetype)) {
			issues.push({
				code: "invalid-filetype",
				filetype,
				message: `Invalid canonical filetype ID "${filetype}" (must be lowercase alphanumeric with "_" or "-")`,
			})
			continue
		}

		if (canonicalFiletypes.has(filetype)) {
			issues.push({
				code: "duplicate-filetype",
				filetype,
				message: `Duplicate canonical filetype ID "${filetype}"`,
			})
			continue
		}

		canonicalFiletypes.add(filetype)
	}

	for (const entry of entries) {
		const filetype = entry.filetype
		if (!CANONICAL_FILETYPE_PATTERN.test(filetype)) continue

		for (const alias of entry.aliases ?? []) {
			if (!isValidToken(alias)) {
				issues.push({
					code: "invalid-alias",
					filetype,
					message: `Alias "${alias}" for "${filetype}" must be non-empty, lowercase, and contain no whitespace`,
				})
				continue
			}

			if (canonicalFiletypes.has(alias) && alias !== filetype) {
				issues.push({
					code: "conflicting-alias",
					filetype,
					message: `Alias "${alias}" for "${filetype}" conflicts with canonical filetype "${alias}"`,
				})
				continue
			}

			const existingOwner = aliasOwners.get(alias)
			if (existingOwner && existingOwner !== filetype) {
				issues.push({
					code: "conflicting-alias",
					filetype,
					message: `Alias "${alias}" conflicts between "${existingOwner}" and "${filetype}"`,
				})
				continue
			}

			aliasOwners.set(alias, filetype)
		}

		for (const extension of entry.extensions ?? []) {
			if (!isValidToken(extension) || extension.startsWith(".") || extension.includes("/") || extension.includes("\\")) {
				issues.push({
					code: "invalid-extension",
					filetype,
					message: `Extension "${extension}" for "${filetype}" must be dotless, lowercase, and contain no path separators`,
				})
				continue
			}

			const existingOwner = extensionOwners.get(extension)
			if (existingOwner && existingOwner !== filetype) {
				issues.push({
					code: "conflicting-extension",
					filetype,
					message: `Extension "${extension}" conflicts between "${existingOwner}" and "${filetype}"`,
				})
				continue
			}

			extensionOwners.set(extension, filetype)
		}

		for (const basename of entry.basenames ?? []) {
			if (!isValidToken(basename) || basename.includes("/") || basename.includes("\\")) {
				issues.push({
					code: "invalid-basename",
					filetype,
					message: `Basename "${basename}" for "${filetype}" must be lowercase and contain no path separators`,
				})
				continue
			}

			const existingOwner = basenameOwners.get(basename)
			if (existingOwner && existingOwner !== filetype) {
				issues.push({
					code: "conflicting-basename",
					filetype,
					message: `Basename "${basename}" conflicts between "${existingOwner}" and "${filetype}"`,
				})
				continue
			}

			basenameOwners.set(basename, filetype)
		}

		for (const pattern of entry.filenamePatterns ?? []) {
			if (!isValidToken(pattern.value) || pattern.value.includes("/") || pattern.value.includes("\\")) {
				issues.push({
					code: "invalid-filename-pattern",
					filetype,
					message: `Filename ${pattern.kind} pattern "${pattern.value}" for "${filetype}" must be lowercase and contain no path separators`,
				})
				continue
			}

			const key = `${pattern.kind}:${pattern.value}`
			const existingOwner = patternOwners.get(key)
			if (existingOwner && existingOwner !== filetype) {
				issues.push({
					code: "conflicting-filename-pattern",
					filetype,
					message: `Filename ${pattern.kind} pattern "${pattern.value}" conflicts between "${existingOwner}" and "${filetype}"`,
				})
				continue
			}

			patternOwners.set(key, filetype)
		}

		if (entry.parser) {
			issues.push(...validateParserDescriptor(filetype, entry.parser))
		}
	}

	return issues
}

export const assertValidSyntaxRegistry = (entries: readonly SyntaxLanguageDefinition[]): void => {
	const issues = validateSyntaxRegistry(entries)
	if (issues.length === 0) return
	const details = issues.map((issue) => `[${issue.code}] (${issue.filetype}): ${issue.message}`).join("\n")
	throw new Error(`Invalid syntax language registry:\n${details}`)
}

const toFiletypeParserOptions = (entry: SyntaxLanguageDefinition): FiletypeParserOptions | null => {
	if (!entry.parser) return null
	const parser = entry.parser
	const queries = parser.queries.injections
		? { highlights: [...parser.queries.highlights], injections: [...parser.queries.injections] }
		: { highlights: [...parser.queries.highlights] }

	const aliases = entry.aliases?.filter((alias) => alias !== entry.filetype)
	return {
		filetype: entry.filetype,
		...(aliases && aliases.length > 0 ? { aliases: [...aliases] } : {}),
		wasm: parser.wasm,
		queries,
		...(parser.injectionMapping ? { injectionMapping: parser.injectionMapping } : {}),
	}
}

export const buildSyntaxParserOptions = (entries: readonly SyntaxLanguageDefinition[] = SYNTAX_LANGUAGES): FiletypeParserOptions[] =>
	entries.flatMap((entry) => {
		const options = toFiletypeParserOptions(entry)
		return options ? [options] : []
	})
