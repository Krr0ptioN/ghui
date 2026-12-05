import type { PullRequestItem } from "@/modules/pull-requests/domain.js"
import type { ItemLoad } from "@/libs/items/load.js"
import type { PullRequestView } from "@/modules/pull-requests/pullRequestViews.js"

export type PullRequestLoad = ItemLoad<PullRequestView, PullRequestItem>
