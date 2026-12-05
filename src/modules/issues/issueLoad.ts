import type { IssueItem } from "@/domain.js"
import type { ItemLoad } from "@/libs/items/load.js"
import type { IssueView } from "@/modules/issues/issueViews.js"

export type IssueLoad = ItemLoad<IssueView, IssueItem>
