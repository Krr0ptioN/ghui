import type { ItemKind, ItemListInput, ItemListMode } from "@/libs/items/query.js"

export class IllegalQueryError extends Error {
	readonly _tag = "IllegalQueryError"
	constructor(message: string) {
		super(message)
		this.name = "IllegalQueryError"
	}
}

const kindQualifier = (kind: ItemKind) => (kind === "pullRequest" ? "is:pr" : "is:issue")

const modeQualifier = (mode: ItemListMode): string | null => {
	switch (mode) {
		case "all":
			return null
		case "authored":
			return "author:@me"
		case "assigned":
			return "assignee:@me"
		case "mentioned":
			return "mentions:@me"
		case "review":
			return "review-requested:@me"
	}
}

// GitHub search is global, so unscoped all queries are rejected.
export const searchQualifier = (input: ItemListInput): string => {
	if (input.mode === "all" && input.repository === null) {
		throw new IllegalQueryError('mode "all" requires a repository; got null for kind=' + input.kind)
	}
	const parts: string[] = [kindQualifier(input.kind)]
	const peopleQualifier = modeQualifier(input.mode)
	if (peopleQualifier !== null) parts.push(peopleQualifier)
	if (input.repository !== null) parts.push(`repo:${input.repository}`)
	parts.push("is:open", "archived:false", "sort:updated-desc")
	return parts.join(" ")
}
