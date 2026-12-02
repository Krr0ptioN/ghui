import type { WorkspaceDerivationsInput } from "./derivations.js"

export type ViewInput = Pick<WorkspaceDerivationsInput, "activeWorkspaceSurface" | "isWideLayout" | "detailFullView" | "diffFullView" | "runsFullView" | "commentsViewActive">

export const showsSplit = (input: ViewInput, surface: ViewInput["activeWorkspaceSurface"]) =>
	input.activeWorkspaceSurface === surface && input.isWideLayout && !input.detailFullView && !input.diffFullView && !input.runsFullView && !input.commentsViewActive
