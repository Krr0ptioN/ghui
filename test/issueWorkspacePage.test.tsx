import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import { IssueList } from "../src/ui/IssueList.js"
import { IssueWorkspacePage } from "../src/surfaces/issue/IssueWorkspacePage.js"
import { computeLayout } from "../src/workspace/layout.js"
import { WorkspaceLayoutProvider, type WorkspaceLayoutState } from "../src/workspace/WorkspaceLayoutContext.js"
import { ItemStateProvider } from "../src/surfaces/item/ItemState.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const renderList = async (status: "loading" | "error" | "ready", repository: string | null, filterText = "") => {
	const setup = await createTestRenderer({ width: 40, height: 4 })
	const root = createRoot(setup.renderer)
	act(() => {
		root.render(
			<IssueList
				issues={[]}
				selectedIndex={0}
				status={status}
				error={status === "error" ? "GitHub unavailable" : null}
				repository={repository}
				contentWidth={40}
				filterText={filterText}
				onSelectIssue={() => {}}
			/>,
		)
	})
	await act(async () => setup.renderOnce())
	const frame = setup.captureCharFrame()
	act(() => root.unmount())
	setup.renderer.destroy()
	return frame
}

describe("Issues workspace list states", () => {
	test("page composes the issue list within workspace layout", async () => {
		const setup = await createTestRenderer({ width: 40, height: 12 })
		const root = createRoot(setup.renderer)
		const state = {
			showScrollbars: false,
			layout: computeLayout({ terminalWidth: 40, terminalHeight: 12, showWorkspaceTabs: true, showDiffFilePanel: false, diffFilePanelWidth: 0 }),
			derivations: { narrowIssueListHeight: 6, narrowIssueDetailHeight: 4, issueListNeedsScroll: false, narrowIssueListNeedsScroll: false, issueJunctions: [] },
		} as WorkspaceLayoutState
		act(() => {
			root.render(
				<ItemStateProvider>
					<WorkspaceLayoutProvider initialState={state}>
						<IssueWorkspacePage
							activeFilterLabel={null}
							issueJunctions={[]}
							issueListProps={{
								issues: [],
								selectedIndex: 0,
								status: "ready",
								error: null,
								repository: null,
								filterText: "",
								showFilterBar: false,
								isFilterEditing: false,
								onSelectIssue: () => {},
							}}
							selectedIssue={null}
							issueListScrollRef={{ current: null }}
							detailScrollRef={{ current: null }}
							detailPreviewScrollRef={{ current: null }}
							detailFullView={false}
						/>
					</WorkspaceLayoutProvider>
				</ItemStateProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		expect(setup.captureCharFrame()).toContain("No issues in your repositories.")
		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("shows loading state", async () => {
		expect(await renderList("loading", null)).toContain("Loading issues...")
	})

	test("shows load errors", async () => {
		expect(await renderList("error", "owner/repo")).toContain("GitHub unavailable")
	})

	test("shows empty states for user and repository scopes", async () => {
		expect(await renderList("ready", null)).toContain("No issues in your repositories.")
		expect(await renderList("ready", "owner/repo")).toContain("No open issues.")
	})

	test("shows filtered empty state", async () => {
		expect(await renderList("ready", "owner/repo", "regression")).toContain("No matching issues.")
	})
})
