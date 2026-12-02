import { RegistryContext, useAtomSet } from "@effect/atom-react"
import { useContext } from "react"
import { commentsRowCountAtom, commentsViewActiveAtom, commentsViewSelectionAtom } from "./atoms.js"

export const useCommentsViewSelectionActions = () => {
	const registry = useContext(RegistryContext)
	const setSelection = useAtomSet(commentsViewSelectionAtom)
	const setCommentsViewActive = useAtomSet(commentsViewActiveAtom)

	const moveCommentsSelection = (delta: number) =>
		setSelection((current) => {
			const max = registry.get(commentsRowCountAtom) - 1
			return Math.max(0, Math.min(max, current + delta))
		})

	const setCommentsSelection = (index: number) => {
		const max = registry.get(commentsRowCountAtom) - 1
		setSelection(Math.max(0, Math.min(max, index)))
	}

	return { moveCommentsSelection, setCommentsSelection, closeCommentsView: () => setCommentsViewActive(false) }
}
