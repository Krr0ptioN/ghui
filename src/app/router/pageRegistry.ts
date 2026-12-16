import * as Atom from "effect/unstable/reactivity/Atom"
import type { AtomRegistry as AtomRegistryType } from "effect/unstable/reactivity/AtomRegistry"
import { activeWorkspacePageAtom, workspaceScopeAtom } from "@/app/router/atoms.js"
import { issueWorkspacePage } from "@/modules/issues/page.js"
import { pullRequestWorkspacePage } from "@/modules/pull-requests/page.js"
import { repoWorkspacePage } from "@/modules/repositories/page.js"
import { reviewsWorkspacePage } from "@/modules/pull-requests/reviews/page.js"
import type { WorkspaceScope } from "@/app/router/scope.js"

export type WorkspacePageId = "repos" | "pullRequests" | "pullRequestSummary" | "pullRequestCommits" | "pullRequestChecks" | "pullRequestChanges" | "issues" | "reviews"
export type WorkspacePageScope = "user" | "repository" | "both"

export interface WorkspacePage {
	readonly id: WorkspacePageId
	readonly title: string
	readonly filterPlaceholder?: string
	readonly order: number
	readonly scope: WorkspacePageScope
	readonly parent?: WorkspacePageId
	readonly countKey?: WorkspacePageId
	readonly countAtom?: Atom.Atom<number | string>
	readonly splitKey?: "pullRequests" | "issues" | "repos"
}
export type WorkspaceTopLevelPageId = Exclude<WorkspacePageId, "pullRequestSummary" | "pullRequestCommits" | "pullRequestChecks" | "pullRequestChanges">
export type WorkspaceTopLevelPage = WorkspacePage & { readonly id: WorkspaceTopLevelPageId; readonly parent?: never }

export const pullRequestSummaryPage: WorkspacePage = { id: "pullRequestSummary", title: "OVERVIEW", order: 0, scope: "both", parent: "pullRequests" }
export const pullRequestCommitsPage: WorkspacePage = { id: "pullRequestCommits", title: "COMMITS", order: 1, scope: "both", parent: "pullRequests" }
export const pullRequestChecksPage: WorkspacePage = { id: "pullRequestChecks", title: "CHECKS", order: 2, scope: "both", parent: "pullRequests" }
export const pullRequestChangesPage: WorkspacePage = { id: "pullRequestChanges", title: "CHANGES", order: 3, scope: "both", parent: "pullRequests" }

export const workspacePages: readonly WorkspaceTopLevelPage[] = [repoWorkspacePage, pullRequestWorkspacePage, issueWorkspacePage, reviewsWorkspacePage]
export const workspacePageDescriptors: readonly WorkspacePage[] = [...workspacePages, pullRequestSummaryPage, pullRequestCommitsPage, pullRequestChecksPage, pullRequestChangesPage]

export interface WorkspacePageTabMetadata extends WorkspacePage {
	readonly count: number | string | undefined
}

export const workspacePageTabMetadata = (pages: readonly WorkspacePage[], counts: Partial<Record<WorkspacePageId, number | string>>): readonly WorkspacePageTabMetadata[] =>
	pages.map((page) => ({ ...page, count: page.countKey === undefined ? undefined : counts[page.countKey] }))

export type WorkspacePageRegistry = ReadonlyMap<WorkspacePageId, WorkspacePage>

export type WorkspacePagePath = readonly WorkspacePageId[]

const pageIsAvailable = (pages: WorkspacePageRegistry, id: WorkspacePageId, repositoryScope: boolean): boolean => {
	const page = pages.get(id)
	if (!page || !(page.scope === "both" || (repositoryScope ? page.scope === "repository" : page.scope === "user"))) return false
	return page.parent === undefined || pageIsAvailable(pages, page.parent, repositoryScope)
}

export const normalizeWorkspacePagePath = (
	path: WorkspacePagePath,
	pages: WorkspacePageRegistry,
	repositoryScope: boolean,
	defaultPage: WorkspacePageId = "pullRequests",
): WorkspacePagePath => {
	for (let length = path.length; length > 0; length -= 1) {
		const candidate = path.slice(0, length)
		const leaf = pages.get(candidate[candidate.length - 1]!)
		if (leaf && pageIsAvailable(pages, leaf.id, repositoryScope) && candidate.every((id, index) => pages.get(id)?.parent === candidate[index - 1])) return candidate
	}
	if (pageIsAvailable(pages, defaultPage, repositoryScope)) return [defaultPage]
	const fallback = [...pages.values()].find((page) => page.parent === undefined && pageIsAvailable(pages, page.id, repositoryScope))
	return fallback ? [fallback.id] : []
}

export const workspacePagePath = (registry: WorkspacePageRegistry, id: WorkspacePageId): WorkspacePagePath | null => {
	const page = registry.get(id)
	if (!page) return null
	if (page.parent === undefined) return [id]
	const parentPath = workspacePagePath(registry, page.parent)
	return parentPath ? [...parentPath, id] : null
}

export const workspacePageSiblings = (registry: WorkspacePageRegistry, path: WorkspacePagePath): readonly WorkspacePage[] => {
	const current = path[path.length - 1]
	if (!current) return []
	const page = registry.get(current)
	if (!page) return []
	return [...registry.values()].filter((candidate) => candidate.parent === page.parent).sort((left, right) => left.order - right.order)
}

export const registerPage = (pages: WorkspacePageRegistry, page: WorkspacePage): WorkspacePageRegistry => {
	const existing = pages.get(page.id)
	if (existing && JSON.stringify(existing) === JSON.stringify(page)) return pages
	const next = new Map(pages)
	next.set(page.id, page)
	return next
}

export const unregisterPage = (pages: WorkspacePageRegistry, id: WorkspacePageId, registered: WorkspacePage): WorkspacePageRegistry => {
	if (pages.get(id) !== registered) return pages
	const next = new Map(pages)
	next.delete(id)
	return next
}

export const createWorkspacePageRegistry = (pages: readonly WorkspacePage[] = workspacePageDescriptors): WorkspacePageRegistry =>
	pages.reduce<WorkspacePageRegistry>((registry, page) => registerPage(registry, page), new Map())

export const workspacePageRegistryAtom = Atom.make<WorkspacePageRegistry>(createWorkspacePageRegistry())

export const visibleWorkspacePagesAtom = Atom.make((get): readonly WorkspaceTopLevelPage[] => {
	const repositoryScope = get(workspaceScopeAtom)._tag === "Repository"
	return [...get(workspacePageRegistryAtom).values()]
		.filter((page): page is WorkspaceTopLevelPage => page.parent === undefined && pageIsAvailable(get(workspacePageRegistryAtom), page.id, repositoryScope))
		.sort((left, right) => left.order - right.order)
})

export const workspacePageCountsAtom = Atom.make((get) =>
	get(visibleWorkspacePagesAtom).reduce<Partial<Record<WorkspacePageId, number | string>>>((counts, page) => {
		if (page.countAtom) counts[page.id] = get(page.countAtom)
		return counts
	}, {}),
)

export const visibleWorkspacePagePathAtom = Atom.make((get): WorkspacePagePath => {
	const registry = get(workspacePageRegistryAtom)
	const repositoryScope = get(workspaceScopeAtom)._tag === "Repository"
	return normalizeWorkspacePagePath(get(activeWorkspacePageAtom), registry, repositoryScope)
})

/** Top-level page ID for feature behavior; the active path remains the route owner. */
export const activeWorkspacePageIdAtom = Atom.make((get): WorkspaceTopLevelPageId => {
	const activePageId = get(visibleWorkspacePagePathAtom)[0] ?? "pullRequests"
	return get(visibleWorkspacePagesAtom).find((page) => page.id === activePageId)?.id ?? "pullRequests"
})

export const workspacePageLabels = workspacePages.reduce<Record<WorkspaceTopLevelPageId, string>>(
	(labels, page) => ({ ...labels, [page.id]: page.title }),
	{} as Record<WorkspaceTopLevelPageId, string>,
)

export const nextWorkspacePage = (id: WorkspaceTopLevelPageId, delta: 1 | -1, pages: readonly WorkspaceTopLevelPageId[]): WorkspaceTopLevelPageId | null => {
	if (pages.length === 0) return null
	const currentIndex = pages.indexOf(id)
	if (currentIndex < 0) return pages[0] ?? null
	return pages[(Math.max(0, currentIndex) + delta + pages.length) % pages.length] ?? null
}

export const availableWorkspacePage = (id: WorkspaceTopLevelPageId, pages: readonly WorkspaceTopLevelPageId[]): WorkspaceTopLevelPageId | null =>
	pages.includes(id) ? id : (pages[0] ?? null)

export const workspacePageBreadcrumbsAtom = Atom.make((get) => {
	const registry = get(workspacePageRegistryAtom)
	return get(visibleWorkspacePagePathAtom).flatMap((id) => {
		const page = registry.get(id)
		return page ? [page] : []
	})
})

export const workspacePageChildrenAtom = (id: WorkspacePageId) =>
	Atom.make((get) => {
		const repositoryScope = get(workspaceScopeAtom)._tag === "Repository"
		return [...get(workspacePageRegistryAtom).values()]
			.filter((page) => page.parent === id && pageIsAvailable(get(workspacePageRegistryAtom), page.id, repositoryScope))
			.sort((left, right) => left.order - right.order)
	})

export const workspacePageAvailableReasonAtom = (id: WorkspacePageId) =>
	Atom.make((get) =>
		pageIsAvailable(get(workspacePageRegistryAtom), id, get(workspaceScopeAtom)._tag === "Repository") ? null : "This page is not available in the current workspace scope.",
	)

export const workspacePageShortcutAtom = (id: WorkspacePageId) =>
	Atom.make((get) => {
		const index = get(visibleWorkspacePagesAtom).findIndex((page) => page.id === id)
		return index < 0 ? null : `${index + 1}`
	})

const sameWorkspacePagePath = (left: WorkspacePagePath, right: WorkspacePagePath): boolean => left.length === right.length && left.every((id, index) => id === right[index])

export const setWorkspaceScopeAndEnsureVisiblePage = (registry: Pick<AtomRegistryType, "get" | "set">, scope: WorkspaceScope, onActivePathFallback: () => void): void => {
	const activePath = registry.get(activeWorkspacePageAtom)
	registry.set(workspaceScopeAtom, scope)
	const nextPath = normalizeWorkspacePagePath(activePath, registry.get(workspacePageRegistryAtom), scope._tag === "Repository")
	if (!sameWorkspacePagePath(activePath, nextPath)) {
		registry.set(activeWorkspacePageAtom, nextPath)
		onActivePathFallback()
	}
}

export const setWorkspacePagePath = (registry: Pick<AtomRegistryType, "get" | "set">, id: WorkspacePageId): boolean => {
	const pages = registry.get(workspacePageRegistryAtom)
	const path = workspacePagePath(pages, id)
	if (!path) return false
	const next = normalizeWorkspacePagePath(path, pages, registry.get(workspaceScopeAtom)._tag === "Repository")
	if (next.at(-1) !== id) return false
	registry.set(activeWorkspacePageAtom, next)
	return true
}

export const setWorkspaceTopLevelPage = (registry: Pick<AtomRegistryType, "get" | "set">, id: WorkspaceTopLevelPageId): boolean => setWorkspacePagePath(registry, id)

export const resetNestedWorkspacePathForViewChange = (registry: Pick<AtomRegistryType, "get" | "set">): boolean => {
	const path = registry.get(activeWorkspacePageAtom)
	return path[0] === "pullRequests" && path.length > 1 ? setWorkspaceTopLevelPage(registry, "pullRequests") : false
}

export const goToWorkspacePageParent = (registry: Pick<AtomRegistryType, "get" | "set">): boolean => {
	const path = registry.get(activeWorkspacePageAtom)
	if (path.length < 2) return false
	registry.set(activeWorkspacePageAtom, path.slice(0, -1))
	return true
}

export const moveToWorkspacePageSibling = (registry: Pick<AtomRegistryType, "get" | "set">, delta: 1 | -1): boolean => {
	const path = registry.get(activeWorkspacePageAtom)
	const siblings = workspacePageSiblings(registry.get(workspacePageRegistryAtom), path).filter((page) =>
		pageIsAvailable(registry.get(workspacePageRegistryAtom), page.id, registry.get(workspaceScopeAtom)._tag === "Repository"),
	)
	if (siblings.length === 0) return false
	const currentIndex = siblings.findIndex((page) => page.id === path.at(-1))
	const next = siblings[(Math.max(0, currentIndex) + delta + siblings.length) % siblings.length]
	return next ? setWorkspacePagePath(registry, next.id) : false
}

/** Registers a page and lets the navigation owner clear page-specific modes after active-path fallback. */
export const setWorkspacePageRegistration = (registry: AtomRegistryType, page: WorkspacePage, onActivePathFallback: () => void): (() => void) => {
	const current = registry.get(workspacePageRegistryAtom)
	const next = registerPage(current, page)
	if (next === current) return () => {}
	registry.set(workspacePageRegistryAtom, next)
	const activePath = registry.get(activeWorkspacePageAtom)
	const nextPath = normalizeWorkspacePagePath(activePath, next, registry.get(workspaceScopeAtom)._tag === "Repository")
	if (!sameWorkspacePagePath(activePath, nextPath)) {
		registry.set(activeWorkspacePageAtom, nextPath)
		onActivePathFallback()
	}
	return () => {
		const latest = registry.get(workspacePageRegistryAtom)
		const cleaned = unregisterPage(latest, page.id, page)
		if (cleaned !== latest) {
			registry.set(workspacePageRegistryAtom, cleaned)
			const activePath = registry.get(activeWorkspacePageAtom)
			const nextPath = normalizeWorkspacePagePath(activePath, cleaned, registry.get(workspaceScopeAtom)._tag === "Repository")
			if (!sameWorkspacePagePath(activePath, nextPath)) {
				registry.set(activeWorkspacePageAtom, nextPath)
				onActivePathFallback()
			}
		}
	}
}
