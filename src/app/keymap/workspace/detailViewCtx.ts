import type { DetailViewCtx } from "@/app/keymap/workspace/index.js"

export interface BuildDetailViewCtxInput {
	readonly halfPage: number
	readonly scrollDetailFullViewBy: (delta: number) => void
	readonly scrollDetailFullViewTo: (y: number) => void
	readonly runCommandById: (id: string) => void
}

export const buildDetailViewCtx = ({ halfPage, scrollDetailFullViewBy, scrollDetailFullViewTo, runCommandById }: BuildDetailViewCtxInput): DetailViewCtx => ({
	halfPage,
	scrollBy: scrollDetailFullViewBy,
	scrollTo: scrollDetailFullViewTo,
	closeDetail: () => runCommandById("detail.close"),
	openTheme: () => runCommandById("theme.open"),
	openComments: () => runCommandById("comments.open"),
	runCommandById,
})
