import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { RegistryProvider } from "@effect/atom-react"
import { act } from "react"
import { Workspace } from "../src/workspace/Workspace.js"
import { createWorkspacePageRegistry, workspacePageRegistryAtom } from "../src/workspace/pageRegistry.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("Workspace composition", () => {
	test("renders only the active registered page body", async () => {
		const setup = await createTestRenderer({ width: 30, height: 2 })
		const root = createRoot(setup.renderer)
		let inactiveRenders = 0
		const InactiveBody = () => {
			inactiveRenders += 1
			return <text>Inactive body</text>
		}

		act(() => {
			root.render(
				<RegistryProvider initialValues={[[workspacePageRegistryAtom, createWorkspacePageRegistry()]]}>
					<Workspace.Root activePage="issues">
						<Workspace.Page id="pullRequests">
							<InactiveBody />
						</Workspace.Page>
						<Workspace.Page id="issues">
							<text>Issue body</text>
						</Workspace.Page>
					</Workspace.Root>
				</RegistryProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		expect(setup.captureCharFrame()).toContain("Issue body")
		expect(setup.captureCharFrame()).not.toContain("Inactive body")
		expect(inactiveRenders).toBe(0)

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("does not render a page body when its metadata registration is absent", async () => {
		const setup = await createTestRenderer({ width: 30, height: 2 })
		const root = createRoot(setup.renderer)
		let bodyRenders = 0
		const PageBody = () => {
			bodyRenders += 1
			return <text>Unregistered body</text>
		}

		act(() => {
			root.render(
				<RegistryProvider initialValues={[[workspacePageRegistryAtom, createWorkspacePageRegistry([])]]}>
					<Workspace.Root activePage="issues">
						<Workspace.Page id="issues">
							<PageBody />
						</Workspace.Page>
					</Workspace.Root>
				</RegistryProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		expect(setup.captureCharFrame()).not.toContain("Unregistered body")
		expect(bodyRenders).toBe(0)

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
