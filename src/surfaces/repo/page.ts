import type { WorkspaceTopLevelPage } from "../../workspace/pageRegistry.js"

/** Metadata-only declaration used by registry consumers without loading page features. */
export const repoWorkspacePage: WorkspaceTopLevelPage = {
	id: "repos",
	title: "REPOS",
	filterPlaceholder: "filter repositories",
	order: 0,
	scope: "user",
	countKey: "repos",
	splitKey: "repos",
}
