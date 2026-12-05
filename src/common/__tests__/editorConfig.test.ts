import { afterEach, describe, expect, test } from "bun:test"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { loadStoredEditorConfig } from "@/common/editorConfig.js"

const originalConfigDir = process.env.GHUI_CONFIG_DIR
const tempDirs: string[] = []

afterEach(async () => {
	if (originalConfigDir === undefined) delete process.env.GHUI_CONFIG_DIR
	else process.env.GHUI_CONFIG_DIR = originalConfigDir
	await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })))
	tempDirs.length = 0
})

const useTempConfig = async (content?: string) => {
	const dir = await mkdtemp(join(tmpdir(), "ghui-editor-config-"))
	tempDirs.push(dir)
	process.env.GHUI_CONFIG_DIR = dir
	if (content !== undefined) await writeFile(join(dir, "config.json"), content)
}

const loadEditorConfig = () => Effect.runPromise(loadStoredEditorConfig)

describe("loadStoredEditorConfig", () => {
	test("defaults to no command and empty repoPaths", async () => {
		await useTempConfig()
		expect(await loadEditorConfig()).toEqual({ editorCommand: null, repoPaths: {} })
	})

	test("reads editorCommand and repoPaths", async () => {
		await useTempConfig('{"editorCommand":"nvim {{repoPath}}","repoPaths":{"dlvhdr/gh-dash":"~/code/gh-dash"}}')
		expect(await loadEditorConfig()).toEqual({ editorCommand: "nvim {{repoPath}}", repoPaths: { "dlvhdr/gh-dash": "~/code/gh-dash" } })
	})

	test("treats blank editorCommand as unset", async () => {
		await useTempConfig('{"editorCommand":"   "}')
		expect((await loadEditorConfig()).editorCommand).toBeNull()
	})

	test("drops non-string repoPaths entries", async () => {
		await useTempConfig('{"repoPaths":{"a/b":"/ok","c/d":123,"e/f":""}}')
		expect((await loadEditorConfig()).repoPaths).toEqual({ "a/b": "/ok" })
	})

	test("ignores a non-object repoPaths value", async () => {
		await useTempConfig('{"repoPaths":"nope"}')
		expect((await loadEditorConfig()).repoPaths).toEqual({})
	})
})
