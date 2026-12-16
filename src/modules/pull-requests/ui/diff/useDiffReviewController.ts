import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useAtom, useAtomSet, useAtomValue } from "@effect/atom-react"
import { Effect } from "effect"
import { activeModalAtom } from "@/ui/modals/atoms.js"
import { Modal } from "@/ui/modals/types.js"
import { expandedReviewedFilePathsAtom } from "@/modules/pull-requests/diff/atoms.js"
import { usePullRequestSurfaceStore } from "@/modules/pull-requests/state/store.js"
import { useDiffFeatureStore } from "@/modules/pull-requests/ui/diff/store.js"
import {
	completeReviewSessionAtom,
	pullRequestReviewKey,
	reviewSessionsAtom,
	reviewSessionsLoadedAtom,
	reviewedHeadRefOidForPullRequestAtom,
	reviewedFilesForPullRequestAtom,
	startReviewSessionAtom,
	syncPendingReviewedFilesAtom,
	syncPullRequestReviewDataAtom,
	toggleReviewedFileAtom,
	updateReviewSessionAtom,
} from "@/modules/pull-requests/reviews/atoms.js"
import { nextUnreviewedFileIndex, patchFingerprint } from "@/modules/pull-requests/reviews/reviewTracking.js"
import type { ReviewSession } from "@/modules/pull-requests/reviews/reviewTracking.js"
import { resolveReviewWorkflow } from "@/modules/pull-requests/reviews/reviewWorkflow.js"
import type { DiffReviewController } from "@/modules/pull-requests/diff/DiffReview.js"

export const useDiffReviewController = (enabled: boolean): DiffReviewController => {
	const pullRequest = usePullRequestSurfaceStore((state) => state.pullRequest.selection.selectedPullRequest)
	const diffState = useDiffFeatureStore((state) => state.displayedDiffState)
	const filePanel = useDiffFeatureStore((state) => state.filePanel)
	const scrollTop = useDiffFeatureStore((state) => state.diffScrollTop)
	const scrollRef = useDiffFeatureStore((state) => state.diffScrollRef)
	const reviewKey = pullRequest ? pullRequestReviewKey(pullRequest.repository, pullRequest.number) : ""
	const reviewedFiles = useAtomValue(reviewedFilesForPullRequestAtom(reviewKey))
	const sessions = useAtomValue(reviewSessionsAtom)
	const sessionsLoaded = useAtomValue(reviewSessionsLoadedAtom)
	const [expandedPaths, setExpandedPaths] = useAtom(expandedReviewedFilePathsAtom)
	const sync = useAtomSet(syncPullRequestReviewDataAtom, { mode: "promise" })
	const toggleViewed = useAtomSet(toggleReviewedFileAtom, { mode: "promise" })
	const syncPending = useAtomSet(syncPendingReviewedFilesAtom, { mode: "promise" })
	const start = useAtomSet(startReviewSessionAtom, { mode: "promise" })
	const complete = useAtomSet(completeReviewSessionAtom, { mode: "promise" })
	const setActiveModal = useAtomSet(activeModalAtom)
	const updateSession = useAtomSet(updateReviewSessionAtom, { mode: "promise" })
	const restoredSessionId = useRef<string | null>(null)
	const promptedCompletionKey = useRef<string | null>(null)
	const pendingStart = useRef<{ key: string; promise: Promise<ReviewSession> } | null>(null)
	const [startingSessionKey, setStartingSessionKey] = useState<string | null>(null)
	const selectFileRef = useRef(filePanel.onSelectFile)
	selectFileRef.current = filePanel.onSelectFile
	const activeSession = sessions.find((session) => session.id === reviewKey) ?? null
	const reviewedHeadRefOid = useAtomValue(reviewedHeadRefOidForPullRequestAtom(reviewKey))
	const expanded = expandedPaths[reviewKey] ?? []
	const reviewedCurrentPatchPaths = useMemo(() => {
		const fileStates = new Map(reviewedFiles.map((file) => [file.path, file]))
		return new Set(
			(diffState?._tag === "Ready" ? diffState.files : [])
				.filter((file) => {
					const state = fileStates.get(file.name)
					return state?.viewed && state.patchHash === patchFingerprint(file.patch)
				})
				.map((file) => file.name),
		)
	}, [diffState, reviewedFiles])
	const workflowState = Effect.runSync(
		resolveReviewWorkflow({
			sessionsLoaded,
			activeSession: activeSession !== null || startingSessionKey === reviewKey,
			reviewedHeadRefOid,
			currentHeadRefOid: pullRequest?.headRefOid ?? null,
			unreviewedFileCount: diffState?._tag === "Ready" ? diffState.files.filter((file) => !reviewedCurrentPatchPaths.has(file.name)).length : 0,
		}),
	)
	const collapsedPaths = useMemo(() => new Set(reviewedFiles.filter((file) => file.viewed && !expanded.includes(file.path)).map((file) => file.path)), [reviewedFiles, expanded])

	const beginReview = useCallback(async () => {
		if (!pullRequest) return null
		if (pendingStart.current?.key === reviewKey) return pendingStart.current.promise
		if (activeSession) return Promise.resolve(activeSession)
		const currentFile = filePanel.files[filePanel.currentFileIndex]
		setStartingSessionKey(reviewKey)
		const promise = start({
			repository: pullRequest.repository,
			number: pullRequest.number,
			title: pullRequest.title,
			url: pullRequest.url,
			headRefOid: pullRequest.headRefOid,
			lastFilePath: currentFile?.name ?? null,
		})
		pendingStart.current = { key: reviewKey, promise }
		void promise
			.then(() => {
				if (pendingStart.current?.promise === promise) pendingStart.current = null
				setStartingSessionKey((current) => (current === reviewKey ? null : current))
			})
			.catch(() => {
				if (pendingStart.current?.promise === promise) pendingStart.current = null
				setStartingSessionKey((current) => (current === reviewKey ? null : current))
			})
		return promise
	}, [pullRequest, filePanel.files, filePanel.currentFileIndex, reviewKey, start, activeSession])
	useEffect(() => {
		if (!pullRequest || diffState?._tag !== "Ready") return
		void sync({ repository: pullRequest.repository, number: pullRequest.number, headRefOid: pullRequest.headRefOid, files: diffState.files }).catch(() => undefined)
	}, [pullRequest?.repository, pullRequest?.number, pullRequest?.headRefOid, diffState, sync])
	useEffect(() => {
		if (diffState?._tag !== "Ready" || diffState.files.some((file) => !reviewedCurrentPatchPaths.has(file.name))) {
			promptedCompletionKey.current = null
		}
	}, [diffState, reviewedCurrentPatchPaths])
	useEffect(() => {
		if (!enabled || !activeSession || diffState?._tag !== "Ready" || restoredSessionId.current === activeSession.id) return
		restoredSessionId.current = activeSession.id
		const index = filePanel.files.findIndex((file) => file.name === activeSession.lastFilePath)
		if (index >= 0) filePanel.onSelectFile(index)
		const timeout = globalThis.setTimeout(() => scrollRef.current?.scrollTo({ x: 0, y: activeSession.scrollTop }), 0)
		return () => globalThis.clearTimeout(timeout)
	}, [enabled, activeSession?.id, diffState, filePanel.files, filePanel.onSelectFile, activeSession?.lastFilePath, activeSession?.scrollTop, scrollRef])
	useEffect(() => {
		if (!enabled || !activeSession) return
		const timeout = globalThis.setTimeout(() => {
			void updateSession({ id: activeSession.id, lastFilePath: filePanel.files[filePanel.currentFileIndex]?.name ?? null, scrollTop }).catch(() => undefined)
		}, 750)
		return () => globalThis.clearTimeout(timeout)
	}, [enabled, activeSession?.id, filePanel.files, filePanel.currentFileIndex, scrollTop, updateSession])

	return {
		reviewedFiles,
		collapsedPaths,
		workflowState,
		onToggleViewed: (file) => {
			if (!pullRequest) return
			const wasViewed = reviewedCurrentPatchPaths.has(file.name)
			void toggleViewed({ repository: pullRequest.repository, number: pullRequest.number, path: file.name, patch: file.patch })
				.then(async (viewed) => {
					setExpandedPaths((current) => ({ ...current, [reviewKey]: (current[reviewKey] ?? []).filter((path) => path !== file.name) }))
					void syncPending({ repository: pullRequest.repository, number: pullRequest.number }).catch(() => undefined)
					if (viewed) {
						const allReviewed = diffState?._tag === "Ready" && diffState.files.every((candidate) => reviewedCurrentPatchPaths.has(candidate.name) || candidate.name === file.name)
						const completionKey = `${reviewKey}:${pullRequest.headRefOid}`
						const shouldPrompt = allReviewed && promptedCompletionKey.current !== completionKey
						if (shouldPrompt) promptedCompletionKey.current = completionKey
						const session = activeSession ?? (await beginReview())
						if (shouldPrompt && session) {
							setActiveModal(Modal.ReviewCompletion({ repository: pullRequest.repository, number: pullRequest.number, paths: diffState.files.map((candidate) => candidate.name) }))
						}
					}
					if (!wasViewed) {
						const statuses = filePanel.files.map((candidate) => reviewedCurrentPatchPaths.has(candidate.name) || candidate.name === file.name)
						const next = nextUnreviewedFileIndex(statuses, filePanel.currentFileIndex)
						if (next !== null) globalThis.setTimeout(() => selectFileRef.current(next), 0)
					}
				})
				.catch(() => undefined)
		},
		onToggleCollapsed: (path) =>
			setExpandedPaths((current) => {
				const currentPaths = current[reviewKey] ?? []
				return { ...current, [reviewKey]: currentPaths.includes(path) ? currentPaths.filter((entry) => entry !== path) : [...currentPaths, path] }
			}),
		onStartReview: () => {
			if (!pullRequest || activeSession || pendingStart.current?.key === reviewKey) return
			beginReview()
		},
		onEndReview: () => {
			setStartingSessionKey((current) => (current === reviewKey ? null : current))
			const completedHeadRefOid =
				diffState?._tag === "Ready" && diffState.files.every((file) => reviewedCurrentPatchPaths.has(file.name))
					? (pullRequest?.headRefOid ?? reviewedHeadRefOid)
					: reviewedHeadRefOid
			if (activeSession) {
				void complete({ id: activeSession.id, reviewedHeadRefOid: completedHeadRefOid }).catch(() => undefined)
				return
			}
			const pending = pendingStart.current
			if (pending?.key === reviewKey) void pending.promise.then((session) => complete({ id: session.id, reviewedHeadRefOid: completedHeadRefOid })).catch(() => undefined)
		},
	}
}
