import { createRef } from "react"
import { describe, expect, test } from "bun:test"
import type { DiffRenderable, ScrollBoxRenderable } from "@opentui/core"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import type { PullRequestItem } from "@/domain.js"
import { PullRequestDiffPane } from "@/modules/pull-requests/ui/diff/DiffPane.js"
import { DiffFilePanel } from "@/modules/pull-requests/diff/DiffFilePanel.js"
import { DiffReview } from "@/modules/pull-requests/diff/DiffReview.js"
import { buildStackedDiffFiles, PullRequestDiffState, type DiffFilePatch } from "@/modules/pull-requests/diff/diff.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const largeDiff = `@@ -1,40 +1,40 @@\n${Array.from({ length: 40 }, (_, index) => `-const before${index} = ${index}\n+const after${index} = ${index}`).join("\n")}`

describe("PullRequestDiffPane", () => {
	const pullRequest = {
		repository: "owner/repo",
		author: "reviewer",
		headRefOid: "abc123",
		headRefName: "feature",
		baseRefName: "main",
		defaultBranchName: "main",
		number: 42,
		title: "Large diff",
		body: "",
		labels: [],
		additions: 40,
		deletions: 40,
		changedFiles: 1,
		state: "open",
		reviewStatus: "none",
		checkStatus: "none",
		checkSummary: null,
		checks: [],
		autoMergeEnabled: false,
		mergeStatus: "unknown",
		detailLoaded: true,
		createdAt: new Date(0),
		updatedAt: new Date(0),
		closedAt: null,
		url: "https://github.com/owner/repo/pull/42",
	} satisfies PullRequestItem

	test("collapsed files keep distinct review marks and clickable headers in the pane and file list", async () => {
		const setup = await createTestRenderer({ width: 130, height: 16 })
		const root = createRoot(setup.renderer)
		const files = ["pending.ts", "reviewed.ts"].map((name) => ({ name, patch: largeDiff, filetype: "typescript" }))
		const toggles: string[] = []
		const marks: string[] = []
		const noop = () => {}
		const render = async (collapsedPaths: ReadonlySet<string>, pickerActive: boolean) => {
			act(() => {
				root.render(
					<DiffReview.Provider
						value={{
							reviewedFiles: files.map((file, index) => ({ path: file.name, patchHash: "abc", viewed: index === 1, updatedAt: 1 })),
							collapsedPaths,
							workflowState: { _tag: "InProgress", action: "end", label: "End review" },
							onToggleViewed: (file) => marks.push(file.name),
							onToggleCollapsed: (path) => toggles.push(path),
							onStartReview: noop,
							onEndReview: noop,
						}}
					>
						<box flexDirection="row">
							<DiffFilePanel
								files={files}
								currentFileIndex={0}
								width={40}
								height={16}
								pickerActive={pickerActive}
								pickerQuery=""
								pickerSelectedIndex={0}
								pickerResults={files.map((file, index) => ({ file, index, matchIndexes: [] }))}
								reviewedPaths={["reviewed.ts"]}
								reviewedCount={1}
								collapsedPaths={collapsedPaths}
								onSelectFile={noop}
							/>
							<PullRequestDiffPane
								identity={{ pullRequest, loadingIndicator: "" }}
								layout={{ paneWidth: 90, height: 16, showScrollbar: false }}
								render={{
									diffState: PullRequestDiffState.Ready({ patch: largeDiff, files }),
									stackedFiles: buildStackedDiffFiles(files, "unified", "none", 90, collapsedPaths),
									scrollTop: 0,
									view: "unified",
									whitespaceMode: "show",
									wrapMode: "none",
								}}
								comments={{ selectedAnchor: null, selectedLabel: null, thread: [], selectLine: noop }}
								refs={{ scroll: null, setDiff: noop }}
								theme={{ id: "ghui", generation: 0 }}
							/>
						</box>
					</DiffReview.Provider>,
				)
			})
			await act(async () => setup.renderOnce())
			return setup.captureCharFrame().split("\n")
		}
		const railRow = (rows: readonly string[], name: string) => rows.map((row) => row.slice(0, 40)).find((row) => row.includes(name))
		const rows = await render(new Set(files.map((file) => file.name)), false)
		expect(rows.join("\n")).toContain("1 reviewed · 1 remaining")
		expect(rows.join("\n")).not.toContain("after0")
		expect(railRow(rows, "pending.ts")).toContain("▸ pending.ts")
		expect(railRow(rows, "pending.ts")).not.toContain("✓")
		expect(railRow(rows, "reviewed.ts")).toMatch(/▸ reviewed.ts\s+✓/)
		for (const name of ["pending.ts", "reviewed.ts"]) {
			const index = rows.findIndex((row) => row.slice(40).includes(name))
			expect(rows[index]?.slice(40)).toMatch(/▸ .*expand\s+(un)?mark/)
			await act(async () => {
				await setup.mockMouse.click(rows[index]!.indexOf("expand"), index)
			})
		}
		expect(toggles).toEqual(["pending.ts", "reviewed.ts"])
		expect(marks).toEqual([])
		const expanded = await render(new Set(["pending.ts"]), true)
		expect(railRow(expanded, "pending.ts")).toContain("▸ pending.ts")
		expect(railRow(expanded, "reviewed.ts")).not.toContain("▸")
		expect(railRow(expanded, "reviewed.ts")).toMatch(/reviewed.ts\s+✓/)
		expect(expanded.join("\n")).toMatch(/✓ reviewed\s+collapse\s+unmark/)
		expect(expanded.join("\n")).toContain("after0")
		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("keeps the review progress header visible when diff content exceeds the pane", async () => {
		const setup = await createTestRenderer({ width: 90, height: 12 })
		const root = createRoot(setup.renderer)
		const file: DiffFilePatch = { name: "src/large.ts", filetype: "typescript", patch: largeDiff }
		const files = [file]
		const noop = () => {}
		const props = {
			identity: { pullRequest, loadingIndicator: "" },
			layout: { paneWidth: 90, height: 12, showScrollbar: false },
			render: {
				diffState: PullRequestDiffState.Ready({ patch: largeDiff, files }),
				stackedFiles: buildStackedDiffFiles(files, "unified", "none", 90),
				scrollTop: 0,
				view: "unified" as const,
				whitespaceMode: "show" as const,
				wrapMode: "none" as const,
			},
			comments: { selectedAnchor: null, selectedLabel: null, thread: [], selectLine: noop },
			refs: { scroll: createRef<ScrollBoxRenderable>(), setDiff: (_index: number, _diff: DiffRenderable | null) => {} },
			theme: { id: "ghui" as const, generation: 0 },
		}

		act(() => {
			root.render(
				<DiffReview.Provider
					value={{
						reviewedFiles: [],
						collapsedPaths: new Set(),
						workflowState: { _tag: "NotStarted", action: "start", label: "Start review" },
						onToggleViewed: noop,
						onToggleCollapsed: noop,
						onStartReview: noop,
						onEndReview: noop,
					}}
				>
					<PullRequestDiffPane {...props} />
				</DiffReview.Provider>,
			)
		})
		await act(async () => setup.renderOnce())

		const rows = setup.captureCharFrame().split("\n")
		expect(rows[0]).toContain("#42")
		const progressRow = rows.find((row) => row.includes("remaining"))
		expect(progressRow).toContain("Start review")
		expect(progressRow).not.toContain("after0")

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("renders created files in unified layout when the diff pane is in split mode", async () => {
		const setup = await createTestRenderer({ width: 100, height: 14 })
		const root = createRoot(setup.renderer)
		const createdPatch = `diff --git a/src/created.ts b/src/created.ts
new file mode 100644
--- /dev/null
+++ b/src/created.ts
@@ -0,0 +1,2 @@
+export const createdLine = "fresh file content"
+export const secondLine = true`
		const modifiedPatch = `diff --git a/src/modified.ts b/src/modified.ts
--- a/src/modified.ts
+++ b/src/modified.ts
@@ -1,1 +1,1 @@
-const oldVal = 1
+const newVal = 2`
		const files: readonly DiffFilePatch[] = [
			{ name: "src/created.ts", filetype: "typescript", patch: createdPatch },
			{ name: "src/modified.ts", filetype: "typescript", patch: modifiedPatch },
		]
		const noop = () => {}
		const stackedFiles = buildStackedDiffFiles(files, "split", "none", 100)

		act(() => {
			root.render(
				<DiffReview.Provider
					value={{
						reviewedFiles: [],
						collapsedPaths: new Set(),
						workflowState: { _tag: "NotStarted", action: "start", label: "Start review" },
						onToggleViewed: noop,
						onToggleCollapsed: noop,
						onStartReview: noop,
						onEndReview: noop,
					}}
				>
					<PullRequestDiffPane
						identity={{ pullRequest, loadingIndicator: "" }}
						layout={{ paneWidth: 100, height: 14, showScrollbar: false }}
						render={{
							diffState: PullRequestDiffState.Ready({ patch: `${createdPatch}\n${modifiedPatch}`, files }),
							stackedFiles,
							scrollTop: 0,
							view: "split",
							whitespaceMode: "show",
							wrapMode: "none",
						}}
						comments={{ selectedAnchor: null, selectedLabel: null, thread: [], selectLine: noop }}
						refs={{ scroll: createRef<ScrollBoxRenderable>(), setDiff: (_index: number, _diff: DiffRenderable | null) => {} }}
						theme={{ id: "ghui", generation: 0 }}
					/>
				</DiffReview.Provider>,
			)
		})
		await act(async () => setup.renderOnce())

		const rows = setup.captureCharFrame().split("\n")
		const createdRow = rows.find((row) => row.includes("createdLine"))
		const modifiedRow = rows.find((row) => row.includes("oldVal"))
		expect(createdRow).toBeDefined()
		expect(modifiedRow).toBeDefined()
		// Created file renders unified starting on the left edge, not pushed to the right half of a split view
		expect(createdRow!.indexOf("createdLine")).toBeLessThan(30)
		// Modified file stays in split view with oldVal on the left and newVal on the right half
		expect(modifiedRow!.indexOf("oldVal")).toBeLessThan(30)
		expect(modifiedRow!.indexOf("newVal")).toBeGreaterThan(45)

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
