import type { WorkspaceTopLevelPage } from "@/app/router/pageRegistry.js"
import * as Atom from "effect/unstable/reactivity/Atom"
import { reviewSessionsAtom } from "@/modules/pull-requests/reviews/atoms.js"

export const reviewsWorkspacePageCountAtom = Atom.make((get) => get(reviewSessionsAtom).length)

/** Metadata-only declaration used by registry consumers without loading review features. */
export const reviewsWorkspacePage: WorkspaceTopLevelPage = {
	id: "reviews",
	title: "REVIEWS",
	filterPlaceholder: "filter reviews",
	order: 3,
	scope: "both",
	countKey: "reviews",
	countAtom: reviewsWorkspacePageCountAtom,
}
