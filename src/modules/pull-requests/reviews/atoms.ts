import * as Atom from "effect/unstable/reactivity/Atom"
import { Effect } from "effect"
import { CacheService, type PullRequestReviewData } from "@/services/CacheService.js"
import { GitHubService } from "@/libs/github/index.js"
import { githubRuntime } from "@/services/runtime.js"
import {
	patchFingerprint,
	reconcileViewedFiles,
	reviewSessionId,
	type ReviewSession,
	type ReviewedFileState,
	type ViewedFileIntent,
} from "@/modules/pull-requests/reviews/reviewTracking.js"
import type { DiffFilePatch } from "@/modules/pull-requests/diff/diff.js"
import { reviewResumePullRequestAtom } from "@/modules/pull-requests/state/atoms.js"

export const reviewSessionsAtom = Atom.make<readonly ReviewSession[]>([]).pipe(Atom.keepAlive)
export const reviewSessionsLoadedAtom = Atom.make(false).pipe(Atom.keepAlive)
export const reviewedHeadRefOidsAtom = Atom.make<Record<string, string | null>>({}).pipe(Atom.keepAlive)
export const reviewedFilesByPullRequestAtom = Atom.make<Record<string, readonly ReviewedFileState[]>>({}).pipe(Atom.keepAlive)
export const reviewedHeadRefOidForPullRequestAtom = Atom.family((key: string) => Atom.make((get) => get(reviewedHeadRefOidsAtom)[key] ?? null))
export const reviewedFilesForPullRequestAtom = Atom.family((key: string) => Atom.make((get) => get(reviewedFilesByPullRequestAtom)[key] ?? []))

export const pullRequestReviewKey = (repository: string, number: number) => `${repository}#${number}`

const mergeReviewSessions = (current: readonly ReviewSession[], cached: readonly ReviewSession[]) => {
	const byId = new Map(current.map((session) => [session.id, session]))
	for (const session of cached) byId.set(session.id, session)
	return [...byId.values()]
}

export const loadReviewSessionsAtom = githubRuntime.fn<void>()(() =>
	Effect.gen(function* () {
		const cache = yield* CacheService
		const sessions = yield* cache.readReviewSessions()
		const current = yield* Atom.get(reviewSessionsAtom)
		yield* Atom.set(reviewSessionsAtom, mergeReviewSessions(current, sessions))
		yield* Atom.set(reviewSessionsLoadedAtom, true)
		return sessions
	}),
)

export const syncPullRequestReviewDataAtom = githubRuntime.fn<{
	repository: string
	number: number
	headRefOid: string
	files: readonly DiffFilePatch[]
}>()((input) =>
	Effect.gen(function* () {
		const cache = yield* CacheService
		const localData = (yield* cache.readPullRequestReviewData(input.repository, input.number)) ?? {
			repository: input.repository,
			number: input.number,
			session: null,
			files: [],
			pending: [],
		}
		const remoteFiles = yield* GitHubService.use((github) => github.listPullRequestViewedFiles(input.repository, input.number)).pipe(
			Effect.map((files) => files),
			Effect.catch(() => Effect.succeed(null)),
		)
		let pending: readonly ViewedFileIntent[] = localData.pending
		let remoteViewedPaths = remoteFiles ? new Set(remoteFiles.filter((file) => file.viewed).map((file) => file.path)) : null
		if (remoteFiles) {
			for (const intent of localData.pending) {
				const file = input.files.find((candidate) => candidate.name === intent.path)
				if (!file || patchFingerprint(file.patch) !== intent.patchHash) continue
				const synced = yield* GitHubService.use((github) => github.setPullRequestFileViewed(input.repository, input.number, intent.path, intent.viewed)).pipe(
					Effect.as(true),
					Effect.catch(() => Effect.succeed(false)),
				)
				if (!synced) continue
				const viewed = new Set(remoteViewedPaths)
				if (intent.viewed) viewed.add(intent.path)
				else viewed.delete(intent.path)
				remoteViewedPaths = viewed
				pending = pending.filter((candidate) => candidate.path !== intent.path || candidate.updatedAt > intent.updatedAt)
			}
		}
		const currentPaths = new Map(input.files.map((file) => [file.name, patchFingerprint(file.patch)]))
		pending = pending.filter((intent) => currentPaths.get(intent.path) === intent.patchHash)
		const files = reconcileViewedFiles({
			files: input.files,
			local: localData.files,
			remoteViewedPaths,
			pending,
		})
		const data: PullRequestReviewData = { ...localData, files, pending }
		yield* cache.writePullRequestReviewData(data)
		if (localData.reviewedHeadRefOid !== undefined) {
			yield* Atom.update(reviewedHeadRefOidsAtom, (current) => ({ ...current, [pullRequestReviewKey(input.repository, input.number)]: localData.reviewedHeadRefOid ?? null }))
		}
		yield* Atom.update(reviewedFilesByPullRequestAtom, (current) => ({ ...current, [pullRequestReviewKey(input.repository, input.number)]: files }))
		return files
	}),
)

export const toggleReviewedFileAtom = githubRuntime.fn<{
	repository: string
	number: number
	path: string
	patch: string
}>()((input) =>
	Effect.gen(function* () {
		const cache = yield* CacheService
		const key = pullRequestReviewKey(input.repository, input.number)
		const data = (yield* cache.readPullRequestReviewData(input.repository, input.number)) ?? {
			repository: input.repository,
			number: input.number,
			session: null,
			files: [],
			pending: [],
		}
		const patchHash = patchFingerprint(input.patch)
		const existing = data.files.find((file) => file.path === input.path && file.patchHash === patchHash)
		const intent: ViewedFileIntent = { path: input.path, patchHash, viewed: !(existing?.viewed ?? false), updatedAt: Date.now() }
		const files = data.files.filter((file) => file.path !== input.path || file.patchHash !== patchHash).concat({ ...intent })
		const pending = data.pending.filter((item) => item.path !== input.path).concat(intent)
		const nextData = { ...data, files, pending }
		yield* cache.writePullRequestReviewData(nextData)
		yield* Atom.update(reviewedFilesByPullRequestAtom, (current) => ({ ...current, [key]: files }))
		return intent.viewed
	}),
)

export const setReviewedFileViewedAtom = githubRuntime.fn<{
	repository: string
	number: number
	path: string
	patch: string
	viewed: boolean
}>()((input) =>
	Effect.gen(function* () {
		const cache = yield* CacheService
		const key = pullRequestReviewKey(input.repository, input.number)
		const data = (yield* cache.readPullRequestReviewData(input.repository, input.number)) ?? {
			repository: input.repository,
			number: input.number,
			session: null,
			files: [],
			pending: [],
		}
		const patchHash = patchFingerprint(input.patch)
		const intent: ViewedFileIntent = { path: input.path, patchHash, viewed: input.viewed, updatedAt: Date.now() }
		const files = data.files.filter((file) => file.path !== input.path || file.patchHash !== patchHash).concat(intent)
		const pending = data.pending.filter((item) => item.path !== input.path).concat(intent)
		yield* cache.writePullRequestReviewData({ ...data, files, pending })
		yield* Atom.update(reviewedFilesByPullRequestAtom, (current) => ({ ...current, [key]: files }))
		return input.viewed
	}),
)

export const syncPendingReviewedFilesAtom = githubRuntime.fn<{ readonly repository: string; readonly number: number }>()((input) =>
	Effect.gen(function* () {
		const cache = yield* CacheService
		const data = yield* cache.readPullRequestReviewData(input.repository, input.number)
		if (!data || data.pending.length === 0) return
		for (const intent of data.pending) {
			const synced = yield* GitHubService.use((github) => github.setPullRequestFileViewed(input.repository, input.number, intent.path, intent.viewed)).pipe(
				Effect.as(true),
				Effect.catch(() => Effect.succeed(false)),
			)
			if (!synced) continue
			const latest = yield* cache.readPullRequestReviewData(input.repository, input.number)
			if (!latest) continue
			yield* cache.writePullRequestReviewData({
				...latest,
				pending: latest.pending.filter((candidate) => candidate.path !== intent.path || candidate.updatedAt > intent.updatedAt),
			})
		}
	}),
)

export const startReviewSessionAtom = githubRuntime.fn<{
	repository: string
	number: number
	title: string
	url: string
	headRefOid: string
	lastFilePath: string | null
}>()((input) =>
	Effect.gen(function* () {
		const cache = yield* CacheService
		const data = (yield* cache.readPullRequestReviewData(input.repository, input.number)) ?? {
			repository: input.repository,
			number: input.number,
			session: null,
			files: [],
			pending: [],
		}
		const now = Date.now()
		const session: ReviewSession = {
			id: reviewSessionId(input.repository, input.number),
			repository: input.repository,
			number: input.number,
			title: input.title,
			url: input.url,
			headRefOid: input.headRefOid,
			startedAt: now,
			lastOpenedAt: now,
			lastFilePath: input.lastFilePath,
			scrollTop: 0,
		}
		const sessions = yield* Atom.get(reviewSessionsAtom)
		const existingSession = sessions.find((candidate) => candidate.id === session.id)
		if (existingSession) return existingSession
		if (data.session?.id === session.id) {
			yield* Atom.set(reviewSessionsAtom, mergeReviewSessions(sessions, [data.session]))
			yield* Atom.set(reviewSessionsLoadedAtom, true)
			return data.session
		}
		yield* cache.writePullRequestReviewData({ ...data, session })
		yield* Atom.set(reviewSessionsAtom, mergeReviewSessions(sessions, [session]))
		yield* Atom.set(reviewSessionsLoadedAtom, true)
		return session
	}),
)

export const updateReviewSessionAtom = githubRuntime.fn<{ readonly id: string; readonly lastFilePath: string | null; readonly scrollTop: number }>()((input) =>
	Effect.gen(function* () {
		const cache = yield* CacheService
		const cachedSessions = yield* cache.readReviewSessions()
		const sessions = mergeReviewSessions(yield* Atom.get(reviewSessionsAtom), cachedSessions)
		const session = sessions.find((candidate) => candidate.id === input.id)
		if (!session) return
		const data = (yield* cache.readPullRequestReviewData(session.repository, session.number)) ?? {
			repository: session.repository,
			number: session.number,
			session: null,
			files: [],
			pending: [],
		}
		const nextSession = { ...session, lastOpenedAt: Date.now(), lastFilePath: input.lastFilePath, scrollTop: input.scrollTop }
		yield* cache.writePullRequestReviewData({ ...data, session: nextSession })
		yield* Atom.update(reviewSessionsAtom, (current) => mergeReviewSessions(current, [nextSession]))
	}),
)

export const removeReviewSessionAtom = githubRuntime.fn<{ readonly id: string }>()((input) =>
	Effect.gen(function* () {
		const cache = yield* CacheService
		const cachedSessions = yield* cache.readReviewSessions()
		const sessions = mergeReviewSessions(yield* Atom.get(reviewSessionsAtom), cachedSessions)
		const session = sessions.find((candidate) => candidate.id === input.id)
		if (!session) return
		const data = (yield* cache.readPullRequestReviewData(session.repository, session.number)) ?? {
			repository: session.repository,
			number: session.number,
			session,
			files: [],
			pending: [],
		}
		yield* cache.writePullRequestReviewData({ ...data, session: null })
		yield* Atom.update(reviewSessionsAtom, (current) => current.filter((candidate) => candidate.id !== input.id))
		yield* Atom.set(reviewSessionsLoadedAtom, true)
	}),
)

export const completeReviewSessionAtom = githubRuntime.fn<{ readonly id: string; readonly reviewedHeadRefOid: string | null }>()((input) =>
	Effect.gen(function* () {
		const cache = yield* CacheService
		const sessions = mergeReviewSessions(yield* Atom.get(reviewSessionsAtom), yield* cache.readReviewSessions())
		const session = sessions.find((candidate) => candidate.id === input.id)
		if (!session) return
		const data = (yield* cache.readPullRequestReviewData(session.repository, session.number)) ?? {
			repository: session.repository,
			number: session.number,
			session,
			files: [],
			pending: [],
		}
		yield* cache.writePullRequestReviewData({ ...data, session: null, reviewedHeadRefOid: input.reviewedHeadRefOid })
		yield* Atom.update(reviewSessionsAtom, (current) => current.filter((candidate) => candidate.id !== input.id))
		yield* Atom.update(reviewedHeadRefOidsAtom, (current) => ({ ...current, [pullRequestReviewKey(session.repository, session.number)]: input.reviewedHeadRefOid }))
		yield* Atom.set(reviewSessionsLoadedAtom, true)
	}),
)

export const loadReviewPullRequestAtom = githubRuntime.fn<{ readonly repository: string; readonly number: number }>()((input) =>
	Effect.gen(function* () {
		const pullRequest = yield* GitHubService.use((github) => github.getPullRequestDetails(input.repository, input.number))
		yield* Atom.set(reviewResumePullRequestAtom, pullRequest)
		return pullRequest
	}),
)
