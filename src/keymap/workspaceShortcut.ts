import type { WorkspacePageId, WorkspacePagePath, WorkspaceTopLevelPageId } from "../workspace/pageRegistry.js"

export const canUseWorkspaceShortcuts = (state: {
	readonly modalActive: boolean
	readonly themeModalActive: boolean
	readonly filterMode: boolean
	readonly commentsViewActive: boolean
	readonly nestedPullRequestPage: boolean
	readonly detailFullView: boolean
	readonly diffFullView: boolean
	readonly runsFullView: boolean
}): boolean =>
	!state.modalActive &&
	!state.themeModalActive &&
	!state.filterMode &&
	!state.commentsViewActive &&
	(state.nestedPullRequestPage || (!state.detailFullView && !state.diffFullView && !state.runsFullView))

export const selectWorkspaceShortcut = (
	index: number,
	activePath: WorkspacePagePath,
	visiblePages: readonly WorkspaceTopLevelPageId[],
	activePageId: WorkspaceTopLevelPageId,
	visiblePullRequestPages: readonly WorkspacePageId[],
	switchTopLevelPage: (page: WorkspaceTopLevelPageId) => void,
	switchPage: (page: WorkspacePageId) => void,
): void => {
	if (activePath[0] === "pullRequests" && activePath.length > 1) {
		const page = visiblePullRequestPages[index]
		if (page) switchPage(page)
		return
	}
	switchTopLevelPage(visiblePages[index] ?? activePageId)
}

export const workspaceShortcutIndex = (keyText: string | null, enabled: boolean): number | null => {
	if (!enabled || !/^[1-4]$/.test(keyText ?? "")) return null
	return Number(keyText) - 1
}
