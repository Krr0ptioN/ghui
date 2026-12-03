import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import { RepoWorkspacePage } from "../src/surfaces/repo/RepoWorkspacePage.js"
import { computeLayout } from "../src/workspace/layout.js"
import { WorkspaceLayoutProvider, type WorkspaceLayoutState } from "../src/workspace/WorkspaceLayoutContext.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("Repos workspace page", () => {
	test("composes the repository list and selected repository preview", async () => {
		const setup = await createTestRenderer({ width: 60, height: 16 })
		const root = createRoot(setup.renderer)
		const layout = computeLayout({ terminalWidth: 60, terminalHeight: 16, showWorkspaceTabs: true, showDiffFilePanel: false, diffFilePanelWidth: 0 })
		const state = {
			showScrollbars: false,
			layout,
			derivations: { narrowRepoListHeight: 4, narrowRepoDetailHeight: 5, repoListNeedsScroll: false, narrowRepoListNeedsScroll: false },
		} as WorkspaceLayoutState

		act(() => {
			root.render(
				<WorkspaceLayoutProvider initialState={state}>
					<RepoWorkspacePage
						repoListProps={{
							repositories: [
								{
									repository: "owner/selected",
									pullRequestCount: 2,
									issueCount: 1,
									current: false,
									favorite: true,
									recent: true,
									lastActivityAt: null,
									description: null,
								},
							],
							selectedIndex: 0,
							filterText: "",
							showFilterBar: false,
							isFilterEditing: false,
							onSelectRepository: () => {},
						}}
						selectedRepositoryItem={{
							repository: "owner/selected",
							pullRequestCount: 2,
							issueCount: 1,
							current: false,
							favorite: true,
							recent: true,
							lastActivityAt: null,
							description: null,
						}}
						selectedRepositoryDetails={null}
						detailPreviewScrollRef={{ current: null }}
					/>
				</WorkspaceLayoutProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		const frame = setup.captureCharFrame()
		expect(frame).toContain("owner/selected")
		expect(frame).toContain("Loading…")

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
