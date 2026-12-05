import { useAtomValue } from "@effect/atom-react"
import { Children, isValidElement, type ReactNode } from "react"
import { workspacePageAvailableReasonAtom, type WorkspacePageId } from "@/workspace/pageRegistry.js"

export interface WorkspacePageProps {
	readonly id: WorkspacePageId
	readonly children: ReactNode
}

const Page = (_props: WorkspacePageProps) => null

const Root = ({ activePage, children }: { readonly activePage: WorkspacePageId; readonly children: ReactNode }) => {
	const unavailableReason = useAtomValue(workspacePageAvailableReasonAtom(activePage))
	if (unavailableReason !== null) return null

	const page = Children.toArray(children).find((child) => isValidElement<WorkspacePageProps>(child) && child.type === Page && child.props.id === activePage)
	return isValidElement<WorkspacePageProps>(page) ? page.props.children : null
}

/** Composes registered page bodies while leaving navigation state with its existing owner. */
export const Workspace = Object.assign(Root, { Root, Page })
