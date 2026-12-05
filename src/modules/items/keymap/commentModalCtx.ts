import type { CommentModalCtx } from "@/modules/items/keymap/commentModal.js"

export interface BuildCommentModalCtxInput {
	readonly closeActiveModal: () => void
}

export const buildCommentModalCtx = ({ closeActiveModal }: BuildCommentModalCtxInput): CommentModalCtx => ({
	closeModal: closeActiveModal,
})
