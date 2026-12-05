import { colors } from "@/libs/theme/index.js"
import { FooterHints } from "@/ui/FooterHints.js"
import type { RetryProgress } from "@/libs/items/retry.js"
import { PlainLine } from "@/ui/primitives.js"
import { useCommentsInteractionState } from "@/ui/comments/useCommentsInteractionState.js"
import { useFilterPresentation } from "@/ui/filter/useFilterState.js"

export interface WorkspaceFooterProps {
	readonly footerNotice: string | null
	readonly filterPlaceholder: string
	readonly detailFullView: boolean
	readonly diffFullView: boolean
	readonly diffRangeActive: boolean
	readonly runsFullView: boolean
	readonly runsInDetail: boolean
	readonly commentsViewActive: boolean
	readonly canOpenRepository: boolean
	readonly canAddRepository: boolean
	readonly canRemoveRepository: boolean
	readonly canCycleScopeFilter: boolean
	readonly canOpenDiff: boolean
	readonly hasError: boolean
	readonly isLoading: boolean
	readonly loadingIndicator: string
	readonly retryProgress: RetryProgress
}

export const WorkspaceFooter = ({ footerNotice, ...hints }: WorkspaceFooterProps) => {
	const comments = useCommentsInteractionState()
	const filter = useFilterPresentation()
	return (
		<box paddingLeft={1} paddingRight={1} backgroundColor={colors.background}>
			{footerNotice ? (
				<PlainLine text={footerNotice} fg={colors.count} />
			) : (
				<FooterHints
					filterEditing={filter.filterMode}
					filterText={filter.visibleFilterText}
					filterPlaceholder={hints.filterPlaceholder}
					showFilterClear={filter.showFilterClear}
					detailFullView={hints.detailFullView}
					diffFullView={hints.diffFullView}
					diffRangeActive={hints.diffRangeActive}
					runsFullView={hints.runsFullView}
					runsInDetail={hints.runsInDetail}
					commentsViewActive={hints.commentsViewActive}
					commentsViewOnRealComment={comments.commentsViewOnRealComment}
					commentsViewCanEditSelected={comments.commentsViewCanEditSelected}
					commentsViewCount={comments.commentsViewCount}
					hasSelection={comments.hasCommentSubject}
					canOpenDetails={comments.hasCommentSubject}
					canOpenRepository={hints.canOpenRepository}
					canAddRepository={hints.canAddRepository}
					canRemoveRepository={hints.canRemoveRepository}
					canCycleScopeFilter={hints.canCycleScopeFilter}
					canOpenDiff={hints.canOpenDiff}
					canOpenComments={comments.hasCommentSubject}
					hasError={hints.hasError}
					isLoading={hints.isLoading}
					loadingIndicator={hints.loadingIndicator}
					retryProgress={hints.retryProgress}
				/>
			)}
		</box>
	)
}
