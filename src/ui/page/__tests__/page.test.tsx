import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import { Page } from "@/ui/page/index.js"
import { SPINNER_FRAMES } from "@/ui/spinner.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("Page compound components", () => {
	test("renders header, divider, content, and footer composition", async () => {
		const setup = await createTestRenderer({ width: 44, height: 8 })
		const root = createRoot(setup.renderer)

		try {
			act(() => {
				root.render(
					<Page.Root width={44} height={8} paddingX={1}>
						<Page.Header>
							<Page.Title>REVIEWS</Page.Title>
							<Page.Description> Active sessions</Page.Description>
						</Page.Header>
						<Page.Divider />
						<Page.Content>
							<Page.Empty message="No active reviews" />
						</Page.Content>
						<Page.Footer>
							<text>footer hint</text>
						</Page.Footer>
					</Page.Root>,
				)
			})
			await act(async () => setup.renderOnce())

			const frame = setup.captureCharFrame()
			expect(frame).toContain("REVIEWS Active sessions")
			expect(frame).toContain("─")
			expect(frame).toContain("No active reviews")
			expect(frame).toContain("footer hint")
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})

	test("Page.Split renders horizontal separator in wide mode and horizontal divider in narrow mode", async () => {
		const setup = await createTestRenderer({ width: 30, height: 6 })
		const root = createRoot(setup.renderer)

		try {
			act(() => {
				root.render(
					<Page.Split
						orientation="horizontal"
						width={30}
						height={6}
						primaryWidth={14}
						secondaryWidth={15}
						primary={
							<Page.Pane height={6}>
								<text>Left</text>
							</Page.Pane>
						}
						secondary={
							<Page.Pane height={6}>
								<text>Right</text>
							</Page.Pane>
						}
					/>,
				)
			})
			await act(async () => setup.renderOnce())

			const wideFrame = setup.captureCharFrame()
			expect(wideFrame).toContain("Left")
			expect(wideFrame).toContain("│")
			expect(wideFrame).toContain("Right")

			act(() => {
				root.render(
					<Page.Split
						orientation="vertical"
						width={30}
						height={6}
						primaryWidth={14}
						secondaryWidth={15}
						primary={
							<Page.Pane height={2}>
								<text>Top</text>
							</Page.Pane>
						}
						secondary={
							<Page.Pane height={3}>
								<text>Bottom</text>
							</Page.Pane>
						}
					/>,
				)
			})
			await act(async () => setup.renderOnce())

			const narrowFrame = setup.captureCharFrame()
			expect(narrowFrame).toContain("Top")
			expect(narrowFrame).toContain("─")
			expect(narrowFrame).toContain("Bottom")
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})

	test("Page.Loading renders centered native spinner glyph", async () => {
		const setup = await createTestRenderer({ width: 32, height: 5 })
		const root = createRoot(setup.renderer)

		try {
			act(() => {
				root.render(
					<Page.Root width={32} height={5}>
						<Page.Loading message="Loading repositories" />
					</Page.Root>,
				)
			})
			await act(async () => setup.renderOnce())

			expect(setup.captureCharFrame()).toContain(`${SPINNER_FRAMES[0]} Loading repositories`)
		} finally {
			act(() => root.unmount())
			setup.renderer.destroy()
		}
	})
})
