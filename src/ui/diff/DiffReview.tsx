import { createContext, useContext, type ReactNode } from "react"
import type { DiffFilePatch } from "../diff.js"
import type { ReviewedFileState } from "../../reviewTracking.js"
import { colors, reviewedFileColor } from "../colors.js"
import { ActionLine, TextLine } from "../primitives.js"

export type DiffFileVariant = "reviewed" | "remaining" | "conflict" | "sticky"

export const diffFileVariantPresentation: Record<DiffFileVariant, { label: string; color: () => string }> = {
	reviewed: { label: "✓ reviewed", color: () => reviewedFileColor },
	remaining: { label: "○ remaining", color: () => reviewedFileColor },
	conflict: { label: "! conflict", color: () => colors.error },
	sticky: { label: "", color: () => colors.muted },
}

export interface DiffReviewController {
	readonly reviewedFiles: readonly ReviewedFileState[]
	readonly collapsedPaths: ReadonlySet<string>
	readonly activeSession: boolean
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
	const { reviewedFiles, activeSession, onStartReview, onEndReview } = useDiffReview()
	const hasReviewedFiles = reviewedFiles.some((file) => file.viewed)
	const label = activeSession ? "End review" : hasReviewedFiles ? "Continue review" : "Start review"
	return <ActionLine label={label} onClick={activeSession ? onEndReview : onStartReview} variant="primary" />
}

const FileActions = ({ file, variant }: { file: DiffFilePatch; variant: "reviewed" | "remaining" }) => {
	const { collapsedPaths, onToggleViewed, onToggleCollapsed } = useDiffReview()
	const collapsed = collapsedPaths.has(file.name)
	return (
		<box flexDirection="row">
			{variant === "reviewed" ? <ActionLine label={collapsed ? "expand" : "collapse"} onClick={() => onToggleCollapsed(file.name)} variant="reviewed" /> : null}
			<ActionLine label={variant === "reviewed" ? "unmark" : "mark"} onClick={() => onToggleViewed(file)} variant={variant} />
		</box>
	)
}

export const DiffReview = Object.assign(Provider, {
	Provider,
	Progress,
	SessionAction,
	FileActions,
})

export const diffReviewFileActionsWidth = (variant: "reviewed" | "remaining") =>
	(variant === "reviewed" ? "collapse".length : 0) + (variant === "reviewed" ? "unmark" : "mark").length
