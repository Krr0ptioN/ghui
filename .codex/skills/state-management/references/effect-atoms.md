# Effect Atom references

The project currently pins `effect@4.0.0-beta.90` and `@effect/atom-react@4.0.0-beta.90`. Check the installed declarations before copying examples from newer documentation.

## Core patterns

- `Atom.make(value)` creates writable synchronous state.
- `Atom.map(source, selector)` derives a read-only atom. Keep selectors stable and return existing references when possible.
- `useAtomValue(atom)` subscribes to an atom in the nearest `RegistryContext`.
- `useAtomSet(atom)` returns a setter without subscribing the component to the atom's value.
- `useAtom(atom)` combines a value subscription and setter.
- `ScopedAtom.make(factory)` creates a provider-owned atom and an accessor that throws outside its provider. Its input initializes the atom once; later input changes do not synchronize it.
- `RegistryProvider` scopes a registry to a React subtree. Use it when registry isolation is intended, not merely to scope one atom.

Use application atoms for shared, derived, async, or Effect-backed state. A feature-local rendering snapshot can be scoped through a feature provider, but its owning source and synchronization path must stay explicit.

## Primary sources

- [Effect Atom API](https://effect.website/docs/v4/api/effect/reactivity/Atom)
- [Atom React hooks](https://effect.website/docs/v4/api/atom-react/Hooks)
- [ScopedAtom API](https://effect.website/docs/v4/api/atom-react/ScopedAtom)
- [RegistryContext API](https://effect.website/docs/v4/api/atom-react/RegistryContext)
- [Effect beta.90 ScopedAtom source](https://github.com/Effect-TS/effect-smol/blob/011ce634f8190a0414ae01c4cda3bcc462958040/packages/atom/react/src/ScopedAtom.ts)
- [Effect beta.90 hooks source](https://github.com/Effect-TS/effect-smol/blob/011ce634f8190a0414ae01c4cda3bcc462958040/packages/atom/react/src/Hooks.ts)
- [Effect beta.90 AtomRegistry source](https://github.com/Effect-TS/effect-smol/blob/011ce634f8190a0414ae01c4cda3bcc462958040/packages/effect/src/unstable/reactivity/AtomRegistry.ts)
