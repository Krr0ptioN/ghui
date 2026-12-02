import { colors } from "../ui/colors.js"
import { FooterHints, type RetryProgress } from "../ui/FooterHints.js"
import { PlainLine } from "../ui/primitives.js"
import { useCommentsInteractionState } from "../ui/comments/useCommentsInteractionState.js"

export interface WorkspaceFooterProps {
	readonly footerNotice: string | null
	readonly filterMode: boolean
	readonly visibleFilterText: string
	readonly filterPlaceholder: string
	readonly showFilterClear: boolean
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
	return (
		<box paddingLeft={1} paddingRight={1} backgroundColor={colors.background}>
			{footerNotice ? (
				<PlainLine text={footerNotice} fg={colors.count} />
			) : (
				<FooterHints
					filterEditing={hints.filterMode}
					filterText={hints.visibleFilterText}
					filterPlaceholder={hints.filterPlaceholder}
					showFilterClear={hints.showFilterClear}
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
