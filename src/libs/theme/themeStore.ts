import { Effect } from "effect"
import { loadConfig, updateConfig } from "@/common/configStore.js"
import { isThemeId, type ThemeId } from "@/libs/theme/colors.js"
import { normalizeThemeConfig, type ThemeConfig } from "@/libs/theme/themeConfig.js"

export const loadStoredThemeId: Effect.Effect<ThemeId> = Effect.catchCause(
	Effect.tryPromise(async () => {
		const config = await loadConfig()
		return isThemeId(config.theme) ? config.theme : "ghui"
	}),
	() => Effect.succeed("ghui" satisfies ThemeId),
)

export const loadStoredThemeConfig: Effect.Effect<ThemeConfig> = Effect.catchCause(
	Effect.tryPromise(async () => normalizeThemeConfig(await loadConfig())),
	() => Effect.succeed(normalizeThemeConfig({})),
)

export const loadStoredSystemThemeAutoReload: Effect.Effect<boolean> = Effect.catchCause(
	Effect.tryPromise(async () => {
		const config = await loadConfig()
		return typeof config.systemThemeAutoReload === "boolean" ? config.systemThemeAutoReload : false
	}),
	() => Effect.succeed(false),
)

export const loadStoredShowScrollbars: Effect.Effect<boolean> = Effect.catchCause(
	Effect.tryPromise(async () => {
		const config = await loadConfig()
		return typeof config.showScrollbars === "boolean" ? config.showScrollbars : false
	}),
	() => Effect.succeed(false),
)

export const saveStoredThemeId = (theme: ThemeId): Effect.Effect<void> =>
	Effect.tryPromise(() => updateConfig((config) => (config.themeMode !== "system" && config.theme === theme ? null : { ...config, themeMode: "fixed", theme })))

export const saveStoredThemeConfig = (themeConfig: ThemeConfig): Effect.Effect<void> =>
	Effect.tryPromise(() =>
		updateConfig((config) =>
			themeConfig.mode === "fixed"
				? { ...config, themeMode: "fixed", theme: themeConfig.theme }
				: { ...config, themeMode: "system", darkTheme: themeConfig.darkTheme, lightTheme: themeConfig.lightTheme },
		),
	)
