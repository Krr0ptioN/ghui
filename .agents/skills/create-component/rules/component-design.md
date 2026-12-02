# Component design rules

## Ownership and boundaries

- Give each component, feature, and state value one clear owner. Keep domain state with its existing owner; adapt it into a UI-facing projection or capability at the feature boundary when presentation needs a smaller contract.
- Let a feature describe its own content and metadata. Parent shells compose features and render shared chrome without learning feature data or duplicating feature-specific conditionals.
- Prefer explicit, feature-scoped props for one-off composition and application-shell boundaries. Use a provider when many small parts form one organism and need coordinated state or actions.
- Context carries a stable store handle or narrow capability, not a rapidly changing shell snapshot. Consumers select or subscribe only to what they render.
- Keep one writable source of truth. A UI store/context may project another owner's state, but must not silently become a second owner.

## Compound components

Use a compound API when named parts form one cohesive family and benefit from shared semantics, layout, or state.

- Keep the root responsible for the shared boundary. Expose named parts for independently meaningful regions or behaviors.
- Let each part own rendering conditions that belong to that part. Keep the root focused on composition and decisions that apply to the whole family.
- Follow the existing `Object.assign(Component, parts)` convention when a namespaced API fits. Compound parts may remain ordinary components with explicit props.
- Share state through a provider-scoped store/context only when parts need coordinated state. Keep the context local to the organism and expose narrow selectors or capabilities.
- Let layout primitives such as `PaneGroup` own sizing and pane organization. Feature components provide content and meaningful defaults, not a parallel layout engine.
- Prefer a focused component with a clear name and visual variants over repeated inline markup. Share it across features only when its contract is genuinely common.

Example shape:

```tsx
<PullRequestSurface.Provider {...capabilities}>
  <PullRequestSurface.List />
  <PullRequestSurface.Detail>
    <PaneGroup split="vertical">
      <PaneGroup.Pane>{/* feature content */}</PaneGroup.Pane>
      <PaneGroup.Separator />
      <PaneGroup.Pane>{/* feature content */}</PaneGroup.Pane>
    </PaneGroup>
  </PullRequestSurface.Detail>
</PullRequestSurface.Provider>
```

## Page metadata and inversion of control

For workspace pages and tabs, use inversion of control when the shared shell needs page metadata such as title, item count, layout, or available actions:

- Have each page announce its identity and metadata through the workspace boundary. Build shared navigation from registrations instead of page-specific shell branches.
- Keep metadata close to the page that owns its meaning. The workspace should not inspect feature data to label a tab or choose page chrome.
- Make registration lifecycle-safe: define stable identity, update metadata as page state changes, and remove registrations when pages unmount or are replaced.
- Nested page/subpage composition can clarify feature ownership. A folder layout may mirror page hierarchy, but do not infer routes or registrations by enumerating folders; declare relationships explicitly.
- Treat [issue #14](https://github.com/Krr0ptioN/ghui/issues/14) as an in-progress proposal, not a finalized contract. Its useful direction is page-owned metadata, compound page composition, and registration with a parent workspace. Reconcile it with current state and layout boundaries before adopting it.

## Cohesive feature modules

Organize by feature ownership where it improves discoverability. A page may own components, hooks, stores, queries/services, dialogs or models, commands, keymaps, and subpages. Do not create empty folders or force every feature into an identical template. Shared UI belongs in `src/ui` when it has a stable contract across consumers; feature-specific orchestration belongs with its feature.

## Review checklist

1. Can each component responsibility and state owner be named clearly?
2. Does the composition API hide incidental wiring while leaving behavior and data contracts visible?
3. Does context carry stable handles or narrow capabilities, with narrow subscriptions?
4. Does the layout owner control sizing, and does each feature own its metadata and rendering decisions?
5. Is an abstraction reused by real consumers, without duplicate writable state or feature assumptions in generic UI?
6. Do focused checks cover provider isolation, registration updates/cleanup, and preserved rendering or interaction behavior where relevant?

Prefer the smallest boundary that satisfies these checks. Revisit a proposal if it adds a global registry, generic framework, or mandatory folder convention without a concrete consumer and lifecycle need.
