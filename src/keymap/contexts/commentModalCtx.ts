import type { CommentModalCtx } from "@/keymap/commentModal.js"

export interface BuildCommentModalCtxInput {
	readonly closeActiveModal: () => void
}

export const buildCommentModalCtx = ({ closeActiveModal }: BuildCommentModalCtxInput): CommentModalCtx => ({
	closeModal: closeActiveModal,
})
