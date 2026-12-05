import { context, type Scrollable, scrollCommands } from "@/libs/keymap/index.js"

export interface DetailViewCtx extends Scrollable {
	readonly closeDetail: () => void
	readonly openTheme: () => void
	readonly openComments: () => void
	readonly runCommandById: (id: string) => void
}

const Detail = context<DetailViewCtx>()

export const detailViewKeymap = Detail(
	scrollCommands<DetailViewCtx>(),
	{ id: "detail.close", title: "Close detail", keys: ["escape", "return"], run: (s) => s.closeDetail() },
	{ id: "detail.theme", title: "Open theme", keys: ["t"], run: (s) => s.openTheme() },
	{ id: "detail.comments", title: "Open comments", keys: ["c"], run: (s) => s.openComments() },
)
