import type { WorkspaceTopLevelPageId } from "@/workspace/pageRegistry.js"
import { workspaceShortcutIndex } from "@/keymap/workspaceShortcut.js"

export const selectWorkspaceTabShortcut = (key: string, pages: readonly WorkspaceTopLevelPageId[], switchPage: (page: WorkspaceTopLevelPageId) => void): boolean => {
	const index = workspaceShortcutIndex(key, true)
	if (index === null) return false
	const page = pages[index]
	if (page) switchPage(page)
	return true
}
