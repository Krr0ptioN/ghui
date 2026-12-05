import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { act } from "react"
import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
import { RegistryProvider } from "@effect/atom-react"
import { WorkspaceTabs } from "../src/ui/WorkspaceTabs.js"
import { Tabs } from "../src/ui/tabs/index.js"
import {
	createWorkspacePageRegistry,
	registerPage,
	workspacePageTabMetadata,
	unregisterPage,
	setWorkspacePagePath,
	resetNestedWorkspacePathForViewChange,
	setWorkspacePageRegistration,
	moveToWorkspacePageSibling,
	goToWorkspacePageParent,
	workspacePageBreadcrumbsAtom,
	visibleWorkspacePagePathAtom,
	normalizeWorkspacePagePath,
	type WorkspacePageId,
	visibleWorkspacePagesAtom,
	workspacePageRegistryAtom,
	activeWorkspacePageIdAtom,
	type WorkspacePage,
} from "../src/workspace/pageRegistry.js"
import { activeWorkspacePageAtom, workspaceScopeAtom } from "../src/workspace/atoms.js"
import { detailFullViewAtom } from "../src/ui/detail/atoms.js"
import { diffFullViewAtom } from "../src/ui/diff/atoms.js"
import { reviewResumePullRequestAtom } from "../src/ui/pullRequests/atoms.js"
import { setWorkspaceScopeAndEnsureVisiblePage } from "../src/workspace/pageRegistry.js"
import { WorkspaceLayoutProvider, type WorkspaceLayoutState } from "../src/workspace/WorkspaceLayoutContext.js"
import { pullRequestWorkspacePage } from "../src/surfaces/pullRequest/page.js"
import { repoWorkspacePage } from "../src/surfaces/repo/page.js"
import { issueWorkspacePage } from "../src/surfaces/issue/page.js"
import { reviewsWorkspacePage } from "../src/surfaces/reviews/page.js"
import { availableWorkspacePage, nextWorkspacePage } from "../src/workspace/pageRegistry.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("WorkspaceTabs", () => {
	test("cycles visible registered page IDs and selects an available page", () => {
		const repositoryPages = ["pullRequests", "issues", "reviews"] as const
		expect(nextWorkspacePage("pullRequests", 1, repositoryPages)).toBe("issues")
		expect(nextWorkspacePage("reviews", 1, repositoryPages)).toBe("pullRequests")
		expect(nextWorkspacePage("repos", 1, repositoryPages)).toBe("pullRequests")
		expect(availableWorkspacePage("repos", repositoryPages)).toBe("pullRequests")
		expect(availableWorkspacePage("issues", repositoryPages)).toBe("issues")
		expect(availableWorkspacePage("repos", [])).toBeNull()
	})

	test("Repos page owns its identity and tab metadata", () => {
		expect(repoWorkspacePage).toEqual({ id: "repos", title: "REPOS", order: 0, scope: "user", countKey: "repos" })
		expect(createWorkspacePageRegistry().get("repos")).toBe(repoWorkspacePage)
	})

	test("Pull Requests page owns its identity and tab metadata", () => {
		expect(pullRequestWorkspacePage).toEqual({ id: "pullRequests", title: "PULL REQUESTS", order: 1, scope: "both", countKey: "pullRequests" })
		expect(createWorkspacePageRegistry().get("pullRequests")).toBe(pullRequestWorkspacePage)
	})

	test("Issues page owns its identity and tab metadata", () => {
		expect(issueWorkspacePage).toEqual({ id: "issues", title: "ISSUES", order: 2, scope: "both", countKey: "issues" })
		expect(createWorkspacePageRegistry().get("issues")).toBe(issueWorkspacePage)
	})

	test("Reviews page owns its identity, availability, and count metadata", () => {
		expect(reviewsWorkspacePage).toEqual({ id: "reviews", title: "REVIEWS", order: 3, scope: "both", countKey: "reviews" })
		expect(createWorkspacePageRegistry().get("reviews")).toBe(reviewsWorkspacePage)
	})

	test("registry registration is idempotent, updates metadata, and stale cleanup preserves replacements", () => {
		const original: WorkspacePage = { id: "issues", title: "ISSUES", order: 2, scope: "both" }
		const replacement: WorkspacePage = { ...original, title: "TRACKERS", order: 1 }
		const initial = createWorkspacePageRegistry([original])
		expect(registerPage(initial, original)).toBe(initial)
		const updated = registerPage(initial, replacement)
		expect(updated.get("issues")).toEqual(replacement)
		expect(unregisterPage(updated, "issues", original)).toBe(updated)
		expect(unregisterPage(updated, "issues", replacement).has("issues")).toBe(false)
	})

	test("tab metadata joins declared count keys to current owner values", () => {
		const metadata = workspacePageTabMetadata([{ id: "issues", title: "Issues", order: 1, scope: "both", countKey: "issues" }], { issues: "12+" })
		expect(metadata).toEqual([{ id: "issues", title: "Issues", order: 1, scope: "both", countKey: "issues", count: "12+" }])
	})

	test("visible registry pages follow declared order and scope", async () => {
		const registry = AtomRegistry.make()
		registry.set(
			workspacePageRegistryAtom,
			createWorkspacePageRegistry([
				{ id: "issues", title: "Issues", order: 2, scope: "both" },
				{ id: "repos", title: "Repos", order: 0, scope: "user" },
				{ id: "reviews", title: "Reviews", order: 1, scope: "repository" },
			]),
		)
		const userPages = registry.get(visibleWorkspacePagesAtom)
		expect(userPages.map(({ id }) => id)).toEqual(["repos", "issues"])
		registry.set(workspaceScopeAtom, { _tag: "Repository", repository: "owner/repo" })
		const repositoryPages = registry.get(visibleWorkspacePagesAtom)
		expect(repositoryPages.map(({ id }) => id)).toEqual(["reviews", "issues"])
	})

	test("scope transitions keep the active page visible and preserve valid pages", () => {
		const registry = AtomRegistry.make()
		registry.set(activeWorkspacePageAtom, ["repos"])

		setWorkspaceScopeAndEnsureVisiblePage(registry, { _tag: "Repository", repository: "owner/repo" }, () => {})
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests"])
		expect(registry.get(visibleWorkspacePagesAtom).map(({ id }) => id)).toContain(registry.get(activeWorkspacePageAtom)[0])

		registry.set(activeWorkspacePageAtom, ["issues"])
		setWorkspaceScopeAndEnsureVisiblePage(registry, { _tag: "User" }, () => {})
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["issues"])
		expect(registry.get(visibleWorkspacePagesAtom).map(({ id }) => id)).toContain(registry.get(activeWorkspacePageAtom)[0])
	})

	test("selects nested paths, derives breadcrumbs, and navigates siblings and parent", () => {
		const registry = AtomRegistry.make()
		expect(setWorkspacePagePath(registry, "pullRequestChanges")).toBe(true)
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests", "pullRequestChanges"])
		expect(registry.get(visibleWorkspacePagePathAtom)).toEqual(["pullRequests", "pullRequestChanges"])
		expect(registry.get(activeWorkspacePageIdAtom)).toBe("pullRequests")
		expect(registry.get(workspacePageBreadcrumbsAtom).map(({ id }) => id)).toEqual(["pullRequests", "pullRequestChanges"])
		expect(moveToWorkspacePageSibling(registry, -1)).toBe(true)
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests", "pullRequestChecks"])
		expect(moveToWorkspacePageSibling(registry, -1)).toBe(true)
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests", "pullRequestCommits"])
		expect(moveToWorkspacePageSibling(registry, -1)).toBe(true)
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests", "pullRequestSummary"])
		expect(goToWorkspacePageParent(registry)).toBe(true)
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests"])
	})

	test("resets nested page selection when switching PR queue views", () => {
		const registry = AtomRegistry.make()
		setWorkspacePagePath(registry, "pullRequestChanges")
		expect(resetNestedWorkspacePathForViewChange(registry)).toBe(true)
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests"])
	})

	test("registration cleanup falls back from a removed active child and ignores stale cleanup", () => {
		const registry = AtomRegistry.make()
		const child: WorkspacePage = { id: "pullRequestSummary", title: "Summary v2", order: 0, scope: "both", parent: "pullRequests" }
		const cleanup = setWorkspacePageRegistration(registry, child, () => {})
		setWorkspacePagePath(registry, "pullRequestSummary")
		const newer: WorkspacePage = { ...child, title: "Summary latest" }
		registry.set(detailFullViewAtom, true)
		const cleanupNewer = setWorkspacePageRegistration(registry, newer, () => {
			registry.set(detailFullViewAtom, false)
			registry.set(diffFullViewAtom, false)
		})
		cleanup()
		expect(registry.get(workspacePageRegistryAtom).get("pullRequestSummary")).toEqual(newer)
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests", "pullRequestSummary"])
		cleanupNewer()
		expect(registry.get(workspacePageRegistryAtom).has("pullRequestSummary")).toBe(false)
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests"])
		expect(registry.get(detailFullViewAtom)).toBe(false)
		expect(registry.get(diffFullViewAtom)).toBe(false)
	})

	test("idempotent page registration cleanup cannot unregister the existing page", () => {
		const registry = AtomRegistry.make()
		const existing = registry.get(workspacePageRegistryAtom).get("pullRequestSummary")!
		const cleanup = setWorkspacePageRegistration(registry, { ...existing }, () => {})
		cleanup()
		expect(registry.get(workspacePageRegistryAtom).get("pullRequestSummary")).toBe(existing)
	})

	test("scope fallback keeps the nearest available ancestor", () => {
		const registry = AtomRegistry.make()
		const child: WorkspacePage = { id: "pullRequestSummary", title: "Summary", order: 0, scope: "user", parent: "pullRequests" }
		registry.set(workspacePageRegistryAtom, createWorkspacePageRegistry([...createWorkspacePageRegistry().values()].map((page) => (page.id === child.id ? child : page))))
		setWorkspacePagePath(registry, "pullRequestSummary")
		registry.set(detailFullViewAtom, true)
		setWorkspaceScopeAndEnsureVisiblePage(registry, { _tag: "Repository", repository: "owner/repo" }, () => {
			registry.set(detailFullViewAtom, false)
			registry.set(diffFullViewAtom, false)
		})
		expect(registry.get(activeWorkspacePageAtom)).toEqual(["pullRequests"])
		expect(registry.get(detailFullViewAtom)).toBe(false)
		expect(registry.get(diffFullViewAtom)).toBe(false)
	})

	test("falls back to the configured default when no path ancestor remains", () => {
		expect(normalizeWorkspacePagePath(["removed" as WorkspacePageId], createWorkspacePageRegistry(), false)).toEqual(["pullRequests"])
	})

	test("renders registered tabs with owner counts and fills the available row", async () => {
		const setup = await createTestRenderer({ width: 60, height: 2 })
		const root = createRoot(setup.renderer)
		const layoutState = {
			showScrollbars: false,
			layout: { contentWidth: 61 },
			derivations: { workspaceTabCounts: { pullRequests: 12, issues: 4 } },
		} as WorkspaceLayoutState
		act(() => {
			root.render(
				<RegistryProvider initialValues={[[workspacePageRegistryAtom, createWorkspacePageRegistry()]]}>
					<WorkspaceLayoutProvider initialState={layoutState}>
						<WorkspaceTabs activePageId="pullRequests" onSelect={() => {}} />
					</WorkspaceLayoutProvider>
				</RegistryProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		const frame = setup.captureCharFrame()
		const rows = frame.split("\n")
		const row = rows[0] ?? ""
		const underline = rows[1] ?? ""
		expect(row).toContain("PULL REQUESTS 12")
		expect(row).toContain("ISSUES 4")
		expect(row).not.toContain("CODE")
		expect(row).not.toContain("│")
		expect(underline).toContain("━━")
		expect(row.length).toBe(60)
		expect(frame).not.toContain("CHANGES")

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("renders global and Pull Request detail tabs as separate GitHub-style rows", async () => {
		const setup = await createTestRenderer({ width: 60, height: 4 })
		const root = createRoot(setup.renderer)
		const layoutState = {
			showScrollbars: false,
			layout: { contentWidth: 60 },
			derivations: { workspaceTabCounts: { pullRequests: 12, issues: 4 } },
		} as WorkspaceLayoutState
		act(() => {
			root.render(
				<RegistryProvider
					initialValues={[
						[workspacePageRegistryAtom, createWorkspacePageRegistry()],
						[activeWorkspacePageAtom, ["pullRequests", "pullRequestSummary"]],
					]}
				>
					<WorkspaceLayoutProvider initialState={layoutState}>
						<WorkspaceTabs activePageId="pullRequests" onSelect={() => {}} onSelectPage={() => {}} />
					</WorkspaceLayoutProvider>
				</RegistryProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		const rows = setup.captureCharFrame().split("\n")
		expect(rows[0]).toContain("PULL REQUESTS 12")
		expect(rows[0]).not.toContain("CODE")
		expect(rows[1]).toContain("━━")
		expect(rows[2]).toContain("BACK")
		expect(rows[2]).toContain("OVERVIEW")
		expect(rows[2]).toContain("COMMITS")
		expect(rows[2]).toContain("CHECKS")
		expect(rows[2]).toContain("CHANGES")
		expect(rows[2]).not.toContain("PULL REQUESTS /")
		expect(rows[2]).not.toContain("SUMMARY")
		expect(rows[3]).toContain("━━")

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("shows numbered detail shortcuts and a selectable PR context crumb", async () => {
		const setup = await createTestRenderer({ width: 80, height: 4 })
		const root = createRoot(setup.renderer)
		const layoutState = {
			showScrollbars: false,
			layout: { contentWidth: 80 },
			derivations: { workspaceTabCounts: {} },
		} as WorkspaceLayoutState
		const pullRequest = {
			repository: "owner/repo",
			author: "kit",
			headRefOid: "abc",
			headRefName: "feature",
			baseRefName: "main",
			defaultBranchName: "main",
			number: 42,
			title: "Fix breadcrumb context",
			body: "",
			labels: [],
			additions: 1,
			deletions: 0,
			changedFiles: 1,
			state: "open",
			reviewStatus: "none",
			checkStatus: "none",
			checkSummary: null,
			checks: [],
			autoMergeEnabled: false,
			mergeStatus: "unknown",
			detailLoaded: true,
			createdAt: new Date(),
			updatedAt: new Date(),
			closedAt: null,
			url: "https://github.com/owner/repo/pull/42",
		}
		act(() => {
			root.render(
				<RegistryProvider
					initialValues={[
						[workspacePageRegistryAtom, createWorkspacePageRegistry()],
						[activeWorkspacePageAtom, ["pullRequests", "pullRequestSummary"]],
						[reviewResumePullRequestAtom, pullRequest],
					]}
				>
					<WorkspaceLayoutProvider initialState={layoutState}>
						<WorkspaceTabs activePageId="pullRequests" breadcrumbLabel="‹ #42 Fix breadcrumb context" onSelect={() => {}} onSelectPage={() => {}} />
					</WorkspaceLayoutProvider>
				</RegistryProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		const rows = setup.captureCharFrame().split("\n")
		expect(rows[2]).toContain("#42 Fix breadcrumb context")
		expect(rows[2]).not.toContain("PULL REQUESTS /")
		expect(rows[2]).toContain("1 OVERVIEW")
		expect(rows[2]).toContain("2 COMMITS")
		expect(rows[2]).toContain("3 CHECKS")
		expect(rows[2]).toContain("4 CHANGES")

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("compound parts expose selected state for custom trigger and content rendering", async () => {
		const setup = await createTestRenderer({ width: 24, height: 3 })
		const root = createRoot(setup.renderer)
		act(() => {
			root.render(
				<Tabs.Root defaultValue="issues" variant="custom" styles={{ custom: { activeColor: () => "#ff0000" } }}>
					<Tabs.List width={24}>
						<Tabs.Trigger value="pulls">Pulls</Tabs.Trigger>
						<Tabs.Trigger value="issues" render={(state) => <text fg={state.style.activeColor()}>{state.selected ? "[Issues]" : "Issues"}</text>} />
					</Tabs.List>
					<Tabs.Content value="issues">
						<text>Issue panel</text>
					</Tabs.Content>
					<Tabs.Content value="pulls">
						<text>Pull request panel</text>
					</Tabs.Content>
				</Tabs.Root>,
			)
		})
		await act(async () => setup.renderOnce())

		const frame = setup.captureCharFrame()
		expect(frame).toContain("[Issues]")
		expect(frame).toContain("Pulls")
		expect(frame).toContain("Issue panel")
		expect(frame).not.toContain("Pull request panel")

		act(() => root.unmount())
		setup.renderer.destroy()
	})
})
