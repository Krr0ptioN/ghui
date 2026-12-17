import { useMemo } from "react"
import type { PullRequestComment, PullRequestCommit } from "@/domain.js"
import { useMarkdownCodeHighlights } from "@/libs/syntax/index.js"
import { colors } from "@/libs/theme/index.js"
import { commentDisplayRows, CommentSegmentsLine } from "@/modules/items/comments/comments.js"

export type PullRequestTimelineEvent =
	| { readonly _tag: "comment"; readonly comment: PullRequestComment }
	| { readonly _tag: "commit"; readonly commit: PullRequestCommit }
	| { readonly _tag: "activity"; readonly id: string; readonly label: string; readonly detail?: string; readonly createdAt?: Date | null }

const eventDate = (event: PullRequestTimelineEvent) => {
	if (event._tag === "comment") return event.comment.createdAt?.getTime() ?? Number.MAX_SAFE_INTEGER
	if (event._tag === "commit") return event.commit.authoredDate?.getTime() ?? Number.MAX_SAFE_INTEGER
	return event.createdAt?.getTime() ?? Number.MAX_SAFE_INTEGER
}

export const PullRequestTimeline = ({ events, contentWidth, themeKey }: { events: readonly PullRequestTimelineEvent[]; contentWidth: number; themeKey?: string | undefined }) => {
	const commentBodies = useMemo(() => events.flatMap((event) => (event._tag === "comment" ? [event.comment.body] : [])), [events])
	const highlightRevision = useMarkdownCodeHighlights(commentBodies)
	const sortedEvents = useMemo(
		() => events.map((event, index) => ({ event, index })).sort((left, right) => eventDate(left.event) - eventDate(right.event) || left.index - right.index),
		[events],
	)

	return (
		<box flexDirection="column">
			{sortedEvents.map(({ event }, index, sorted) => (
				<TimelineRow
					key={event._tag === "comment" ? event.comment.id : event._tag === "commit" ? event.commit.oid : event.id}
					event={event}
					contentWidth={contentWidth}
					isLast={index === sorted.length - 1}
					themeKey={themeKey}
					highlightRevision={highlightRevision}
				/>
			))}
		</box>
	)
}

const TimelineRow = ({
	event,
	contentWidth,
	isLast,
	themeKey,
	highlightRevision,
}: {
	event: PullRequestTimelineEvent
	contentWidth: number
	isLast: boolean
	themeKey?: string | undefined
	highlightRevision?: number | undefined
}) => (
	<box flexDirection="row">
		<box width={3} flexDirection="column" alignItems="center">
			<text fg={colors.separator}>{event._tag === "comment" ? "●" : event._tag === "commit" ? "◆" : "○"}</text>
			{isLast ? null : <box width={1} flexGrow={1} backgroundColor={colors.separator} />}
		</box>
		<TimelineCard event={event} contentWidth={contentWidth - 3} themeKey={themeKey} highlightRevision={highlightRevision} />
	</box>
)

export const TimelineCard = ({
	event,
	contentWidth,
	themeKey,
	highlightRevision: _highlightRevision,
}: {
	event: PullRequestTimelineEvent
	contentWidth: number
	themeKey?: string | undefined
	highlightRevision?: number | undefined
}) => {
	if (event._tag === "comment") {
		return (
			<box flexDirection="column" marginBottom={1} padding={1} borderColor={colors.muted} borderStyle="single" flexGrow={1}>
				{commentDisplayRows({ item: event.comment, width: contentWidth, themeKey }).map((line) => (
					<CommentSegmentsLine key={line.key} segments={line.segments} />
				))}
			</box>
		)
	}
	if (event._tag === "commit") {
		return (
			<box flexDirection="column" marginBottom={1} paddingLeft={1} paddingRight={1} flexGrow={1}>
				<CommentSegmentsLine
					segments={[
						{ text: "◆ ", fg: colors.muted },
						{ text: event.commit.messageHeadline, fg: colors.text, bold: true },
					]}
				/>
				<CommentSegmentsLine segments={[{ text: `  ${event.commit.author}  ${event.commit.oid.slice(0, 7)}`, fg: colors.muted }]} />
			</box>
		)
	}

	return (
		<box flexDirection="column" marginBottom={1} paddingLeft={1} paddingRight={1} flexGrow={1}>
			<CommentSegmentsLine
				segments={[
					{ text: "● ", fg: colors.muted },
					{ text: event.label, fg: colors.text, bold: true },
				]}
			/>
			{event.detail ? <CommentSegmentsLine segments={[{ text: `  ${event.detail}`, fg: colors.muted }]} /> : null}
		</box>
	)
}
