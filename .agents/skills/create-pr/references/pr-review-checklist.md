# PR review checklist

## Development readiness

- Is the change based on the intended, current target branch?
- Does it meet the stated objective without unrelated edits?
- Are behavior changes, boundary cases, and failure paths covered?
- Are docs, migrations, generated files, and changesets handled where required?
- Are local edits and sensitive files kept out of the PR?

## Review briefing

Use this compact structure and adapt it to repository conventions:

```markdown
## Objective
<Problem or outcome this PR addresses.>

## Implemented
- <Feature or behavior delivered.>
- <Relevant architectural or compatibility change.>

## Validation
- <Checks run and result.>
```

Keep the summary focused on outcomes and review-relevant design choices. Do not claim a check passed unless it was run and its result was inspected.

## Before merge

- Confirm the base branch, head branch, title, and body.
- Confirm the diff contains only intended changes and has no conflict markers.
- Confirm required CI checks and reviews are complete.
- Confirm GitHub reports the PR mergeable; allow status to refresh after pushing.
- Confirm the requested merge strategy and check for an existing merge.
- After merge, verify the final PR state and report its URL and merge commit.
