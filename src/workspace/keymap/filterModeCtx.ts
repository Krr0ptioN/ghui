import type { FilterModeCtx } from "@/workspace/keymap/index.js"

export interface BuildFilterModeCtxInput {
	readonly cancelFilter: () => void
	readonly commitFilter: () => void
}

export const buildFilterModeCtx = ({ cancelFilter, commitFilter }: BuildFilterModeCtxInput): FilterModeCtx => ({
	cancel: cancelFilter,
	commit: commitFilter,
})
