# Plans

One markdown file per multi-commit feature or larger redesign. The aim is to capture _intent + design + open questions_ before the work starts so the implementer (Kit, an agent, or a contributor) can pick it up cold.

## Format

Each plan should cover:

- **Why** — the user-facing problem or feature gap it addresses.
- **What we'd ship** — bullet-level description of the user-visible end state.
- **API / architecture mapping** — concrete endpoints, services, atoms, types.
- **Open questions** — design choices that aren't decided yet.
- **Out of scope (for v1)** — what we're explicitly _not_ doing first time round.
- **Status** — `Not started` / `In progress` / `Shipped — see <commit/PR>`.

When a plan ships, leave the file in place and update the **Status** line so we can read the history.

## Index

- [`queued-reviews.md`](./queued-reviews.md) — pending diff-comment reviews and the submit/discard flow.
- [`edit-delete-comments.md`](./edit-delete-comments.md) — edit your own comments in place, delete with confirm.
- [`sqlite-cache.md`](./sqlite-cache.md) — persistent SQLite cache for queues, hydrated details, comments, and optional diffs.
- [`cache-v2.md`](./cache-v2.md) — audit-driven follow-up: diff cache, per-repo metadata persistence, `--cache-info` / `--cache-clear`.
- [`cache-v3.md`](./cache-v3.md) — issue queue cache, repo rollup query, repository-details prewarm.
- [`comments-pane-redesign.md`](./comments-pane-redesign.md) — living design doc exploring how the Comments pane should render. Multiple styles, fully specced, iterate freely.
- [`repo-workspace-home.md`](./repo-workspace-home.md) — repository-oriented shell with Pull Requests and Issues as first project surfaces.
- [`workspace-hub-and-filters.md`](./workspace-hub-and-filters.md) — escape hatch from repo scope, global/repo filters, and hub navigation mockups.
- [`surface-aware-loading.md`](./surface-aware-loading.md) — active-surface loading, progressive hydration, and local API telemetry.
- [`diff-rendering-performance.md`](./diff-rendering-performance.md) — semantic diff rows, viewport-windowed rendering, and syntax-plus-word-diff highlighting.
- [`app-tsx-decomposition.md`](./app-tsx-decomposition.md) — carve the 3,000-LOC App.tsx into a thin shell + per-surface modules + capability modules + a data-driven command registry.
- [`app-compound-shell.md`](./app-compound-shell.md) — present the App composition through named compound parts and a separate workspace-frame module.
- [`app-shell-deepening.md`](./app-shell-deepening.md) — follow-up: shrink the 1,400-LOC `useAppShell` God-hook into App-shell infrastructure + per-Surface shells, with commands reading atoms via registry.
- [`app-shell-state-ownership.md`](./app-shell-state-ownership.md) — map state ownership and propose minimum-access boundaries for app-shell and feature state.
- [`workspace-state-boundaries.md`](./workspace-state-boundaries.md) — narrow layout subscriptions and move surface presentation state toward its owning feature.
- [`workspace-page-ownership.md`](./workspace-page-ownership.md) — keep the workspace outlet generic and move page composition/provider ownership to explicit page modules.
- [`domain-modularization.md`](./domain-modularization.md) — organize feature code into cohesive DDD modules with inward dependencies and module-owned ports/adapters.
- [`compound-workspace-tabs.md`](./compound-workspace-tabs.md) — reusable controlled compound Tabs component and workspace composition.
- [`item-load-deepening.md`](./item-load-deepening.md) — consolidate the shared PR/Issue load, pagination, cache, and displayed-selection engine.
- [`open-in-editor.md`](./open-in-editor.md) — open a PR in a configurable editor command (nvim/diffview/octo, code, …) via `e`, with `repoPaths` mapping and TUI suspend/resume.
- [`pr-runs-view-mockups.md`](./pr-runs-view-mockups.md) — UI mock-ups for the per-PR GitHub Actions runs view.
- [`github-actions-runs.md`](./github-actions-runs.md) — per-PR workflow runs view (`a`): runs list → jobs/steps/log investigation, as a diff-view-peer PR view mode.
- [`review-ui-components.md`](./review-ui-components.md) — reusable diff review UI components, variants, and provider boundaries.
