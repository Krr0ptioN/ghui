import type { WorkspaceTopLevelPage } from "../../workspace/pageRegistry.js"

/** Metadata-only declaration used by registry consumers without loading page features. */
export const pullRequestWorkspacePage: WorkspaceTopLevelPage = {
	id: "pullRequests",
	title: "PULL REQUESTS",
	filterPlaceholder: "filter pull requests",
	order: 1,
	scope: "both",
	countKey: "pullRequests",
	splitKey: "pullRequests",
}
