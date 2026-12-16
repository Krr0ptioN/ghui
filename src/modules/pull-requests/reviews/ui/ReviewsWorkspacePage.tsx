import type { ComponentProps } from "react"
import { useAtomValue } from "@effect/atom-react"
import { ReviewsSurface } from "@/modules/pull-requests/reviews/ui/ReviewsSurface.js"
import type { WorkspacePageKeymapProps } from "@/app/shell/WorkspaceKeymap.js"
import { reviewsWorkspacePageCountAtom } from "@/modules/pull-requests/reviews/page.js"
import { WorkspacePage } from "@/app/router/WorkspacePage.js"

export { reviewsWorkspacePage } from "@/modules/pull-requests/reviews/page.js"

export type ReviewsWorkspacePageProps = ComponentProps<typeof ReviewsSurface> & {
	readonly keymapProps?: WorkspacePageKeymapProps
}

/** Reviews declares its workspace identity and composes the existing inbox. */
export const ReviewsWorkspacePage = (props: ReviewsWorkspacePageProps) => {
	const count = useAtomValue(reviewsWorkspacePageCountAtom)
	return (
		<WorkspacePage.Root>
			<WorkspacePage.Keymap keymapProps={props.keymapProps} activeListLength={count} />
			<ReviewsSurface width={props.width} height={props.height} onResume={props.onResume} />
		</WorkspacePage.Root>
	)
}
