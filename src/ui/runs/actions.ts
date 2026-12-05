import { Effect } from "effect"
import * as Atom from "effect/unstable/reactivity/Atom"
import { commentsViewActiveAtom } from "../comments/atoms.js"
import { detailFullViewAtom } from "../detail/atoms.js"
import { diffFullViewAtom } from "../diff/atoms.js"
import { runDetailSelectionAtom, runsFullViewAtom, runsListSelectionAtom, selectedRunIdAtom } from "./atoms.js"
import { activeWorkspacePageAtom } from "../../workspace/atoms.js"

export const openRunsViewEffect = Effect.gen(function* () {
	const activePath = yield* Atom.get(activeWorkspacePageAtom)
	if (activePath[0] === "pullRequests") yield* Atom.set(activeWorkspacePageAtom, ["pullRequests", "pullRequestChecks"])
	yield* Atom.set(selectedRunIdAtom, null)
	yield* Atom.set(runsListSelectionAtom, 0)
	yield* Atom.set(runDetailSelectionAtom, 0)
	yield* Atom.set(diffFullViewAtom, false)
	yield* Atom.set(detailFullViewAtom, false)
	yield* Atom.set(commentsViewActiveAtom, false)
	yield* Atom.set(runsFullViewAtom, true)
})

export const closeRunsViewEffect = Effect.gen(function* () {
	const activePath = yield* Atom.get(activeWorkspacePageAtom)
	if (activePath.at(-1) === "pullRequestChecks") yield* Atom.set(activeWorkspacePageAtom, ["pullRequests"])
	yield* Atom.set(runsFullViewAtom, false)
	yield* Atom.set(selectedRunIdAtom, null)
})
