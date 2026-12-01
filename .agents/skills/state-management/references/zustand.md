# Zustand references

Use Zustand for straightforward shared React state or a render snapshot that benefits from store selectors. A vanilla store plus React context is a good fit for an organism composed of many small components that coordinate through centralized state and actions. Create one store per mounted organism when instances must remain independent.

## Provider-scoped pattern

1. Define the store state and create a vanilla store inside a provider using a ref so the store identity is stable for that provider lifetime.
2. Put the store handle in a nullable React context.
3. Expose a hook that reads the context and throws outside the matching provider.
4. Subscribe with `useStore(store, selector)` to the smallest stable value needed by a component.
5. If provider props change, synchronize deliberately and retain unchanged nested references; skip no-op writes.

In Zustand v5, selectors should return stable snapshots. For grouped selections that create a new object, use `useShallow` where shallow equality matches the intended behavior, or select fields separately. Do not put the changing store state itself in React context.

## Primary sources

- [Zustand introduction](https://zustand.docs.pmnd.rs/getting-started/introduction)
- [Zustand `createStore`](https://zustand.docs.pmnd.rs/reference/apis/create-store)
- [Zustand React `useStore`](https://zustand.docs.pmnd.rs/reference/hooks/use-store)
- [Zustand `useShallow`](https://zustand.docs.pmnd.rs/reference/hooks/use-shallow)
- [Zustand v5 migration guide](https://zustand.docs.pmnd.rs/migrations/migrating-to-v5)
