# App-shell state ownership and access boundaries

## Why

`useAppShell` is currently the composition point for state from the workspace, Pull Request, Issue, Repository, Diff, Comments, Runs, Theme, Filters, Modals, terminal layout, and startup/persistence workflows. It subscribes to and writes many values, combines them into derived models, coordinates effects and commands, then passes broad prop bundles into the UI. This makes ownership unclear: a state value can be globally reachable even when only one feature needs it, and shell-level wiring makes unrelated changes travel through the same hook.

The desired result is more than smaller files. Each state value should have one clear owner, a lifetime matching that owner, and the narrowest practical read/write audience. Related values stay together when they share invariants, transitions, or consumers. Independent values should not be bundled simply because they are all UI state.

This complements [`app-shell-deepening.md`](./app-shell-deepening.md), which plans the shell and Surface decomposition. This document focuses on the state inventory, ownership rules, and access boundaries that decomposition should preserve.

## What we'd ship

- A documented state ownership map for the current shell, grouped by feature and interaction rather than by hook or file.
- A smaller app-shell API that exposes only cross-feature coordination and top-level layout needs.
- Feature state read directly by its Surface or feature component through existing Effect atoms or a feature-scoped Zustand store.
- Context boundaries that expose a stable store/atom handle and narrow hooks, not changing state snapshots.
- Async, resource, cache, and derived state remains Effect-owned where it participates in Effect workflows. Zustand is reserved for cohesive React UI organisms requiring subtree-level coordination.
- No duplicate writable ownership when state crosses the Effect/Zustand boundary; any rendering snapshot has an explicit owner and synchronization path.
- No blanket migration of atoms into Zustand and no provider per atom. Boundaries follow state ownership, lifetime, and actual consumers.

## Current state map and proposed ownership

| State group | Current members / examples | Current coordination and consumers | Proposed owner and access boundary |
| --- | --- | --- | --- |
| Workspace scope and navigation | `workspaceSurfaceAtom`, `workspaceScopeAtom`, derived `selectedRepositoryAtom`, repository index, favorites, recents, tab surfaces | Workspace navigation; PR, Issue, and Repo surfaces; header and tabs; startup/preferences | Keep in `workspace/atoms.ts` as app/workspace-level Effect state because navigation and scope determine which surfaces exist and repository selection affects multiple surfaces. Expose narrow workspace selectors/actions to header, tabs, and navigation. Do not make this a PR-owned store. |
| Surface selection and list cursors | `selectedIndexAtom`, `selectedIssueIndexAtom`, `selectedRepositoryIndexAtom`; PR queue selection | Active list, load-more rows, keyboard stepping, diff/comment selection sync, command handlers | Keep query/selection state with each list surface where isolation is practical. Cross-surface navigation should use a small explicit navigation/selection API; avoid subscribing every surface to every cursor. Preserve current keyboard semantics and reset/clamp rules. |
| Pull Request query and lifecycle | `activeViewAtom`, `pullRequestsAtom`, queue cache/selection, overrides, retry progress, load-more state, selected PR derivations, mutation/cache atoms | PR surface, commands, startup, item mutations, comments and diff revision selection | Keep Effect atoms in the PR domain: async fetches, cache and derived selection remain registry-readable where commands and shared item features need them. The PR surface consumes its own list/query selectors. Avoid copying query state into a second Zustand owner. |
| Issue query and lifecycle | `activeIssueViewAtom`, `issuesAtom`, issue queue cache, overrides, retry/load-more state, issue list and selected issue derivations | Issue surface, commands, comments, item mutations, startup | Keep Effect atoms in the Issue domain. Surface-only selection/render details stay behind the Issue surface API where possible. Cross-item operations consume selected item/comment subject APIs rather than unrelated Issue internals. |
| Repository feature | repository rollup, details cache/load, favorites/recents, repository selection | Repository hub/list, workspace scope, PR/Issue filters, startup and persistence | Split ownership by domain: workspace scope/favorites/recents stay workspace-owned; repository metadata and async details stay Effect/service-owned; transient repository list navigation is Repo-surface-owned. Avoid a monolithic repository store spanning these different lifetimes. |
| Filtering | `filterQueryAtom`, `filterDraftAtom`, `filterModeAtom`, derived effective query | PR and Issue lists, filter modal, keyboard/paste input, navigation resets | Keep as one filter interaction domain because draft/mode/committed query have coupled transitions and are shared by both list surfaces. Restrict writes to filter UI/navigation/commands; list surfaces read only effective query and active-filter status. Consider a small filter facade, not a separate global store per surface. |
| Modal stack and modal forms | `activeModalAtom`; label, merge, comment, delete, changed-files, filter, review, theme, command palette, repository picker state | Modal renderer, keymap, command palette, feature-specific modal actions | Keep the active-modal arbitration/stack app-wide so only one modal owns focus. Keep form fields, query text, and selection state with the owning modal/feature when they are not needed by other consumers. Modal components receive their own narrow model/actions; do not expose every modal's setter through the general shell contract. |
| Comments and item discussion | `commentsViewActiveAtom`, selection, comment caches/load state, selected subject/comments/status/order/row-count derivations; comment editor and mutations | PR and Issue detail, Comments view, diff comments, comment modals, keyboard navigation | Treat comments as a shared Item capability, not PR-only state (the existing cache contains both PR and Issue comments). Keep Effect-owned fetching/cache and derivations in comments atoms. Scope transient Comments-view cursor and editor state to the Comments/Item UI boundary. Use the selected subject as the discriminator for mutations. |
| Diff and review-thread workflow | diff view mode/file index/scroll/render/wrap/whitespace; selected diff key/state/cache; anchors, range, preferred side, threads, loaded state; file panel override | Pull Request surface only; diff pane, comment navigator, line coloring, changed-files picker, commands | Keep diff data/loading/revision state in Effect atoms and the PR Diff feature. Group tightly coupled diff navigation state and synchronization refs inside the existing Diff feature boundary (scoped Zustand is suitable only for transient UI coordination). Do not expose diff-only state to Issue/Repo components. Preserve the existing PR and Diff provider nesting. |
| Runs view | `runsFullViewAtom`, selected run, list/detail selection, run resources | PR detail only; runs panel and keymap | Keep async run resources in Effect atoms. Place transient run mode and cursors behind the PR Runs view API/provider so unrelated surfaces cannot access them. |
| Theme and appearance | theme configuration, system appearance, resolved theme ID, scrollbar preference | Most visible components, terminal renderer, theme modal | Keep durable/shared appearance preferences in existing theme atoms. Renderer synchronization belongs to app infrastructure. Consumers read only theme ID, tone, or scrollbar preference as needed; theme editing actions remain with the theme modal. |
| Notice/feedback | `noticeAtom`, expiration timer, feature-specific flash actions | Header/footer and command/action feedback | Keep one app-level notice channel because unrelated features report into the same visible slot. Keep timer/effect and write API in the notice feature; consumers of the presentation subscribe to the displayed notice only. |
| Terminal dimensions and layout | renderer dimensions, minimum size, computed layout widths/heights, panel visibility | App frame, workspace surfaces, diff pane, modal sizing, keymap disablement | Terminal dimensions are app infrastructure input. Keep layout derivation pure and expose layout slices to their actual consumers. Diff panel override belongs to Diff; whether the workspace tabs are visible derives from active view modes. Do not store derived geometry as independent mutable state. |
| Startup, hydration, preferences, and persistence | startup completion, refresh generation, preferences read/write, recent/favorite persistence, cache pruning/prewarm, scroll persistence | App lifetime and relevant surfaces | Keep orchestration effects at app/workspace lifetime where they span surfaces. Move feature-specific hydration/prefetch next to its feature. Keep refs local to the effect/hook that owns their lifecycle unless multiple hooks share a documented handshake. |
| Command and keymap coordination | command palette state, selected command, keymap actions/handoffs | Global keymap plus context-specific modal/surface actions | Keep command registration/dispatch infrastructure app-wide, but bind feature commands at their feature boundary and have handlers read only the atoms they own through the Effect registry. Do not turn the entire atom registry into a UI prop bag. |
| Presentation derivations | header/footer props, list rows, loading labels, modal layouts, pane geometry | Specific header/footer/surface/modal components | Keep pure calculations as functions near the feature that owns their inputs. Derive values at the nearest useful consumer; do not persist them as state. UI components should receive a cohesive view model or subscribe narrowly, not the shell's entire combined state. |
| Ephemeral component interaction | hover flags and local cursor/editor details | One component or one small modal subtree | Use React state when the value is private to one component. Use a scoped store only when multiple small descendants coordinate around it. |

### Ownership rules

1. **One writer/owner per value.** Effect atom state remains authoritative for Effect workflows, domain fetches, and caches. A Zustand snapshot must be explicitly read-only or synchronized from that owner.
2. **Access follows consumers.** App-global does not mean every component imports every atom. Export feature hooks/selectors as the intended access surface; keep implementation atoms private when no cross-feature workflow needs direct registry access.
3. **Scope follows lifetime.** Workspace-level choices survive surface switches. Surface-local cursors/modes should not leak to sibling surfaces. Modal-only state should not outlive its modal unless persistence is intentional.
4. **Group by invariants and updates.** Keep coupled values together (filter draft/mode/query; diff anchor/range/navigation; modal arbitration), but split independently changing domains to reduce notification fan-out.
5. **Context carries handles.** A Zustand Context carries a stable vanilla store handle. Hooks select the smallest stable slice; missing-provider access fails clearly. Avoid high-churn context values.
6. **Do not scope the Effect registry casually.** Existing application atoms share the root registry. Add `RegistryProvider` only if an entire subtree truly needs an isolated registry; use a feature-scoped Zustand store or scoped atom if only one feature's state identity needs isolation.
7. **Preserve subscriptions and effects.** Move subscriptions to their consuming surface and avoid activating hidden surface workflows unnecessarily. Preserve update order, resets, focus/keymap behavior, cache semantics, and effect cleanup.

## API / architecture mapping

- `useAppShell` becomes a composition root for app-lifetime concerns: workspace navigation, modal arbitration, app keymap/command registration, theme-to-renderer synchronization, global notices, startup/persistence, and top-level geometry.
- Surface hooks own their query subscriptions, selected item, list cursors, pagination, and view models. Their components do not need to receive unrelated feature state through `App`.
- The Pull Request surface contains a nested Diff feature boundary. Diff-specific navigation state and refs are unavailable to Issue and Repo surfaces.
- Issue and Pull Request retain separate query/load atoms. Shared item comments and mutations use a subject-oriented boundary rather than assuming the active surface is the data owner.
- Workspace scope remains above individual surfaces because it determines repository context and available surfaces.
- Existing provider-scoped Zustand stores in the Pull Request and Diff features are the local precedent. Confirm their state is genuinely transient/UI-owned before expanding them; async/domain state remains in Effect atoms.
- Narrow hooks/selectors form the public access boundary. Internal atoms are not re-exported through broad barrels without a real cross-feature consumer.

## Tiny-commit implementation plan

Each step should be independently reviewable and leave behavior working. The steps are intended to refine, not duplicate, the Surface extraction and command work in `app-shell-deepening.md`.

1. **Record ownership and current consumers.** Add the inventory above and annotate any newly discovered state with owner, lifetime, writers, readers, and dependencies. No runtime change. — Complete: documented in this plan.
2. **Define boundary contracts.** Agree on which Surface reads its own state, which workspace capabilities are shared, and which atoms must remain directly registry-readable for commands/cross-feature workflows. No runtime change. — Complete: documented in the ownership rules and architecture mapping above.
3. **Narrow one read-only surface contract.** Choose a field group already wholly consumed by one Surface (for example Runs view state or Repo list selection). Move only its subscription/presentation derivation behind that Surface API; keep the atom owner unchanged. — Complete: the Runs list/detail view model and actions are scoped to the Runs subtree; the full-screen flag remains PR-surface state because sibling PR features use it. A provider-isolation test verifies separate Runs subtrees read independent view models.
4. **Narrow the corresponding write path.** Move the feature's event actions next to its owner and remove the shell pass-throughs. Keep a temporary adapter only if needed to maintain the existing component API during the migration. — In progress: Runs open/close state transitions now live in feature actions and built-in commands use that API. The keymap callback and cursor atom imports still cross the App-shell boundary; keep the exports until command/keymap migration supplies a full feature API.
5. **Repeat by cohesive feature.** Migrate PR list, Issue list, and Repository list groups one at a time, preserving cross-surface navigation through explicit workspace commands instead of exposing sibling state. — In progress: PR cursor subscription belongs to the PR Surface; PR and Issue cursor atoms now live with their respective domain atom modules. Filter query/draft/mode access is grouped behind filter hooks, and PR/Repository surfaces read display text directly instead of receiving it through App-shell. Command/keymap consumers still receive some actions through App-shell.
6. **Isolate Diff-only transient coordination.** Keep data and async status in Effect atoms. Move only tightly coupled transient Diff UI state/refs behind the existing Diff provider if inspection confirms multiple descendants need shared coordination. Retain one owner for each value and preserve synchronization/effect order. — Reviewed: the existing nested Diff provider is the access boundary for its render model and UI actions. Async/cache and command-facing Diff atoms remain Effect-owned in the root registry; no second writable owner is introduced.
7. **Clarify shared Item Comments ownership.** Consolidate shared comment view and mutation access around the selected item subject. Keep comment loading/cache state in Effect atoms; scope only transient editor/view navigation state. — In progress: visual comment ordering and the Comments-view cursor are now read by `CommentsFeature`; cursor writes stay in the action hook, and the unused App-shell/Workspace/PR-context pass-throughs are removed.
8. **Reduce modal prop reach.** Keep global active-modal arbitration in app infrastructure, then narrow each modal's state/actions to its modal component and owner. Preserve focus, close, and command-key behavior. — Reviewed: the modal state is one tagged union containing only the active modal. `WorkspaceModals` matches the tag and forwards only that active variant to its component; arbitration stays app-wide for keymaps and commands, so a second provider would create a duplicate owner.
9. **Remove obsolete shell subscriptions and adapters.** Delete transitional reads/writes only after all consumers use the intended boundaries. Update the existing app-shell-deepening plan's progress and decisions as work lands. — In progress: the header hover flag is component-local, while comment ordering and the comments cursor no longer pass through App-shell/Workspace/PR context.
10. **Review and verify the access graph.** Confirm each state group has one owner, provider boundaries match lifetimes, unrelated surfaces cannot reach private feature state through component props/hooks, and each component subscribes only to needed slices.

## Testing decisions

Tests should exercise observable behavior and boundary contracts, not assert a particular internal hook decomposition. Existing pure layout, workspace-scope, atom derivation, scrolling, and terminal-frame tests provide prior art. Current coverage is stronger for pure derivations and rendered terminal behavior than for hook/provider ownership; the existing deepening plan also records that direct hook-level coverage is absent.

As each boundary moves, add focused coverage for:

- Workspace scope and surface switching preserve the intended selection/reset behavior.
- A feature's updates do not change a sibling feature's scoped UI state.
- Feature hooks fail clearly outside required providers, where a provider-only hook is introduced.
- Shared Effect-owned data remains consistent when read by commands and rendered surfaces; no second writable Zustand copy is introduced.
- Filter draft/commit/cancel transitions and cross-list filtering remain unchanged.
- Diff selection, range, scrolling, comment navigation, and file panel behavior remain unchanged when the Diff boundary moves.
- Modal arbitration continues to allow one active modal and preserves close/focus/keymap behavior.
- Unchanged slices retain identity where that is part of selector stability; tests should focus on externally observable rerenders only when render fan-out is a stated requirement.

Use existing test infrastructure where possible. Add React hook/provider harness support only when the first scoped boundary needs it; do not add a state library or test framework as part of this design plan.

## Open questions

- Which modal forms are truly shared Item capabilities, and which are Pull Request-only? Confirm from actual consuming components before moving ownership.
- Should `commentsViewActive` be modeled as a shared Item view mode or as a workspace-level mode? Existing navigation allows it to interact with detail/diff modes; preserve those invariants and choose the smallest owner that can enforce them.
- Which app-level commands require direct registry access to feature atoms? Before restricting atom exports, enumerate command readers and migrate them to feature command APIs where appropriate.
- Does the current root Effect registry retain values across surface unmounts by design? Confirm atom keep-alive and registry lifecycle behavior before changing any persistence/lifetime expectation.
- Which current Zustand fields are snapshots of Effect-owned derivations, and can those props be removed in favor of narrow atom selectors? Inspect provider initialization/synchronization before changing.

## Out of scope

- Replacing Effect atoms with Zustand wholesale.
- Adding a third state library or adding the Zustand toolkit dependency.
- Changing query/cache semantics, persistence schema, or GitHub service behavior.
- Redesigning the UI or changing keyboard bindings.
- Moving all state into providers solely to make it private; values with real app-wide consumers retain app-level ownership and receive narrow access APIs.
- Completing the broader `App.tsx`, keymap, command registry, or Item cache refactors tracked in `app-shell-deepening.md` and other plans.

## Status

In progress. The state map and boundary contracts are documented, and the Runs view model is now scoped to the Runs subtree. Remaining feature groups and shell subscriptions still need to be migrated and verified.
