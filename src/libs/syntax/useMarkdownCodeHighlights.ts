import { useEffect, useMemo, useState } from "react"
import { extractMarkdownCodeFences, getCachedCodeHighlights, requestCodeHighlights, type MarkdownCodeFence, type MarkdownHighlightClient } from "@/libs/syntax/markdownHighlight.js"

const collectUniqueFences = (sources: readonly string[]): readonly MarkdownCodeFence[] => {
	const unique: MarkdownCodeFence[] = []
	const seen = new Set<string>()
	for (const source of sources) {
		if (!source.includes("```") && !source.includes("~~~")) continue
		for (const fence of extractMarkdownCodeFences(source)) {
			const key = `${fence.filetype}\0${fence.code}`
			if (seen.has(key)) continue
			seen.add(key)
			unique.push(fence)
		}
	}
	return unique
}

export const useMarkdownCodeHighlights = (sources: readonly string[], client?: MarkdownHighlightClient): number => {
	const [revision, setRevision] = useState(0)
	const sourcesKey = sources.join("\u001f")
	const fences = useMemo(() => collectUniqueFences(sources), [sourcesKey])

	useEffect(() => {
		const pending = fences.filter((fence) => getCachedCodeHighlights(fence.code, fence.filetype) === undefined)
		if (pending.length === 0) return

		let cancelled = false
		for (const fence of pending) {
			void requestCodeHighlights(fence.code, fence.filetype, client).then((highlights) => {
				if (cancelled || highlights.length === 0) return
				setRevision((current) => current + 1)
			})
		}

		return () => {
			cancelled = true
		}
	}, [fences, client])

	return revision
}
