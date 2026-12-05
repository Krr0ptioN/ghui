import { RegistryContext } from "@effect/atom-react"
import { useContext } from "react"
import { commentsRowCountAtom } from "@/ui/comments/atoms.js"
import { useItemStateStore } from "@/surfaces/item/ItemState.js"

export const useCommentsViewSelectionActions = () => {
	const registry = useContext(RegistryContext)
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
