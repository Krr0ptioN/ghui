# Workspace state boundaries follow-up

## Why

The layout provider removed geometry prop drilling, but workspace rendering still receives one mixed projection of PR, Issue, Repository, Diff, Comments, and modal state. Some layout consumers subscribe to the entire store even when they use one slice.

## What we'd ship

- Narrow layout selectors to fields each component renders.
- Split pure workspace derivations into PR, Issue, Repository, and shared workspace calculations.
- Move surface-specific presentation reads to their owning surface or Effect atom; keep cross-surface coordination in the shell.
- Let workspace rendering read view-mode flags and the active modal from their existing Effect atoms where possible.
- Reduce the `WorkspaceContent` and modal prop contracts without duplicating writable state.

## API / architecture mapping

- `WorkspaceLayoutProvider` remains scoped to `WorkspaceContent`; selectors read stable slices.
- `workspace/derivations.ts` composes per-surface pure derivations and shared tab/divider calculations.
- `WorkspaceContent` routes active surfaces and passes only capabilities that cannot yet be read at a feature boundary.
- `WorkspaceModals` reads `activeModalAtom` for rendering; modal actions continue using the same atom owner.

## Open questions

- Which remaining `WorkspaceContent` capabilities need app-level coordination versus direct feature access? Trace every reader before moving it.
- Which modal projections can move without duplicating command or keymap state?

## Status

In progress.
