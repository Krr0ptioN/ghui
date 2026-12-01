# Pull request surface feature contexts

## Why

`PullRequestSurface` mixes mode selection and rendering for comments, runs, diffs, details, and the PR list. `WorkspaceContent` also passes a large feature-state bundle through a single component boundary. This makes feature ownership and conditional rendering hard to follow.

## What

- Scope one Zustand store to the mounted pull request surface.
- Group the store by surface domains (`layout`, `pullRequest`, `comments`, `diff`, and `runs`) and expose narrow feature selectors.
- Split comments, runs, diff, detail, and list rendering into feature folders. Each feature reads its own scoped state and owns its visibility conditions and rendering.
- Expose `PullRequestSurface` as a compound component (`Provider`, `Comments`, `Runs`, `Diff`, `Details`, `Preview`, `List`, `Split`) so callers compose features declaratively without reproducing their rendering conditions.
- Use compound `PaneGroup` parts (`PaneGroup.Pane`, `PaneGroup.Separator`) to share pane sizing and divider context.
- Derive detail loading/error presentation state in the details feature instead of storing those booleans in the surface store.
- Keep data loading and durable/shared app state in the existing Effect atoms and hooks; the scoped Zustand store carries the render snapshot into its feature subtree.
- Give the diff feature a nested, provider-scoped Zustand store so diff rendering state is selected at the diff boundary rather than subscribing through the broad pull-request store.
- Split the large diff pane into focused compound parts for its header, body states, file content, sticky file header, and selected comment preview. Keep only the visibility decision at the feature root; each part owns its rendering conditions.
- Keep diff navigation and application actions in their existing app-owned sources; the nested store is a render snapshot, not a second mutable source of truth.
- Narrow diff selectors and memoize expensive conflict/rail derivations so unrelated pull-request state updates do not invalidate diff rendering.

## API mapping

- `PullRequestSurfaceProvider` receives the domain snapshot from `WorkspaceContent` and creates one vanilla Zustand store per mounted PR surface.
- `usePullRequestSurfaceStore(selector)` resolves that provider's store and throws outside the provider.
- Feature folders export components with no prop bundle; each consumes only its feature domain selector.
- `WorkspaceContent` remains the composition boundary that adapts app-shell values into the surface domains.

## Open questions

- None for this implementation. Preserve existing mode precedence and rendered layout.

## Status

Complete — the diff feature has a nested Zustand context, narrow feature selectors, grouped pane inputs, and a memoized file-content renderer. Typecheck, lint, format check, and diff check pass.
