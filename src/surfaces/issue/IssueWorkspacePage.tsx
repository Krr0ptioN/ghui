import type { ComponentProps } from "react"
import { IssueSurface } from "../IssueSurface.js"

export { issueWorkspacePage } from "./page.js"

export type IssueWorkspacePageProps = ComponentProps<typeof IssueSurface>

/** Issues declares its workspace identity and composes the existing issue surface. */
export const IssueWorkspacePage = (props: IssueWorkspacePageProps) => <IssueSurface {...props} />
