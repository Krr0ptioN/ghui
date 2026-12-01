---
name: create-pr
description: Prepare, review, update, and merge GitHub pull requests. Use whenever the user asks to create or open a PR, prepare work for review, update a PR summary, resolve merge readiness, or merge a PR. Covers development readiness, Conventional Commits, focused diffs, validation, PR summaries, and merge safety.
---

# Create and maintain a pull request

Use this skill from the first implementation commit through review and merge. The goal is a focused, reviewable change whose objective, behavior, and validation are clear.

## 1. Understand the change

- Read the repository's `AGENTS.md`, contribution guidance, PR template, and relevant plans before editing.
- Identify the target branch, existing PR, user-owned work, and current worktree state. Preserve unrelated modifications.
- State the objective and acceptance criteria in concrete behavior. Keep scope limited to that objective; record follow-up work separately.
- Check whether the repository requires a changeset, migration, docs update, generated files, or release note.

## 2. Develop for review

- Work on a dedicated branch based on the latest target branch. Keep the branch's commits and diff focused.
- Follow the existing design and code patterns. Prefer changes at the owning boundary and avoid adding dependencies unless asked.
- Add or update regression coverage for changed behavior. Test relevant edge cases and failure paths.
- Keep documentation and user-visible behavior in sync. Do not include secrets, local configuration, build output, or unrelated cleanup.
- Before opening or updating a PR, inspect the complete diff, check for conflict markers and whitespace errors, and confirm only intended files are included.

## 3. Use Conventional Commits

Format commit messages as:

```text
<type>(<optional-scope>): <imperative summary>

[optional body]

[optional footer(s)]
```

Use a short, specific imperative summary. Common types are `feat` for user-facing functionality, `fix` for bug fixes, `docs` for documentation, `refactor` for behavior-preserving restructuring, `perf` for performance improvements, `test` for tests, `build` for build/dependency changes, `ci` for continuous integration, `chore` for maintenance, and `revert` for reverting a previous change. Add a scope when it clarifies the affected area, such as `feat(merge): add queue support`.

Mark a breaking change with `!` after the type or scope and describe the migration in the body or a `BREAKING CHANGE:` footer. Use footers such as `Closes #123` when applicable. Do not label unrelated work with one commit message; split it into focused commits. Follow repository-specific commit and changeset rules when they differ.

PR titles should use the same conventional form. A squash merge may use the PR title as the resulting commit subject, so make it accurate and self-contained.

See [Conventional Commits reference](references/conventional-commits.md) for examples and edge cases.

## 4. Validate and summarize

- Run the repository's required checks, plus targeted tests for the changed behavior. In this repository, commit readiness requires `bun run format:check`, `bun run typecheck`, `bun run lint`, and `bun run test`.
- When changing CI or PR validation, adapt the repo's split checks, shallow fetch, dependency cache, concurrency, test reports, and permissions to the commands this project actually runs. Read [CI and PR workflow patterns](references/ci-workflows.md).
- Read all command output and report failures, skipped checks, or environmental limits accurately.
- Write a concise PR summary with: **Objective**, **Implemented**, and **Validation**. Explain the intended outcome and user-visible or architectural changes without narrating every file edit.
- Link related issues and explain breaking changes, migration needs, or meaningful tradeoffs.
- This repository's PR validation requires a linked issue for `feat`, `fix`, `perf`, and `refactor` PRs; include a closing keyword in the body when the PR resolves the issue.
- Review the final title, body, base/head branches, diff, and CI status before asking for review or merging.

For the body checklist and compact briefing structure, see [PR review checklist](references/pr-review-checklist.md).

## 5. Keep the PR current and merge safely

- Check whether an existing PR already covers the branch before creating another. Update it when the new work belongs to that PR; create a separate branch and PR for independent work.
- Resolve conflicts by integrating the current target branch and preserving intended behavior from both sides. Re-run affected tests and required checks after resolution.
- Confirm the PR is open, targets the intended base, has no unresolved conflicts, and required checks/reviews are satisfied. Re-check mergeability after pushing because GitHub may update it asynchronously.
- Use the merge method the user requested and the repository supports. For squash merge, verify the PR title produces a useful commit subject and that the PR will not be merged twice. Do not merge when required checks fail or the PR is not ready.
- After merging, verify the PR's merged state and report the merge commit or link.
