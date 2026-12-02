# Review UI component boundaries

## Why

The review experience currently combines diff layout, reviewed-file controls, view state, GitHub actions, and terminal rendering in large components. Some controls also place OpenTUI text spans directly under boxes, which throws at runtime and prevents the Reviews surface from rendering.

## What we'd ship

- Fix the Reviews surface text-node structure and protect its empty/inbox render paths with terminal-renderer coverage.
- Split diff rendering into small presentational components with clear responsibilities and a compound API for shared review status and file controls.
- Keep review persistence and GitHub synchronization in Effect atoms; keep transient expansion state at its current feature boundary.
- Use explicit presentation variants for reviewed, remaining, conflict, and collapsed file rows.
- Allow other diff contexts to compose the shared display and opt into review controls without depending on pull-request state or GitHub services.

## API / architecture mapping

`src/surfaces/pullRequest/diff/useDiffReviewController.ts` adapts the PR/diff stores and Effect atoms into a UI-only capability. `src/ui/diff/DiffReview.tsx` exposes that capability through a provider-scoped React context and compound parts (`Progress`, `SessionAction`, `FileActions`). `ActionLine` provides reusable visual/action variants; `DiffFileHeading` owns reviewed, remaining, conflict, and sticky-comment presentation variants. `DiffPaneFrame` shares the common loading/error/empty/ready chrome. The Reviews inbox reuses `ActionLine` for filtering and session actions.

## Follow-up: diff review controls and sticky file header

Give the file heading only the width left after its compact, intrinsic-width review controls. Keep action rows content-sized so labels cannot paint over the heading. Render the sticky file header above the scrolling diff with an opaque background. In diff scope, bind `r` to idempotently mark the current file reviewed and advance to the next remaining file, `Ctrl+R` to reload the diff, and `R` (`Shift+R`) to open review submission.

The reviewed status remains owned by the existing Effect review atoms/cache and pending GitHub sync queue; the key command routes through the app handoff to the same review persistence, then selects the next file through the existing diff navigator. Command availability is scoped to an open, loaded diff. Regression coverage should protect rendered heading/action layout and the three shortcut dispatches.

Durable state remains owned by `src/reviews/atoms.ts`; transient expanded paths remain in `src/ui/diff/atoms.ts`. The UI context contains only a read-only projection and command capabilities. It does not mirror state or depend on PR/GitHub service types beyond the generic file and reviewed-state models.

## Open questions

- None for this pass. Keep existing review semantics and keyboard behavior unchanged.

## Out of scope (for v1)

- Changing persistence or GitHub viewed-state semantics.
- Adding new state libraries or generalizing all app diff consumers prematurely.
- Adding new review interactions beyond the current Start/end, mark/unmark, collapse/expand, and resume behavior.

## Status

Shipped — the shared review display components, variants, and Reviews renderer regression coverage are included in [PR #9](https://github.com/Krr0ptioN/ghui/pull/9).
