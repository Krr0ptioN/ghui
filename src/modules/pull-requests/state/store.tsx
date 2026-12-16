import { createContext, useContext, useLayoutEffect, useRef, type ComponentProps, type MutableRefObject, type ReactNode } from "react"
import { useStore } from "zustand"
import { createStore, type StoreApi } from "zustand/vanilla"
import { shallow } from "zustand/shallow"
import type { ScrollBoxRenderable } from "@opentui/core"
import type { IssueItem, PullRequestComment, PullRequestItem } from "@/domain.js"
import type { ThemeId } from "@/libs/theme/index.js"
import type { CommentLoadState } from "@/modules/items/comments/loadState.js"
import type { DetailCommentsStatus, DetailPlaceholderContent } from "@/modules/items/detail/DetailsPane.js"
import type { PullRequestList } from "@/modules/pull-requests/ui/PullRequestList.js"

export interface PullRequestSurfaceStoreState {
	environment: {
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
		placeholder: { detail: DetailPlaceholderContent }
	}
	details: { hydrationError: string | null }
	comments: {
		selectedComments: readonly PullRequestComment[]
		selectedCommentsStatus: DetailCommentsStatus
		selectedCommentsLoadState: CommentLoadState
		commentSubject: IssueItem | PullRequestItem | null
	}
}

const PullRequestSurfaceStoreContext = createContext<StoreApi<PullRequestSurfaceStoreState> | null>(null)

export const PullRequestSurfaceProvider = ({ initialState, children }: { initialState: PullRequestSurfaceStoreState; children: ReactNode }) => {
	const storeRef = useRef<StoreApi<PullRequestSurfaceStoreState> | null>(null)
	if (!storeRef.current) storeRef.current = createStore(() => initialState)
	const store = storeRef.current
	useLayoutEffect(() => {
		store.setState((current) => ({
			environment: {
				appearance: shallow(current.environment.appearance, initialState.environment.appearance) ? current.environment.appearance : initialState.environment.appearance,
				scrollRefs: shallow(current.environment.scrollRefs, initialState.environment.scrollRefs) ? current.environment.scrollRefs : initialState.environment.scrollRefs,
				links: shallow(current.environment.links, initialState.environment.links) ? current.environment.links : initialState.environment.links,
			},
			pullRequest: {
				list: shallow(current.pullRequest.list, initialState.pullRequest.list) ? current.pullRequest.list : initialState.pullRequest.list,
				selection: shallow(current.pullRequest.selection, initialState.pullRequest.selection) ? current.pullRequest.selection : initialState.pullRequest.selection,
				placeholder: shallow(current.pullRequest.placeholder, initialState.pullRequest.placeholder) ? current.pullRequest.placeholder : initialState.pullRequest.placeholder,
			},
			details: shallow(current.details, initialState.details) ? current.details : initialState.details,
			comments: shallow(current.comments, initialState.comments) ? current.comments : initialState.comments,
		}))
	})
	return <PullRequestSurfaceStoreContext.Provider value={store}>{children}</PullRequestSurfaceStoreContext.Provider>
}

export const usePullRequestSurfaceStore = <T,>(selector: (state: PullRequestSurfaceStoreState) => T): T => {
	const store = useContext(PullRequestSurfaceStoreContext)
	if (!store) throw new Error("Pull request feature must be rendered within PullRequestSurfaceProvider")
	return useStore(store, selector)
}
