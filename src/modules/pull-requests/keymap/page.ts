import { context } from "@/libs/keymap/index.js"
import type { ListNavCtx } from "@/app/keymap/workspace/listNav.js"
import type { DetailViewCtx } from "@/app/keymap/workspace/detailView.js"
import { countedVerticalBindings } from "@/libs/keymap/helpers.js"

const List = context<ListNavCtx>()
const itemSelected = (s: ListNavCtx) => (s.visibleCount > 0 ? true : "No item selected.")
const filterable = (s: ListNavCtx) => s.canGoUpWorkspace
const commitsActive = (s: ListNavCtx) => s.pullRequestCommitsActive

export const pullRequestKeymap = List(
	{ id: "list.half-up", title: "Half page up", keys: ["ctrl+u"], run: (s) => (commitsActive(s) ? s.moveCommitSelection(-s.halfPage) : s.stepSelected(-s.halfPage)) },
	{ id: "list.half-down", title: "Half page down", keys: ["ctrl+d"], run: (s) => (commitsActive(s) ? s.moveCommitSelection(s.halfPage) : s.stepSelected(s.halfPage)) },
	...countedVerticalBindings<ListNavCtx>((s, delta) => {
		if (commitsActive(s)) s.moveCommitSelection(delta)
		else if (delta < 0) s.stepSelectedUp(-delta)
		else s.stepSelectedDown(delta)
	}),
	{ id: "list.up", title: "Up", keys: ["up", "k"], run: (s) => (commitsActive(s) ? s.moveCommitSelection(-1) : s.stepSelectedUpWrap()) },
	{ id: "list.down", title: "Down", keys: ["down", "j"], run: (s) => (commitsActive(s) ? s.moveCommitSelection(1) : s.stepSelectedDownWithLoadMore()) },
	{ id: "list.top", title: "Top", keys: ["g g"], run: (s) => (commitsActive(s) ? s.moveCommitSelection(-Number.MAX_SAFE_INTEGER) : s.setSelected(0)) },
	{
		id: "list.bottom",
		title: "Bottom",
		keys: ["shift+g"],
		run: (s) => (commitsActive(s) ? s.moveCommitSelection(Number.MAX_SAFE_INTEGER) : s.setSelected(s.visibleCount === 0 ? 0 : s.visibleCount - 1)),
	},
	{ id: "list.group-prev", title: "Previous group", keys: ["[", "meta+up", "meta+k", "shift+k"], run: (s) => s.moveSelectedToPreviousGroup() },
	{ id: "list.group-next", title: "Next group", keys: ["]", "meta+down", "meta+j", "shift+j"], run: (s) => s.moveSelectedToNextGroup() },
	{ id: "list.filter", title: "Filter", keys: ["/"], run: (s) => s.runCommandById("filter.open") },
	{ id: "list.scope-filter", title: "Filter items", keys: ["f"], when: filterable, run: (s) => s.openFilterModal() },
	{ id: "list.refresh", title: "Refresh", keys: ["r"], run: (s) => s.runCommandById("pull.refresh") },
	{ id: "list.diff", title: "Open diff", keys: ["d"], run: (s) => s.runCommandById("diff.open") },
	{ id: "list.runs", title: "Open workflow runs", keys: ["a"], run: (s) => s.runCommandById("runs.open") },
	{ id: "list.review", title: "Review pull request", keys: ["shift+r"], run: (s) => s.runCommandById("pull.submit-review") },
	{ id: "list.merge", title: "Merge", keys: ["m", "shift+m"], run: (s) => s.runCommandById("pull.merge") },
	{ id: "list.close-pr", title: "Close PR", keys: ["x"], run: (s) => s.runCommandById("pull.close") },
	{ id: "list.open-browser", title: "Open in browser", keys: ["o"], run: (s) => s.runCommandById("pull.open-browser") },
	{ id: "list.open-editor", title: "Open in editor", keys: ["e"], run: (s) => s.runCommandById("pull.open-editor") },
	{ id: "list.toggle-draft", title: "Toggle draft", keys: ["s", "shift+s"], run: (s) => s.runCommandById("pull.toggle-draft") },
	{ id: "list.copy", title: "Copy metadata", keys: ["y"], run: (s) => s.runCommandById("pull.copy-metadata") },
	{ id: "list.labels", title: "Labels", keys: ["l"], enabled: itemSelected, run: (s) => s.runCommandById("pull.labels") },
)

const Detail = context<DetailViewCtx>()
export const pullRequestDetailKeymap = Detail(
	{ id: "detail.diff", title: "Open diff", keys: ["d"], run: (s) => s.runCommandById("diff.open") },
	{ id: "detail.runs", title: "Open workflow runs", keys: ["a"], run: (s) => s.runCommandById("runs.open") },
	{ id: "detail.review", title: "Review pull request", keys: ["shift+r"], run: (s) => s.runCommandById("pull.submit-review") },
	{ id: "detail.close-item", title: "Close pull request", keys: ["x"], run: (s) => s.runCommandById("pull.close") },
	{ id: "detail.labels", title: "Manage labels", keys: ["l"], run: (s) => s.runCommandById("pull.labels") },
	{ id: "detail.merge", title: "Merge", keys: ["m", "shift+m"], run: (s) => s.runCommandById("pull.merge") },
	{ id: "detail.toggle-draft", title: "Toggle draft", keys: ["s", "shift+s"], run: (s) => s.runCommandById("pull.toggle-draft") },
	{ id: "detail.refresh", title: "Refresh", keys: ["r"], run: (s) => s.runCommandById("pull.refresh") },
	{ id: "detail.open-browser", title: "Open in browser", keys: ["o"], run: (s) => s.runCommandById("pull.open-browser") },
	{ id: "detail.open-editor", title: "Open in editor", keys: ["e"], run: (s) => s.runCommandById("pull.open-editor") },
	{ id: "detail.copy", title: "Copy metadata", keys: ["y"], run: (s) => s.runCommandById("pull.copy-metadata") },
)
