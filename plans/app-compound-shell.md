# Declarative App compound shell

## Why

`App.tsx` is now small, but it still combines state orchestration, startup rendering, terminal sizing, workspace chrome, and infrastructure mounts in one function. The JSX describes the full layout while also selecting loading versus ready behavior. A named compound API will make those responsibilities visible and reusable without reopening global state ownership.

## What we'd ship

- Keep `useAppShell` as the existing application composition root.
- Expose named App parts for keymap binding, command-runtime synchronization, terminal boundary, and workspace frame.
- Move loading and ready rendering into a dedicated workspace-frame module. The frame fast-returns for loading before composing the ready-state header, tabs, content, footer, and modals.
- Keep component inputs explicit and feature-scoped. Do not add a shared context carrying the high-churn shell object.
- Preserve current mount ordering, loading behavior, terminal-size fallback, visual output, and state subscriptions.

## API / architecture mapping

```tsx
<App.Keymap {...shell.keymapProps} />
<App.Runtime snapshot={shell.commandRuntimeSnapshot} />
<App.TerminalBoundary>
	<App.Workspace {...workspaceFrameProps(shell)} />
</App.TerminalBoundary>
```

`App.Workspace` accepts a discriminated loading or ready projection and owns the fast-return loading decision. The App namespace uses the established `Object.assign(Component, parts)` compound convention already used by `PullRequestSurface`, Diff, and Runs. The compound children remain ordinary components with explicit props; no duplicated writable state or broad dynamic context is introduced.

## Open questions

- If the workspace frame later needs standalone rendering, should its props be decomposed into named layout/content/footer groups or supplied by a feature-specific provider? Decide from real test or reuse needs rather than adding a provider now.

## Out of scope

- Further shrinking `useAppShell` or migrating its state/action ownership; that continues in `app-shell-deepening.md` and `app-shell-state-ownership.md`.
- Changing terminal layout, loading visuals, state lifetimes, subscriptions, or runtime synchronization behavior.
- Introducing a new state library or a shared App context.

## Status

Shipped — see `56315db`.
