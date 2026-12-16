import type { PullRequestMergeInfo } from "@/domain.js"
import type { PullRequestMergeMethod } from "@/modules/pull-requests/domain.js"
import { allowedMergeMethodList } from "@/modules/pull-requests/domain.js"
import type { RepositoryMergeMethods } from "@/modules/repositories/index.js"
import { colors } from "@/libs/theme/index.js"
import { TokenLine, type Token } from "@/ui/primitives.js"
import { shortRepoName } from "@/modules/pull-requests/ui/pullRequests.js"

export const mergeUnavailableReason = (info: PullRequestMergeInfo | null): string => {
	if (!info) return "Loading merge status from GitHub."
	if (info.state !== "open") return "This pull request is not open."
	if (info.mergeStatus === "conflicting") return "This branch has merge conflicts."
	if (info.checkStatus === "failing") return "Required checks are failing."
	if (info.checkStatus === "pending") return "Required checks are still running."
	if (info.reviewStatus === "changes") return "Reviewer has requested changes."
	if (info.reviewStatus === "review") return "Awaiting required review."
	if (info.isDraft) return "Draft pull requests cannot be merged."
	return "No merge actions are currently available."
}

export const MethodStripLine = ({ allowed, selected }: { allowed: RepositoryMergeMethods; selected: PullRequestMergeMethod }) => (
	<TokenLine
		tokens={allowedMergeMethodList(allowed).map((method) =>
			method === selected ? { text: ` ${method} `, fg: colors.selectedText, bg: colors.selectedBg, bold: true } : { text: ` ${method} `, fg: colors.muted },
		)}
		separator=""
	/>
)

const CHECK_STATUS_FG = {
	failing: colors.status.failing,
	pending: colors.status.pending,
	passing: colors.status.passing,
	none: colors.muted,
} as const satisfies Record<PullRequestMergeInfo["checkStatus"], string>

export const buildStatusBadges = (info: PullRequestMergeInfo | null, repo: string | null): readonly Token[] => {
	if (!info) return repo ? [{ text: shortRepoName(repo), fg: colors.muted }] : []
	const tokens: Token[] = [{ text: shortRepoName(info.repository), fg: colors.muted }]
	if (info.mergeStatus === "conflicting") tokens.push({ text: "conflicting", fg: colors.error })
	if (info.isDraft) tokens.push({ text: "draft", fg: colors.status.draft })
	if (info.reviewStatus === "changes") tokens.push({ text: "changes requested", fg: colors.status.changes })
	if (info.reviewStatus === "review") tokens.push({ text: "review pending", fg: colors.status.review })
	if (info.reviewStatus === "approved" && !info.isDraft) tokens.push({ text: "approved", fg: colors.status.approved })
	if (info.checkStatus !== "none") tokens.push({ text: `checks ${info.checkSummary ?? info.checkStatus}`, fg: CHECK_STATUS_FG[info.checkStatus] })
	return tokens
}
