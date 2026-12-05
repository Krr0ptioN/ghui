import { useEffect, useMemo, useState } from "react"
import { useAtomSet, useAtomValue } from "@effect/atom-react"
import { colors, reviewedFileColor } from "@/libs/theme/index.js"
import { ActionLine, Divider, fitCell, PaddedRow, TextLine } from "@/ui/primitives.js"
import { loadReviewSessionsAtom, removeReviewSessionAtom, reviewSessionsAtom } from "@/modules/pull-requests/reviews/atoms.js"
import type { ReviewSession } from "@/modules/pull-requests/reviews/reviewTracking.js"

export const ReviewsSurface = ({ width, height, onResume }: { width: number; height: number; onResume: (session: ReviewSession) => void }) => {
	const sessions = useAtomValue(reviewSessionsAtom)
	const load = useAtomSet(loadReviewSessionsAtom, { mode: "promise" })
	const remove = useAtomSet(removeReviewSessionAtom, { mode: "promise" })
	const [repositoryFilter, setRepositoryFilter] = useState<string | null>(null)
	const repositories = useMemo(() => [...new Set(sessions.map((session) => session.repository))].sort(), [sessions])
	const visibleSessions = repositoryFilter ? sessions.filter((session) => session.repository === repositoryFilter) : sessions

	useEffect(() => {
		void load().catch(() => undefined)
	}, [load])

	const innerWidth = Math.max(1, width - 2)
	const resume = (session: ReviewSession) => onResume(session)
	const cycleRepositoryFilter = () => {
		const currentIndex = repositoryFilter === null ? -1 : repositories.indexOf(repositoryFilter)
		setRepositoryFilter(currentIndex + 1 >= repositories.length ? null : (repositories[currentIndex + 1] ?? null))
	}
	return (
		<box width={width} height={height} flexDirection="column" paddingLeft={1} paddingRight={1}>
			<PaddedRow>
				<TextLine width={innerWidth}>
					<span fg={colors.primary}>REVIEWS</span>
					<span fg={colors.muted}> Resume an active review or cancel it</span>
				</TextLine>
			</PaddedRow>
			<PaddedRow>
				<ActionLine label={`Repository: ${repositoryFilter ?? "All repositories"} · click to change`} onClick={cycleRepositoryFilter} variant="reviewed" />
			</PaddedRow>
			<Divider width={width} />
			{visibleSessions.length === 0 ? (
				<PaddedRow>
					<TextLine width={innerWidth}>
						<span fg={colors.muted}>{repositoryFilter ? `No active reviews for ${repositoryFilter}` : "No active reviews. Start review from a pull request diff."}</span>
					</TextLine>
				</PaddedRow>
			) : (
				visibleSessions.map((session) => (
					<box key={session.id} flexDirection="row" height={1}>
						<box flexGrow={1} onMouseDown={() => resume(session)}>
							<TextLine width={Math.max(1, innerWidth - 22)}>
								<span fg={reviewedFileColor}>● </span>
								<span fg={colors.text}>{fitCell(`#${session.number} ${session.title}`, Math.max(1, innerWidth - 24))}</span>
								<span fg={colors.muted}> {session.repository}</span>
								{session.lastFilePath ? <span fg={colors.muted}>{` · ${session.lastFilePath}`}</span> : null}
							</TextLine>
						</box>
						<ActionLine label="resume" onClick={() => resume(session)} variant="primary" />
						<ActionLine label="cancel" onClick={() => void remove({ id: session.id }).catch(() => undefined)} variant="danger" />
					</box>
				))
			)}
		</box>
	)
}
