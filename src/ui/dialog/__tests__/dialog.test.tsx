import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import { Dialog, SearchModalFrame, StandardModal } from "@/ui/dialog/index.js"
import { HintRow, PlainLine } from "@/ui/primitives/index.js"
import { SPINNER_FRAMES } from "@/ui/spinner.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("Dialog compound components", () => {
	test("connects horizontal dividers to side borders with ├ and ┤ junctions", async () => {
		const setup = await createTestRenderer({ width: 44, height: 12 })
		const root = createRoot(setup.renderer)

		try {
			act(() => {
				root.render(
					<Dialog.Root left={1} top={1} width={40} height={10} bodyHeight={3} junctionRows={[2, 6]}>
						<Dialog.Header>
							<Dialog.Title right={{ text: "confirm" }}>Delete item</Dialog.Title>
						</Dialog.Header>
						<Dialog.Description>Permanent action</Dialog.Description>
						<Dialog.Divider />
						<Dialog.Content>
							<Dialog.Empty message="Nothing to preview" />
						</Dialog.Content>
						<Dialog.Divider />
						<Dialog.Footer>
							<HintRow items={[{ key: "enter", label: "confirm" }]} />
						</Dialog.Footer>
					</Dialog.Root>,
				)
			})
			await act(async () => setup.renderOnce())

			const lines = setup.captureCharFrame().split("\n")
			expect(lines.some((line) => line.includes("Delete item") && line.includes("confirm"))).toBe(true)
			expect(lines.some((line) => line.includes("Nothing to preview"))).toBe(true)
			const dividerLines = lines.filter((line) => line.includes("├") && line.includes("┤"))
			expect(dividerLines.length).toBe(2)
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})

	test("StandardModal preserves header, middle row, and footer junctions", async () => {
		const setup = await createTestRenderer({ width: 44, height: 14 })
		const root = createRoot(setup.renderer)

		try {
			act(() => {
				root.render(
					<StandardModal
						left={1}
						top={1}
						width={40}
						height={12}
						title="Labels"
						subtitle={<PlainLine text="Pick labels" />}
						middleRow={<PlainLine text="Filter: bug" />}
						footer={<HintRow items={[{ key: "esc", label: "close" }]} />}
					>
						<PlainLine text="bug" />
					</StandardModal>,
				)
			})
			await act(async () => setup.renderOnce())

			const lines = setup.captureCharFrame().split("\n")
			const dividerLines = lines.filter((line) => line.includes("├") && line.includes("┤"))
			expect(dividerLines.length).toBe(3)
			expect(lines.some((line) => line.includes("Filter: bug"))).toBe(true)
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})

	test("SearchModalFrame connects top ┬ and header ┴ junctions cleanly", async () => {
		const setup = await createTestRenderer({ width: 50, height: 10 })
		const root = createRoot(setup.renderer)

		try {
			act(() => {
				root.render(
					<SearchModalFrame
						left={1}
						top={1}
						width={46}
						height={8}
						title="Commands"
						query="merge"
						placeholder="Search"
						countText="2 commands"
						footer={<HintRow items={[{ key: "esc", label: "close" }]} />}
					>
						<Dialog.Empty message="No matching command" />
					</SearchModalFrame>,
				)
			})
			await act(async () => setup.renderOnce())

			const frame = setup.captureCharFrame()
			expect(frame).toContain("┬")
			expect(frame).toContain("┴")
			expect(frame).toContain("Commands")
			expect(frame).toContain("merge")
			expect(frame).toContain("No matching command")
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})

	test("Dialog.Loading, Dialog.Title pending spinner, and HintRow spinner render native spinner glyphs", async () => {
		const setup = await createTestRenderer({ width: 46, height: 12 })
		const root = createRoot(setup.renderer)

		try {
			act(() => {
				root.render(
					<Dialog.Root left={1} top={1} width={42} height={10} bodyHeight={3} junctionRows={[2, 6]}>
						<Dialog.Header>
							<Dialog.Title right={{ text: "saving", pending: true, spinner: true }}>Update item</Dialog.Title>
						</Dialog.Header>
						<Dialog.Description>Applying changes</Dialog.Description>
						<Dialog.Divider />
						<Dialog.Content>
							<Dialog.Loading message="Loading labels" />
						</Dialog.Content>
						<Dialog.Divider />
						<Dialog.Footer>
							<HintRow
								items={[
									{ key: "", label: "loading", spinner: true },
									{ key: "esc", label: "close" },
								]}
							/>
						</Dialog.Footer>
					</Dialog.Root>,
				)
			})
			await act(async () => setup.renderOnce())

			const frame = setup.captureCharFrame()
			expect(frame).toContain(`${SPINNER_FRAMES[0]} saving`)
			expect(frame).toContain(`${SPINNER_FRAMES[0]} Loading labels`)
			expect(frame).toContain(`${SPINNER_FRAMES[0]} loading`)
			expect(frame).toContain("esc close")
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})
})
