import { useAtomSet } from "@effect/atom-react"
import { selectedIssueIndexAtom } from "../ui/issues/atoms.js"
import { selectedIndexAtom } from "../ui/pullRequests/atoms.js"
import { selectedRepositoryIndexAtom } from "./atoms.js"
import type { WorkspacePageId } from "../workspace/pageRegistry.js"

type SetIndex = (next: number | ((current: number) => number)) => void

export const useWorkspaceListSelectionActions = (surface: WorkspacePageId): { readonly setSelectedIndex: SetIndex } => {
	const setPullRequestIndex = useAtomSet(selectedIndexAtom)
	const setIssueIndex = useAtomSet(selectedIssueIndexAtom)
	const setRepositoryIndex = useAtomSet(selectedRepositoryIndexAtom)

	const setSelectedIndex: SetIndex = (next) => {
		if (surface === "repos") setRepositoryIndex(next)
		else if (surface === "issues") setIssueIndex(next)
		else if (surface === "pullRequests") setPullRequestIndex(next)
	}

	return { setSelectedIndex }
}
