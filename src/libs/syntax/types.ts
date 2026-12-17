import type { FiletypeParserOptions } from "@opentui/core"

export type SyntaxInjectionMapping = NonNullable<FiletypeParserOptions["injectionMapping"]>

export interface SyntaxQuerySources {
	readonly highlights: readonly string[]
	readonly injections?: readonly string[]
}

export interface SyntaxParserDescriptor {
	readonly wasm: string
	readonly queries: SyntaxQuerySources
	readonly injectionMapping?: SyntaxInjectionMapping
}

export type SyntaxFilenamePattern =
	| {
			readonly kind: "prefix"
			readonly value: string
	  }
	| {
			readonly kind: "suffix"
			readonly value: string
	  }

export interface SyntaxLanguageDefinition {
	readonly filetype: string
	readonly builtin?: true
	readonly aliases?: readonly string[]
	readonly extensions?: readonly string[]
	readonly basenames?: readonly string[]
	readonly filenamePatterns?: readonly SyntaxFilenamePattern[]
	readonly parser?: SyntaxParserDescriptor
}

export type SyntaxRegistryIssueCode =
	| "invalid-filetype"
	| "duplicate-filetype"
	| "invalid-alias"
	| "conflicting-alias"
	| "invalid-extension"
	| "conflicting-extension"
	| "invalid-basename"
	| "conflicting-basename"
	| "invalid-filename-pattern"
	| "conflicting-filename-pattern"
	| "invalid-parser-source"
	| "unpinned-parser-source"

export interface SyntaxRegistryIssue {
	readonly code: SyntaxRegistryIssueCode
	readonly filetype: string
	readonly message: string
}

export interface SyntaxResolver {
	readonly resolvePathFiletype: (filePath: string) => string | undefined
	readonly resolveInfoStringFiletype: (infoString: string) => string | undefined
	readonly canonicalizeFiletype: (filetype: string) => string | undefined
}
