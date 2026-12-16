import { CommentsFeature } from "@/modules/pull-requests/ui/comments/CommentsFeature.js"
import { DiffFeatureCompound } from "@/modules/pull-requests/ui/diff/DiffFeature.js"
import { DetailsFeature } from "@/modules/pull-requests/ui/details/DetailsFeature.js"
import { DetailsPreviewFeature } from "@/modules/pull-requests/ui/details/DetailsPreviewFeature.js"
import { PullRequestListFeature } from "@/modules/pull-requests/ui/list/PullRequestListFeature.js"
import { RunsFeatureCompound } from "@/modules/pull-requests/ui/runs/RunsFeature.js"
import { SplitFeature } from "@/modules/pull-requests/ui/split/SplitFeature.js"
import { PullRequestSurfaceProvider } from "@/modules/pull-requests/state/store.js"

const PullRequestSurfaceRoot = ({ children }: { children: ReactNode }) => <>{children}</>

export const PullRequestSurface = Object.assign(PullRequestSurfaceRoot, {
	Provider: PullRequestSurfaceProvider,
	Comments: CommentsFeature,
	Runs: RunsFeatureCompound,
	Diff: DiffFeatureCompound,
	Details: DetailsFeature,
	Preview: DetailsPreviewFeature,
	List: PullRequestListFeature,
	Split: SplitFeature,
})
import type { ReactNode } from "react"
