# Repository Notes

## Release Process

- Release workflow: `.github/workflows/publish.yml`.
- npm Trusted Publisher should be configured for owner `kitlangton`, repository `ghui`, workflow `publish.yml`, environment `npm`.
- Add a changeset for every user-facing change with `bun run changeset`.
- Check pending changesets with `bun run changeset:status`.
- Apply pending changesets with `bun run changeset:version`; this bumps `package.json` and updates `CHANGELOG.md` when release notes exist.
- Run `bun run format:check`, `bun run typecheck`, `bun run lint`, `bun run test`, and `bun run package:smoke` before committing the version bump.
- Commit and push the version bump and consumed changesets to `main`.
- Create a GitHub release named and tagged `v<package.json version>`.
- Publishing to npm happens from GitHub Actions via trusted publishing; do not use an `NPM_TOKEN`.
- The workflow verifies the release tag matches `package.json`, builds standalone binaries, runs `npm publish`, uploads release assets, and dispatches `kitlangton/homebrew-tap`.
- Homebrew tap automation uses the `HOMEBREW_TAP_TOKEN` Actions secret on `kitlangton/ghui` to dispatch `kitlangton/homebrew-tap`.
- `HOMEBREW_TAP_TOKEN` should be a fine-grained PAT owned by `kitlangton`, scoped only to `kitlangton/homebrew-tap`, with repository `Contents: Read and write`.
- After releases, verify both the publish workflow and the tap dispatch workflow pass.

## Commands

- Format check: `bun run format:check`.
- Typecheck: `bun run typecheck`.
- Lint: `bun run lint`.
- Test: `bun run test`.
- Package smoke: `bun run package:smoke`.
- Create changeset: `bun run changeset`.
- Check changesets: `bun run changeset:status`.
- Apply changesets: `bun run changeset:version`.
- Create release: `gh release create vX.Y.Z --target main --title "vX.Y.Z" --notes "..."`.
- Check publish run: `gh run list --workflow publish.yml --limit 5`.
- Check npm version: `npm view @kitlangton/ghui version`.
- Check tap workflow: `gh run list --repo kitlangton/homebrew-tap --workflow update-ghui.yml --limit 5`.
- Check Homebrew formula: `brew info kitlangton/tap/ghui`.
- Test Homebrew install: `brew reinstall kitlangton/tap/ghui && /opt/homebrew/opt/ghui/bin/ghui --version`.

## Commit Readiness

- Before committing or pushing code changes, run `bun run format:check`, `bun run typecheck`, `bun run lint`, and `bun run test`.
- Before release commits, also run `bun run package:smoke`.
- Before release commits, also run `bun run build:standalone`.
- If formatting fails, run `bunx oxfmt src/ test/ dev/` or format only the touched files, then rerun `bun run format:check`.
- CI enforces formatting with `bun run format:check`; do not rely on manual review to catch formatting drift.

## Development Workflow

- Invoke `$develop #<issue-number>` to generate a standalone implementation prompt from the issue and its parent context, then start a fresh `executor` agent with that prompt. Follow [.agents/skills/develop/SKILL.md](.agents/skills/develop/SKILL.md); preserve existing worktree changes and supervise the child through verification and PR readiness.
- Follow [.agents/skills/ghui-development/SKILL.md](.agents/skills/ghui-development/SKILL.md) from repository inspection through implementation, verification, PR creation, and review follow-up.
- Before editing, inspect the working tree and preserve unrelated changes. Use `$implement` for ticket-driven implementation; load `$create-component`, `$state-management`, `$effect-ts`, `$opentui`, or `$clean-code` when the work touches those areas.
- Use `$create-pr` for every PR create, update, review, or merge task. After opening a PR and whenever resuming work on one, inspect GitHub inline review comments, reviews, and issue comments with `gh`; implement clear requested changes on the same branch, verify them, push, and recheck CI.
- IMCP means “if merge checks pass.” For an explicit merge IMCP request, merge only after required checks pass and GitHub reports the PR mergeable; verify the merged state afterward.
- Do not claim to monitor GitHub while the agent session is inactive. Do not reply to, dismiss, or resolve review threads unless the user asks.

## Pull Requests

- Use `$create-pr` whenever preparing, reviewing, updating, or merging a pull request. Follow `.agents/skills/create-pr/SKILL.md` for branch readiness, commit messages, PR summaries, validation, and merge steps.
- Keep PRs focused, describe the objective and implemented behavior, and report the validation actually run. Never claim checks passed without fresh evidence.
- Use Conventional Commits for commit messages and PR titles; follow the examples in `.agents/skills/create-pr/references/conventional-commits.md`.
- When changing CI or PR validation, use `.agents/skills/create-pr/references/ci-workflows.md` and preserve required check behavior while optimizing fetch depth, caching, concurrency, and parallel jobs.

## UI Conventions

- Modal dividers must connect to the side borders with junction characters (`├` / `┤`). When adding a horizontal divider inside a modal body, thread the divider's row index through `ModalFrame`'s `junctionRows` so the side bars render `├`/`┤` at that row instead of `│`. Inline `<Divider>`s without a corresponding junction row look detached and are wrong.

## Plans

Larger features and redesigns are captured in markdown under `plans/` before work starts. Each plan has Why / What / API mapping / Open questions / Status. When taking on something non-trivial, check `plans/` first; when sketching a future-direction idea, write a plan there rather than only mentioning it in chat or commits. See `plans/README.md` for the format and index.

## Future Work

- Add a conversation panel focus/expand flow for reading and navigating longer PR conversations.
- Consider click-drag support in diffs to select a comment range.
- See `plans/` for tracked feature plans (e.g. queued PR reviews).
