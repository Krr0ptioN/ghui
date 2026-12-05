import { afterEach, describe, expect, test } from "bun:test"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { loadStoredDiffWhitespaceMode, saveStoredDiffWhitespaceMode } from "@/modules/pull-requests/index.js"

const originalConfigDir = process.env.GHUI_CONFIG_DIR
const tempDirs: string[] = []

afterEach(async () => {
	if (originalConfigDir === undefined) delete process.env.GHUI_CONFIG_DIR
	else process.env.GHUI_CONFIG_DIR = originalConfigDir
	await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })))
	tempDirs.length = 0
})

const useTempConfig = async () => {
	const dir = await mkdtemp(join(tmpdir(), "ghui-diff-preferences-"))
	tempDirs.push(dir)
	process.env.GHUI_CONFIG_DIR = dir
	await writeFile(join(dir, "config.json"), '{"theme":"catppuccin","editorCommand":"nvim"}')
	return join(dir, "config.json")
}

describe("pull request diff whitespace preference", () => {
	test("defaults to ignoring whitespace changes", async () => {
		await useTempConfig()
		expect(await Effect.runPromise(loadStoredDiffWhitespaceMode)).toBe("ignore")
	})

	test("persists the selected mode without dropping other application settings", async () => {
		const configPath = await useTempConfig()
		await Effect.runPromise(saveStoredDiffWhitespaceMode("show"))
		expect(await Effect.runPromise(loadStoredDiffWhitespaceMode)).toBe("show")
		expect(JSON.parse(await readFile(configPath, "utf8"))).toEqual({
			theme: "catppuccin",
			editorCommand: "nvim",
			diffWhitespaceMode: "show",
		})
	})
})
