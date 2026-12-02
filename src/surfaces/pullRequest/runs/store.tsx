import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from "react"
import { useStore } from "zustand"
import { createStore, type StoreApi } from "zustand/vanilla"
import { shallow } from "zustand/shallow"
import type { RunsViewModel } from "../../../hooks/useRunsView.js"

export type RunsFeatureState = Omit<RunsViewModel, "runsFullView">

const createRunsFeatureState = (view: RunsViewModel): RunsFeatureState => ({
	ctx: view.ctx,
	inDetail: view.inDetail,
	runsState: view.runsState,
	detailState: view.detailState,
	runsSelection: view.runsSelection,
	detailSelection: view.detailSelection,
	detailRows: view.detailRows,
	selectRow: view.selectRow,
	activateRow: view.activateRow,
})

const RunsFeatureStoreContext = createContext<StoreApi<RunsFeatureState> | null>(null)

export const RunsFeatureProvider = ({ initialState, children }: { initialState: RunsViewModel; children: ReactNode }) => {
	const state = createRunsFeatureState(initialState)
	const storeRef = useRef<StoreApi<RunsFeatureState> | null>(null)
	if (!storeRef.current) storeRef.current = createStore(() => state)
	const store = storeRef.current
	useLayoutEffect(() => {
		store.setState((current) => (shallow(current, state) ? current : state))
	}, [store, state])
	return <RunsFeatureStoreContext.Provider value={store}>{children}</RunsFeatureStoreContext.Provider>
}

export const useRunsFeatureStore = <T,>(selector: (state: RunsFeatureState) => T): T => {
	const store = useContext(RunsFeatureStoreContext)
	if (!store) throw new Error("Runs feature must be rendered within RunsFeature.Provider")
	return useStore(store, selector)
}
