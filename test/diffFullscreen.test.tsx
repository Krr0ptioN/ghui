import { beforeAll, describe, expect, test } from "bun:test"
import type { AtomRegistry } from "effect/unstable/reactivity/AtomRegistry"
import { act, useContext } from "react"
import { WorkspaceChromeProvider, useWorkspaceChromeApi, useWorkspaceChromeStore } from "@/app/shell/WorkspaceChromeContext.js"

const originalConsoleError = console.error
console.error = (...args: unknown[]) => {
	const first = args[0]
	if (typeof first === "string" && first.includes("inside a test was not wrapped in act")) return
	if (typeof first === "string" && first.includes("Cannot update a component")) {
		if (args[1] === "App" && args[2] === "App") return
		throw new Error(first)
	}
	originalConsoleError(...args)
}

process.env.GHUI_MOCK_PR_COUNT = "20"
process.env.GHUI_MOCK_REPO_COUNT = "4"
process.env.GHUI_MOCK_FIXTURE_PATH = "/var/folders/dd/5fz89drs5p9_r0fk7rwqqnbr0000gn/T/opencode/ghui-test-no-fixture.json"
process.env.GHUI_MOCK_WORKSPACE_PREFERENCES_PATH = "off"
process.env.GHUI_PR_PAGE_SIZE = "100"

const loadApp = async () => {
	const { createTestRenderer } = await import("@opentui/core/testing")
	const { createRoot } = await import("@opentui/react")
	const { RegistryContext, RegistryProvider } = await import("@effect/atom-react")
	const { activeWorkspacePageAtom } = await import("@/app/router/atoms.js")
	const { commandRuntimeAtom } = await import("@/libs/command-runner/commands/runtimeAtom.js")
	const { App } = await import("@/app/App.js")
	return { createTestRenderer, createRoot, RegistryContext, RegistryProvider, activeWorkspacePageAtom, commandRuntimeAtom, App }
}

let cached: Awaited<ReturnType<typeof loadApp>> | null = null
beforeAll(async () => {
	// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
	globalThis.IS_REACT_ACT_ENVIRONMENT = true
	cached = await loadApp()
})

const stepFrame = async (renderOnce: () => Promise<void>) => {
	await act(async () => {
		await renderOnce()
		await new Promise<void>((resolve) => setTimeout(resolve, 1))
	})
}

const settle = async (renderOnce: () => Promise<void>, predicate: () => boolean, attempts = 60) => {
	for (let i = 0; i < attempts; i++) {
		await stepFrame(renderOnce)
		if (predicate()) return true
	}
	return false
}

const setupApp = async (cols = 120, rows = 24) => {
	if (!cached) cached = await loadApp()
	const { createTestRenderer, createRoot, RegistryContext, RegistryProvider, activeWorkspacePageAtom, commandRuntimeAtom, App } = cached
	const setup = await createTestRenderer({ width: cols, height: rows })
	const root = createRoot(setup.renderer)
	let registry: AtomRegistry | undefined
	const CaptureRegistry = () => {
		registry = useContext(RegistryContext)
		return null
	}
	act(() => {
		root.render(
			<RegistryProvider>
				<CaptureRegistry />
				<App />
			</RegistryProvider>,
		)
	})
	const ready = await settle(setup.renderOnce, () => setup.captureCharFrame().includes("#1000"))
	if (!ready) throw new Error("App never rendered mock PRs:\n" + setup.captureCharFrame())
	if (!registry) throw new Error("Workspace registry was not captured")
	return { ...setup, root, registry, activeWorkspacePageAtom, commandRuntimeAtom }
}

describe("WorkspaceChromeProvider", () => {
	test("isolates mounted providers and mutates state via explicit methods", async () => {
		if (!cached) cached = await loadApp()
		const { createTestRenderer, createRoot } = cached
		const setup = await createTestRenderer({ width: 40, height: 4 })
		const root = createRoot(setup.renderer)
		let firstApi: ReturnType<typeof useWorkspaceChromeApi> | undefined
		let secondApi: ReturnType<typeof useWorkspaceChromeApi> | undefined
		const Probe = ({ label, onApi }: { readonly label: string; readonly onApi: (api: ReturnType<typeof useWorkspaceChromeApi>) => void }) => {
			onApi(useWorkspaceChromeApi())
			const fullscreen = useWorkspaceChromeStore((state) => state.diffFullscreen)
			return <text>{`${label}:${fullscreen}`}</text>
		}
		try {
			act(() => {
				root.render(
					<box flexDirection="column">
						<WorkspaceChromeProvider>
							<Probe label="first" onApi={(api) => (firstApi = api)} />
						</WorkspaceChromeProvider>
						<WorkspaceChromeProvider>
							<Probe label="second" onApi={(api) => (secondApi = api)} />
						</WorkspaceChromeProvider>
					</box>,
				)
			})
			await act(async () => setup.renderOnce())
			expect(setup.captureCharFrame()).toContain("first:false")
			expect(setup.captureCharFrame()).toContain("second:false")

			act(() => firstApi!.getState().enterDiffFullscreen())
			await act(async () => setup.renderOnce())
			expect(setup.captureCharFrame()).toContain("first:true")
			expect(setup.captureCharFrame()).toContain("second:false")

			act(() => firstApi!.getState().toggleDiffFullscreen())
			await act(async () => setup.renderOnce())
			expect(setup.captureCharFrame()).toContain("first:false")

			act(() => secondApi!.getState().setDiffFullscreen(true))
			await act(async () => setup.renderOnce())
			expect(setup.captureCharFrame()).toContain("second:true")

			act(() => secondApi!.getState().exitDiffFullscreen())
			await act(async () => setup.renderOnce())
			expect(setup.captureCharFrame()).toContain("second:false")
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})
})

describe("full-screen diff mode", () => {
	test("toggles chrome via shift+z and command palette, preserves diff interactions, and restores chrome on escape or page switch", async () => {
		const { captureCharFrame, mockInput, renderOnce, renderer, root, registry, activeWorkspacePageAtom, commandRuntimeAtom } = await setupApp(120, 24)
		const frameRows = () => captureCharFrame().replace(/\n$/, "").split("\n")
		try {
			// Open PR diff view
			act(() => mockInput.pressKey("d"))
			const diffReady = await settle(renderOnce, () => captureCharFrame().includes("src/mockDiff.ts"))
			expect(diffReady).toBe(true)

			const normalRows = frameRows()
			// Normal mode shows top header and workspace tabs, pushing the diff pane down
			expect(normalRows[0]).toContain("HOME")
			expect(normalRows.join("\n")).toContain("PULL REQUESTS")
			expect(normalRows.join("\n")).toContain("CHANGES")
			const normalDiffHeaderRow = normalRows.findIndex((row) => row.includes("#1000") && row.includes("+"))
			expect(normalDiffHeaderRow).toBeGreaterThan(0)

			// Enter full-screen diff via shift+z
			act(() => mockInput.pressKey("z", { shift: true }))
			const enteredFullscreen = await settle(renderOnce, () => registry.get(commandRuntimeAtom).diffFullscreen && !captureCharFrame().includes("PULL REQUESTS"))
			expect(enteredFullscreen).toBe(true)

			const fullscreenRows = frameRows()
			expect(fullscreenRows).toHaveLength(24)
			// Top header, workspace tabs, and bottom footer are hidden; diff pane header starts at row 0
			expect(fullscreenRows[0]).toContain("#1000")
			expect(fullscreenRows[0]).not.toContain("HOME")
			expect(fullscreenRows.join("\n")).not.toContain("PULL REQUESTS")
			expect(fullscreenRows.join("\n")).not.toContain("CHANGES")
			expect(fullscreenRows.at(-1)).not.toContain("Z full")

			// Diff scrolling and file collapse continue working in full-screen mode
			act(() => mockInput.pressKey("j"))
			await stepFrame(renderOnce)
			act(() => mockInput.pressKey("z"))
			await stepFrame(renderOnce)
			act(() => mockInput.pressKey("f"))
			const collapsed = await settle(renderOnce, () => captureCharFrame().includes("expand"))
			expect(collapsed).toBe(true)

			// Expand back
			act(() => mockInput.pressKey("z"))
			await stepFrame(renderOnce)
			act(() => mockInput.pressKey("f"))
			await settle(renderOnce, () => captureCharFrame().includes("collapse"))

			// Command palette modal works in full-screen mode and can toggle full-screen back off
			act(() => mockInput.pressKey("p", { ctrl: true }))
			const paletteOpened = await settle(renderOnce, () => captureCharFrame().includes("Commands"))
			expect(paletteOpened).toBe(true)
			for (const ch of "exit full-screen diff") {
				act(() => mockInput.pressKey(ch))
			}
			const commandMatched = await settle(renderOnce, () => captureCharFrame().includes("Exit full-screen diff"))
			expect(commandMatched).toBe(true)
			act(() => mockInput.pressEnter())
			const exitedViaPalette = await settle(renderOnce, () => !registry.get(commandRuntimeAtom).diffFullscreen && frameRows()[0]!.includes("HOME"))
			expect(exitedViaPalette).toBe(true)

			// Re-enter full-screen and verify Escape exits full-screen first, then closes diff
			act(() => mockInput.pressKey("z", { shift: true }))
			await settle(renderOnce, () => registry.get(commandRuntimeAtom).diffFullscreen)

			act(() => mockInput.pressEscape())
			const exitedFullscreenOnEsc = await settle(renderOnce, () => !registry.get(commandRuntimeAtom).diffFullscreen && frameRows()[0]!.includes("HOME"))
			expect(exitedFullscreenOnEsc).toBe(true)
			expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests", "pullRequestChanges"])

			act(() => mockInput.pressEscape())
			const closedDiffOnSecondEsc = await settle(renderOnce, () => registry.get(activeWorkspacePageAtom).length === 1)
			expect(closedDiffOnSecondEsc).toBe(true)

			// Leaving diff view while full-screen is active restores normal workspace chrome
			act(() => mockInput.pressKey("d"))
			await settle(renderOnce, () => captureCharFrame().includes("src/mockDiff.ts"))
			act(() => mockInput.pressKey("z", { shift: true }))
			await settle(renderOnce, () => registry.get(commandRuntimeAtom).diffFullscreen)
			act(() => registry.set(activeWorkspacePageAtom, ["pullRequests"]))
			const chromeRestored = await settle(renderOnce, () => {
				const rows = frameRows()
				return rows[0]!.includes("HOME") && rows.join("\n").includes("PULL REQUESTS")
			})
			expect(chromeRestored).toBe(true)
		} finally {
			act(() => root.unmount())
			renderer.destroy()
		}
	})
})
