import { Effect } from "effect"
import * as Atom from "effect/unstable/reactivity/Atom"
import { commentsViewActiveAtom } from "../comments/atoms.js"
import { detailFullViewAtom } from "../detail/atoms.js"
import { diffFullViewAtom } from "../diff/atoms.js"
import { runDetailSelectionAtom, runsFullViewAtom, runsListSelectionAtom, selectedRunIdAtom } from "./atoms.js"

export const openRunsViewEffect = Effect.gen(function* () {
	yield* Atom.set(selectedRunIdAtom, null)
	yield* Atom.set(runsListSelectionAtom, 0)
	yield* Atom.set(runDetailSelectionAtom, 0)
	yield* Atom.set(diffFullViewAtom, false)
	yield* Atom.set(detailFullViewAtom, false)
	yield* Atom.set(commentsViewActiveAtom, false)
	yield* Atom.set(runsFullViewAtom, true)
})

export const closeRunsViewEffect = Effect.gen(function* () {
	yield* Atom.set(runsFullViewAtom, false)
	yield* Atom.set(selectedRunIdAtom, null)
})
