/** Labels are shared by the Pull Requests and Issues bounded contexts. */
export interface PullRequestLabel {
	readonly name: string
	readonly color: string | null
}
