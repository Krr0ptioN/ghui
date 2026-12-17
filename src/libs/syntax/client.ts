import { TreeSitterClient, type SimpleHighlight, type TreeSitterClientOptions, type TreeSitterWorkerLogType } from "@opentui/core"
import type { EventEmitter } from "node:events"
import { createSyntaxGrammarLoader, type SyntaxGrammarLoader, type SyntaxGrammarLoaderEvent, type SyntaxGrammarLoaderOptions } from "@/libs/syntax/loader.js"

export type SyntaxClientEvent =
	| SyntaxGrammarLoaderEvent
	| {
			readonly type: "worker-error"
			readonly message: string
			readonly bufferId?: number
	  }
	| {
			readonly type: "worker-warning"
			readonly message: string
			readonly bufferId?: number
	  }
	| {
			readonly type: "worker-log"
			readonly logType: TreeSitterWorkerLogType
			readonly message: string
	  }

export interface SyntaxTreeSitterClientOptions extends Omit<SyntaxGrammarLoaderOptions, "onEvent"> {
	readonly loader?: SyntaxGrammarLoader
	readonly workerPath?: TreeSitterClientOptions["workerPath"]
	readonly initTimeout?: number
	readonly onEvent?: (event: SyntaxClientEvent) => void
}

export interface SyntaxHighlightResult {
	readonly highlights?: SimpleHighlight[]
	readonly warning?: string
	readonly error?: string
}

export class SyntaxTreeSitterClient extends TreeSitterClient {
	readonly loader: SyntaxGrammarLoader
	private readonly registeredWithWorker = new Set<string>()
	private readonly onEvent: ((event: SyntaxClientEvent) => void) | undefined

	constructor(options?: SyntaxTreeSitterClientOptions) {
		const onEvent = options?.onEvent
		const loader =
			options?.loader ??
			createSyntaxGrammarLoader({
				...(options?.languages ? { languages: options.languages } : {}),
				...(options?.cacheDir ? { cacheDir: options.cacheDir } : {}),
				...(options?.fetch ? { fetch: options.fetch } : {}),
				...(options?.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
				...(options?.offline !== undefined ? { offline: options.offline } : {}),
				...(options?.env ? { env: options.env } : {}),
				...(onEvent ? { onEvent } : {}),
			})

		super(
			{
				dataPath: loader.cacheDir,
				...(options?.workerPath ? { workerPath: options.workerPath } : {}),
				...(options?.initTimeout !== undefined ? { initTimeout: options.initTimeout } : {}),
			},
			{ autoStartWorker: false },
		)

		this.loader = loader
		this.onEvent = onEvent

		// Attach listeners so worker events never surface as uncaught EventEmitter
		// errors or corrupt the alternate-screen terminal output.
		const emitter = this as unknown as EventEmitter
		emitter.on("error", (message: string, bufferId?: number) => {
			this.onEvent?.({ type: "worker-error", message, ...(bufferId !== undefined ? { bufferId } : {}) })
		})
		emitter.on("warning", (message: string, bufferId?: number) => {
			this.onEvent?.({ type: "worker-warning", message, ...(bufferId !== undefined ? { bufferId } : {}) })
		})
		emitter.on("worker:log", (logType: TreeSitterWorkerLogType, message: string) => {
			this.onEvent?.({ type: "worker-log", logType, message })
		})
	}

	private async ensureWorkerReady(): Promise<boolean> {
		if (this.isInitialized()) return true
		return super
			.initialize()
			.then(() => true)
			.catch((error: unknown) => {
				const message = error instanceof Error ? error.message : String(error)
				this.onEvent?.({ type: "worker-error", message })
				return false
			})
	}

	private async prepareForWorker(filetype: string): Promise<string | null> {
		const prepared = await this.loader.ensureGrammar(filetype)
		if (prepared.status === "unsupported" || prepared.status === "unavailable") {
			return null
		}

		const workerReady = await this.ensureWorkerReady()
		if (!workerReady) return null

		if (prepared.status === "ready" && !this.registeredWithWorker.has(prepared.filetype)) {
			super.addFiletypeParser(prepared.parser)
			this.registeredWithWorker.add(prepared.filetype)
		}

		return prepared.filetype
	}

	override async preloadParser(filetype: string): Promise<boolean> {
		const canonical = await this.prepareForWorker(filetype)
		if (!canonical) return false

		const loaded = await super.preloadParser(canonical).catch((error: unknown) => {
			const message = error instanceof Error ? error.message : String(error)
			this.onEvent?.({ type: "worker-error", message })
			return false
		})

		if (!loaded) {
			this.loader.markFailed(canonical, "worker-error", `Tree-sitter worker failed to preload parser for ${canonical}`)
		}

		return loaded
	}

	override async highlightOnce(content: string, filetype: string): Promise<SyntaxHighlightResult> {
		const canonical = await this.prepareForWorker(filetype)
		if (!canonical) return { highlights: [] }

		const response = await super.highlightOnce(content, canonical).catch((error: unknown) => {
			const message = error instanceof Error ? error.message : String(error)
			return { error: message }
		})

		if (response.error) {
			this.loader.markFailed(canonical, "worker-error", response.error)
			return { highlights: [] }
		}

		return response
	}

	override async highlightAppend(copyId: number, offset: number, text: string, filetype: string): Promise<SyntaxHighlightResult> {
		const canonical = await this.prepareForWorker(filetype)
		if (!canonical) return { highlights: [] }

		const response = await super.highlightAppend(copyId, offset, text, canonical).catch((error: unknown) => {
			const message = error instanceof Error ? error.message : String(error)
			return { error: message }
		})

		if (response.error) {
			this.loader.markFailed(canonical, "worker-error", response.error)
			return { highlights: [] }
		}

		return response
	}

	override async createBuffer(id: number, content: string, filetype: string, version?: number, autoInitialize?: boolean): Promise<boolean> {
		const canonical = await this.prepareForWorker(filetype)
		if (!canonical) return false

		const created = await super.createBuffer(id, content, canonical, version, autoInitialize).catch((error: unknown) => {
			const message = error instanceof Error ? error.message : String(error)
			this.onEvent?.({ type: "worker-error", message })
			return false
		})

		if (!created) {
			this.loader.markFailed(canonical, "worker-error", `Tree-sitter worker failed to initialize buffer for ${canonical}`)
		}

		return created
	}

	override async clearCache(): Promise<void> {
		this.registeredWithWorker.clear()
		if (!this.isInitialized()) return
		await super.clearCache().catch(() => {})
	}

	override async destroy(): Promise<void> {
		this.registeredWithWorker.clear()
		await super.destroy().catch(() => {})
	}
}

let sharedClient: SyntaxTreeSitterClient | null = null
let configuredOptions: SyntaxTreeSitterClientOptions | undefined

export const createSyntaxTreeSitterClient = (options?: SyntaxTreeSitterClientOptions): SyntaxTreeSitterClient => new SyntaxTreeSitterClient(options)

export const configureSyntaxClient = (options?: SyntaxTreeSitterClientOptions): void => {
	configuredOptions = options
}

export const getSyntaxTreeSitterClient = (): SyntaxTreeSitterClient => {
	if (!sharedClient) {
		sharedClient = new SyntaxTreeSitterClient(configuredOptions)
	}
	return sharedClient
}

export const destroySyntaxTreeSitterClient = async (): Promise<void> => {
	const current = sharedClient
	sharedClient = null
	if (!current) return
	await current.destroy()
}

export const resetSyntaxClientForTests = async (): Promise<void> => {
	configuredOptions = undefined
	await destroySyntaxTreeSitterClient()
}
