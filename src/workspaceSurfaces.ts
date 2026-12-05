import type { WorkspacePageId } from "./workspace/pageRegistry.js"

export const repositoryWorkspaceSurfaces = ["pullRequests", "issues", "reviews"] as const satisfies readonly WorkspacePageId[]
export const userWorkspaceSurfaces = ["repos", "pullRequests", "issues", "reviews"] as const satisfies readonly WorkspacePageId[]
export const workspaceSurfaces = userWorkspaceSurfaces

/** Compatibility name for feature code that still describes a page as a surface. */
export type WorkspaceSurface = WorkspacePageId

export const workspaceSurfaceLabels: Record<WorkspaceSurface, string> = {
	repos: "REPOS",
	pullRequests: "PULL REQUESTS",
	issues: "ISSUES",
	reviews: "REVIEWS",
}

export const nextWorkspaceSurface = (surface: WorkspaceSurface, delta: 1 | -1, surfaces: readonly WorkspaceSurface[] = workspaceSurfaces): WorkspaceSurface => {
	if (surfaces.length === 0) return surface
	const currentIndex = surfaces.indexOf(surface)
	if (currentIndex < 0) return surfaces[0]!
	const index = currentIndex
	const next = (index + delta + surfaces.length) % surfaces.length
	return surfaces[next]!
}

export const availableWorkspaceSurface = (surface: WorkspaceSurface, surfaces: readonly WorkspaceSurface[]): WorkspaceSurface | null =>
	surfaces.includes(surface) ? surface : (surfaces[0] ?? null)
