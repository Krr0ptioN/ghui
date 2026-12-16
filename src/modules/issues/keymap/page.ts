import { context } from "@/libs/keymap/index.js"
import type { ListNavCtx } from "@/app/keymap/workspace/listNav.js"
import type { DetailViewCtx } from "@/app/keymap/workspace/detailView.js"
import { countedVerticalBindings } from "@/libs/keymap/helpers.js"

const List = context<ListNavCtx>()
const itemSelected = (s: ListNavCtx) => (s.visibleCount > 0 ? true : "No item selected.")
const filterable = (s: ListNavCtx) => s.canGoUpWorkspace

export const issueKeymap = List(
	{ id: "list.half-up", title: "Half page up", keys: ["ctrl+u"], run: (s) => s.stepSelected(-s.halfPage) },
	{ id: "list.half-down", title: "Half page down", keys: ["ctrl+d"], run: (s) => s.stepSelected(s.halfPage) },
	...countedVerticalBindings<ListNavCtx>((s, delta) => (delta < 0 ? s.stepSelectedUp(-delta) : s.stepSelectedDown(delta))),
	{ id: "list.up", title: "Up", keys: ["up", "k"], run: (s) => s.stepSelectedUpWrap() },
	{ id: "list.down", title: "Down", keys: ["down", "j"], run: (s) => s.stepSelectedDownWithLoadMore() },
	{ id: "list.top", title: "Top", keys: ["g g"], run: (s) => s.setSelected(0) },
	{ id: "list.bottom", title: "Bottom", keys: ["shift+g"], run: (s) => s.setSelected(s.visibleCount === 0 ? 0 : s.visibleCount - 1) },
	{ id: "list.filter", title: "Filter", keys: ["/"], run: (s) => s.runCommandById("filter.open") },
	{ id: "list.scope-filter", title: "Filter items", keys: ["f"], when: filterable, run: (s) => s.openFilterModal() },
	{ id: "list.refresh-issues", title: "Refresh issues", keys: ["r"], run: (s) => s.runCommandById("issue.refresh") },
	{ id: "list.close-issue", title: "Close issue", keys: ["x"], run: (s) => s.runCommandById("issue.close") },
	{ id: "list.issue-open-browser", title: "Open in browser", keys: ["o"], run: (s) => s.runCommandById("issue.open-browser") },
	{ id: "list.issue-copy", title: "Copy metadata", keys: ["y"], run: (s) => s.runCommandById("issue.copy-metadata") },
	{ id: "list.labels", title: "Labels", keys: ["l"], enabled: itemSelected, run: (s) => s.runCommandById("pull.labels") },
)

const Detail = context<DetailViewCtx>()
export const issueDetailKeymap = Detail(
	{ id: "detail.close-item", title: "Close issue", keys: ["x"], run: (s) => s.runCommandById("issue.close") },
	{ id: "detail.labels", title: "Manage labels", keys: ["l"], run: (s) => s.runCommandById("pull.labels") },
	{ id: "detail.refresh", title: "Refresh issues", keys: ["r"], run: (s) => s.runCommandById("issue.refresh") },
	{ id: "detail.open-browser", title: "Open in browser", keys: ["o"], run: (s) => s.runCommandById("issue.open-browser") },
	{ id: "detail.copy", title: "Copy metadata", keys: ["y"], run: (s) => s.runCommandById("issue.copy-metadata") },
)
