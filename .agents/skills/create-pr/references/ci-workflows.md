# CI and PR workflow patterns

Adapted from the [Outcometrik CI workflow](https://github.com/Krr0ptioN/outcometrik/blob/main/.github/workflows/ci.yml), [PR validation workflow](https://github.com/Krr0ptioN/outcometrik/blob/main/.github/workflows/pr.yml), and their local setup, test-reporting, and summary actions. Use the patterns that fit this repository rather than copying its Nx, pnpm, database, or browser-test setup.

## Keep checks fast and predictable

- Separate independent formatting/lint, typecheck, and test jobs so they can run in parallel. Gate expensive integration or package smoke checks on the fast checks when an early failure would make them wasteful.
- Use a shallow checkout (`fetch-depth: 1`) for ordinary CI jobs. Fetch full history only for jobs that calculate history-based versions, inspect tags, or need merge-base comparisons.
- Cache the package manager's download store using a key that includes the OS, tool version, and lockfile. Restore a compatible prefix when the lockfile changes, then install from the lockfile in frozen mode. Avoid caching `node_modules` unless the environment and cache invalidation make it safe.
- Cancel older runs for the same branch or pull request when new commits arrive. Avoid broad path filters until branch-protection requirements are checked; skipped workflows can leave required checks pending.
- Keep the existing required check name stable when splitting jobs. Use a final gate job to fail if any prerequisite failed, was cancelled, or was skipped.
- Emit machine-readable test results, publish check annotations, and upload short-lived report artifacts. Add a concise job summary with commit, trigger, and check outcomes.
- Pin tool versions used by CI and release builds from one repository setting. Configure a runtime only in jobs whose commands require it; this project uses Bun for tests and Node/npm only in the npm package smoke test.

## Validate pull request metadata safely

- Run PR metadata checks on `pull_request` events and request only the permissions required to read the PR and linked issues. Do not use `pull_request_target` to run or check out untrusted PR code with a write token.
- Validate conventional PR titles and branch names, require a useful body, and require issue links only for the PR types the repository has chosen to associate with issues.
- Pass PR titles and other user-controlled metadata through environment variables before using them in shell scripts. Avoid interpolating untrusted event values directly into shell source.
- Pin third-party actions to an immutable commit SHA where practical. Keep official action versions consistent with the repository's existing workflows.
- Keep CI and release workflows separate: CI validates changes; release workflows build and publish artifacts and need a separately reviewed permission set.

## Repository implementation

This repository implements these patterns in `.github/workflows/ci.yml`, `.github/workflows/pr-validation.yml`, and the local actions under `.github/actions/`. Its Bun cache uses `~/.bun/install/cache`, and `.bun-version` is the shared runtime version. `package:smoke` uses Node/npm to exercise installation from both package managers, so Node is set up only for that job.
