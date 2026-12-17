import { useAtomValue } from "@effect/atom-react"
import { createContext, useContext, type ReactNode } from "react"
import { workspacePageAvailableReasonAtom, type WorkspacePageId } from "@/app/router/pageRegistry.js"

interface WorkspaceContextValue {
	readonly activePage: WorkspacePageId
	readonly isAvailable: boolean
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export const useWorkspace = (part = "Consumer"): WorkspaceContextValue => {
	const value = useContext(WorkspaceContext)
	if (!value) throw new Error(`Workspace.${part} must be rendered inside Workspace.Root`)
	return value
}

export interface WorkspacePageProps {
	readonly id: WorkspacePageId
	readonly children: ReactNode
}

const Page = ({ id, children }: WorkspacePageProps) => {
	const workspace = useWorkspace("Page")
	if (!workspace.isAvailable || workspace.activePage !== id) return null
	return <>{children}</>
}

const Root = ({ activePage, children }: { readonly activePage: WorkspacePageId; readonly children: ReactNode }) => {
	const unavailableReason = useAtomValue(workspacePageAvailableReasonAtom(activePage))
	return <WorkspaceContext.Provider value={{ activePage, isAvailable: unavailableReason === null }}>{children}</WorkspaceContext.Provider>
}

/** Composes registered page bodies via context while leaving navigation state with its existing owner. */
export const Workspace = Object.assign(Root, { Root, Page })
