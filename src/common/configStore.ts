import { mkdir } from "node:fs/promises"
import { homedir } from "node:os"
import { dirname, join } from "node:path"

export type StoredConfig = Readonly<Record<string, unknown>>

export const configPath = () => {
	const directory =
		process.env.GHUI_CONFIG_DIR ??
		(process.env.XDG_CONFIG_HOME
			? join(process.env.XDG_CONFIG_HOME, "ghui")
			: process.platform === "win32" && process.env.APPDATA
				? join(process.env.APPDATA, "ghui")
				: join(homedir(), ".config", "ghui"))
	return join(directory, "config.json")
}

export const loadConfig = async (): Promise<StoredConfig> => {
	const file = Bun.file(configPath())
	if (!(await file.exists())) return {}
	const value: unknown = JSON.parse(await file.text())
	return value && typeof value === "object" && !Array.isArray(value) ? (value as StoredConfig) : {}
}

export const updateConfig = async (update: (config: StoredConfig) => StoredConfig | null): Promise<void> => {
	const path = configPath()
	const next = update(await loadConfig())
	if (next === null) return
	await mkdir(dirname(path), { recursive: true })
	await Bun.write(path, `${JSON.stringify(next, null, "\t")}\n`)
}
