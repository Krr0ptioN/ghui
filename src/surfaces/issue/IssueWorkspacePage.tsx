import type { ComponentProps } from "react"
import { useAtom, useAtomValue } from "@effect/atom-react"
import { IssueSurface } from "@/surfaces/IssueSurface.js"
import { useItemStateStore } from "@/surfaces/item/ItemState.js"
import { issueListAtom, issueLoadMoreSlotAvailableAtom, loadMoreIssueRowSelectedAtom, selectedIssueIndexAtom } from "@/ui/issues/atoms.js"
import { WorkspaceKeymap } from "@/surfaces/WorkspaceKeymap.js"
import type { WorkspacePageKeymapProps } from "@/surfaces/WorkspaceKeymap.js"
import { useListSelectionStepping } from "@/hooks/useListSelectionStepping.js"
import { issueDetailKeymap, issueKeymap } from "@/modules/issues/keymap/index.js"
import { visibleWorkspacePagesAtom } from "@/workspace/pageRegistry.js"
import { selectWorkspaceTabShortcut } from "@/workspace/pageShortcuts.js"

export { issueWorkspacePage } from "@/surfaces/issue/page.js"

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
	const workspacePages = useAtomValue(visibleWorkspacePagesAtom)
	const onWorkspaceShortcut = (key: string) =>
		selectWorkspaceTabShortcut(
			key,
			workspacePages.map((page) => page.id),
			props.keymapProps?.switchWorkspaceTopLevelPage ?? (() => {}),
		)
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
		<>
			{props.keymapProps ? (
				<WorkspaceKeymap
					{...props.keymapProps}
					pageKeymap={issueKeymap}
					pageDetailKeymap={issueDetailKeymap}
					pageCapabilities={{
						detailFullView,
						canScrollDetailPreview: props.selectedIssue !== null,
						setSelectedIndex: setSelectedIssueIndex,
						pullRequestCommitsActive: false,
						nestedPage: false,
						diffFullView: false,
						runsFullView: false,
						suppressWorkspaceShortcuts: detailFullView,
						onWorkspaceShortcut,
					}}
					activeListLength={issues.length}
					openActiveListSelection={() => (loadMoreSelected ? props.onSelectLoadMore() : props.keymapProps!.runCommandById("detail.open"))}
					{...listNavigation}
				/>
			) : null}
			<IssueSurface {...props} detailFullView={detailFullView} />
		</>
	)
}
