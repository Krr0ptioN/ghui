# Compound workspace tabs

## Why

`WorkspaceTabs` owns data lookup, count formatting, active styling, hover state, separators, filler sizing, and selection callbacks in one renderer. A new workspace section or a different tab treatment must modify that implementation, so tabs are hard to reuse and customize.

## What we'd ship

- A reusable `Tabs` compound component with `Root`, `List`, `Trigger`, `Separator`, `Spacer`, and `Content` parts.
- Controlled and uncontrolled selection; workspace tabs remain controlled by the existing workspace Effect atom.
- Small style variants plus trigger-level customization and render-state access for custom terminal tab content.
- Named custom variants can be supplied at the root without changing the shared Tabs component.
- `WorkspaceTabs` becomes a thin composition of those parts and remains responsible only for workspace labels, counts, separator sizing, and workspace-specific visual content.
- Preserve numeric navigation, mouse selection, scope-specific tab lists, terminal divider junction positions, and existing workspace surface ownership.

## API / architecture mapping

- New generic implementation: `src/ui/tabs/Tabs.tsx`; context owns only the selection contract and presentation defaults for one mounted tab group.
- Workspace adapter: `src/ui/WorkspaceTabs.tsx`; maps workspace configuration into generic triggers and layout parts.
- Active surface remains owned by `workspaceSurfaceAtom`; `WorkspaceFrame` controls `Tabs.Root` through `activeSurface` / `switchWorkspaceSurface`.
- Separator geometry stays derived from workspace tab definitions and is shared with `workspace/derivations.ts` for divider junctions.
- Add renderer-level tests for controlled workspace composition, uncontrolled selection defaults, custom variants/rendering, and workspace composition.

```tsx
<Tabs.Root value={activeTab} onValueChange={setActiveTab} variant="quiet" styles={{ quiet: { activeColor: () => colors.primary } }}>
	<Tabs.List width={width}>
		<Tabs.Trigger value="overview">Overview</Tabs.Trigger>
		<Tabs.Trigger value="activity" render={({ selected }) => <text>{selected ? "[Activity]" : "Activity"}</text>} />
	</Tabs.List>
	<Tabs.Content value="overview">...</Tabs.Content>
	<Tabs.Content value="activity">...</Tabs.Content>
</Tabs.Root>
```

## Open questions

- None for v1. Keep keyboard navigation in the existing app keymap/input dispatcher so this visual compound does not introduce competing keyboard ownership.

## Out of scope (for v1)

- Moving workspace selection into a second state store.
- Changing tab keybindings or available workspace surfaces.
- Browser-specific ARIA behavior that is not meaningful in this terminal renderer.

## Status

Shipped — see `2ccb65b`.
