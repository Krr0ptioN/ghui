import type { ComponentProps } from "react"
import { ReviewsSurface } from "../ReviewsSurface.js"

export { reviewsWorkspacePage } from "./page.js"

export type ReviewsWorkspacePageProps = ComponentProps<typeof ReviewsSurface>

/** Reviews declares its workspace identity and composes the existing inbox. */
export const ReviewsWorkspacePage = (props: ReviewsWorkspacePageProps) => <ReviewsSurface {...props} />
