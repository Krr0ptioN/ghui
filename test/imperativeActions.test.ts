import { describe, expect, test } from "bun:test"
import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
import { useImperativeActions } from "../src/hooks/useImperativeActions.js"
import { activeWorkspacePageAtom } from "../src/workspace/atoms.js"
import { setWorkspacePagePath } from "../src/workspace/pageRegistry.js"
import type { PullRequestItem } from "../src/domain.js"

describe("imperative actions", () => {
	test("opening the diff selects the canonical Pull Request Changes page", () => {
		const registry = AtomRegistry.make()
		setWorkspacePagePath(registry, "pullRequestSummary")
		const actions = useImperativeActions({
			contentWidth: 120,
			detailScrollRef: { current: null },
			detailPreviewScrollRef: { current: null },
			diffScrollRef: { current: null },
			setDetailScrollOffset: () => {},
			setCommentModal: () => {},
			setDiffFullView: () => {},
			setActiveWorkspacePage: (page) => {
				setWorkspacePagePath(registry, page)
			},
			setDetailFullView: () => {},
			setCommentsViewActive: () => {},
			setDiffFileIndex: () => {},
			setDiffScrollTop: () => {},
			setDiffCommentAnchorIndex: () => {},
			setDiffPreferredSide: () => {},
			setDiffCommentRangeStartIndex: () => {},
			setDiffRenderView: () => {},
			selectedPullRequest: {} as PullRequestItem,
			resetDiffLineColors: () => {},
			loadPullRequestDiff: () => {},
		})

		actions.openDiffView()

		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests", "pullRequestChanges"])
	})
})
