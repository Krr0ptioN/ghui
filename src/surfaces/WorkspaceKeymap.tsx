import { useAppKeymap, type UseAppKeymapInput } from "../hooks/useAppKeymap.js"

export type WorkspacePageKeymapProps = Omit<
	UseAppKeymapInput,
	| "activeListLength"
	| "pageCapabilities"
	| "pageKeymap"
	| "pageDetailKeymap"
	| "openActiveListSelection"
	| "stepSelected"
	| "stepSelectedUp"
	| "stepSelectedDown"
	| "stepSelectedUpWrap"
	| "stepSelectedDownWithLoadMore"
	| "moveSelectedToPreviousGroup"
	| "moveSelectedToNextGroup"
>

export const WorkspaceKeymap = (props: UseAppKeymapInput) => {
	useAppKeymap(props)
	return null
}
