import { Effect } from "effect"
import * as Atom from "effect/unstable/reactivity/Atom"
import type { PullRequestCommit } from "../../domain.js"
import { GitHubService } from "../../services/GitHubService.js"
import { githubRuntime } from "../../services/runtime.js"

export const pullRequestCommitsFor = Atom.family((key: string) => {
	if (key === "") return githubRuntime.atom(Effect.succeed([] as readonly PullRequestCommit[])).pipe(Atom.setIdleTTL(0))
	const [repository = "", number = "0"] = key.split("\u0000")
	return githubRuntime.atom(GitHubService.use((github) => github.listPullRequestCommits(repository, Number(number)))).pipe(Atom.setIdleTTL(0))
})

export const pullRequestCommitSelectionFor = Atom.family((_key: string) => Atom.make(0))

export const pullRequestCommitsKey = (repository: string, number: number) => `${repository}\u0000${number}`
