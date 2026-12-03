# Workspace page ownership

## Why

The workspace content adapter currently knows every page and carries page-specific models through `useAppShell`. This makes the shared outlet and frame part of each surface's implementation path.

## What we'd ship

- Keep `Workspace.Root` generic: it selects a registered page by its existing workspace ID and renders its React body.
- Compose explicit page relationships at the application boundary; keep page identity, metadata, body composition, and feature subscriptions with each page module.
- Remove `WorkspaceContent` and the aggregate `contentProps` prop chain.
- Keep async data and writable state in existing Effect atoms and feature hooks. Keep scoped PR, Diff, and Runs rendering stores with their page/features; do not add mirrored writable state.
- Keep workspace geometry and shared tab/divider layout in `WorkspaceLayoutContext`.

## API / architecture mapping

- `src/workspace/Workspace.tsx`: generic `Workspace.Root` / `Workspace.Page` outlet.
- `src/app/WorkspaceFrame.tsx`: generic chrome with a children slot and workspace layout inputs only.
- `src/App.tsx`: explicit composition of registered page modules.
- `src/surfaces/*`: page-owned hooks/providers and body composition; app-wide commands continue to read the same atom owners.
- `src/hooks/useAppShell.ts`: workspace chrome and shared capabilities only; page models are consumed within page boundaries.

## Open questions

- Keep fullscreen PR/Issue view selection as a derived outlet key while `workspaceSurfaceAtom` remains the sole writable page selector.
- Cross-surface command and navigation capabilities stay app-owned until their command registry consumers read feature atoms directly.

## Out of scope

- Nested routes, breadcrumbs, keyboard/action migration, and removal of compatibility state.
- New GitHub data features or new state libraries.

## Status

In progress — PR #33 (page composition) and PR #34 (Pull Requests page boundary) are squash-merged into `feat/workspace-page-registry`. Issues #23 and #25 remain open in GitHub; #26 Repos is next in the #14 page-migration sequence, with the remaining migrations and workspace ownership cleanup still ahead.
