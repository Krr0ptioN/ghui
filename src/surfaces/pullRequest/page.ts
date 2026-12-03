import type { WorkspacePage } from "../../workspace/pageRegistry.js"

/** Metadata-only declaration used by registry consumers without loading page features. */
export const pullRequestWorkspacePage: WorkspacePage = {
	id: "pullRequests",
	title: "PULL REQUESTS",
	order: 1,
	scope: "both",
	countKey: "pullRequests",
}
