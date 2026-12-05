export interface RepositoryMergeMethods {
	readonly squash: boolean
	readonly merge: boolean
	readonly rebase: boolean
}

export interface RepositoryDetails {
	readonly repository: string
	readonly description: string | null
	readonly url: string
	readonly stargazerCount: number
	readonly forkCount: number
	readonly openIssueCount: number
	readonly openPullRequestCount: number
	readonly defaultBranch: string | null
	readonly pushedAt: Date | null
	readonly isArchived: boolean
	readonly isPrivate: boolean
}
