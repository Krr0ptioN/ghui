import type { PullRequestMergeInfo } from "@/domain.js"
import type { PullRequestMergeKind, PullRequestMergeMethod } from "@/modules/pull-requests/domain.js"
import type { RepositoryMergeMethods } from "@/modules/repositories/index.js"

export interface MergeModalState {
	readonly repository: string | null
	readonly number: number | null
	readonly selectedIndex: number
	readonly loading: boolean
	readonly running: boolean
	readonly info: PullRequestMergeInfo | null
	readonly error: string | null
	readonly selectedMethod: PullRequestMergeMethod
	readonly allowedMethods: RepositoryMergeMethods | null
	readonly pendingConfirm: { readonly kind: PullRequestMergeKind; readonly method: PullRequestMergeMethod } | null
}

export const initialMergeModalState: MergeModalState = {
	repository: null,
	number: null,
	selectedIndex: 0,
	loading: false,
	running: false,
	info: null,
	error: null,
	selectedMethod: "squash",
	allowedMethods: null,
	pendingConfirm: null,
}
