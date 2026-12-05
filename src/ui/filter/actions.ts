import { Effect } from "effect"
import * as Atom from "effect/unstable/reactivity/Atom"
import { filterDraftAtom, filterModeAtom, filterQueryAtom } from "@/ui/filter/atoms.js"

export const resetFilterForWorkspaceSwitchEffect = Effect.gen(function* () {
	yield* Atom.set(filterModeAtom, false)
	const query = yield* Atom.get(filterQueryAtom)
	yield* Atom.set(filterDraftAtom, query)
})

export const openFilterEditingEffect = Effect.gen(function* () {
	const query = yield* Atom.get(filterQueryAtom)
	yield* Atom.set(filterDraftAtom, query)
	yield* Atom.set(filterModeAtom, true)
})

export const clearFilterEffect = Effect.gen(function* () {
	yield* Atom.set(filterQueryAtom, "")
	yield* Atom.set(filterDraftAtom, "")
	yield* Atom.set(filterModeAtom, false)
})
