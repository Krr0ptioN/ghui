---
name: state-management
description: Use when designing, refactoring, or reviewing React state in this repository, including Zustand stores, Effect atoms, provider-scoped state, context access boundaries, or render performance. Choose the state tool by ownership and behavior, and keep subscriptions narrow.
---

# State management

Use the existing state tools for different jobs. Use a provider-scoped Zustand store and context when an organism made of many small React components needs to coordinate around centralized state and actions. Use Effect atoms when state belongs to Effect-based async, error, resource, or other Effect workflows. Inspect current ownership and installed versions before changing either. Do not add a third state library unless explicitly requested.

## Choose the owner

- Prefer **Zustand with context** when an organism is composed from many small components that must share state and actions. Centralize that organism's state and actions in one store, pass the stable store handle through its provider, and let each component select the values it needs. Create one vanilla store per mounted organism when instances must remain independent.
- Prefer **Effect atoms** when the project already uses Effect and the state participates in its typed, composable async logic, error handling, resource management, or other Effect workflows. Atom dependencies and registry lifetimes are useful when they match those workflows.
- Prefer **Zustand** for straightforward shared React state with little setup. Async actions can live in the store when they do not need Effect's broader typed workflow model.
- Do not choose Effect atoms only to share simple state across React components; that can introduce more concepts than the problem needs.
- Use **React state** for small transient state owned by one component and not shared with a feature subtree.
- Keep one writable source of truth for each value. If a feature snapshots app-owned atom state into Zustand for rendering, identify the app atom as owner and define how changed props are synchronized. Do not let both systems independently own updates to the same domain value.
- Choose the smallest state boundary that matches lifetime and consumers. Do not move an existing state domain solely for API preference.

## Preserve provider and context boundaries

- Treat context as an access boundary and a way to pass a stable store or atom handle. Avoid putting a rapidly changing state object directly in context because all consumers of that context value are notified.
- Scope Zustand stores with a provider and a stable vanilla store instance. Use a custom hook that throws a feature-specific error outside the provider.
- Scope Effect atoms with the existing registry or a provider-owned atom. `ScopedAtom.make` is available in the pinned Effect beta, and custom context can also expose atom/selector handles while preserving a boundary.
- Use `RegistryProvider` only when the subtree should use a separate atom registry; it changes the registry seen by every atom hook beneath it.
- Keep nested boundaries aligned with feature ownership (for example, a diff-only context inside the pull request surface).
- When provider input may change after mount, synchronize it explicitly and preserve references to unchanged slices. An atom/store factory's initial value is not automatically kept in sync with changing props.

## Keep subscriptions narrow

- For Zustand, select the smallest stable value each component renders. Avoid returning a fresh object/array from a selector; use separate selectors or the installed Zustand `useShallow` helper when a shallow grouped selection is appropriate.
- For Effect atoms, derive read-only atoms for independently changing values with `Atom.map`, and subscribe with `useAtomValue` to the narrowest useful atom.
- In Effect `4.0.0-beta.90`, `useAtomValue(atom, selector)` memoizes the mapped atom by selector function identity. Keep selectors stable (module-level or `useCallback`) when using this overload.
- Use `useAtomSet` for event-only writers that do not need to subscribe to a value. Use `useAtom` only when a component needs both.
- Preserve object and array identity when contents do not change. Immutable updates should replace only changed slices so unrelated subscribers do not rerender.
- Context carries handles, not high-churn values. `memo` does not block context, local state, or store/atom subscription updates.

## Review render behavior

Trace an update from its owner through its selector to the components it invalidates. Confirm that unrelated updates leave selected references unchanged. Keep expensive derivations near their consumers and memoize measured work. Use Zustand equality helpers or atom boundaries only where they match the data's ownership; avoid adding complex caching without evidence.

## Workflow

1. Inspect current atom/store definitions, provider placement, installed dependency versions, and related tests.
2. Record the owner, lifetime, and update path for each changed state value.
3. Implement the narrowest provider and selector boundary that fits those values.
4. Add or update tests for provider isolation, outside-provider access, state synchronization, and unchanged-slice identity where practical.
5. Run focused tests, then typecheck, lint, formatting, and the relevant full suite.

Read the relevant references before using unfamiliar details:

- [Effect atoms](references/effect-atoms.md)
- [Zustand stores](references/zustand.md)
- [Context boundaries](references/context-boundaries.md)
- [Performance and subscriptions](references/performance.md)
