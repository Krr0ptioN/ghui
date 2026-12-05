import type { WorkspacePageId } from "../../workspace/pageRegistry.js"
import type { DetailViewCtx } from "../detailView.ts"

export interface BuildDetailViewCtxInput {
	readonly halfPage: number
	readonly activePageId: WorkspacePageId
	readonly scrollDetailFullViewBy: (delta: number) => void
	readonly scrollDetailFullViewTo: (y: number) => void
	readonly runCommandById: (id: string) => void
}

export const buildDetailViewCtx = ({ halfPage, activePageId, scrollDetailFullViewBy, scrollDetailFullViewTo, runCommandById }: BuildDetailViewCtxInput): DetailViewCtx => ({
	halfPage,
	scrollBy: scrollDetailFullViewBy,
	scrollTo: scrollDetailFullViewTo,
	closeDetail: () => runCommandById("detail.close"),
	openTheme: () => runCommandById("theme.open"),
	openDiff: () => runCommandById("diff.open"),
	openRuns: () => runCommandById("runs.open"),
	openComments: () => runCommandById("comments.open"),
	closeSelectedItem: () => runCommandById(activePageId === "issues" ? "issue.close" : "pull.close"),
	openLabels: () => runCommandById("pull.labels"),
	openMerge: () => runCommandById("pull.merge"),
	toggleDraft: () => runCommandById("pull.toggle-draft"),
	openReview: () => runCommandById("pull.submit-review"),
	refresh: () => runCommandById(activePageId === "issues" ? "issue.refresh" : "pull.refresh"),
	openInBrowser: () => runCommandById(activePageId === "issues" ? "issue.open-browser" : "pull.open-browser"),
	openInEditor: () => runCommandById("pull.open-editor"),
	copyMetadata: () => runCommandById(activePageId === "issues" ? "issue.copy-metadata" : "pull.copy-metadata"),
})
