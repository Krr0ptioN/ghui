---
name: create-component
description: Create or evolve maintainable React components and feature compositions in ghui, including compound APIs, workspace pages, shared state boundaries, and reusable UI patterns.
---

# Create component

Use this skill when adding a component, designing a component family, or changing how a feature composes into the workspace. Start by inspecting nearby components and state owners; adapt the smallest established pattern that fits.

## Workflow

1. Identify the component's users, owner, lifetime, data needs, and interactions. Check existing UI, feature, and plan patterns before creating a new abstraction.
2. Choose a focused presentational component, explicit-prop composition, or a provider-scoped compound family based on the real coordination need.
3. Keep state at its existing owner. Adapt it into narrow UI projections or capabilities at the feature boundary; avoid mirrored writable state and broad, high-churn context values.
4. Implement the component with named responsibilities and accessible, consistent interaction behavior. Let layout primitives own sizing and pane arrangement.
5. Verify the changed behavior with focused checks and nearby tests. Preserve existing visual output, keyboard behavior, focus, loading/error/empty states, and provider isolation where relevant.

## Resources

- Read [component design rules](rules/component-design.md) for ownership, compound APIs, page registration, and review criteria.
- Read [ghui patterns](references/ghui-patterns.md) for repository examples and the interpretation of issue #14.
- Read [shadcn patterns](references/shadcn-patterns.md) for the upstream rule format and composition principles this skill adapts.
- Use [presentational](templates/presentational-component.tsx.tpl) or [compound](templates/compound-component.tsx.tpl) templates when a starter is useful.
- Run `node .agents/skills/create-component/scripts/scaffold-component.mjs <Name> <presentational|compound> <directory>` to copy and name a template. It refuses to overwrite an existing file.
- For state selection and subscription boundaries, read [state-management](../state-management/SKILL.md).

Templates are starting points, not mandatory component shapes. Do not scaffold a provider, compound API, or feature directory unless the component's actual consumers need it.
