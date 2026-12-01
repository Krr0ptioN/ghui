# Performance and subscriptions

## Minimize update fan-out

- A context value change notifies its consumers. Keep context values stable and use them for handles, not rapidly changing state snapshots.
- Zustand subscribers rerender when selected output changes under the configured equality behavior. Avoid new object/array outputs unless using an appropriate equality helper.
- Atom subscribers rerender when their selected atom value changes. Prefer primitive or stable object outputs.
- Split independently changing state domains when that reduces actual subscriber fan-out. Do not fragment state without evidence.

## Avoid avoidable React work

- Keep selectors stable. In Effect beta.90, `useAtomValue(atom, selector)` memoizes its derived atom by selector function identity.
- Use `useAtomSet` for event-only writes; avoid subscribing a writer to state it does not render.
- Preserve unchanged references when synchronizing props into provider-owned state.
- Memoize expensive derivations close to the consuming component. `memo` does not suppress context, local state, or store/atom subscription updates.
- Profile before adding custom caches or equality layers.

## Primary sources

- [React `useContext`](https://react.dev/reference/react/useContext)
- [React `useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore)
- [React `memo`](https://react.dev/reference/react/memo)
- [Effect Atom React hooks](https://effect.website/docs/v4/api/atom-react/Hooks)
- [Zustand `useShallow`](https://zustand.docs.pmnd.rs/reference/hooks/use-shallow)
