import type { WorkspaceDerivations, WorkspaceDerivationsInput } from "@/workspace/derivations.js"
import { showsSplit, type ViewInput } from "@/workspace/surfaceSplit.js"

type RepoInput = Pick<
	WorkspaceDerivationsInput,
	"wideBodyHeight" | "repositoryItems" | "selectedRepositoryIndex" | "visibleFilterText" | "filterMode" | "setSelectedRepositoryIndex"
> &
	ViewInput
type RepoOutput = Pick<
	WorkspaceDerivations,
	"narrowRepoListHeight" | "narrowRepoDetailHeight" | "repoListProps" | "showRepoSplit" | "repoListNeedsScroll" | "narrowRepoListNeedsScroll"
>

export const computeRepoDerivations = (input: RepoInput): RepoOutput => {
	const narrowRepoListHeight = Math.max(1, Math.ceil((input.wideBodyHeight - 1) / 2))
	return {
		narrowRepoListHeight,
		narrowRepoDetailHeight: Math.max(1, input.wideBodyHeight - narrowRepoListHeight - 1),
		repoListProps: {
			repositories: input.repositoryItems,
			selectedIndex: input.selectedRepositoryIndex,
			filterText: input.visibleFilterText,
			showFilterBar: false,
			isFilterEditing: input.filterMode,
			onSelectRepository: input.setSelectedRepositoryIndex,
		},
		showRepoSplit: showsSplit(input, "repos"),
		repoListNeedsScroll: input.repositoryItems.length > input.wideBodyHeight,
		narrowRepoListNeedsScroll: input.repositoryItems.length > narrowRepoListHeight,
	}
}
