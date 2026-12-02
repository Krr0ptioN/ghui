import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import type { RunsViewModel } from "../src/hooks/useRunsView.js"
import { RunsFeatureProvider, useRunsFeatureStore } from "../src/surfaces/pullRequest/runs/store.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const runsView = (runsSelection: number): RunsViewModel => ({
	ctx: {
		halfPage: 1,
		inDetail: false,
		handleEscape: () => {},
		moveSelection: () => {},
		moveSelectionToBoundary: () => {},
		openSelected: () => {},
		nextFailure: () => {},
		previousFailure: () => {},
		refresh: () => {},
		openInBrowser: () => {},
	},
	runsFullView: true,
	inDetail: false,
	runsState: { status: "loading" },
	detailState: null,
	runsSelection,
	detailSelection: 0,
	detailRows: [],
	selectRow: () => {},
	activateRow: () => {},
})

const Selection = ({ name }: { name: string }) => {
	const selected = useRunsFeatureStore((state) => state.runsSelection)
	return <text>{`${name}:${selected}`}</text>
}

describe("RunsFeatureProvider", () => {
	test("keeps run view models isolated to their provider subtree", async () => {
		const setup = await createTestRenderer({ width: 30, height: 4 })
		const root = createRoot(setup.renderer)
		act(() => {
			root.render(
				<box flexDirection="column">
					<RunsFeatureProvider initialState={runsView(2)}>
						<Selection name="first" />
					</RunsFeatureProvider>
					<RunsFeatureProvider initialState={runsView(7)}>
						<Selection name="second" />
					</RunsFeatureProvider>
				</box>,
			)
		})
		await act(async () => setup.renderOnce())

		const frame = setup.captureCharFrame()
		expect(frame).toContain("first:2")
		expect(frame).toContain("second:7")

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
