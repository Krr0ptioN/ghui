import { describe, expect, test } from "bun:test"
import { listNavKeymap, type ListNavCtx } from "../src/keymap/listNav.ts"

describe("workspace page shortcuts", () => {
	test("numeric page shortcuts follow the available registered page order", () => {
		const switched: string[] = []
		const context: ListNavCtx = {
			halfPage: 10,
			visibleCount: 0,
			hasFilter: false,
			activeSurface: "pullRequests",
			surfaces: ["pullRequests", "issues", "reviews"],
			canGoUpWorkspace: true,
			canScrollDetailPreview: false,
			runCommandById: () => {},
			openSelection: () => {},
			openRepositoryPicker: () => {},
			toggleFavoriteRepository: () => {},
			removeSelectedRepository: () => {},
			openFilterModal: () => {},
			goUpWorkspace: () => {},
			switchQueueMode: () => {},
			switchWorkspaceSurface: (page) => switched.push(page),
			cycleWorkspaceSurface: () => {},
			scrollDetailPreviewBy: () => {},
			scrollDetailPreviewTo: () => {},
			clearFilter: () => {},
			stepSelected: () => {},
			stepSelectedUp: () => {},
			stepSelectedDown: () => {},
			stepSelectedUpWrap: () => {},
			stepSelectedDownWithLoadMore: () => {},
			moveSelectedToPreviousGroup: () => {},
			moveSelectedToNextGroup: () => {},
			setSelected: () => {},
		}

		const thirdPageShortcut = listNavKeymap.bindings.find((binding) => binding.meta?.id === "workspace.third")
		expect(thirdPageShortcut).toBeDefined()
		expect(thirdPageShortcut?.sequence[0]?.key).toBe("3")
		thirdPageShortcut?.action(context)
		expect(switched).toEqual(["reviews"])
	})
})
