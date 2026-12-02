import { useEffect, useMemo, useRef } from "react"
import { useAtom, useAtomSet, useAtomValue } from "@effect/atom-react"
import { expandedReviewedFilePathsAtom } from "../../../ui/diff/atoms.js"
import { usePullRequestSurfaceStore } from "../store.js"
import { useDiffFeatureStore } from "./store.js"
import {
	loadReviewSessionsAtom,
	pullRequestReviewKey,
	removeReviewSessionAtom,
	reviewSessionsAtom,
	reviewedFilesForPullRequestAtom,
	startReviewSessionAtom,
	syncPendingReviewedFilesAtom,
	syncPullRequestReviewDataAtom,
	toggleReviewedFileAtom,
	updateReviewSessionAtom,
} from "../../../reviews/atoms.js"
import { nextUnreviewedFileIndex } from "../../../reviewTracking.js"
import type { DiffReviewController } from "../../../ui/diff/DiffReview.js"

export const useDiffReviewController = (): DiffReviewController => {
	const pullRequest = usePullRequestSurfaceStore((state) => state.pullRequest.selection.selectedPullRequest)
	const diffState = useDiffFeatureStore((state) => state.displayedDiffState)
	const filePanel = useDiffFeatureStore((state) => state.filePanel)
	const scrollTop = useDiffFeatureStore((state) => state.diffScrollTop)
	const scrollRef = useDiffFeatureStore((state) => state.diffScrollRef)
	const reviewKey = pullRequest ? pullRequestReviewKey(pullRequest.repository, pullRequest.number) : ""
	const reviewedFiles = useAtomValue(reviewedFilesForPullRequestAtom(reviewKey))
	const sessions = useAtomValue(reviewSessionsAtom)
	const [expandedPaths, setExpandedPaths] = useAtom(expandedReviewedFilePathsAtom)
	const sync = useAtomSet(syncPullRequestReviewDataAtom, { mode: "promise" })
	const toggleViewed = useAtomSet(toggleReviewedFileAtom, { mode: "promise" })
	const syncPending = useAtomSet(syncPendingReviewedFilesAtom, { mode: "promise" })
	const start = useAtomSet(startReviewSessionAtom, { mode: "promise" })
	const remove = useAtomSet(removeReviewSessionAtom, { mode: "promise" })
	const loadSessions = useAtomSet(loadReviewSessionsAtom, { mode: "promise" })
	const updateSession = useAtomSet(updateReviewSessionAtom, { mode: "promise" })
	const restoredSessionId = useRef<string | null>(null)
	const selectFileRef = useRef(filePanel.onSelectFile)
	selectFileRef.current = filePanel.onSelectFile
	const activeSession = sessions.find((session) => session.id === reviewKey) ?? null
	const expanded = expandedPaths[reviewKey] ?? []
	const reviewedPathSet = useMemo(() => new Set(reviewedFiles.filter((file) => file.viewed).map((file) => file.path)), [reviewedFiles])
	const collapsedPaths = useMemo(() => new Set(reviewedFiles.filter((file) => file.viewed && !expanded.includes(file.path)).map((file) => file.path)), [reviewedFiles, expanded])

	useEffect(() => {
		void loadSessions().catch(() => undefined)
	}, [loadSessions])
	useEffect(() => {
		if (!pullRequest || diffState?._tag !== "Ready") return
		void sync({ repository: pullRequest.repository, number: pullRequest.number, headRefOid: pullRequest.headRefOid, files: diffState.files }).catch(() => undefined)
	}, [pullRequest?.repository, pullRequest?.number, pullRequest?.headRefOid, diffState, sync])
	useEffect(() => {
		if (!activeSession || diffState?._tag !== "Ready" || restoredSessionId.current === activeSession.id) return
		restoredSessionId.current = activeSession.id
		const index = filePanel.files.findIndex((file) => file.name === activeSession.lastFilePath)
		if (index >= 0) filePanel.onSelectFile(index)
		const timeout = globalThis.setTimeout(() => scrollRef.current?.scrollTo({ x: 0, y: activeSession.scrollTop }), 0)
		return () => globalThis.clearTimeout(timeout)
	}, [activeSession?.id, diffState, filePanel.files, filePanel.onSelectFile, activeSession?.lastFilePath, activeSession?.scrollTop, scrollRef])
	useEffect(() => {
		if (!activeSession) return
		const timeout = globalThis.setTimeout(() => {
			void updateSession({ id: activeSession.id, lastFilePath: filePanel.files[filePanel.currentFileIndex]?.name ?? null, scrollTop }).catch(() => undefined)
		}, 750)
		return () => globalThis.clearTimeout(timeout)
	}, [activeSession?.id, filePanel.files, filePanel.currentFileIndex, scrollTop, updateSession])

	return {
		reviewedFiles,
		collapsedPaths,
		activeSession: activeSession !== null,
		onToggleViewed: (file) => {
			if (!pullRequest) return
			const wasViewed = reviewedPathSet.has(file.name)
			void toggleViewed({ repository: pullRequest.repository, number: pullRequest.number, path: file.name, patch: file.patch })
				.then(() => {
					setExpandedPaths((current) => ({ ...current, [reviewKey]: (current[reviewKey] ?? []).filter((path) => path !== file.name) }))
					void syncPending({ repository: pullRequest.repository, number: pullRequest.number }).catch(() => undefined)
					if (!wasViewed) {
						const statuses = filePanel.files.map((candidate) => reviewedPathSet.has(candidate.name) || candidate.name === file.name)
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
			if (!pullRequest || activeSession) return
			const currentFile = filePanel.files[filePanel.currentFileIndex]
			void start({
				repository: pullRequest.repository,
				number: pullRequest.number,
				title: pullRequest.title,
				url: pullRequest.url,
				headRefOid: pullRequest.headRefOid,
				lastFilePath: currentFile?.name ?? null,
			}).catch(() => undefined)
		},
		onEndReview: () => {
			if (!activeSession) return
			void remove({ id: activeSession.id }).catch(() => undefined)
		},
	}
}
