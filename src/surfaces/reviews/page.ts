import type { WorkspaceTopLevelPage } from "../../workspace/pageRegistry.js"

/** Metadata-only declaration used by registry consumers without loading review features. */
export const reviewsWorkspacePage: WorkspaceTopLevelPage = {
	id: "reviews",
	title: "REVIEWS",
	order: 3,
	scope: "both",
	countKey: "reviews",
}
