import { Effect, Schema } from "effect"
import { loadConfig, updateConfig } from "@/common/configStore.js"

export const DiffWhitespaceMode = Schema.Literals(["ignore", "show"])
export type DiffWhitespaceMode = Schema.Schema.Type<typeof DiffWhitespaceMode>

export const loadStoredDiffWhitespaceMode: Effect.Effect<DiffWhitespaceMode> = Effect.catchCause(
	Effect.tryPromise(async () => {
		const config = await loadConfig()
		return Schema.is(DiffWhitespaceMode)(config.diffWhitespaceMode) ? config.diffWhitespaceMode : "ignore"
	}),
	() => Effect.succeed("ignore" satisfies DiffWhitespaceMode),
)

export const saveStoredDiffWhitespaceMode = (mode: DiffWhitespaceMode): Effect.Effect<void> =>
	Effect.tryPromise(() => updateConfig((config) => (config.diffWhitespaceMode === mode ? null : { ...config, diffWhitespaceMode: mode })))
