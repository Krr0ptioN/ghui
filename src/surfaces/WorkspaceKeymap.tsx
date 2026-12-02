import { useAppKeymap, type UseAppKeymapInput } from "../hooks/useAppKeymap.js"

export const WorkspaceKeymap = (props: UseAppKeymapInput) => {
	useAppKeymap(props)
	return null
}
