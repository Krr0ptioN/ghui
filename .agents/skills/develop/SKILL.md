---
name: develop
description: Generate a complete implementation prompt from a GitHub issue and launch a fresh implementation agent with it. Use when invoked as `$develop #<issue-number>` to start issue-driven ghui development.
disable-model-invocation: true
---

# Develop from a GitHub issue

When invoked as `$develop #<issue-number>`, gather repository and issue context, create a standalone master prompt, and launch a native implementation agent with that exact prompt. Do not stop after drafting the prompt.

## 1. Gather current context

1. Read `AGENTS.md` and `.agents/skills/ghui-development/SKILL.md`.
2. Inspect `git status --short`, current branch, and recent commits. Preserve all existing user changes. Include relevant dirty paths in the prompt so the implementation agent knows what must not be overwritten.
3. Retrieve the issue with `gh issue view <number>`. If it has a parent, retrieve the parent issue too. For issue #14 descendants, include #14’s overall goal and inspect sibling issue status/dependencies so the selected issue’s place in the larger migration is accurate.
4. Read relevant plans, code, tests, and skill guidance needed to make the task concrete. Check for an existing PR and review feedback associated with the current branch or issue.
5. If the issue does not exist or is inaccessible, do not invent its requirements or start an agent. Report the retrieval blocker.

## 2. Build the master prompt

Write one self-contained prompt containing:

- The exact issue number, title, URL, and requested outcome.
- Parent issue context: the larger goal, how this issue advances it, dependency status, and what later issues own.
- Requirements and acceptance criteria from the issue, with non-goals and scope boundaries made explicit.
- Repository-specific ownership, architecture, and compatibility constraints grounded in `AGENTS.md`, plans, and code inspection.
- Existing worktree changes that must be preserved, and the current branch/PR context.
- Relevant skills to load. Always include `$implement`, `$ghui-development`, and `$create-pr`; add skills such as `$create-component`, `$state-management`, `$effect-ts`, or `$opentui` when the issue touches those areas.
- Implementation, focused-test, full-validation, PR, and review-feedback steps from `.agents/skills/ghui-development/SKILL.md`.
- The merge rule: IMCP means “if merge checks pass.” Do not merge unless explicitly requested; if requested IMCP, merge only after all required checks pass and GitHub reports the PR mergeable, then verify the merged state.

Do not add speculative requirements. Use repository evidence to explain context, and label unresolved decisions as open questions instead of deciding them silently.

## 3. Launch the implementation agent

After composing the prompt, start one native Codex agent using the `executor` role and pass the complete master prompt as its task. Use `fork_turns: "none"` so the child receives the authored prompt as its task source; the prompt must therefore contain all issue, parent, repository, scope, and validation context it needs. Never simulate role routing with a prompt label.

The child owns implementation and the PR workflow within the generated scope. The invoking agent owns orchestration: report that the agent started, include the generated master prompt for visibility, monitor the child, review its result, and verify completion. Do not make overlapping edits while the child is implementing. If native role routing or agent launch is unavailable, show the complete prompt and report the blocker rather than claiming an agent was started.

## Output

Return:

1. The complete master prompt that was sent to the child.
2. The child agent’s task/role and launch confirmation.
3. Any dependency, dirty-worktree, or GitHub-review context that materially affects the run.
