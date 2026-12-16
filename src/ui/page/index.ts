import { Actions, Content, Description, Empty, Footer, Header, Loading, PageDivider, Root, Title, usePage } from "@/ui/page/Page.js"
import { PagePane, PageSplit } from "@/ui/page/PageSplit.js"

export type { PageContextValue, PageRootProps } from "@/ui/page/Page.js"
export type { PagePaneProps, PageSplitOrientation, PageSplitProps } from "@/ui/page/PageSplit.js"
export { usePage }

export const Page = Object.assign(Root, {
	Root,
	Header,
	Title,
	Description,
	Actions,
	Divider: PageDivider,
	Content,
	Split: PageSplit,
	Pane: PagePane,
	Empty,
	Loading,
	Footer,
})
