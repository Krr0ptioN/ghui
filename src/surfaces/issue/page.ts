import type { WorkspacePage } from "../../workspace/pageRegistry.js"

/** Metadata-only declaration used by registry consumers without loading issue features. */
export const issueWorkspacePage: WorkspacePage = {
	id: "issues",
	title: "ISSUES",
	order: 2,
	scope: "both",
	countKey: "issues",
}
