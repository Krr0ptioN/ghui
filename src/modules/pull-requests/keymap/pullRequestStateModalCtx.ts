import type { PullRequestStateModalCtx } from "@/modules/pull-requests/keymap/pullRequestStateModal.js"

export interface BuildPullRequestStateModalCtxInput {
	readonly closeActiveModal: () => void
	readonly confirmPullRequestStateChange: () => void
	readonly movePullRequestStateSelection: () => void
}

export const buildPullRequestStateModalCtx = ({
	closeActiveModal,
	confirmPullRequestStateChange,
	movePullRequestStateSelection,
}: BuildPullRequestStateModalCtxInput): PullRequestStateModalCtx => ({
	closeModal: closeActiveModal,
	confirmStateChange: confirmPullRequestStateChange,
	moveSelection: movePullRequestStateSelection,
})
