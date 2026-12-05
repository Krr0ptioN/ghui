import type { WorkspaceDerivationsInput } from "@/workspace/derivations.js"

export type ViewInput = Pick<WorkspaceDerivationsInput, "activeWorkspacePageId" | "isWideLayout" | "detailFullView" | "diffFullView" | "runsFullView" | "commentsViewActive">

export const showsSplit = (input: ViewInput, surface: ViewInput["activeWorkspacePageId"]) =>
	input.activeWorkspacePageId === surface && input.isWideLayout && !input.detailFullView && !input.diffFullView && !input.runsFullView && !input.commentsViewActive
