import { useAtom } from "@effect/atom-react"
import { filterDraftAtom, filterModeAtom, filterQueryAtom } from "./atoms.js"

export const useFilterState = () => {
	const [filterQuery, setFilterQuery] = useAtom(filterQueryAtom)
	const [filterDraft, setFilterDraft] = useAtom(filterDraftAtom)
	const [filterMode, setFilterMode] = useAtom(filterModeAtom)

	return {
		filterQuery,
		setFilterQuery,
		filterDraft,
		setFilterDraft,
		filterMode,
		setFilterMode,
		visibleFilterText: filterMode ? filterDraft : filterQuery,
	}
}
