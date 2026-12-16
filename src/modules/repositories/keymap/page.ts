import { context } from "@/libs/keymap/index.js"
import type { ListNavCtx } from "@/app/keymap/workspace/listNav.js"
import { countedVerticalBindings } from "@/libs/keymap/helpers.js"

const List = context<ListNavCtx>()

export const repoKeymap = List(
	{ id: "list.half-up", title: "Half page up", keys: ["ctrl+u"], run: (s) => s.stepSelected(-s.halfPage) },
	{ id: "list.half-down", title: "Half page down", keys: ["ctrl+d"], run: (s) => s.stepSelected(s.halfPage) },
	...countedVerticalBindings<ListNavCtx>((s, delta) => (delta < 0 ? s.stepSelectedUp(-delta) : s.stepSelectedDown(delta))),
	{ id: "list.up", title: "Up", keys: ["up", "k"], run: (s) => s.stepSelectedUpWrap() },
	{ id: "list.down", title: "Down", keys: ["down", "j"], run: (s) => s.stepSelectedDownWithLoadMore() },
	{ id: "list.top", title: "Top", keys: ["g g"], run: (s) => s.setSelected(0) },
	{ id: "list.bottom", title: "Bottom", keys: ["shift+g"], run: (s) => s.setSelected(s.visibleCount === 0 ? 0 : s.visibleCount - 1) },
	{ id: "list.filter", title: "Filter", keys: ["/"], run: (s) => s.runCommandById("filter.open") },
	{ id: "list.add-repo", title: "Add repository", keys: ["a"], run: (s) => s.openRepositoryPicker() },
	{ id: "list.favorite-repo", title: "Favorite repository", keys: ["f"], run: (s) => s.toggleFavoriteRepository() },
	{ id: "list.remove-repo", title: "Remove repository", keys: ["x"], run: (s) => s.removeSelectedRepository() },
)
