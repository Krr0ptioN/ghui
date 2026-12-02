import { Effect, Schema } from "effect"

const ReviewWorkflowFactsSchema = Schema.Struct({
	sessionsLoaded: Schema.Boolean,
	activeSession: Schema.Boolean,
	reviewedHeadRefOid: Schema.NullOr(Schema.String),
	currentHeadRefOid: Schema.NullOr(Schema.String),
	unreviewedFileCount: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
})

export const ReviewWorkflowStateSchema = Schema.Union([
	Schema.Struct({ _tag: Schema.tag("Loading"), action: Schema.Literals(["none"]), label: Schema.Literals([""]) }),
	Schema.Struct({ _tag: Schema.tag("NotStarted"), action: Schema.Literals(["start"]), label: Schema.Literals(["Start review"]) }),
	Schema.Struct({ _tag: Schema.tag("InProgress"), action: Schema.Literals(["end"]), label: Schema.Literals(["End review"]) }),
	Schema.Struct({ _tag: Schema.tag("Reviewed"), action: Schema.Literals(["start"]), label: Schema.Literals(["Review again"]), reviewedHeadRefOid: Schema.String }),
	Schema.Struct({
		_tag: Schema.tag("UpdatesAvailable"),
		action: Schema.Literals(["start"]),
		label: Schema.Literals(["Review updates"]),
		attentionGlyph: Schema.Literals(["✦"]),
		reviewedHeadRefOid: Schema.String,
		currentHeadRefOid: Schema.String,
		unreviewedFileCount: Schema.Int.check(Schema.isGreaterThan(0)),
	}),
])

export type ReviewWorkflowState = Schema.Schema.Type<typeof ReviewWorkflowStateSchema>

/** Validates review facts and resolves the lifecycle state outside the UI layer. */
export const resolveReviewWorkflow = (input: unknown): Effect.Effect<ReviewWorkflowState, Schema.SchemaError> =>
	Effect.gen(function* () {
		const facts = yield* Schema.decodeUnknownEffect(ReviewWorkflowFactsSchema)(input)
		if (!facts.sessionsLoaded) return yield* Schema.decodeUnknownEffect(ReviewWorkflowStateSchema)({ _tag: "Loading", action: "none", label: "" })
		if (facts.activeSession) return yield* Schema.decodeUnknownEffect(ReviewWorkflowStateSchema)({ _tag: "InProgress", action: "end", label: "End review" })
		if (facts.reviewedHeadRefOid === null) return yield* Schema.decodeUnknownEffect(ReviewWorkflowStateSchema)({ _tag: "NotStarted", action: "start", label: "Start review" })
		if (facts.currentHeadRefOid !== null && facts.currentHeadRefOid !== facts.reviewedHeadRefOid && facts.unreviewedFileCount > 0) {
			return yield* Schema.decodeUnknownEffect(ReviewWorkflowStateSchema)({
				_tag: "UpdatesAvailable",
				action: "start",
				label: "Review updates",
				attentionGlyph: "✦",
				reviewedHeadRefOid: facts.reviewedHeadRefOid,
				currentHeadRefOid: facts.currentHeadRefOid,
				unreviewedFileCount: facts.unreviewedFileCount,
			})
		}
		return yield* Schema.decodeUnknownEffect(ReviewWorkflowStateSchema)({
			_tag: "Reviewed",
			action: "start",
			label: "Review again",
			reviewedHeadRefOid: facts.reviewedHeadRefOid,
		})
	})
