# Context as an access boundary

React context selects the closest provider in a subtree. Use it to expose a stable store handle, atom, registry, or selector bundle. Put frequently changing values in the store or atoms so consumers subscribe only to the parts they render.

For a provider-scoped organism whose small components coordinate through one shared state/action model:

1. Create one store or atom instance per mounted provider.
2. Put its stable handle in a context with a `null` default.
3. Expose a consumer hook that throws a feature-specific error when the provider is missing.
4. Keep the context value stable for the lifetime of the provider.
5. Synchronize changing provider inputs explicitly, preserving unchanged slices.

Use `RegistryProvider` when a whole subtree needs a new Effect atom registry. Use a scoped atom or vanilla Zustand store when only one feature's state identity should be isolated while shared app atoms continue using the outer registry.

## Primary sources

- [React `useContext`](https://react.dev/reference/react/useContext)
- [React `useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore)
- [Effect ScopedAtom API](https://effect.website/docs/v4/api/atom-react/ScopedAtom)
- [Zustand `useStore`](https://zustand.docs.pmnd.rs/reference/hooks/use-store)
