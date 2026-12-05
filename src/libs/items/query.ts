// Item domain — the shape PRs and Issues share at the GitHub search seam.
//
// GitHub's GraphQL `search(type: ISSUE, …)` returns both pull requests and
// issues; they are distinguished only by the `is:pr` / `is:issue` qualifier.
// The qualifiers `author:@me`, `assignee:@me`, `mentions:@me`, `repo:…`,
// `archived:false`, etc. apply to both. "Item" is the supertype.
//
// This module owns:
//   • The kind/mode/input value types that describe what to fetch.
//   • The client-side `PullRequestQuery` / `IssueQuery` values used by the UI
//     and their conversion to a service ListInput.
//   • The cache key derived from a query (stable across cursors, includes
//     everything that affects what GitHub returns).

export type ItemKind = "pullRequest" | "issue"

export const itemListModes = ["all", "authored", "assigned", "mentioned", "review"] as const
export type ItemListMode = (typeof itemListModes)[number]

// Issues cannot be "review-requested" — that's a PR-only concept.
export type IssueListMode = Exclude<ItemListMode, "review">

export type ListModeFor<K extends ItemKind> = K extends "pullRequest" ? ItemListMode : IssueListMode

export interface ItemListInput<K extends ItemKind = ItemKind> {
	readonly kind: K
	readonly mode: ListModeFor<K>
	readonly repository: string | null
	readonly cursor: string | null
	readonly pageSize: number
}

// One page of items returned by the service seam, regardless of kind.
export interface ItemPage<T> {
	readonly items: readonly T[]
	readonly endCursor: string | null
	readonly hasNextPage: boolean
}

// Client-side query value. `textFilter` is local fuzzy-match and never reaches
// the service seam.
export interface PullRequestQuery {
	readonly mode: ItemListMode
	readonly repository: string | null
	readonly textFilter: string
}

export interface IssueQuery {
	readonly mode: IssueListMode
	readonly repository: string | null
	readonly textFilter: string
}

export type ItemQuery = PullRequestQuery | IssueQuery

// Stable identifier for a query's *server-visible* shape. Two queries that
// differ only in `textFilter` share a cache key on purpose — typing in the
// filter input must not evict loaded pages.
export const itemQueryCacheKey = (kind: ItemKind, query: ItemQuery): string => {
	const repo = query.repository ?? "_"
	return `${kind}:${query.mode}:${repo}`
}

export const itemQueryCacheKeyHasRepository = (key: string): boolean => key.split(":").at(-1) !== "_"

export const pullRequestQueryToListInput = (query: PullRequestQuery, cursor: string | null, pageSize: number): ItemListInput<"pullRequest"> => ({
	kind: "pullRequest",
	mode: query.mode,
	repository: query.repository,
	cursor,
	pageSize,
})

export const issueQueryToListInput = (query: IssueQuery, cursor: string | null, pageSize: number): ItemListInput<"issue"> => ({
	kind: "issue",
	mode: query.mode,
	repository: query.repository,
	cursor,
	pageSize,
})
