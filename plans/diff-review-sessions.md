# Diff review sessions

## Why

Reviewers need to track completed files, collapse their patches, advance through remaining files, and resume a review later.

## What we'd ship

Confirmed requirements:

- Reviewed status persists locally and synchronizes with GitHub.
- Reviewed and remaining work have a purple visual treatment with explicit status labels or symbols.
- Marking a file reviewed supports automatic navigation to the next file needing review.
- Collapsed file rendering is a central terminal design concern.
- A review session can be resumed.
- A Reviews tab provides an inbox of review sessions, with resume and cancel actions.
- Opening a diff does not create a session. Marking the first file reviewed starts and persists a session for that pull request; the explicit Start review action remains available when a reviewer wants to track before marking files.
- Cancelling a review removes its session from the Reviews inbox and preserves reviewed-file marks locally and on GitHub.
- The Reviews inbox spans all repositories and offers a repository filter.
- When every current diff file is reviewed, ask whether to submit the review. Yes opens the existing submit-review modal. No expands reviewed files and retains their marks. The session remains active until explicitly ended.
- When a file's patch changes, its viewed mark is cleared, following GitHub's behavior.
- Offline viewed-mark changes queue for retry; GitHub's state wins sync conflicts.
- Resuming restores the last file and its scroll position.
- Marking a file reviewed always advances to the next unreviewed file.
- Reviewed files collapse to purple headers showing their path and reviewed mark; unreviewed files remain expanded.

## API / architecture mapping

GitHub exposes file viewing state through `PullRequestChangedFile.viewerViewedState` and mutations for marking and unmarking files as viewed. Source: https://docs.github.com/en/graphql/reference/pulls

Persistent data lives in `CacheService`: one record per repository/PR stores revision-scoped file marks, queued GitHub mutations, and an optional resumable session. `GitHubService` owns remote reads and mutations. `src/reviews/atoms.ts` coordinates local optimistic updates, offline retry, and session lifecycle with Effect atoms. The existing PR diff Zustand provider remains responsible for diff presentation, while its atom state tracks locally expanded reviewed paths. The Reviews workspace surface consumes the session inbox and delegates resume/cancel to the same review atoms.

## Implementation plan

1. Add durable review records and queued GitHub viewed-state synchronization at the CacheService/GitHubService boundaries. Keep remote reconciliation authoritative when loading a review snapshot; replay only explicit locally queued mutations.
2. Add revision-scoped reviewed status, purple reviewed headers, collapse/reopen controls, and next-unreviewed navigation inside the diff feature boundary.
3. Add the Reviews workspace surface with explicit start/end/cancel actions, all-repository inbox filtering, and persistence of the last file and scroll position.
4. Add a changeset, verify each layer with focused tests, then run all commit-readiness checks before opening a review PR.

## Regression coverage

- Review-state helpers cover file-patch invalidation and selecting the next unreviewed file, including the all-reviewed boundary.
- CacheService tests prove review-session and queued-viewed-state data survives reopening the SQLite cache.
- GitHubService tests assert viewed-state GraphQL operations and their input arguments.
- UI/state tests cover provider isolation, collapsed reviewed-file display state, explicit session start, cancel preserving marks, and resume restoring navigation and scroll.

## Open questions

- GitHub exposes viewed state by path. A path rename therefore appears as a new unviewed file; a follow-up may migrate a mark only if GitHub exposes a stable changed-file identity.

## Published GitHub issues

- [Map: Resumable pull request diff review sessions](https://github.com/Krr0ptioN/ghui/issues/5) — Feature
- [Track reviewed files locally and on GitHub](https://github.com/Krr0ptioN/ghui/issues/6) — Feature
- [Collapse reviewed files and advance through remaining diffs](https://github.com/Krr0ptioN/ghui/issues/7) — Feature; blocked by #6
- [Start and manage sessions from a Reviews inbox](https://github.com/Krr0ptioN/ghui/issues/8) — Feature; blocked by #6 and #7

## Status

The original review-session feature shipped in [PR #9](https://github.com/Krr0ptioN/ghui/pull/9) on `feat/mark-reviewed`; issue #43 updates its session-start and completion-prompt lifecycle. The diff review UI was subsequently decomposed into provider-scoped compound components and reusable variants; see [review-ui-components.md](./review-ui-components.md). The issue #43 implementation is in progress.
