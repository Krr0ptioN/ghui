import { useAtomRegistry } from "@/hooks/useAtomRegistry.js"
import { commentsRowCountAtom } from "@/modules/items/comments/atoms.js"
import { useItemStateStore } from "@/modules/items/ItemState.js"

export const useCommentsViewSelectionActions = () => {
	const registry = useAtomRegistry()
	if (!registry) throw new Error("Comments selection requires the Effect atom registry")
	const setSelection = useItemStateStore((state) => state.setCommentsViewSelection)
	const setCommentsViewActive = useItemStateStore((state) => state.setCommentsViewActive)

	const moveCommentsSelection = (delta: number) => {
		const max = registry.get(commentsRowCountAtom) - 1
		setSelection((current) => Math.max(0, Math.min(max, current + delta)))
	}

	const setCommentsSelection = (index: number) => {
		const max = registry.get(commentsRowCountAtom) - 1
		setSelection(Math.max(0, Math.min(max, index)))
	}

	return { moveCommentsSelection, setCommentsSelection, closeCommentsView: () => setCommentsViewActive(false) }
}
