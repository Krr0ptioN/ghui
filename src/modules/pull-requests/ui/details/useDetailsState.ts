import { useAtomValue } from "@effect/atom-react"
import { pullRequestSummaryActiveAtom } from "@/modules/pull-requests/state/pageState.js"
import { usePullRequestSurfaceStore } from "@/modules/pull-requests/state/store.js"

export const useDetailsState = () => {
	const pullRequest = usePullRequestSurfaceStore((state) => state.pullRequest.selection.selectedPullRequest)
	const placeholderContent = usePullRequestSurfaceStore((state) => state.pullRequest.placeholder.detail)
	const details = usePullRequestSurfaceStore((state) => state.details)
	const isFullScreen = useAtomValue(pullRequestSummaryActiveAtom)
	const isLoading = pullRequest !== null && !pullRequest.detailLoaded && details.hydrationError === null
	const hasError = pullRequest !== null && !pullRequest.detailLoaded && details.hydrationError !== null
	return { pullRequest, placeholderContent, details, isFullScreen, isLoading, hasError }
}
