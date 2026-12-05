# Domain modularization

## Why

Feature code currently crosses technical folders: domain types live in `domain.ts`, feature state and service calls live under `ui/*/atoms.ts`, and one `GitHubService` implements operations for Pull Requests, Issues, Repositories, and Reviews. This makes a feature's ownership hard to find and lets UI modules depend directly on external adapters.

## What we'd ship

- Organize the application around explicit modules: Pull Requests, Issues, Repositories, Reviews, shared Items, Workspace, and Common/Platform.
- Give each feature module ownership of its domain model and policies, application use cases, ports, Effect state helpers, hooks, UI, and page composition.
- Keep outbound adapters (GitHub CLI/API, cache, editor, browser, terminal) behind the module-owned ports they implement. Cross-cutting adapters remain in a platform area and are composed at the application boundary.
- Expose stable cross-module contracts through each module's `index.ts`; use `@/` source-root imports instead of relative imports.
- Co-locate tests with the module or library code they exercise, using `__tests__/` folders and the same ownership boundaries as production code (NestJS-style feature folders).
- Preserve the current Effect services, atom ownership, command workflows, UI behavior, and cache behavior while moving ownership. Introduce abstractions only where a boundary crosses a module or an external system.

## API / architecture mapping

- `src/modules/pull-requests/`: PR domain/policies, PR workflows, PR and Diff/Runs/Commits presentation, state, hooks, and ports for PR operations.
- `src/modules/issues/`: issue model, issue workflows, state, hooks, and issue list/detail UI.
- `src/modules/repositories/`: repository identity/details, repository workflows, state, hooks, and repository UI.
- `src/modules/reviews/`: review-session model/workflows, state, hooks, and Reviews UI.
- `src/modules/items/`: only shared PR/Issue domain concepts that do not belong to either feature alone.
- `src/libs/items/`: generic item query construction, pagination, queue, retry, and load-cache utilities; this library has no feature UI or GitHub service implementation.
- `src/libs/items/__tests__/` and `src/modules/<feature>/__tests__/`: focused tests and fixtures live beside their owning library/module; only genuinely cross-cutting test harnesses remain in root `test/`.
- `src/libs/github/`: the GitHub SDK boundary, including the service contract and CLI adapter, mock adapter, schemas, query documents, result normalization, rate-limit handling, and GitHub search syntax. Application code uses its public API through `@/libs/github/`; implementation details stay inside the library.
- `src/libs/command-runner/`: generic command execution, JSON/schema decoding, timeout behavior, command errors, and reusable command-palette filtering/sorting/index helpers. Its `commands/` submodule owns the application command registry, built-ins, derivations, dispatch, handoffs, runtime state, and palette scope API. GitHub request telemetry and retry policy remain in `libs/github`.
- `src/common/error/`: shared error formatting used across adapters and features.
- `src/modules/workspace/`: page registry, scope, navigation, shared workspace composition, and layout contracts.
- `src/common/`, `src/libs/`, and `src/platform/`: domain-neutral utilities and external system adapters. The existing `src/services/` contents are audited before relocation so cross-cutting runners and feature-specific GitHub operations do not get grouped indiscriminately.
- `src/app/`: composition root and dependency wiring only.

Dependency direction:

```text
app composition → module UI / inbound adapters → application use cases → domain
                                             ↘ module ports ← platform adapters
```

Module-to-module calls use the owning module's public API or an explicit shared Items contract; modules do not import another module's internal files.

## Open questions

- Confirm whether the shared Item module should be named `items` or remain `item` to preserve its established vocabulary.
- Split the monolithic GitHub adapter incrementally by use-case/port while keeping the existing `CommandRunner` and cache adapters shared where appropriate.
- Decide the final name/location for the current empty `src/infratructure/` directory during the adapter migration.

## Out of scope (for v1)

- Changing GitHub behavior, Effect atom semantics, persistence, command UX, keyboard behavior, or terminal rendering.
- Introducing a DI framework, new dependencies, microservices, event sourcing, or aggregate machinery without a concrete domain invariant that needs it.
- Moving every file in one mechanical pass. Each vertical slice must leave imports, tests, and runtime behavior working.

## Status

In progress — `App` and common utilities have started moving into `app/` and `common/`; shared config persistence, editor settings, and Git remote parsing now live in `common/`. The GitHub, theme, command-runner, and keymap libraries are extracted under `libs/`; the full application command subsystem now lives under `libs/command-runner/commands`, and the generic keymap engine/helpers live under `libs/keymap`. Theme definitions, appearance detection/reload, theme state and UI, and theme keymaps are owned by `libs/theme`. Application composition and context assembly live under `app/keymap`; workspace navigation keymaps live under `workspace/keymap`; page and modal keymaps live with their owning modules. Pull Requests owns its cache/load/view policies, diff preferences, merge workflow state/actions/hook/UI/keymap, and review tracking/workflow state; the application still composes its UI into the global workspace and modal stack. Issues owns its cache/load/view policies. Workspace scope/preferences and cross-feature view synchronization now live under `workspace/` and `modules/items/`. Domain definitions have moved to their module-owned domain files; `src/domain.ts` remains a compatibility re-export while imports are migrated. Pull Request and Issue list atoms and page composition remain for subsequent slices.
