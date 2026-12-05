import { useAtom, useAtomValue } from "@effect/atom-react"
import { filterDraftAtom, filterModeAtom, filterQueryAtom } from "@/ui/filter/atoms.js"

export const useVisibleFilterText = () => {
	const filterQuery = useAtomValue(filterQueryAtom)
	const filterDraft = useAtomValue(filterDraftAtom)
	const filterMode = useAtomValue(filterModeAtom)
	return filterMode ? filterDraft : filterQuery
}

export const useFilterPresentation = () => {
	const filterQuery = useAtomValue(filterQueryAtom)
	const filterDraft = useAtomValue(filterDraftAtom)
	const filterMode = useAtomValue(filterModeAtom)

	return {
		filterMode,
		visibleFilterText: filterMode ? filterDraft : filterQuery,
		showFilterClear: filterMode || filterQuery.length > 0,
	}
}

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
