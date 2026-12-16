import * as Atom from "effect/unstable/reactivity/Atom"
import { CacheService, type RepoRollupRow } from "@/services/CacheService.js"
import { githubRuntime, initialRecentRepositories } from "@/services/runtime.js"
import type { ViewerId, WorkspacePreferences } from "@/app/shell/preferences.js"
import type { WorkspacePagePath } from "@/app/router/pageRegistry.js"
import { userWorkspaceScope, workspaceScopeRepository, type WorkspaceScope } from "@/app/router/scope.js"

export const activeWorkspacePageAtom = Atom.make<WorkspacePagePath>(["pullRequests"])
export const workspaceScopeAtom = Atom.make<WorkspaceScope>(userWorkspaceScope).pipe(Atom.keepAlive)
export const selectedRepositoryAtom = Atom.make((get) => workspaceScopeRepository(get(workspaceScopeAtom)))
export const selectedRepositoryIndexAtom = Atom.make(0)
export const favoriteRepositoriesAtom = Atom.make<Record<string, true>>({}).pipe(Atom.keepAlive)
export const recentRepositoriesAtom = Atom.make<readonly string[]>(initialRecentRepositories).pipe(Atom.keepAlive)

export const readWorkspacePreferencesAtom = githubRuntime.fn<ViewerId>()((viewer) => CacheService.use((cache) => cache.readWorkspacePreferences(viewer)))
export const writeWorkspacePreferencesAtom = githubRuntime.fn<WorkspacePreferences>()((preferences) => CacheService.use((cache) => cache.writeWorkspacePreferences(preferences)))

// Aggregates cached PRs and issues by repository for the given viewer. Lets
// the Repos tab render counts + last activity from cache before the live PR
// and issue queues resolve. Returns an empty list if the cache is disabled.
export const readRepoRollupAtom = githubRuntime.fn<string>()((viewer) => CacheService.use((cache) => cache.readRepoRollup(viewer)))

// Hydrated by `useRepoRollupHydration` once the viewer is known. Consumed by
// the repo list derivation in `App.tsx` to seed counts + last activity before
// the live PR/issue queries land.
export const repoRollupAtom = Atom.make<readonly RepoRollupRow[]>([]).pipe(Atom.keepAlive)
