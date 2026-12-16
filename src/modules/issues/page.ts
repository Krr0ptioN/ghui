import type { WorkspaceTopLevelPage } from "@/app/router/pageRegistry.js"

/** Metadata-only declaration used by registry consumers without loading issue features. */
export const issueWorkspacePage: WorkspaceTopLevelPage = {
	id: "issues",
	title: "ISSUES",
	filterPlaceholder: "filter issues",
	order: 2,
	scope: "both",
	countKey: "issues",
	splitKey: "issues",
}
