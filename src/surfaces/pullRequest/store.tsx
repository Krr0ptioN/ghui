import { createContext, useContext, useLayoutEffect, useRef, type ComponentProps, type MutableRefObject, type ReactNode } from "react"
import { useStore } from "zustand"
import { createStore, type StoreApi } from "zustand/vanilla"
import { shallow } from "zustand/shallow"
import type { ScrollBoxRenderable } from "@opentui/core"
import type { IssueItem, PullRequestComment, PullRequestItem } from "../../domain.js"
import type { RunsViewModel } from "../../hooks/useRunsView.js"
import type { ThemeId } from "../../ui/colors.js"
import type { OrderedComment } from "../../ui/CommentsPane.js"
import type { CommentLoadState } from "../../ui/comments/loadState.js"
import type { DetailCommentsStatus, DetailPlaceholderContent } from "../../ui/DetailsPane.js"
import type { PullRequestList } from "../../ui/PullRequestList.js"

export interface PullRequestSurfaceStoreState {
	layout: {
		viewport: {
			showScrollbars: boolean
			isWideLayout: boolean
			contentWidth: number
			wideBodyHeight: number
			fullscreenContentWidth: number
			sectionPadding: number
		}
		panes: {
			leftPaneWidth: number
			rightPaneWidth: number
			leftContentWidth: number
			rightContentWidth: number
			detailJunctions: readonly number[]
		}
		listSizing: {
			widePullRequestListHeight: number
			widePullRequestListNeedsScroll: boolean
			narrowPullRequestListHeight: number
			narrowPullRequestRowsHeight: number
			narrowPullRequestListNeedsScroll: boolean
		}
		detailSizing: {
			wideDetailHeaderHeight: number
			wideDetailBodyScrollable: boolean
			wideDetailLines: number
			fullscreenDetailHeaderHeight: number
			fullscreenDetailBodyScrollable: boolean
			fullscreenBodyLines: number
			narrowDetailsPaneHeight: number
			narrowPreviewBodyHeight: number
			narrowPreviewBodyScrollable: boolean
		}
		appearance: {
			loadingIndicator: string
			themeId: ThemeId
			systemThemeGeneration: number
		}
		scrollRefs: {
			prListScrollRef: MutableRefObject<ScrollBoxRenderable | null>
			detailScrollRef: MutableRefObject<ScrollBoxRenderable | null>
			detailPreviewScrollRef: MutableRefObject<ScrollBoxRenderable | null>
			diffScrollRef: MutableRefObject<ScrollBoxRenderable | null>
		}
		links: { onLinkOpen?: (url: string) => void }
	}
	pullRequest: {
		list: {
			activeFilterLabel: string | null
			prListProps: Omit<ComponentProps<typeof PullRequestList>, "contentWidth">
		}
		selection: { selectedPullRequest: PullRequestItem | null }
		detailView: { fullScreen: boolean }
		placeholder: { detail: DetailPlaceholderContent }
	}
	details: { hydrationError: string | null }
	comments: {
		commentsViewActive: boolean
		commentsViewSelection: number
		selectedComments: readonly PullRequestComment[]
		selectedCommentsStatus: DetailCommentsStatus
		selectedCommentsLoadState: CommentLoadState
		orderedComments: readonly OrderedComment[]
		commentSubject: IssueItem | PullRequestItem | null
	}
	runs: { runsView: RunsViewModel }
}

const PullRequestSurfaceStoreContext = createContext<StoreApi<PullRequestSurfaceStoreState> | null>(null)

export const PullRequestSurfaceProvider = ({ initialState, children }: { initialState: PullRequestSurfaceStoreState; children: ReactNode }) => {
	const storeRef = useRef<StoreApi<PullRequestSurfaceStoreState> | null>(null)
	if (!storeRef.current) storeRef.current = createStore(() => initialState)
	const store = storeRef.current
	useLayoutEffect(() => {
		store.setState((current) => ({
			layout: {
				viewport: shallow(current.layout.viewport, initialState.layout.viewport) ? current.layout.viewport : initialState.layout.viewport,
				panes: shallow(current.layout.panes, initialState.layout.panes) ? current.layout.panes : initialState.layout.panes,
				listSizing: shallow(current.layout.listSizing, initialState.layout.listSizing) ? current.layout.listSizing : initialState.layout.listSizing,
				detailSizing: shallow(current.layout.detailSizing, initialState.layout.detailSizing) ? current.layout.detailSizing : initialState.layout.detailSizing,
				appearance: shallow(current.layout.appearance, initialState.layout.appearance) ? current.layout.appearance : initialState.layout.appearance,
				scrollRefs: shallow(current.layout.scrollRefs, initialState.layout.scrollRefs) ? current.layout.scrollRefs : initialState.layout.scrollRefs,
				links: shallow(current.layout.links, initialState.layout.links) ? current.layout.links : initialState.layout.links,
			},
			pullRequest: {
				list: shallow(current.pullRequest.list, initialState.pullRequest.list) ? current.pullRequest.list : initialState.pullRequest.list,
				selection: shallow(current.pullRequest.selection, initialState.pullRequest.selection) ? current.pullRequest.selection : initialState.pullRequest.selection,
				detailView: shallow(current.pullRequest.detailView, initialState.pullRequest.detailView) ? current.pullRequest.detailView : initialState.pullRequest.detailView,
				placeholder: shallow(current.pullRequest.placeholder, initialState.pullRequest.placeholder) ? current.pullRequest.placeholder : initialState.pullRequest.placeholder,
			},
			details: shallow(current.details, initialState.details) ? current.details : initialState.details,
			comments: shallow(current.comments, initialState.comments) ? current.comments : initialState.comments,
			runs: shallow(current.runs, initialState.runs) ? current.runs : initialState.runs,
		}))
	})
	return <PullRequestSurfaceStoreContext.Provider value={store}>{children}</PullRequestSurfaceStoreContext.Provider>
}

export const usePullRequestSurfaceStore = <T,>(selector: (state: PullRequestSurfaceStoreState) => T): T => {
	const store = useContext(PullRequestSurfaceStoreContext)
	if (!store) throw new Error("Pull request feature must be rendered within PullRequestSurfaceProvider")
	return useStore(store, selector)
}
