import { useAtomSet, useAtomValue } from "@effect/atom-react"
import { family, make, keepAlive } from "effect/unstable/reactivity/Atom"
import type { DiffFilePatch } from "@/modules/pull-requests/diff/diff.js"
import { reviewedFilesForPullRequestAtom } from "@/modules/pull-requests/reviews/atoms.js"

// An absent override follows the existing automatic fold on review. Explicit
// choices in either direction survive subsequent review data refreshes.
export const diffFileCollapseOverridesAtom = family((_key: string) => make<ReadonlyMap<string, boolean>>(new Map()).pipe(keepAlive))

export const collapsedFilePathsAtom = family((key: string) =>
	make((get) => {
		const overrides = get(diffFileCollapseOverridesAtom(key))
		const reviewed = get(reviewedFilesForPullRequestAtom(key))
		const collapsed = new Set(reviewed.filter((file) => file.viewed && !overrides.has(file.path)).map((file) => file.path))
		for (const [path, folded] of overrides) {
			if (folded) collapsed.add(path)
		}
		return collapsed
	}),
)

export const useDiffFileCollapse = (key: string) => {
	const collapsedPaths = useAtomValue(collapsedFilePathsAtom(key))
	const setOverrides = useAtomSet(diffFileCollapseOverridesAtom(key))
	return {
		collapsedPaths,
		toggle: (path: string) => setOverrides((current) => new Map(current).set(path, !(current.get(path) ?? collapsedPaths.has(path)))),
		setAll: (files: readonly DiffFilePatch[], collapsed: boolean) =>
			setOverrides((current) => {
				if (files.every((file) => current.get(file.name) === collapsed)) return current
				return new Map(files.map((file) => [file.name, collapsed]))
			}),
		reset: (path: string) =>
			setOverrides((current) => {
				if (!current.has(path)) return current
				const next = new Map(current)
				next.delete(path)
				return next
			}),
	}
}
