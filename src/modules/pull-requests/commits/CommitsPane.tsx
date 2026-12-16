import { useAtomValue } from "@effect/atom-react"
import * as AsyncResult from "effect/unstable/reactivity/AsyncResult"
import { Cause } from "effect"
import { errorMessage } from "@/common/error/index.js"
import { useWorkspaceLayout } from "@/app/shell/WorkspaceLayoutContext.js"
import { visibleWorkspacePagePathAtom } from "@/app/router/pageRegistry.js"
import { colors } from "@/libs/theme/index.js"
import { selectedPullRequestAtom } from "@/modules/pull-requests/state/atoms.js"
import { pullRequestCommitSelectionFor, pullRequestCommitsFor, pullRequestCommitsKey } from "@/modules/pull-requests/commits/atoms.js"
import { Filler, PlainLine } from "@/ui/primitives.js"
import type { PullRequestCommit } from "@/domain.js"

export const PullRequestCommitRows = ({
	commits,
	repository,
	number,
	height,
	selectedIndex = 0,
}: {
	commits: readonly PullRequestCommit[]
	repository: string
	number: number
	height: number
	selectedIndex?: number
}) => {
	const visibleRowCount = Math.max(0, Math.floor((height - 1) / 2))
	const selection = Math.min(Math.max(0, selectedIndex), Math.max(0, commits.length - 1))
	const firstVisibleIndex = Math.max(0, Math.min(selection - visibleRowCount + 1, commits.length - visibleRowCount))
	const visibleCommits = commits.slice(firstVisibleIndex, firstVisibleIndex + visibleRowCount)
	return (
		<box height={height} flexDirection="column" overflow="hidden">
			<PlainLine text={`${repository}#${number}  ·  ${commits.length} commits`} fg={colors.muted} />
			{visibleCommits.map((commit, index) => {
				const selected = firstVisibleIndex + index === selection
				return (
					<box key={commit.oid} height={2} flexDirection="column" backgroundColor={selected ? colors.selectedBg : colors.background}>
						<text
							height={1}
							wrapMode="none"
							truncate
							fg={selected ? colors.selectedText : colors.text}
							bg={selected ? colors.selectedBg : colors.background}
						>{`• ${commit.messageHeadline}`}</text>
						<text
							height={1}
							wrapMode="none"
							truncate
							fg={selected ? colors.selectedText : colors.muted}
							bg={selected ? colors.selectedBg : colors.background}
						>{`  ${commit.author}  ${commit.oid.slice(0, 7)}${commit.authoredDate ? `  ${commit.authoredDate.toLocaleDateString()}` : ""}`}</text>
					</box>
				)
			})}
			<Filler rows={Math.max(0, height - 1 - visibleCommits.length * 2)} prefix="pr-commits" />
		</box>
	)
}

export const PullRequestCommitsPane = () => {
	const path = useAtomValue(visibleWorkspacePagePathAtom)
	const pullRequest = useAtomValue(selectedPullRequestAtom)
	const height = useWorkspaceLayout((state) => state.layout.wideBodyHeight)
	const key = path.at(-1) === "pullRequestCommits" && pullRequest ? pullRequestCommitsKey(pullRequest.repository, pullRequest.number) : ""
	const commits = useAtomValue(pullRequestCommitsFor(key))
	const selectedIndex = useAtomValue(pullRequestCommitSelectionFor(key))
	if (path.at(-1) !== "pullRequestCommits") return null
	if (!pullRequest) return <PlainLine text="Select a pull request to view its commits." fg={colors.muted} />
	if (commits.waiting && !AsyncResult.isSuccess(commits)) return <PlainLine text="Loading commits…" fg={colors.muted} />
	if (AsyncResult.isFailure(commits)) return <PlainLine text={`Could not load commits: ${errorMessage(Cause.squash(commits.cause))}`} fg={colors.error} />
	if (!AsyncResult.isSuccess(commits) || commits.value.length === 0) return <PlainLine text="No commits found." fg={colors.muted} />
	return <PullRequestCommitRows commits={commits.value} repository={pullRequest.repository} number={pullRequest.number} height={height} selectedIndex={selectedIndex} />
}
