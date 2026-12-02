# Upstream reference

This skill follows the concise, task-specific rule style of the [shadcn skill](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/SKILL.md) and adapts its [component composition rules](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/rules/composition.md).

Useful transferable ideas:

- Prefer existing components and meaningful composition over hand-rolled duplicates.
- Use named parts when the structure is meaningful; keep accessibility and behavior at the owning component boundary.
- Make rules concrete enough to guide implementation and review, while allowing project-specific APIs and exceptions.

The shadcn component APIs, web styling rules, and registry workflow do not directly apply to ghui's OpenTUI-based terminal UI. Follow ghui's component, renderer, state, and layout conventions instead.
