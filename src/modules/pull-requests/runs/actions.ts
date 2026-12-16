import { Effect } from "effect"
import * as Atom from "effect/unstable/reactivity/Atom"
import { runDetailSelectionAtom, runsListSelectionAtom, selectedRunIdAtom } from "@/modules/pull-requests/runs/atoms.js"
import { activeWorkspacePageAtom } from "@/app/router/atoms.js"
import { invokeHandoff } from "@/libs/command-runner/commands/handoffs.js"

export const openRunsViewEffect = Effect.gen(function* () {
	const activePath = yield* Atom.get(activeWorkspacePageAtom)
	if (activePath[0] === "pullRequests") yield* Atom.set(activeWorkspacePageAtom, ["pullRequests", "pullRequestChecks"])
	yield* Effect.sync(() => invokeHandoff("resetItemPageModes"))
	yield* Atom.set(selectedRunIdAtom, null)
	yield* Atom.set(runsListSelectionAtom, 0)
	yield* Atom.set(runDetailSelectionAtom, 0)
})

export const closeRunsViewEffect = Effect.gen(function* () {
	const activePath = yield* Atom.get(activeWorkspacePageAtom)
	if (activePath.at(-1) === "pullRequestChecks") yield* Atom.set(activeWorkspacePageAtom, ["pullRequests"])
	yield* Atom.set(selectedRunIdAtom, null)
})
