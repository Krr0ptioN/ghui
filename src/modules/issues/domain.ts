import type { PullRequestLabel } from "@/modules/items/domain.js"

export type IssueState = "open" | "closed"

export interface IssueItem {
	readonly repository: string
	readonly number: number
	readonly state: IssueState
	readonly title: string
	readonly body: string
	readonly author: string
	readonly labels: readonly PullRequestLabel[]
	readonly commentCount: number
	readonly createdAt: Date
	readonly updatedAt: Date
	readonly url: string
}
