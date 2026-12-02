import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import { WorkspaceTabs, workspaceTabSeparatorColumns } from "../src/ui/WorkspaceTabs.js"
import { Tabs } from "../src/ui/tabs/index.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("WorkspaceTabs", () => {
	test("renders scoped tabs with counts and fills the available row", async () => {
		const setup = await createTestRenderer({ width: 60, height: 2 })
		const root = createRoot(setup.renderer)
		act(() => {
			root.render(<WorkspaceTabs activeSurface="pullRequests" width={60} surfaces={["pullRequests", "issues"]} counts={{ pullRequests: 12, issues: 4 }} onSelect={() => {}} />)
		})
		await act(async () => setup.renderOnce())

		const row = setup.captureCharFrame().split("\n")[0] ?? ""
		expect(row).toContain("PULL REQUESTS 12")
		expect(row).toContain("ISSUES 4")
		expect(row).toContain("│")
		expect(row.length).toBe(60)

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("keeps custom trigger widths aligned with workspace divider junctions", () => {
		const getTabWidth = (_surface, defaultWidth) => defaultWidth + 2
		expect(workspaceTabSeparatorColumns({}, ["issues"], getTabWidth)).toEqual([10])
	})

	test("compound parts expose selected state for custom trigger and content rendering", async () => {
		const setup = await createTestRenderer({ width: 24, height: 3 })
		const root = createRoot(setup.renderer)
		act(() => {
			root.render(
				<Tabs.Root defaultValue="issues" variant="custom" styles={{ custom: { activeColor: () => "#ff0000" } }}>
					<Tabs.List width={24}>
						<Tabs.Trigger value="pulls">Pulls</Tabs.Trigger>
						<Tabs.Trigger value="issues" render={(state) => <text fg={state.style.activeColor()}>{state.selected ? "[Issues]" : "Issues"}</text>} />
					</Tabs.List>
					<Tabs.Content value="issues">
						<text>Issue panel</text>
					</Tabs.Content>
					<Tabs.Content value="pulls">
						<text>Pull request panel</text>
					</Tabs.Content>
				</Tabs.Root>,
			)
		})
		await act(async () => setup.renderOnce())

		const frame = setup.captureCharFrame()
		expect(frame).toContain("[Issues]")
		expect(frame).toContain("Pulls")
		expect(frame).toContain("Issue panel")
		expect(frame).not.toContain("Pull request panel")

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
