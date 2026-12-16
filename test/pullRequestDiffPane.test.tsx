import { createRef } from "react"
import { describe, expect, test } from "bun:test"
import type { DiffRenderable, ScrollBoxRenderable } from "@opentui/core"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import type { PullRequestItem } from "@/domain.js"
import { PullRequestDiffPane } from "@/modules/pull-requests/ui/diff/DiffPane.js"
import { DiffReview } from "@/modules/pull-requests/diff/DiffReview.js"
import { buildStackedDiffFiles, PullRequestDiffState, type DiffFilePatch } from "@/modules/pull-requests/diff/diff.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const largeDiff = `@@ -1,40 +1,40 @@\n${Array.from({ length: 40 }, (_, index) => `-const before${index} = ${index}\n+const after${index} = ${index}`).join("\n")}`

describe("PullRequestDiffPane", () => {
	test("keeps the review progress header visible when diff content exceeds the pane", async () => {
		const setup = await createTestRenderer({ width: 90, height: 12 })
		const root = createRoot(setup.renderer)
		const file: DiffFilePatch = { name: "src/large.ts", filetype: "typescript", patch: largeDiff }
		const files = [file]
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
})
