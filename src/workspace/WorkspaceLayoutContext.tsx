import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from "react"
import { useStore } from "zustand"
import { createStore, type StoreApi } from "zustand/vanilla"
import { shallow } from "zustand/shallow"
import type { WorkspaceDerivations } from "@/workspace/derivations.js"
import type { WorkspaceLayout } from "@/workspace/layout.js"

/** Render snapshot of geometry and sizing derived by the app shell for one workspace subtree. */
export interface WorkspaceLayoutState {
	readonly showScrollbars: boolean
	readonly layout: WorkspaceLayout
	readonly derivations: WorkspaceDerivations
}

const WorkspaceLayoutContext = createContext<StoreApi<WorkspaceLayoutState> | null>(null)

export const WorkspaceLayoutProvider = ({ initialState, children }: { readonly initialState: WorkspaceLayoutState; readonly children: ReactNode }) => {
	const storeRef = useRef<StoreApi<WorkspaceLayoutState> | null>(null)
	if (!storeRef.current) storeRef.current = createStore(() => initialState)
	const store = storeRef.current

	useLayoutEffect(() => {
		store.setState((current) => {
			const next = {
				showScrollbars: initialState.showScrollbars,
				layout: shallow(current.layout, initialState.layout) ? current.layout : initialState.layout,
				derivations: shallow(current.derivations, initialState.derivations) ? current.derivations : initialState.derivations,
			}
			return shallow(current, next) ? current : next
		})
	})

	return <WorkspaceLayoutContext.Provider value={store}>{children}</WorkspaceLayoutContext.Provider>
}

export const useWorkspaceLayout = <T,>(selector: (state: WorkspaceLayoutState) => T): T => {
	const store = useContext(WorkspaceLayoutContext)
	if (!store) throw new Error("Workspace surface must be rendered within WorkspaceLayoutProvider")
	return useStore(store, selector)
}
