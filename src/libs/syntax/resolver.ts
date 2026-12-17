import { infoStringToFiletype, pathToFiletype } from "@opentui/core"
import { SYNTAX_LANGUAGES } from "@/libs/syntax/registry.js"
import type { SyntaxLanguageDefinition, SyntaxResolver } from "@/libs/syntax/types.js"

interface CompiledFilenamePattern {
	readonly value: string
	readonly filetype: string
}

interface SyntaxResolverIndex {
	readonly aliasToFiletype: ReadonlyMap<string, string>
	readonly extensionToFiletype: ReadonlyMap<string, string>
	readonly basenameToFiletype: ReadonlyMap<string, string>
	readonly prefixPatterns: readonly CompiledFilenamePattern[]
	readonly suffixPatterns: readonly CompiledFilenamePattern[]
}

const buildResolverIndex = (entries: readonly SyntaxLanguageDefinition[]): SyntaxResolverIndex => {
	const aliasToFiletype = new Map<string, string>()
	const extensionToFiletype = new Map<string, string>()
	const basenameToFiletype = new Map<string, string>()
	const prefixPatterns: CompiledFilenamePattern[] = []
	const suffixPatterns: CompiledFilenamePattern[] = []

	for (const entry of entries) {
		const filetype = entry.filetype
		aliasToFiletype.set(filetype, filetype)

		for (const alias of entry.aliases ?? []) {
			aliasToFiletype.set(alias, filetype)
		}

		for (const extension of entry.extensions ?? []) {
			extensionToFiletype.set(extension, filetype)
		}

		for (const basename of entry.basenames ?? []) {
			basenameToFiletype.set(basename, filetype)
		}

		for (const pattern of entry.filenamePatterns ?? []) {
			const compiled = { value: pattern.value, filetype }
			if (pattern.kind === "prefix") {
				prefixPatterns.push(compiled)
				continue
			}
			suffixPatterns.push(compiled)
		}
	}

	prefixPatterns.sort((left, right) => right.value.length - left.value.length)
	suffixPatterns.sort((left, right) => right.value.length - left.value.length)

	return {
		aliasToFiletype,
		extensionToFiletype,
		basenameToFiletype,
		prefixPatterns,
		suffixPatterns,
	}
}

const isAsciiWhitespace = (code: number) => code === 32 || code === 9 || code === 10 || code === 13 || code === 12 || code === 11

const extractFirstToken = (trimmed: string): string => {
	for (let index = 0; index < trimmed.length; index++) {
		if (isAsciiWhitespace(trimmed.charCodeAt(index))) {
			return trimmed.slice(0, index)
		}
	}
	return trimmed
}

const normalizeInfoToken = (token: string): string => {
	const unwrapped = token.startsWith("{") && token.endsWith("}") && token.length > 2 ? token.slice(1, -1) : token
	const lowered = unwrapped.toLowerCase()
	const withoutDot = lowered.startsWith(".") ? lowered.slice(1) : lowered
	if (withoutDot.startsWith("language-")) return withoutDot.slice("language-".length)
	if (withoutDot.startsWith("lang-")) return withoutDot.slice("lang-".length)
	return withoutDot
}

const matchCompoundBasename = (index: SyntaxResolverIndex, basename: string): string | undefined => {
	for (const pattern of index.prefixPatterns) {
		if (basename.length > pattern.value.length && basename.startsWith(pattern.value)) {
			return pattern.filetype
		}
	}

	for (const pattern of index.suffixPatterns) {
		if (basename.length > pattern.value.length && basename.endsWith(pattern.value)) {
			return pattern.filetype
		}
	}

	return undefined
}

export const createSyntaxResolver = (entries: readonly SyntaxLanguageDefinition[] = SYNTAX_LANGUAGES): SyntaxResolver => {
	const index = buildResolverIndex(entries)

	const canonicalizeFiletype = (filetype: string): string | undefined => {
		const trimmed = filetype.trim().toLowerCase()
		if (trimmed.length === 0) return undefined
		return index.aliasToFiletype.get(trimmed) ?? trimmed
	}

	const resolvePathFiletype = (filePath: string): string | undefined => {
		if (filePath.length === 0) return undefined
		const lastSlash = filePath.lastIndexOf("/")
		const lastBackslash = filePath.lastIndexOf("\\")
		const separatorIndex = lastSlash > lastBackslash ? lastSlash : lastBackslash
		const rawBasename = separatorIndex >= 0 ? filePath.slice(separatorIndex + 1) : filePath
		if (rawBasename.length === 0) return undefined

		const basename = rawBasename.toLowerCase()
		const exactBasename = index.basenameToFiletype.get(basename)
		if (exactBasename) return exactBasename

		const compoundMatch = matchCompoundBasename(index, basename)
		if (compoundMatch) return compoundMatch

		const dotIndex = basename.lastIndexOf(".")
		if (dotIndex > 0 && dotIndex < basename.length - 1) {
			const extension = basename.slice(dotIndex + 1)
			const matchedExtension = index.extensionToFiletype.get(extension)
			if (matchedExtension) return matchedExtension
		}

		const normalizedPath = lastBackslash >= 0 ? filePath.replaceAll("\\", "/") : filePath
		const fallback = pathToFiletype(normalizedPath)
		if (!fallback) return undefined
		return canonicalizeFiletype(fallback)
	}

	const resolveInfoStringFiletype = (infoString: string): string | undefined => {
		const trimmed = infoString.trim()
		if (trimmed.length === 0) return undefined

		const firstToken = extractFirstToken(trimmed)
		const normalized = normalizeInfoToken(firstToken)
		if (normalized.length === 0) return undefined

		const aliased = index.aliasToFiletype.get(normalized)
		if (aliased) return aliased

		const basenamed = index.basenameToFiletype.get(normalized)
		if (basenamed) return basenamed

		const extended = index.extensionToFiletype.get(normalized)
		if (extended) return extended

		const fallback = infoStringToFiletype(trimmed)
		if (!fallback) return undefined
		return canonicalizeFiletype(fallback)
	}

	return {
		resolvePathFiletype,
		resolveInfoStringFiletype,
		canonicalizeFiletype,
	}
}

const defaultSyntaxResolver = createSyntaxResolver(SYNTAX_LANGUAGES)

export const resolvePathFiletype = (filePath: string): string | undefined => defaultSyntaxResolver.resolvePathFiletype(filePath)

export const resolveInfoStringFiletype = (infoString: string): string | undefined => defaultSyntaxResolver.resolveInfoStringFiletype(infoString)

export const canonicalizeFiletype = (filetype: string): string | undefined => defaultSyntaxResolver.canonicalizeFiletype(filetype)
