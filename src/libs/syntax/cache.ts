import { mkdir, rename, rm } from "node:fs/promises"
import { homedir } from "node:os"
import { dirname, join, resolve } from "node:path"

export interface SyntaxCacheDirOptions {
	readonly env?: Readonly<Record<string, string | undefined>>
	readonly platform?: NodeJS.Platform
	readonly homeDir?: string
}

export type SyntaxCacheAssetKind = "wasm" | "highlights" | "injections"

const WASM_MAGIC_BYTES = [0x00, 0x61, 0x73, 0x6d] as const
const MIN_WASM_BYTE_LENGTH = 8
const CACHE_KEY_HASH_LENGTH = 16
const SAFE_SEGMENT_PATTERN = /[^a-z0-9_-]/g
const UTF8_DECODER = new TextDecoder("utf-8", { fatal: true })

const nonEmptyEnv = (env: Readonly<Record<string, string | undefined>>, key: string): string | null => {
	const value = env[key]?.trim()
	return value && value.length > 0 ? value : null
}

export const resolveSyntaxCacheDir = (options?: SyntaxCacheDirOptions): string => {
	const env = options?.env ?? process.env
	const platform = options?.platform ?? process.platform
	const home = options?.homeDir ?? homedir()

	const explicitSyntaxDir = nonEmptyEnv(env, "GHUI_SYNTAX_CACHE_DIR")
	if (explicitSyntaxDir) return resolve(explicitSyntaxDir)

	const explicitCacheDir = nonEmptyEnv(env, "GHUI_CACHE_DIR")
	if (explicitCacheDir) return resolve(join(explicitCacheDir, "syntax"))

	const xdgCacheHome = nonEmptyEnv(env, "XDG_CACHE_HOME")
	if (xdgCacheHome) return resolve(join(xdgCacheHome, "ghui", "syntax"))

	if (platform === "win32") {
		const localAppData = nonEmptyEnv(env, "LOCALAPPDATA")
		if (localAppData) return resolve(join(localAppData, "ghui", "syntax"))
	}

	return resolve(join(home, ".cache", "ghui", "syntax"))
}

export const isRemoteSource = (source: string): boolean => source.startsWith("http://") || source.startsWith("https://")

export const hashSyntaxSource = (source: string): string => {
	const hasher = new Bun.CryptoHasher("sha256")
	hasher.update(source)
	return hasher.digest("hex").slice(0, CACHE_KEY_HASH_LENGTH)
}

const sanitizeFiletypeSegment = (filetype: string): string => {
	const cleaned = filetype.trim().toLowerCase().replace(SAFE_SEGMENT_PATTERN, "_")
	return cleaned.length > 0 ? cleaned : "unknown"
}

export const resolveCachedAssetPath = (cacheDir: string, filetype: string, kind: SyntaxCacheAssetKind, source: string, index = 0): string => {
	const safeFiletype = sanitizeFiletypeSegment(filetype)
	const hash = hashSyntaxSource(source)

	if (kind === "wasm") {
		return join(cacheDir, "grammars", safeFiletype, `${safeFiletype}-${hash}.wasm`)
	}

	return join(cacheDir, "queries", safeFiletype, `${kind}-${index}-${hash}.scm`)
}

export const isValidWasmBytes = (bytes: Uint8Array): boolean => {
	if (bytes.byteLength < MIN_WASM_BYTE_LENGTH) return false
	return bytes[0] === WASM_MAGIC_BYTES[0] && bytes[1] === WASM_MAGIC_BYTES[1] && bytes[2] === WASM_MAGIC_BYTES[2] && bytes[3] === WASM_MAGIC_BYTES[3]
}

export const isValidQueryBytes = (bytes: Uint8Array): boolean => {
	if (bytes.byteLength === 0) return false
	try {
		const decoded = UTF8_DECODER.decode(bytes)
		return decoded.trim().length > 0
	} catch {
		return false
	}
}

export const isValidSyntaxAssetBytes = (kind: SyntaxCacheAssetKind, bytes: Uint8Array): boolean => (kind === "wasm" ? isValidWasmBytes(bytes) : isValidQueryBytes(bytes))

export const readValidatedSyntaxFile = async (filePath: string, kind: SyntaxCacheAssetKind): Promise<"valid" | "missing" | "corrupt"> => {
	const file = Bun.file(filePath)
	const exists = await file.exists().catch(() => false)
	if (!exists) return "missing"

	const bytes = await file
		.bytes()
		.then((data) => data)
		.catch(() => null)
	if (!bytes) return "corrupt"

	return isValidSyntaxAssetBytes(kind, bytes) ? "valid" : "corrupt"
}

export const removeCachedSyntaxFile = async (filePath: string): Promise<void> => {
	await rm(filePath, { force: true }).catch(() => {})
}

export const writeSyntaxFileAtomic = async (targetPath: string, bytes: Uint8Array): Promise<boolean> => {
	const tempPath = `${targetPath}.${process.pid}.${crypto.randomUUID()}.tmp`
	const prepared = await mkdir(dirname(targetPath), { recursive: true })
		.then(() => true)
		.catch(() => false)
	if (!prepared) return false

	const wrote = await Bun.write(tempPath, bytes)
		.then(() => true)
		.catch(() => false)
	if (!wrote) {
		await rm(tempPath, { force: true }).catch(() => {})
		return false
	}

	const renamed = await rename(tempPath, targetPath)
		.then(() => true)
		.catch(() => false)
	if (!renamed) {
		await rm(tempPath, { force: true }).catch(() => {})
		return false
	}

	return true
}
