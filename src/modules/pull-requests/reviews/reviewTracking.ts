import type { DiffFilePatch } from "@/modules/pull-requests/diff/diff.js"

export interface ReviewedFileState {
	readonly path: string
	readonly patchHash: string
	readonly viewed: boolean
	readonly updatedAt: number
}

export interface ViewedFileIntent {
	readonly path: string
	readonly patchHash: string
	readonly viewed: boolean
	readonly updatedAt: number
}

export interface ReviewSession {
	readonly id: string
	readonly repository: string
	readonly number: number
	readonly title: string
	readonly url: string
	readonly headRefOid: string
	readonly startedAt: number
	readonly lastOpenedAt: number
	readonly lastFilePath: string | null
	readonly scrollTop: number
}

export const patchFingerprint = (patch: string): string => {
	let hash = 2166136261
	for (let index = 0; index < patch.length; index++) {
		hash ^= patch.charCodeAt(index)
		hash = Math.imul(hash, 16777619)
	}
	return (hash >>> 0).toString(16).padStart(8, "0")
}

export const reconcileViewedFiles = (input: {
	readonly files: readonly DiffFilePatch[]
	readonly local: readonly ReviewedFileState[]
	readonly remoteViewedPaths: ReadonlySet<string> | null
	readonly pending: readonly ViewedFileIntent[]
	readonly now?: number
}): readonly ReviewedFileState[] => {
	const now = input.now ?? Date.now()
	const localByPath = new Map(input.local.map((file) => [file.path, file]))
	const pendingByPath = new Map(input.pending.map((intent) => [intent.path, intent]))
	return input.files.map((file) => {
		const patchHash = patchFingerprint(file.patch)
		const local = localByPath.get(file.name)
		const pending = pendingByPath.get(file.name)
		const samePatch = local?.patchHash === patchHash
		const matchingPending = pending?.patchHash === patchHash ? pending : undefined
		const viewed = matchingPending?.viewed ?? (input.remoteViewedPaths ? input.remoteViewedPaths.has(file.name) : samePatch && local ? local.viewed : false)
		return { path: file.name, patchHash, viewed, updatedAt: matchingPending?.updatedAt ?? (samePatch && local ? local.updatedAt : now) }
	})
}

export const nextUnreviewedFileIndex = (viewed: readonly boolean[], currentIndex: number): number | null => {
	for (let index = Math.max(0, currentIndex + 1); index < viewed.length; index++) {
		if (!viewed[index]) return index
	}
	return null
}

export const toggleViewedFile = (files: readonly ReviewedFileState[], path: string, now = Date.now()): readonly ReviewedFileState[] =>
	files.map((file) => (file.path === path ? { ...file, viewed: !file.viewed, updatedAt: now } : file))

export const reviewSessionId = (repository: string, number: number) => `${repository}#${number}`
