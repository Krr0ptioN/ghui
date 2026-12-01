import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from "react"
import type { DiffRenderable, ScrollBoxRenderable } from "@opentui/core"
import type { DiffCommentSide, PullRequestReviewComment } from "../../../domain.js"
import type { ThemeId } from "../../../ui/colors.js"
import type { DiffView, DiffWhitespaceMode, DiffWrapMode, PullRequestDiffState, StackedDiffCommentAnchor, StackedDiffFilePatch, DiffFilePatch } from "../../../ui/diff.js"
import type { ChangedFileSearchResult } from "../../../ui/modals/shared.js"
import { useStore } from "zustand"
import { createStore, type StoreApi } from "zustand/vanilla"
import { shallow } from "zustand/shallow"

export interface DiffFeatureState {
	diffFullView: boolean
	displayedDiffState: PullRequestDiffState | undefined
	stackedDiffFiles: readonly StackedDiffFilePatch[]
	diffScrollTop: number
	effectiveDiffRenderView: DiffView
	diffWhitespaceMode: DiffWhitespaceMode
	diffWrapMode: DiffWrapMode
	selectedDiffCommentAnchor: StackedDiffCommentAnchor | null
	selectedDiffCommentLabel: string | null
	selectedDiffCommentThread: readonly PullRequestReviewComment[]
	selectDiffCommentLine: (renderLine: number, side: DiffCommentSide | null) => void
	setDiffRenderableRef: (index: number, diff: DiffRenderable | null) => void
	diffScrollRef: { current: ScrollBoxRenderable | null }
	loadingIndicator: string
	themeId: ThemeId
	themeGeneration: number
	showScrollbar: boolean
	contentWidth: number
	height: number
	filePanel: DiffFilePanelState
}

export interface DiffFilePanelState {
	visible: boolean
	width: number
	diffPaneWidth: number
	files: readonly DiffFilePatch[]
	currentFileIndex: number
	pickerActive: boolean
	pickerQuery: string
	pickerSelectedIndex: number
	pickerResults: readonly ChangedFileSearchResult[]
	onSelectFile: (index: number) => void
}

const DiffFeatureStoreContext = createContext<StoreApi<DiffFeatureState> | null>(null)

export const DiffFeatureProvider = ({ initialState, children }: { initialState: DiffFeatureState; children: ReactNode }) => {
	const storeRef = useRef<StoreApi<DiffFeatureState> | null>(null)
	if (!storeRef.current) storeRef.current = createStore(() => initialState)
	const store = storeRef.current
	useLayoutEffect(() => {
		store.setState((current) => {
			const next = {
				...initialState,
				filePanel: shallow(current.filePanel, initialState.filePanel) ? current.filePanel : initialState.filePanel,
			}
			return shallow(current, next) ? current : next
		})
	})
	return <DiffFeatureStoreContext.Provider value={store}>{children}</DiffFeatureStoreContext.Provider>
}

export const useDiffFeatureStore = <T,>(selector: (state: DiffFeatureState) => T): T => {
	const store = useContext(DiffFeatureStoreContext)
	if (!store) throw new Error("Diff feature must be rendered within DiffFeature.Provider")
	return useStore(store, selector)
}
