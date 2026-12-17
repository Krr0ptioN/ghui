import { addDefaultParsers, type FiletypeParserOptions } from "@opentui/core"
import { assertValidSyntaxRegistry, buildSyntaxParserOptions, SYNTAX_LANGUAGES } from "@/libs/syntax/registry.js"
import type { SyntaxLanguageDefinition } from "@/libs/syntax/types.js"

export interface RegisterSyntaxParsersOptions {
	readonly languages?: readonly SyntaxLanguageDefinition[]
	readonly addParsers?: (parsers: FiletypeParserOptions[]) => void
	readonly force?: boolean
}

let defaultParsersRegistered = false

export const registerSyntaxParsers = (options?: RegisterSyntaxParsersOptions): readonly FiletypeParserOptions[] => {
	const isDefaultInvocation = !options?.languages && !options?.addParsers
	if (isDefaultInvocation && defaultParsersRegistered && !options?.force) {
		return []
	}

	const languages = options?.languages ?? SYNTAX_LANGUAGES
	assertValidSyntaxRegistry(languages)

	const parsers = buildSyntaxParserOptions(languages)
	if (parsers.length > 0) {
		const addParsers = options?.addParsers ?? addDefaultParsers
		addParsers(parsers)
	}

	if (isDefaultInvocation) {
		defaultParsersRegistered = true
	}

	return parsers
}

export const resetSyntaxParserRegistrationForTests = (): void => {
	defaultParsersRegistered = false
}
