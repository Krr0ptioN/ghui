---
name: ghui-development
description: Develop features and fixes in ghui from repository inspection through implementation, verification, pull request creation, and GitHub review follow-up. Use when implementing repository work or responding to PR review comments.
---

# ghui development workflow

Follow this workflow for repository changes. Keep the work focused on the requested issue and carry it through review feedback when a PR exists.

## 1. Understand the work

1. Read `AGENTS.md`, inspect `git status`, the current branch, and relevant files/tests before editing. Preserve unrelated work.
2. For larger features or redesigns, inspect `plans/` and follow its plan format. For bounded fixes, proceed from the issue/spec.
3. Trace existing state ownership, rendering, and test patterns before choosing an implementation boundary.
4. Load skills that match the work:
   - `$implement` for implementation from a ticket or specification.
   - `$create-component` for React components, feature composition, and workspace page boundaries.
   - `$state-management` for atom/store/context ownership and subscriptions.
   - `$clean-code` for maintainability or refactoring work; keep its cleanup plan and regression coverage within the requested scope.
   - `$effect-ts` or `$opentui` when changing those APIs or rendering patterns.
   - `$create-pr` whenever preparing, opening, updating, reviewing, or merging a PR.
5. Keep one owner for each state value. Do not add mirrored writable state or broaden a change into later issues.

## 2. Implement and verify

1. Make the smallest complete change at the owning boundary. Add focused tests for changed behavior and edge cases.
2. Do not add dependencies unless requested. Preserve current behavior outside the requested scope.
3. Run focused tests, then `bun run format:check`, `bun run typecheck`, `bun run lint`, and `bun run test`. Run additional checks required by `AGENTS.md` for release or packaging work.
4. Read the command output. Fix failures caused by the change and rerun the relevant checks. Report skipped or blocked checks accurately.
5. Review the complete diff, including untracked files, and confirm only intended changes are included before committing.

## 3. Open or update the PR

Use `$create-pr` and follow `.agents/skills/create-pr/SKILL.md`:

1. Use a focused branch based on the intended target branch. Check for an existing PR before creating another.
2. Use Conventional Commits and PR titles. Link and close the issue when the PR resolves it.
3. Include **Objective**, **Implemented**, and **Validation** in the PR body. List only checks that actually passed.
4. Push the branch and inspect the resulting PR title, body, base/head, diff, mergeability, and CI status.
5. Do not merge unless the user asks to merge. **IMCP** means “if merge checks pass”: when the user requests a merge IMCP, merge only after all required checks pass and GitHub reports the PR mergeable, then verify the merged state.

## 4. Follow GitHub review feedback

When an open PR exists for the current branch, check GitHub review feedback after creating the PR and whenever resuming PR work. Do not rely only on the PR summary or top-level issue comments; inline review threads are separate.

Use `gh pr view <number>` for PR state and checks, and inspect all applicable sources:

```sh
gh api repos/{owner}/{repo}/pulls/{number}/comments
gh api repos/{owner}/{repo}/pulls/{number}/reviews
gh api repos/{owner}/{repo}/issues/{number}/comments
```

Then:

1. Read each new review comment in its diff context. Connect generic follow-ups such as “fix the issues I mentioned” to the specific review threads they refer to.
2. Separate actionable requests from questions or suggestions. If a comment is ambiguous in a way that changes behavior or scope, ask the user; otherwise implement the clear intent.
3. Make fixes on the same PR branch, add or update regression coverage, and rerun the relevant checks.
4. Inspect the new diff and push the update. Recheck CI and review status after GitHub refreshes them.
5. Do not post replies, dismiss reviews, or resolve threads unless the user asks. Report any remaining unresolved feedback and why it remains.

GitHub does not deliver review events to the local agent while a session is inactive. Check again on the next PR-related turn; do not claim continuous background monitoring.
