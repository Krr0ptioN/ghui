import * as Atom from "effect/unstable/reactivity/Atom"
import type { AtomRegistry as AtomRegistryType } from "effect/unstable/reactivity/AtomRegistry"
import { activeWorkspacePageAtom, workspaceScopeAtom } from "./atoms.js"
import { issueWorkspacePage } from "../surfaces/issue/page.js"
import { pullRequestWorkspacePage } from "../surfaces/pullRequest/page.js"
import { repoWorkspacePage } from "../surfaces/repo/page.js"
import { reviewsWorkspacePage } from "../surfaces/reviews/page.js"
import type { WorkspaceScope } from "../workspaceScope.js"

export type WorkspacePageId = "repos" | "pullRequests" | "issues" | "reviews"
export type WorkspacePageScope = "user" | "repository" | "both"

export interface WorkspacePage {
	readonly id: WorkspacePageId
	readonly title: string
	readonly order: number
	readonly scope: WorkspacePageScope
	readonly countKey?: WorkspacePageId
}

export const workspacePages: readonly WorkspacePage[] = [repoWorkspacePage, pullRequestWorkspacePage, issueWorkspacePage, reviewsWorkspacePage]

export interface WorkspacePageTabMetadata extends WorkspacePage {
	readonly count: number | string | undefined
}

export const workspacePageTabMetadata = (pages: readonly WorkspacePage[], counts: Partial<Record<WorkspacePageId, number | string>>): readonly WorkspacePageTabMetadata[] =>
	pages.map((page) => ({ ...page, count: page.countKey === undefined ? undefined : counts[page.countKey] }))

export type WorkspacePageRegistry = ReadonlyMap<WorkspacePageId, WorkspacePage>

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

export const createWorkspacePageRegistry = (pages: readonly WorkspacePage[] = workspacePages): WorkspacePageRegistry =>
	pages.reduce<WorkspacePageRegistry>((registry, page) => registerPage(registry, page), new Map())

export const workspacePageRegistryAtom = Atom.make<WorkspacePageRegistry>(createWorkspacePageRegistry())

export const visibleWorkspacePagesAtom = Atom.make((get): readonly WorkspacePage[] => {
	const repositoryScope = get(workspaceScopeAtom)._tag === "Repository"
	return [...get(workspacePageRegistryAtom).values()]
		.filter((page) => page.scope === "both" || (repositoryScope ? page.scope === "repository" : page.scope === "user"))
		.sort((left, right) => left.order - right.order)
})

export const workspacePageAvailableReasonAtom = (id: WorkspacePageId) =>
	Atom.make((get) => (get(visibleWorkspacePagesAtom).some((page) => page.id === id) ? null : "This page is not available in the current workspace scope."))

export const workspacePageShortcutAtom = (id: WorkspacePageId) =>
	Atom.make((get) => {
		const index = get(visibleWorkspacePagesAtom).findIndex((page) => page.id === id)
		return index < 0 ? null : `${index + 1}`
	})

export const setWorkspaceScopeAndEnsureVisiblePage = (registry: Pick<AtomRegistryType, "get" | "set">, scope: WorkspaceScope): void => {
	registry.set(workspaceScopeAtom, scope)
	const visiblePages = registry.get(visibleWorkspacePagesAtom)
	const activePage = registry.get(activeWorkspacePageAtom)
	if (!visiblePages.some((page) => page.id === activePage) && visiblePages[0]) {
		registry.set(activeWorkspacePageAtom, visiblePages[0].id)
	}
}

export const setWorkspacePageRegistration = (registry: AtomRegistryType, page: WorkspacePage): (() => void) => {
	const current = registry.get(workspacePageRegistryAtom)
	const next = registerPage(current, page)
	if (next !== current) registry.set(workspacePageRegistryAtom, next)
	return () => {
		const latest = registry.get(workspacePageRegistryAtom)
		const cleaned = unregisterPage(latest, page.id, page)
		if (cleaned !== latest) registry.set(workspacePageRegistryAtom, cleaned)
	}
}
