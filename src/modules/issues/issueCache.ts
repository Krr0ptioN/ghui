import type { IssueItem } from "@/domain.js"
import type { ItemPage } from "@/libs/items/query.js"
import { freshItemLoad, nextItemLoadAfterPage } from "@/libs/items/load.js"
import type { IssueLoad } from "@/modules/issues/issueLoad.js"
import type { IssueView } from "@/modules/issues/issueViews.js"

export const freshIssueLoad = (view: IssueView, page: ItemPage<IssueItem>, itemLimit: number, fetchedAt: Date = new Date()): IssueLoad =>
	freshItemLoad(view, page, (items) => items, itemLimit, fetchedAt)

export const nextIssueLoadAfterPage = (current: IssueLoad, page: ItemPage<IssueItem>, prFetchLimit: number, fetchedAt: Date = new Date()): IssueLoad => {
	return nextItemLoadAfterPage(
		current,
		page,
		prFetchLimit,
		(issue) => issue.url,
		(items) => items,
		fetchedAt,
	)
}
