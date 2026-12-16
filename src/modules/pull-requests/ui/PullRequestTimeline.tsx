import type { PullRequestComment } from "@/domain.js"
import type { PullRequestCommit } from "@/domain.js"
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

export const PullRequestTimeline = ({ events, contentWidth }: { events: readonly PullRequestTimelineEvent[]; contentWidth: number }) => (
	<box flexDirection="column">
		{events
			.map((event, index) => ({ event, index }))
			.sort((left, right) => eventDate(left.event) - eventDate(right.event) || left.index - right.index)
			.map(({ event }, index, sorted) => (
				<TimelineRow
					key={event._tag === "comment" ? event.comment.id : event._tag === "commit" ? event.commit.oid : event.id}
					event={event}
					contentWidth={contentWidth}
					isLast={index === sorted.length - 1}
				/>
			))}
	</box>
)

const TimelineRow = ({ event, contentWidth, isLast }: { event: PullRequestTimelineEvent; contentWidth: number; isLast: boolean }) => (
	<box flexDirection="row">
		<box width={3} flexDirection="column" alignItems="center">
			<text fg={colors.separator}>{event._tag === "comment" ? "●" : event._tag === "commit" ? "◆" : "○"}</text>
			{isLast ? null : <box width={1} flexGrow={1} backgroundColor={colors.separator} />}
		</box>
		<TimelineCard event={event} contentWidth={contentWidth - 3} />
	</box>
)

export const TimelineCard = ({ event, contentWidth }: { event: PullRequestTimelineEvent; contentWidth: number }) => {
	if (event._tag === "comment") {
		return (
			<box flexDirection="column" marginBottom={1} padding={1} borderColor={colors.muted} borderStyle="single" flexGrow={1}>
				{commentDisplayRows({ item: event.comment, width: contentWidth }).map((line) => (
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
