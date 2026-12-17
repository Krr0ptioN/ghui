import { createContext, useContext, useRef, type ReactNode } from "react"
import { useStore } from "zustand"
import { createStore, type StoreApi } from "zustand/vanilla"

export interface WorkspaceChromeState {
	readonly diffFullscreen: boolean
	readonly enterDiffFullscreen: () => void
	readonly exitDiffFullscreen: () => void
	readonly toggleDiffFullscreen: () => void
	readonly setDiffFullscreen: (active: boolean) => void
}

const WorkspaceChromeContext = createContext<StoreApi<WorkspaceChromeState> | null>(null)

const createWorkspaceChromeStore = () =>
	createStore<WorkspaceChromeState>()((set) => ({
		diffFullscreen: false,
		enterDiffFullscreen: () => set({ diffFullscreen: true }),
		exitDiffFullscreen: () => set({ diffFullscreen: false }),
		toggleDiffFullscreen: () => set((state) => ({ diffFullscreen: !state.diffFullscreen })),
		setDiffFullscreen: (diffFullscreen) => set({ diffFullscreen }),
	}))

export const WorkspaceChromeProvider = ({ children }: { readonly children: ReactNode }) => {
	const storeRef = useRef<StoreApi<WorkspaceChromeState> | null>(null)
	if (storeRef.current === null) storeRef.current = createWorkspaceChromeStore()
	return <WorkspaceChromeContext.Provider value={storeRef.current}>{children}</WorkspaceChromeContext.Provider>
}

export const useWorkspaceChromeStore = <T,>(selector: (state: WorkspaceChromeState) => T): T => {
	const store = useContext(WorkspaceChromeContext)
	if (!store) throw new Error("Workspace chrome state must be read within WorkspaceChromeProvider")
	return useStore(store, selector)
}

export const useWorkspaceChromeApi = (): StoreApi<WorkspaceChromeState> => {
	const store = useContext(WorkspaceChromeContext)
	if (!store) throw new Error("Workspace chrome state must be read within WorkspaceChromeProvider")
	return store
}
