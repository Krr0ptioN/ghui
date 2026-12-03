import type { WorkspacePage } from "../../workspace/pageRegistry.js"

/** Metadata-only declaration used by registry consumers without loading page features. */
export const repoWorkspacePage: WorkspacePage = {
	id: "repos",
	title: "REPOS",
	order: 0,
	scope: "user",
	countKey: "repos",
}
