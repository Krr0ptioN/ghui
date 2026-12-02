import { CommentsFeature } from "./pullRequest/comments/CommentsFeature.js"
import { DiffFeatureCompound } from "./pullRequest/diff/DiffFeature.js"
import { DetailsFeature } from "./pullRequest/details/DetailsFeature.js"
import { DetailsPreviewFeature } from "./pullRequest/details/DetailsPreviewFeature.js"
import { PullRequestListFeature } from "./pullRequest/list/PullRequestListFeature.js"
import { RunsFeatureCompound } from "./pullRequest/runs/RunsFeature.js"
import { SplitFeature } from "./pullRequest/split/SplitFeature.js"
import { PullRequestSurfaceProvider } from "./pullRequest/store.js"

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
