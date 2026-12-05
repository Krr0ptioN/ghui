import { Effect } from "effect"
import { loadConfig } from "@/common/configStore.js"

export interface StoredEditorConfig {
	readonly editorCommand: string | null
	readonly repoPaths: Readonly<Record<string, string>>
}

export const loadStoredEditorConfig: Effect.Effect<StoredEditorConfig> = Effect.catchCause(
	Effect.tryPromise(async () => {
		const config = await loadConfig()
		const repoPaths = Object.entries(config.repoPaths && typeof config.repoPaths === "object" ? config.repoPaths : {}).filter(
			(entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].length > 0,
		)
		const editorCommand = typeof config.editorCommand === "string" && config.editorCommand.trim().length > 0 ? config.editorCommand : null
		return { editorCommand, repoPaths: Object.fromEntries(repoPaths) }
	}),
	() => Effect.succeed({ editorCommand: null, repoPaths: {} }),
)
