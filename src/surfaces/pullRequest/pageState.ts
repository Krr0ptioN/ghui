import * as Atom from "effect/unstable/reactivity/Atom"
import { visibleWorkspacePagePathAtom } from "../../workspace/pageRegistry.js"

export const pullRequestPageIdAtom = Atom.make((get) => {
	const path = get(visibleWorkspacePagePathAtom)
	return path[0] === "pullRequests" ? path.at(-1) : null
})

export const pullRequestSummaryActiveAtom = Atom.make((get) => get(pullRequestPageIdAtom) === "pullRequestSummary")
export const pullRequestChangesActiveAtom = Atom.make((get) => get(pullRequestPageIdAtom) === "pullRequestChanges")
export const pullRequestChecksActiveAtom = Atom.make((get) => get(pullRequestPageIdAtom) === "pullRequestChecks")
