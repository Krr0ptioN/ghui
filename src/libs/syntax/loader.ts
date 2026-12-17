import type { FiletypeParserOptions } from "@opentui/core"
import {
	isRemoteSource,
	isValidSyntaxAssetBytes,
	readValidatedSyntaxFile,
	removeCachedSyntaxFile,
	resolveCachedAssetPath,
	resolveSyntaxCacheDir,
	type SyntaxCacheAssetKind,
	writeSyntaxFileAtomic,
} from "@/libs/syntax/cache.js"
import { SYNTAX_LANGUAGES } from "@/libs/syntax/registry.js"
import type { SyntaxLanguageDefinition } from "@/libs/syntax/types.js"

export type SyntaxGrammarFailureReason = "offline" | "timeout" | "http-error" | "network-error" | "invalid-asset" | "cache-write-error" | "local-file-error" | "worker-error"

export type SyntaxGrammarLoadResult =
	| {
			readonly status: "builtin"
			readonly filetype: string
	  }
	| {
			readonly status: "unsupported"
			readonly filetype: string
	  }
	| {
			readonly status: "ready"
			readonly filetype: string
			readonly parser: FiletypeParserOptions
			readonly fromCache: boolean
	  }
	| {
			readonly status: "unavailable"
			readonly filetype: string
			readonly reason: SyntaxGrammarFailureReason
			readonly message: string
	  }

export type SyntaxGrammarLoaderEvent =
	| {
			readonly type: "cache-corrupt"
			readonly filetype: string
			readonly kind: SyntaxCacheAssetKind
			readonly path: string
	  }
	| {
			readonly type: "grammar-ready"
			readonly filetype: string
			readonly fromCache: boolean
	  }
	| {
			readonly type: "grammar-failed"
			readonly filetype: string
			readonly reason: SyntaxGrammarFailureReason
			readonly message: string
	  }

export interface SyntaxFetchResponse {
	readonly ok: boolean
	readonly status: number
	readonly arrayBuffer: () => Promise<ArrayBuffer>
}

export type SyntaxFetch = (input: string, init?: { readonly signal?: AbortSignal }) => Promise<SyntaxFetchResponse>

export interface SyntaxGrammarLoaderOptions {
	readonly languages?: readonly SyntaxLanguageDefinition[]
	readonly cacheDir?: string
	readonly fetch?: SyntaxFetch
	readonly timeoutMs?: number
	readonly offline?: boolean | (() => boolean)
	readonly env?: Readonly<Record<string, string | undefined>>
	readonly onEvent?: (event: SyntaxGrammarLoaderEvent) => void
}

export interface SyntaxGrammarLoader {
	readonly cacheDir: string
	readonly ensureGrammar: (filetype: string) => Promise<SyntaxGrammarLoadResult>
	readonly markFailed: (filetype: string, reason: SyntaxGrammarFailureReason, message: string) => void
	readonly resetFailure: (filetype?: string) => void
	readonly getStatus: (filetype: string) => "builtin" | "ready" | "loading" | "failed" | "idle" | "unsupported"
}

interface FailureRecord {
	readonly reason: SyntaxGrammarFailureReason
	readonly message: string
}

type AssetResolution =
	| {
			readonly ok: true
			readonly path: string
			readonly fromCache: boolean
	  }
	| {
			readonly ok: false
			readonly reason: SyntaxGrammarFailureReason
			readonly message: string
	  }

const DEFAULT_FETCH_TIMEOUT_MS = 8_000
const TRUTHY_ENV_VALUES = new Set(["1", "true", "yes", "on"])

const parsePositiveTimeout = (value: string | undefined, fallback: number): number => {
	if (!value) return fallback
	const parsed = Number.parseInt(value.trim(), 10)
	return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const isEnvOffline = (env: Readonly<Record<string, string | undefined>>): boolean => {
	const syntaxOffline = env.GHUI_SYNTAX_OFFLINE?.trim().toLowerCase()
	if (syntaxOffline && TRUTHY_ENV_VALUES.has(syntaxOffline)) return true
	const globalOffline = env.GHUI_OFFLINE?.trim().toLowerCase()
	return Boolean(globalOffline && TRUTHY_ENV_VALUES.has(globalOffline))
}

const normalizeToken = (filetype: string): string => filetype.trim().toLowerCase()

const fetchBytesWithTimeout = async (
	fetchImpl: SyntaxFetch,
	url: string,
	timeoutMs: number,
): Promise<{ readonly ok: true; readonly bytes: Uint8Array } | { readonly ok: false; readonly reason: "timeout" | "http-error" | "network-error"; readonly message: string }> => {
	const controller = new AbortController()
	const timer = globalThis.setTimeout(() => {
		controller.abort()
	}, timeoutMs)

	const responseResult = await fetchImpl(url, { signal: controller.signal })
		.then((response) => ({ ok: true as const, response }))
		.catch((error: unknown) => {
			if (controller.signal.aborted) {
				return { ok: false as const, reason: "timeout" as const, message: `Timed out after ${timeoutMs}ms fetching ${url}` }
			}
			const detail = error instanceof Error ? error.message : String(error)
			return { ok: false as const, reason: "network-error" as const, message: `Network error fetching ${url}: ${detail}` }
		})

	if (!responseResult.ok) {
		globalThis.clearTimeout(timer)
		return responseResult
	}

	if (!responseResult.response.ok) {
		globalThis.clearTimeout(timer)
		return {
			ok: false,
			reason: "http-error",
			message: `HTTP ${responseResult.response.status} fetching ${url}`,
		}
	}

	const bodyResult = await responseResult.response
		.arrayBuffer()
		.then((buffer) => ({ ok: true as const, bytes: new Uint8Array(buffer) }))
		.catch((error: unknown) => {
			if (controller.signal.aborted) {
				return { ok: false as const, reason: "timeout" as const, message: `Timed out reading response from ${url}` }
			}
			const detail = error instanceof Error ? error.message : String(error)
			return { ok: false as const, reason: "network-error" as const, message: `Failed reading response from ${url}: ${detail}` }
		})

	globalThis.clearTimeout(timer)
	return bodyResult
}

export const createSyntaxGrammarLoader = (options?: SyntaxGrammarLoaderOptions): SyntaxGrammarLoader => {
	const env = options?.env ?? process.env
	const languages = options?.languages ?? SYNTAX_LANGUAGES
	const cacheDir = options?.cacheDir ?? resolveSyntaxCacheDir({ env })
	const fetchImpl: SyntaxFetch = options?.fetch ?? ((input, init) => globalThis.fetch(input, init) as unknown as Promise<SyntaxFetchResponse>)
	const timeoutMs = options?.timeoutMs ?? parsePositiveTimeout(env.GHUI_SYNTAX_FETCH_TIMEOUT_MS, DEFAULT_FETCH_TIMEOUT_MS)
	const onEvent = options?.onEvent

	const builtins = new Set<string>()
	const definitions = new Map<string, SyntaxLanguageDefinition>()
	const aliasToCanonical = new Map<string, string>()

	for (const entry of languages) {
		const canonical = normalizeToken(entry.filetype)
		if (entry.builtin) builtins.add(canonical)
		definitions.set(canonical, entry)
		aliasToCanonical.set(canonical, canonical)
		for (const alias of entry.aliases ?? []) {
			aliasToCanonical.set(normalizeToken(alias), canonical)
		}
	}

	const loadedParsers = new Map<string, FiletypeParserOptions>()
	const failedFiletypes = new Map<string, FailureRecord>()
	const inFlight = new Map<string, Promise<SyntaxGrammarLoadResult>>()

	const isOffline = (): boolean => {
		if (typeof options?.offline === "function") return options.offline()
		if (typeof options?.offline === "boolean") return options.offline
		return isEnvOffline(env)
	}

	const canonicalize = (filetype: string): string => {
		const normalized = normalizeToken(filetype)
		return aliasToCanonical.get(normalized) ?? normalized
	}

	const resolveAsset = async (filetype: string, kind: SyntaxCacheAssetKind, source: string, index: number): Promise<AssetResolution> => {
		if (!isRemoteSource(source)) {
			const status = await readValidatedSyntaxFile(source, kind)
			if (status === "valid") return { ok: true, path: source, fromCache: true }
			if (status === "corrupt") {
				return { ok: false, reason: "invalid-asset", message: `Local ${kind} asset is invalid: ${source}` }
			}
			return { ok: false, reason: "local-file-error", message: `Local ${kind} asset not found: ${source}` }
		}

		const cachePath = resolveCachedAssetPath(cacheDir, filetype, kind, source, index)
		const cachedStatus = await readValidatedSyntaxFile(cachePath, kind)
		if (cachedStatus === "valid") {
			return { ok: true, path: cachePath, fromCache: true }
		}

		if (cachedStatus === "corrupt") {
			await removeCachedSyntaxFile(cachePath)
			onEvent?.({ type: "cache-corrupt", filetype, kind, path: cachePath })
		}

		if (isOffline()) {
			return { ok: false, reason: "offline", message: `Offline mode enabled; cannot fetch ${source}` }
		}

		const fetched = await fetchBytesWithTimeout(fetchImpl, source, timeoutMs)
		if (!fetched.ok) return fetched

		if (!isValidSyntaxAssetBytes(kind, fetched.bytes)) {
			return { ok: false, reason: "invalid-asset", message: `Downloaded ${kind} asset failed validation: ${source}` }
		}

		const wrote = await writeSyntaxFileAtomic(cachePath, fetched.bytes)
		if (!wrote) {
			return { ok: false, reason: "cache-write-error", message: `Failed to persist ${kind} asset to ${cachePath}` }
		}

		return { ok: true, path: cachePath, fromCache: false }
	}

	const loadGrammar = async (canonical: string, entry: SyntaxLanguageDefinition): Promise<SyntaxGrammarLoadResult> => {
		const descriptor = entry.parser
		if (!descriptor) return { status: "unsupported", filetype: canonical }

		const wasmResult = await resolveAsset(canonical, "wasm", descriptor.wasm, 0)
		if (!wasmResult.ok) {
			failedFiletypes.set(canonical, { reason: wasmResult.reason, message: wasmResult.message })
			onEvent?.({ type: "grammar-failed", filetype: canonical, reason: wasmResult.reason, message: wasmResult.message })
			return { status: "unavailable", filetype: canonical, reason: wasmResult.reason, message: wasmResult.message }
		}

		const highlightResults = await Promise.all(descriptor.queries.highlights.map((source, index) => resolveAsset(canonical, "highlights", source, index)))
		const failedHighlight = highlightResults.find((result) => !result.ok)
		if (failedHighlight && !failedHighlight.ok) {
			failedFiletypes.set(canonical, { reason: failedHighlight.reason, message: failedHighlight.message })
			onEvent?.({
				type: "grammar-failed",
				filetype: canonical,
				reason: failedHighlight.reason,
				message: failedHighlight.message,
			})
			return {
				status: "unavailable",
				filetype: canonical,
				reason: failedHighlight.reason,
				message: failedHighlight.message,
			}
		}

		const highlightPaths = highlightResults.flatMap((result) => (result.ok ? [result.path] : []))
		const injectionResults = descriptor.queries.injections
			? await Promise.all(descriptor.queries.injections.map((source, index) => resolveAsset(canonical, "injections", source, index)))
			: []
		const injectionPaths = injectionResults.flatMap((result) => (result.ok ? [result.path] : []))

		const aliases = entry.aliases?.filter((alias) => normalizeToken(alias) !== canonical)
		const parser: FiletypeParserOptions = {
			filetype: canonical,
			...(aliases && aliases.length > 0 ? { aliases: [...aliases] } : {}),
			wasm: wasmResult.path,
			queries: injectionPaths.length > 0 ? { highlights: highlightPaths, injections: injectionPaths } : { highlights: highlightPaths },
			...(descriptor.injectionMapping ? { injectionMapping: descriptor.injectionMapping } : {}),
		}

		const fromCache =
			wasmResult.fromCache && highlightResults.every((result) => result.ok && result.fromCache) && injectionResults.every((result) => !result.ok || result.fromCache)

		loadedParsers.set(canonical, parser)
		onEvent?.({ type: "grammar-ready", filetype: canonical, fromCache })
		return { status: "ready", filetype: canonical, parser, fromCache }
	}

	const ensureGrammar = async (filetype: string): Promise<SyntaxGrammarLoadResult> => {
		const canonical = canonicalize(filetype)
		if (canonical.length === 0) return { status: "unsupported", filetype: canonical }
		if (builtins.has(canonical)) return { status: "builtin", filetype: canonical }

		const entry = definitions.get(canonical)
		if (!entry?.parser) return { status: "unsupported", filetype: canonical }

		const readyParser = loadedParsers.get(canonical)
		if (readyParser) {
			return { status: "ready", filetype: canonical, parser: readyParser, fromCache: true }
		}

		const previousFailure = failedFiletypes.get(canonical)
		if (previousFailure) {
			return {
				status: "unavailable",
				filetype: canonical,
				reason: previousFailure.reason,
				message: previousFailure.message,
			}
		}

		const existingRequest = inFlight.get(canonical)
		if (existingRequest) return existingRequest

		const request = loadGrammar(canonical, entry).finally(() => {
			if (inFlight.get(canonical) === request) {
				inFlight.delete(canonical)
			}
		})
		inFlight.set(canonical, request)
		return request
	}

	const markFailed = (filetype: string, reason: SyntaxGrammarFailureReason, message: string): void => {
		const canonical = canonicalize(filetype)
		if (canonical.length === 0 || builtins.has(canonical)) return
		loadedParsers.delete(canonical)
		failedFiletypes.set(canonical, { reason, message })
		onEvent?.({ type: "grammar-failed", filetype: canonical, reason, message })
	}

	const resetFailure = (filetype?: string): void => {
		if (filetype === undefined) {
			failedFiletypes.clear()
			return
		}
		failedFiletypes.delete(canonicalize(filetype))
	}

	const getStatus = (filetype: string): "builtin" | "ready" | "loading" | "failed" | "idle" | "unsupported" => {
		const canonical = canonicalize(filetype)
		if (canonical.length === 0) return "unsupported"
		if (builtins.has(canonical)) return "builtin"
		if (!definitions.get(canonical)?.parser) return "unsupported"
		if (loadedParsers.has(canonical)) return "ready"
		if (inFlight.has(canonical)) return "loading"
		if (failedFiletypes.has(canonical)) return "failed"
		return "idle"
	}

	return {
		cacheDir,
		ensureGrammar,
		markFailed,
		resetFailure,
		getStatus,
	}
}
