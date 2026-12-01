# Conventional Commits

Conventional Commits gives each commit a predictable type and optional scope:

```text
<type>[optional scope][!]: <description>
```

The description should say what the commit does, use a concise imperative, and avoid a trailing period. A body can explain motivation or constraints. Footers carry issue references or breaking-change details.

## Examples

```text
feat(merge): add merge queue support
fix(diff): preserve the selected side when scrolling
docs(state): clarify when to use atoms
refactor(pr): split comments into a focused feature
test(cache): cover corrupt persisted rows
build: update TypeScript tooling
```

Breaking change:

```text
feat(api)!: require an explicit merge method

BREAKING CHANGE: callers must now provide a merge method.
```

Issue reference:

```text
fix(auth): refresh expired credentials

Closes #123
```

Use a type that matches the change, not a type chosen to influence versioning unless the repository explicitly derives releases from commit types. Follow the repository's release and changeset policy.
