import { createContext, useContext, type ReactNode } from "react"
import { TextAttributes } from "@opentui/core"
import type { DiffFilePatch } from "@/modules/pull-requests/diff/diff.js"
import type { ReviewedFileState } from "@/modules/pull-requests/reviews/reviewTracking.js"
import type { ReviewWorkflowState } from "@/modules/pull-requests/reviews/reviewWorkflow.js"
import { colors, reviewedFileColor } from "@/libs/theme/index.js"
import { ActionLine, TextLine } from "@/ui/primitives.js"

export type DiffFileVariant = "reviewed" | "remaining" | "conflict" | "sticky"

export const diffFileVariantPresentation: Record<DiffFileVariant, { label: string; color: () => string }> = {
	reviewed: { label: "✓ reviewed", color: () => reviewedFileColor },
	remaining: { label: "○ remaining", color: () => reviewedFileColor },
	conflict: { label: "! conflict", color: () => colors.error },
	sticky: { label: "", color: () => colors.muted },
}

export interface DiffReviewController {
	readonly reviewedFiles: readonly ReviewedFileState[]
	readonly currentFileIndex?: number
	readonly collapsedPaths: ReadonlySet<string>
	readonly workflowState: ReviewWorkflowState
	readonly onToggleViewed: (file: DiffFilePatch) => void
	readonly onToggleCollapsed: (path: string) => void
	readonly onStartReview: () => void
	readonly onEndReview: () => void
}

const DiffReviewContext = createContext<DiffReviewController | null>(null)

export const useDiffReview = () => {
	const review = useContext(DiffReviewContext)
	if (!review) throw new Error("Diff review parts must be rendered inside DiffReview.Provider")
	return review
}

const Provider = ({ value, children }: { value: DiffReviewController; children: ReactNode }) => <DiffReviewContext.Provider value={value}>{children}</DiffReviewContext.Provider>

const Progress = () => {
	const { reviewedFiles } = useDiffReview()
	const reviewedCount = reviewedFiles.filter((file) => file.viewed).length
	const remainingCount = Math.max(0, reviewedFiles.length - reviewedCount)
	return (
		<TextLine width={`✓ ${reviewedCount} reviewed · ${remainingCount} remaining`.length}>
			<span fg={reviewedFileColor}>
				✓ {reviewedCount} reviewed · {remainingCount} remaining
			</span>
		</TextLine>
	)
}

const SessionAction = () => {
	const { workflowState, onStartReview, onEndReview } = useDiffReview()
	if (workflowState._tag === "Loading") return null
	const label = workflowState.label
	const onClick = workflowState.action === "end" ? onEndReview : onStartReview
	if (workflowState._tag === "UpdatesAvailable") {
		return (
			<TextLine
				width={label.length + 2}
				onMouseDown={(event) => {
					event.stopPropagation()
					onClick()
				}}
			>
				<span fg={colors.count} attributes={TextAttributes.BOLD}>
					{workflowState.attentionGlyph}
				</span>
				<span fg={colors.primary}> {label}</span>
			</TextLine>
		)
	}
	return <ActionLine label={label} onClick={onClick} variant="primary" />
}

const collapseLabel = (collapsed: boolean) => (collapsed ? " expand " : " collapse ")
const reviewLabel = (variant: "reviewed" | "remaining") => (variant === "reviewed" ? " unmark " : " mark ")

const FileActions = ({ file, variant }: { file: DiffFilePatch; variant: "reviewed" | "remaining" }) => {
	const { collapsedPaths, onToggleViewed, onToggleCollapsed } = useDiffReview()
	const collapsed = collapsedPaths.has(file.name)
	return (
		<box flexDirection="row">
			<ActionLine label={collapseLabel(collapsed)} onClick={() => onToggleCollapsed(file.name)} variant="muted" />
			<ActionLine label={reviewLabel(variant)} onClick={() => onToggleViewed(file)} variant={variant} />
		</box>
	)
}

export const DiffReview = Object.assign(Provider, {
	Provider,
	Progress,
	SessionAction,
	FileActions,
})

export const diffReviewFileActionsWidth = (variant: "reviewed" | "remaining", collapsed: boolean) => collapseLabel(collapsed).length + reviewLabel(variant).length
