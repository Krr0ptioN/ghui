import { CommentsFeature } from "@/surfaces/pullRequest/comments/CommentsFeature.js"
import { DiffFeatureCompound } from "@/surfaces/pullRequest/diff/DiffFeature.js"
import { DetailsFeature } from "@/surfaces/pullRequest/details/DetailsFeature.js"
import { DetailsPreviewFeature } from "@/surfaces/pullRequest/details/DetailsPreviewFeature.js"
import { PullRequestListFeature } from "@/surfaces/pullRequest/list/PullRequestListFeature.js"
import { RunsFeatureCompound } from "@/surfaces/pullRequest/runs/RunsFeature.js"
import { SplitFeature } from "@/surfaces/pullRequest/split/SplitFeature.js"
import { PullRequestSurfaceProvider } from "@/surfaces/pullRequest/store.js"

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
