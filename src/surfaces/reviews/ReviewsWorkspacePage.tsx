import type { ComponentProps } from "react"
import { ReviewsSurface } from "@/surfaces/ReviewsSurface.js"
import { useAtomValue } from "@effect/atom-react"
import { WorkspaceKeymap } from "@/surfaces/WorkspaceKeymap.js"
import type { WorkspacePageKeymapProps } from "@/surfaces/WorkspaceKeymap.js"
import { reviewsWorkspacePageCountAtom } from "@/surfaces/reviews/page.js"
import { visibleWorkspacePagesAtom } from "@/workspace/pageRegistry.js"
import { selectWorkspaceTabShortcut } from "@/workspace/pageShortcuts.js"

export { reviewsWorkspacePage } from "@/surfaces/reviews/page.js"

export type ReviewsWorkspacePageProps = ComponentProps<typeof ReviewsSurface> & {
	readonly keymapProps?: WorkspacePageKeymapProps
}

/** Reviews declares its workspace identity and composes the existing inbox. */
export const ReviewsWorkspacePage = (props: ReviewsWorkspacePageProps) => {
	const count = useAtomValue(reviewsWorkspacePageCountAtom)
	const workspacePages = useAtomValue(visibleWorkspacePagesAtom)
	const onWorkspaceShortcut = (key: string) =>
		selectWorkspaceTabShortcut(
			key,
			workspacePages.map((page) => page.id),
			props.keymapProps?.switchWorkspaceTopLevelPage ?? (() => {}),
		)
	return (
		<>
			{props.keymapProps ? (
				<WorkspaceKeymap
					{...props.keymapProps}
					pageCapabilities={{
						detailFullView: false,
						canScrollDetailPreview: false,
						setSelectedIndex: () => {},
						pullRequestCommitsActive: false,
						nestedPage: false,
						diffFullView: false,
						runsFullView: false,
						suppressWorkspaceShortcuts: false,
						onWorkspaceShortcut,
					}}
					activeListLength={count}
					openActiveListSelection={() => {}}
					stepSelected={() => {}}
					stepSelectedUp={() => {}}
					stepSelectedDown={() => {}}
					stepSelectedUpWrap={() => {}}
					stepSelectedDownWithLoadMore={() => {}}
					moveSelectedToPreviousGroup={() => {}}
					moveSelectedToNextGroup={() => {}}
				/>
			) : null}
			<ReviewsSurface width={props.width} height={props.height} onResume={props.onResume} />
		</>
	)
}
