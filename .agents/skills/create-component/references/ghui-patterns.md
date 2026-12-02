# ghui component patterns

These are examples to adapt, not universal mandates:

- [`plans/review-ui-components.md`](../../../../plans/review-ui-components.md) describes a UI capability adapter, provider-scoped compound parts, reusable display components, and separate durable/transient state owners.
- [`plans/app-compound-shell.md`](../../../../plans/app-compound-shell.md) uses a compound API with explicit props at the application shell; it deliberately avoids a broad shared shell context.
- [`plans/pull-request-surface-features.md`](../../../../plans/pull-request-surface-features.md) describes feature-scoped composition, narrow selectors, and pane primitives that own sizing.
- [`src/ui/diff/DiffReview.tsx`](../../../../src/ui/diff/DiffReview.tsx) is a concrete provider-scoped compound family.
- [`src/ui/paneLayout.tsx`](../../../../src/ui/paneLayout.tsx) is a concrete compound layout primitive.

Issue [#14, “Applying inversion of control to page listing and workspace tabs”](https://github.com/Krr0ptioN/ghui/issues/14) proposes that pages publish their own title, item count, pane layout, and related metadata; compose page content from named parts; register with a parent workspace; and group page-specific UI, hooks, stores, services/queries, models, commands, keymaps, and subpages by feature. It also proposes explicit route relationships rather than discovering routes by enumerating folders.

The issue is open and marked “in progress.” Treat these as design intent under discussion. The current repo plans reinforce the need to balance compound composition with explicit props at the shell, stable context handles, narrow subscriptions, and existing domain-state ownership. Prefer those proven boundaries when they conflict with a speculative global page context or broad shared store.
