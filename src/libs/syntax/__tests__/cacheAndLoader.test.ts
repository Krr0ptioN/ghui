import { afterEach, describe, expect, spyOn, test } from "bun:test"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { TreeSitterClient, type FiletypeParserOptions } from "@opentui/core"
import {
	createSyntaxGrammarLoader,
	createSyntaxTreeSitterClient,
	isValidQueryBytes,
	isValidWasmBytes,
	registerSyntaxParsers,
	resetSyntaxClientForTests,
	resetSyntaxParserRegistrationForTests,
	resolveCachedAssetPath,
	resolveSyntaxCacheDir,
	type SyntaxClientEvent,
	type SyntaxFetch,
	type SyntaxLanguageDefinition,
	writeSyntaxFileAtomic,
} from "@/libs/syntax/index.js"

const VALID_WASM_BYTES = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00])
const VALID_QUERY_TEXT = "(identifier) @variable\n"
const VALID_QUERY_BYTES = new TextEncoder().encode(VALID_QUERY_TEXT)

const RUST_V1_WASM = "https://example.invalid/tree-sitter-rust/v0.23.0/tree-sitter-rust.wasm"
const RUST_V1_HIGHLIGHTS = "https://example.invalid/tree-sitter-rust/v0.23.0/highlights.scm"
const RUST_V2_WASM = "https://example.invalid/tree-sitter-rust/v0.24.0/tree-sitter-rust.wasm"

const TEST_LANGUAGES: readonly SyntaxLanguageDefinition[] = [
	{
		filetype: "typescript",
		builtin: true,
		aliases: ["ts"],
		extensions: ["ts"],
	},
	{
		filetype: "rust",
		aliases: ["rs"],
		extensions: ["rs"],
		parser: {
			wasm: RUST_V1_WASM,
			queries: {
				highlights: [RUST_V1_HIGHLIGHTS],
			},
		},
	},
	{
		filetype: "python",
		aliases: ["py"],
		extensions: ["py"],
	},
]

const tempDirs: string[] = []

const createTempCacheDir = async (): Promise<string> => {
	const dir = await mkdtemp(join(tmpdir(), "ghui-syntax-cache-"))
	tempDirs.push(dir)
	return dir
}

const createMockFetch = (handlers: Readonly<Record<string, () => Promise<Response> | Response>>): { readonly fetch: SyntaxFetch; readonly calls: string[] } => {
	const calls: string[] = []
	const fetch: SyntaxFetch = async (input) => {
		calls.push(input)
		const handler = handlers[input]
		if (!handler) {
			return new Response("Not Found", { status: 404, statusText: "Not Found" })
		}
		return handler()
	}
	return { fetch, calls }
}

afterEach(async () => {
	resetSyntaxParserRegistrationForTests()
	await resetSyntaxClientForTests()
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop()
		if (dir) await rm(dir, { recursive: true, force: true })
	}
})

describe("syntax cache path resolution & validation", () => {
	test("resolves deterministic cache directories across env overrides and platforms", () => {
		expect(
			resolveSyntaxCacheDir({
				env: {
					GHUI_SYNTAX_CACHE_DIR: "/custom/syntax-cache",
					GHUI_CACHE_DIR: "/ignored/cache",
					XDG_CACHE_HOME: "/ignored/xdg",
				},
				platform: "linux",
				homeDir: "/home/tester",
			}),
		).toBe(resolve("/custom/syntax-cache"))

		expect(
			resolveSyntaxCacheDir({
				env: {
					GHUI_CACHE_DIR: "/custom/ghui-cache",
					XDG_CACHE_HOME: "/ignored/xdg",
				},
				platform: "linux",
				homeDir: "/home/tester",
			}),
		).toBe(resolve("/custom/ghui-cache/syntax"))

		expect(
			resolveSyntaxCacheDir({
				env: { XDG_CACHE_HOME: "/xdg/cache" },
				platform: "linux",
				homeDir: "/home/tester",
			}),
		).toBe(resolve("/xdg/cache/ghui/syntax"))

		expect(
			resolveSyntaxCacheDir({
				env: {},
				platform: "darwin",
				homeDir: "/Users/tester",
			}),
		).toBe(resolve("/Users/tester/.cache/ghui/syntax"))

		expect(
			resolveSyntaxCacheDir({
				env: { LOCALAPPDATA: "/Users/tester/AppData/Local" },
				platform: "win32",
				homeDir: "/Users/tester",
			}),
		).toBe(resolve("/Users/tester/AppData/Local/ghui/syntax"))
	})

	test("keys cached artifacts by filetype and pinned source URL so version bumps invalidate cache", () => {
		const cacheDir = "/tmp/ghui-syntax"
		const v1Path = resolveCachedAssetPath(cacheDir, "rust", "wasm", RUST_V1_WASM)
		const v1PathRepeat = resolveCachedAssetPath(cacheDir, "rust", "wasm", RUST_V1_WASM)
		const v2Path = resolveCachedAssetPath(cacheDir, "rust", "wasm", RUST_V2_WASM)

		expect(v1Path).toBe(v1PathRepeat)
		expect(v1Path).not.toBe(v2Path)
		expect(v1Path.endsWith(".wasm")).toBe(true)
		expect(v2Path.endsWith(".wasm")).toBe(true)

		const queryPath = resolveCachedAssetPath(cacheDir, "rust", "highlights", RUST_V1_HIGHLIGHTS, 0)
		expect(queryPath.endsWith(".scm")).toBe(true)
	})

	test("validates wasm magic bytes and UTF-8 query contents", () => {
		expect(isValidWasmBytes(VALID_WASM_BYTES)).toBe(true)
		expect(isValidWasmBytes(new Uint8Array([]))).toBe(false)
		expect(isValidWasmBytes(new Uint8Array([0x00, 0x61, 0x73, 0x6d]))).toBe(false)
		expect(isValidWasmBytes(new TextEncoder().encode("<html>404</html>"))).toBe(false)

		expect(isValidQueryBytes(VALID_QUERY_BYTES)).toBe(true)
		expect(isValidQueryBytes(new Uint8Array([]))).toBe(false)
		expect(isValidQueryBytes(new TextEncoder().encode("   \n\t  "))).toBe(false)
		expect(isValidQueryBytes(new Uint8Array([0xff, 0xfe, 0xfd]))).toBe(false)
	})
})

describe("createSyntaxGrammarLoader", () => {
	test("performs zero fetches on registration/creation, fetches once on first use, and deduplicates concurrent requests", async () => {
		const cacheDir = await createTempCacheDir()
		let releaseWasm: (() => void) | undefined
		const wasmGate = new Promise<void>((resolveGate) => {
			releaseWasm = resolveGate
		})

		const mock = createMockFetch({
			[RUST_V1_WASM]: async () => {
				await wasmGate
				return new Response(VALID_WASM_BYTES, { status: 200 })
			},
			[RUST_V1_HIGHLIGHTS]: () => new Response(VALID_QUERY_BYTES, { status: 200 }),
		})

		registerSyntaxParsers({
			languages: TEST_LANGUAGES,
			addParsers: () => {},
		})
		const loader = createSyntaxGrammarLoader({
			languages: TEST_LANGUAGES,
			cacheDir,
			fetch: mock.fetch,
		})

		expect(mock.calls).toHaveLength(0)
		expect(loader.getStatus("rust")).toBe("idle")
		expect(loader.getStatus("typescript")).toBe("builtin")
		expect(loader.getStatus("python")).toBe("unsupported")

		const builtinResult = await loader.ensureGrammar("ts")
		expect(builtinResult).toEqual({ status: "builtin", filetype: "typescript" })
		expect(mock.calls).toHaveLength(0)

		const concurrent = Array.from({ length: 20 }, (_, index) => loader.ensureGrammar(index % 2 === 0 ? "rust" : "rs"))
		expect(loader.getStatus("rust")).toBe("loading")

		releaseWasm?.()
		const results = await Promise.all(concurrent)

		expect(mock.calls).toEqual([RUST_V1_WASM, RUST_V1_HIGHLIGHTS])
		expect(loader.getStatus("rust")).toBe("ready")

		const first = results[0]
		expect(first?.status).toBe("ready")
		if (first?.status === "ready") {
			expect(first.filetype).toBe("rust")
			expect(first.fromCache).toBe(false)
			expect(first.parser.wasm).toBe(resolveCachedAssetPath(cacheDir, "rust", "wasm", RUST_V1_WASM))
			expect(first.parser.queries.highlights).toEqual([resolveCachedAssetPath(cacheDir, "rust", "highlights", RUST_V1_HIGHLIGHTS, 0)])
		}

		for (const item of results) {
			expect(item.status).toBe("ready")
		}

		// A fresh loader instance reuses the persisted cache even when offline.
		const offlineMock = createMockFetch({})
		const offlineLoader = createSyntaxGrammarLoader({
			languages: TEST_LANGUAGES,
			cacheDir,
			fetch: offlineMock.fetch,
			offline: true,
		})

		const cachedResult = await offlineLoader.ensureGrammar("rust")
		expect(cachedResult.status).toBe("ready")
		if (cachedResult.status === "ready") {
			expect(cachedResult.fromCache).toBe(true)
		}
		expect(offlineMock.calls).toHaveLength(0)
	})

	test("quarantines corrupt cached wasm and scm files and degrades cleanly when offline", async () => {
		const cacheDir = await createTempCacheDir()
		const wasmPath = resolveCachedAssetPath(cacheDir, "rust", "wasm", RUST_V1_WASM)
		const queryPath = resolveCachedAssetPath(cacheDir, "rust", "highlights", RUST_V1_HIGHLIGHTS, 0)

		await writeSyntaxFileAtomic(wasmPath, new TextEncoder().encode("corrupt-wasm-payload"))
		await writeSyntaxFileAtomic(queryPath, new Uint8Array([0xff, 0xfe]))

		const events: string[] = []
		const offlineMock = createMockFetch({})
		const offlineLoader = createSyntaxGrammarLoader({
			languages: TEST_LANGUAGES,
			cacheDir,
			fetch: offlineMock.fetch,
			offline: true,
			onEvent: (event) => {
				events.push(event.type)
			},
		})

		const offlineResult = await offlineLoader.ensureGrammar("rust")
		expect(offlineResult.status).toBe("unavailable")
		if (offlineResult.status === "unavailable") {
			expect(offlineResult.reason).toBe("offline")
		}
		expect(events).toContain("cache-corrupt")
		expect(await Bun.file(wasmPath).exists()).toBe(false)
		expect(offlineMock.calls).toHaveLength(0)

		// When back online, corrupt cached query is also replaced cleanly.
		const onlineMock = createMockFetch({
			[RUST_V1_WASM]: () => new Response(VALID_WASM_BYTES, { status: 200 }),
			[RUST_V1_HIGHLIGHTS]: () => new Response(VALID_QUERY_BYTES, { status: 200 }),
		})
		const onlineLoader = createSyntaxGrammarLoader({
			languages: TEST_LANGUAGES,
			cacheDir,
			fetch: onlineMock.fetch,
		})

		const onlineResult = await onlineLoader.ensureGrammar("rust")
		expect(onlineResult.status).toBe("ready")
		expect(onlineMock.calls).toEqual([RUST_V1_WASM, RUST_V1_HIGHLIGHTS])
	})

	test("memoizes HTTP errors per session and supports explicit failure reset", async () => {
		const cacheDir = await createTempCacheDir()
		let shouldSucceed = false
		const mock = createMockFetch({
			[RUST_V1_WASM]: () => (shouldSucceed ? new Response(VALID_WASM_BYTES, { status: 200 }) : new Response("Server Error", { status: 503 })),
			[RUST_V1_HIGHLIGHTS]: () => new Response(VALID_QUERY_BYTES, { status: 200 }),
		})

		const loader = createSyntaxGrammarLoader({
			languages: TEST_LANGUAGES,
			cacheDir,
			fetch: mock.fetch,
		})

		const first = await loader.ensureGrammar("rust")
		expect(first.status).toBe("unavailable")
		if (first.status === "unavailable") {
			expect(first.reason).toBe("http-error")
		}
		expect(mock.calls).toEqual([RUST_V1_WASM])

		// Second request hits memoized failure and does NOT re-fetch.
		const second = await loader.ensureGrammar("rs")
		expect(second.status).toBe("unavailable")
		expect(mock.calls).toEqual([RUST_V1_WASM])

		// After explicit reset, retry succeeds.
		shouldSucceed = true
		loader.resetFailure("rust")
		const third = await loader.ensureGrammar("rust")
		expect(third.status).toBe("ready")
		expect(mock.calls).toEqual([RUST_V1_WASM, RUST_V1_WASM, RUST_V1_HIGHLIGHTS])
	})

	test("aborts slow fetches on timeout and memoizes failure without throwing", async () => {
		const cacheDir = await createTempCacheDir()
		let fetchCalls = 0
		const hangingFetch: SyntaxFetch = (_input, init) => {
			fetchCalls++
			return new Promise<Response>((_resolve, reject) => {
				init?.signal?.addEventListener("abort", () => {
					reject(new DOMException("Aborted", "AbortError"))
				})
			})
		}

		const loader = createSyntaxGrammarLoader({
			languages: TEST_LANGUAGES,
			cacheDir,
			fetch: hangingFetch,
			timeoutMs: 25,
		})

		const first = await loader.ensureGrammar("rust")
		expect(first.status).toBe("unavailable")
		if (first.status === "unavailable") {
			expect(first.reason).toBe("timeout")
		}
		expect(fetchCalls).toBe(1)

		const second = await loader.ensureGrammar("rust")
		expect(second.status).toBe("unavailable")
		expect(fetchCalls).toBe(1)
	})

	test("respects GHUI_SYNTAX_OFFLINE env flag", async () => {
		const cacheDir = await createTempCacheDir()
		const mock = createMockFetch({
			[RUST_V1_WASM]: () => new Response(VALID_WASM_BYTES, { status: 200 }),
		})

		const loader = createSyntaxGrammarLoader({
			languages: TEST_LANGUAGES,
			cacheDir,
			fetch: mock.fetch,
			env: { GHUI_SYNTAX_OFFLINE: "1" },
		})

		const result = await loader.ensureGrammar("rust")
		expect(result.status).toBe("unavailable")
		if (result.status === "unavailable") {
			expect(result.reason).toBe("offline")
		}
		expect(mock.calls).toHaveLength(0)
	})
})

describe("SyntaxTreeSitterClient", () => {
	test("does not start worker on construction and falls back cleanly to plain text when offline", async () => {
		const cacheDir = await createTempCacheDir()
		const events: SyntaxClientEvent[] = []
		const client = createSyntaxTreeSitterClient({
			languages: TEST_LANGUAGES,
			cacheDir,
			offline: true,
			onEvent: (event) => {
				events.push(event)
			},
		})

		expect(client.isInitialized()).toBe(false)

		const result = await client.highlightOnce("fn main() {}", "rust")
		expect(result).toEqual({ highlights: [] })
		expect(result.error).toBeUndefined()
		expect(client.isInitialized()).toBe(false)

		const preloaded = await client.preloadParser("rust")
		expect(preloaded).toBe(false)

		// Emitting worker error/warning/log events does not throw unhandled errors.
		client.emit("error", "simulated error")
		client.emit("warning", "simulated warning")
		client.emit("worker:log", "warn", "simulated log")
		expect(events.map((event) => event.type)).toEqual(["grammar-failed", "worker-error", "worker-warning", "worker-log"])

		await client.destroy()
	})

	test("registers validated local cached parser paths with worker once and memoizes worker errors", async () => {
		const cacheDir = await createTempCacheDir()
		const mock = createMockFetch({
			[RUST_V1_WASM]: () => new Response(VALID_WASM_BYTES, { status: 200 }),
			[RUST_V1_HIGHLIGHTS]: () => new Response(VALID_QUERY_BYTES, { status: 200 }),
		})

		const addedParsers: FiletypeParserOptions[] = []
		let highlightCalls = 0

		const initSpy = spyOn(TreeSitterClient.prototype, "initialize").mockResolvedValue(undefined)
		const addParserSpy = spyOn(TreeSitterClient.prototype, "addFiletypeParser").mockImplementation((parser) => {
			addedParsers.push(parser)
		})
		const highlightSpy = spyOn(TreeSitterClient.prototype, "highlightOnce").mockImplementation(async () => {
			highlightCalls++
			if (highlightCalls === 1) {
				return { highlights: [[0, 2, "keyword"]] }
			}
			return { error: "simulated worker parse failure" }
		})

		try {
			const client = createSyntaxTreeSitterClient({
				languages: TEST_LANGUAGES,
				cacheDir,
				fetch: mock.fetch,
			})

			const first = await client.highlightOnce("fn main() {}", "rs")
			expect(first).toEqual({ highlights: [[0, 2, "keyword"]] })
			expect(addedParsers).toHaveLength(1)
			expect(addedParsers[0]?.filetype).toBe("rust")
			expect(addedParsers[0]?.wasm).toBe(resolveCachedAssetPath(cacheDir, "rust", "wasm", RUST_V1_WASM))

			// Second call triggers simulated worker error -> degrades to plain text and memoizes failure.
			const second = await client.highlightOnce("fn broken() {}", "rust")
			expect(second).toEqual({ highlights: [] })
			expect(addedParsers).toHaveLength(1)

			// Third call short-circuits from memoized failure without calling worker again.
			const third = await client.highlightOnce("fn skipped() {}", "rust")
			expect(third).toEqual({ highlights: [] })
			expect(highlightCalls).toBe(2)

			await client.destroy()
		} finally {
			initSpy.mockRestore()
			addParserSpy.mockRestore()
			highlightSpy.mockRestore()
		}
	})
})
