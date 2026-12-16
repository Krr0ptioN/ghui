import type { ComponentProps } from "react"
import { useAtom, useAtomValue } from "@effect/atom-react"
import { useListSelectionStepping } from "@/hooks/useListSelectionStepping.js"
import { issueDetailKeymap, issueKeymap } from "@/modules/issues/keymap/index.js"
import { IssueSurface } from "@/modules/issues/ui/IssueSurface.js"
import { useItemStateStore } from "@/modules/items/ItemState.js"
import type { WorkspacePageKeymapProps } from "@/app/shell/WorkspaceKeymap.js"
import { issueListAtom, issueLoadMoreSlotAvailableAtom, loadMoreIssueRowSelectedAtom, selectedIssueIndexAtom } from "@/modules/issues/state/atoms.js"
import { WorkspacePage } from "@/app/router/WorkspacePage.js"

export { issueWorkspacePage } from "@/modules/issues/page.js"

export type IssueWorkspacePageProps = Omit<ComponentProps<typeof IssueSurface>, "detailFullView"> & {
	readonly keymapProps?: WorkspacePageKeymapProps
	readonly onSelectLoadMore: () => void
}

/** Issues declares its workspace identity and composes the existing issue surface. */
export const IssueWorkspacePage = (props: IssueWorkspacePageProps) => {
	const detailFullView = useItemStateStore((state) => state.issueDetailFullView)
	const issues = useAtomValue(issueListAtom)
	const issueLoadMoreSlotAvailable = useAtomValue(issueLoadMoreSlotAvailableAtom)
	const [, setSelectedIssueIndex] = useAtom(selectedIssueIndexAtom)
	const loadMoreSelected = useAtomValue(loadMoreIssueRowSelectedAtom)
	const listNavigation = useListSelectionStepping({
		activeWorkspacePageId: "issues",
		visiblePullRequests: [],
		issues,
		repositoryItems: [],
		loadMoreSlotAvailable: false,
		issueLoadMoreSlotAvailable,
		groupStarts: [],
		getCurrentGroupIndex: () => 0,
		setSelectedIndex: () => {},
		setSelectedIssueIndex,
		setSelectedRepositoryIndex: () => {},
	})

	return (
		<WorkspacePage.Root>
			<WorkspacePage.Keymap
				keymapProps={props.keymapProps}
				pageKeymap={issueKeymap}
				pageDetailKeymap={issueDetailKeymap}
				capabilities={{
					detailFullView,
					canScrollDetailPreview: props.selectedIssue !== null,
					setSelectedIndex: setSelectedIssueIndex,
					suppressWorkspaceShortcuts: detailFullView,
				}}
				activeListLength={issues.length}
				openActiveListSelection={() => (loadMoreSelected ? props.onSelectLoadMore() : props.keymapProps!.runCommandById("detail.open"))}
				listNavigation={listNavigation}
			/>
			<IssueSurface {...props} detailFullView={detailFullView} />
		</WorkspacePage.Root>
	)
}
