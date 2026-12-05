import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act, useEffect } from "react"
import { ItemStateProvider, useItemStateStore } from "../src/surfaces/item/ItemState.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("ItemStateProvider", () => {
	test("keeps shared PR and Issue state isolated between mounted item providers", async () => {
		const setup = await createTestRenderer({ width: 32, height: 3 })
		const root = createRoot(setup.renderer)
		const Probe = ({ update }: { readonly update: boolean }) => {
			const active = useItemStateStore((state) => state.commentsViewActive)
			const setActive = useItemStateStore((state) => state.setCommentsViewActive)
			useEffect(() => {
				if (update) setActive(true)
			}, [update, setActive])
			return <text>{active ? "active" : "inactive"}</text>
		}

		act(() => {
			root.render(
				<box flexDirection="column">
					<ItemStateProvider>
						<Probe update />
					</ItemStateProvider>
					<ItemStateProvider>
						<Probe update={false} />
					</ItemStateProvider>
				</box>,
			)
		})
		await act(async () => setup.renderOnce())

		expect(setup.captureCharFrame()).toContain("active")
		expect(setup.captureCharFrame()).toContain("inactive")

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
