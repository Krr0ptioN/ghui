import { createContext, useContext, useRef, type ReactNode } from "react"
import { useStore } from "zustand"
import { createStore, type StoreApi } from "zustand/vanilla"
import { useAtomValue } from "@effect/atom-react"
import { activeWorkspacePageIdAtom } from "../../workspace/pageRegistry.js"

export interface ItemState {
	readonly commentsViewActive: boolean
	readonly commentsViewSelection: number
	readonly issueDetailFullView: boolean
	setCommentsViewActive: (active: boolean) => void
	setCommentsViewSelection: (selection: number | ((current: number) => number)) => void
	setIssueDetailFullView: (active: boolean) => void
}

const ItemStateContext = createContext<StoreApi<ItemState> | null>(null)

const createItemStateStore = () =>
	createStore<ItemState>()((set) => ({
		commentsViewActive: false,
		commentsViewSelection: 0,
		issueDetailFullView: false,
		setCommentsViewActive: (commentsViewActive) => set({ commentsViewActive }),
		setCommentsViewSelection: (selection) => set((state) => ({ commentsViewSelection: typeof selection === "function" ? selection(state.commentsViewSelection) : selection })),
		setIssueDetailFullView: (issueDetailFullView) => set({ issueDetailFullView }),
	}))

export const ItemStateProvider = ({ children }: { readonly children: ReactNode }) => {
	const storeRef = useRef<StoreApi<ItemState> | null>(null)
	if (storeRef.current === null) storeRef.current = createItemStateStore()
	return <ItemStateContext.Provider value={storeRef.current}>{children}</ItemStateContext.Provider>
}

/** Selects Item state only while PR or Issue pages are active. */
export const WorkspacePageStateProvider = ({ children }: { readonly children: ReactNode }) => {
	const activePage = useAtomValue(activeWorkspacePageIdAtom)
	const emptyStoreRef = useRef<StoreApi<ItemState> | null>(null)
	if (emptyStoreRef.current === null) emptyStoreRef.current = createItemStateStore()
	if (activePage === "pullRequests" || activePage === "issues") return <ItemStateProvider>{children}</ItemStateProvider>
	return <ItemStateContext.Provider value={emptyStoreRef.current}>{children}</ItemStateContext.Provider>
}

export const useItemStateStore = <T,>(selector: (state: ItemState) => T): T => {
	const store = useContext(ItemStateContext)
	if (!store) throw new Error("Item state must be read within ItemStateProvider")
	return useStore(store, selector)
}

export const useItemStateApi = (): StoreApi<ItemState> => {
	const store = useContext(ItemStateContext)
	if (!store) throw new Error("Item state must be read within ItemStateProvider")
	return store
}
