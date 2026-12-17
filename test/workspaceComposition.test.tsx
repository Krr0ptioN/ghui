import { describe, expect, test } from "bun:test"
import { createTestRenderer } from "@opentui/core/testing"
import { createRoot } from "@opentui/react"
import { RegistryProvider } from "@effect/atom-react"
import { RegistryContext, useAtomValue } from "@effect/atom-react"
import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
import { act, useContext } from "react"
import { Workspace } from "@/app/router/Workspace.js"
import { createWorkspacePageRegistry, setWorkspacePageRegistration, workspacePageRegistryAtom } from "@/app/router/pageRegistry.js"
import { runIsolatedProbe } from "@/test/isolatedProbe.js"
import { activeWorkspacePageAtom } from "@/app/router/atoms.js"
import { pullRequestChangesActiveAtom, pullRequestSummaryActiveAtom } from "@/modules/pull-requests/state/pageState.js"

// @ts-expect-error — globalThis.IS_REACT_ACT_ENVIRONMENT
globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe("Workspace composition", () => {
	test("renders only the active registered page body", async () => {
		const setup = await createTestRenderer({ width: 30, height: 2 })
		const root = createRoot(setup.renderer)
		let inactiveRenders = 0
		const InactiveBody = () => {
			inactiveRenders += 1
			return <text>Inactive body</text>
		}

		act(() => {
			root.render(
				<RegistryProvider initialValues={[[workspacePageRegistryAtom, createWorkspacePageRegistry()]]}>
					<Workspace.Root activePage="issues">
						<Workspace.Page id="pullRequests">
							<InactiveBody />
						</Workspace.Page>
						<Workspace.Page id="issues">
							<text>Issue body</text>
						</Workspace.Page>
					</Workspace.Root>
				</RegistryProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		expect(setup.captureCharFrame()).toContain("Issue body")
		expect(setup.captureCharFrame()).not.toContain("Inactive body")
		expect(inactiveRenders).toBe(0)

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("supports wrapped and composed Workspace.Page components via context", async () => {
		const setup = await createTestRenderer({ width: 30, height: 2 })
		const root = createRoot(setup.renderer)
		const CustomPageWrapper = () => (
			<Workspace.Page id="issues">
				<text>Wrapped issue page</text>
			</Workspace.Page>
		)

		act(() => {
			root.render(
				<RegistryProvider initialValues={[[workspacePageRegistryAtom, createWorkspacePageRegistry()]]}>
					<Workspace.Root activePage="issues">
						<CustomPageWrapper />
					</Workspace.Root>
				</RegistryProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		expect(setup.captureCharFrame()).toContain("Wrapped issue page")

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("does not render a page body when its metadata registration is absent", async () => {
		const setup = await createTestRenderer({ width: 30, height: 2 })
		const root = createRoot(setup.renderer)
		let bodyRenders = 0
		const PageBody = () => {
			bodyRenders += 1
			return <text>Unregistered body</text>
		}

		act(() => {
			root.render(
				<RegistryProvider initialValues={[[workspacePageRegistryAtom, createWorkspacePageRegistry([])]]}>
					<Workspace.Root activePage="issues">
						<Workspace.Page id="issues">
							<PageBody />
						</Workspace.Page>
					</Workspace.Root>
				</RegistryProvider>,
			)
		})
		await act(async () => setup.renderOnce())

		expect(setup.captureCharFrame()).not.toContain("Unregistered body")
		expect(bodyRenders).toBe(0)

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("registration fallback clears nested PR mode before the parent page renders", async () => {
		const setup = await createTestRenderer({ width: 40, height: 3 })
		const root = createRoot(setup.renderer)
		let workspaceRegistry: ReturnType<typeof AtomRegistry.make> | undefined
		const CaptureRegistry = () => {
			workspaceRegistry = useContext(RegistryContext)
			useAtomValue(activeWorkspacePageAtom)
			return null
		}
		const PullRequestPageBody = () => {
			const summaryActive = useAtomValue(pullRequestSummaryActiveAtom)
			const changesActive = useAtomValue(pullRequestChangesActiveAtom)
			return <text>{summaryActive ? "Pull Request summary" : changesActive ? "Pull Request changes" : "Pull Request queue"}</text>
		}

		act(() => {
			root.render(
				<RegistryProvider
					initialValues={[
						[workspacePageRegistryAtom, createWorkspacePageRegistry()],
						[activeWorkspacePageAtom, ["pullRequests", "pullRequestSummary"]],
					]}
				>
					<CaptureRegistry />
					<Workspace.Root activePage="pullRequests">
						<Workspace.Page id="pullRequests">
							<PullRequestPageBody />
						</Workspace.Page>
					</Workspace.Root>
				</RegistryProvider>,
			)
		})
		await act(async () => setup.renderOnce())
		expect(setup.captureCharFrame()).toContain("Pull Request summary")
		if (!workspaceRegistry) throw new Error("Expected the workspace registry to be available")

		act(() => {
			workspaceRegistry!.set(activeWorkspacePageAtom, ["pullRequests", "pullRequestSummary"])
			const replacement = { ...workspaceRegistry!.get(workspacePageRegistryAtom).get("pullRequestSummary")!, title: "Summary replacement" }
			const cleanup = setWorkspacePageRegistration(workspaceRegistry!, replacement, () => {})
			cleanup()
		})
		await act(async () => setup.renderOnce())

		expect(workspaceRegistry.get(activeWorkspacePageAtom)).toEqual(["pullRequests"])
		expect(setup.captureCharFrame()).toContain("Pull Request queue")
		expect(setup.captureCharFrame()).not.toContain("Pull Request summary")

		act(() => root.unmount())
		setup.renderer.destroy()
	})

	test("Reviews workspace page forwards inbox resume without owning session state", async () => {
		const probe = `
			process.env.GHUI_MOCK_PR_COUNT = "0"
			process.env.GHUI_MOCK_WORKSPACE_PREFERENCES_PATH = "off"
			process.env.GHUI_MOCK_FIXTURE_PATH = "/tmp/ghui-reviews-page-test-no-fixture.json"
			globalThis.IS_REACT_ACT_ENVIRONMENT = true
			const React = await import("react")
			const { act } = React
			const { RegistryProvider } = await import("@effect/atom-react")
			const { createTestRenderer } = await import("@opentui/core/testing")
			const { createRoot } = await import("@opentui/react")
			const { ReviewsWorkspacePage } = await import("./src/modules/pull-requests/reviews/ui/ReviewsWorkspacePage.tsx")
			const { reviewSessionsAtom } = await import("./src/modules/pull-requests/reviews/atoms.ts")
			const session = {
				id: "kitlangton/ghui#28",
				repository: "kitlangton/ghui",
				number: 28,
				title: "Migrate Reviews into the workspace page system",
				url: "https://github.com/kitlangton/ghui/pull/28",
				headRefOid: "abc123",
				startedAt: 1,
				lastOpenedAt: 2,
				lastFilePath: "src/modules/pull-requests/reviews/atoms.ts",
				scrollTop: 0,
			}
			const setup = await createTestRenderer({ width: 120, height: 6 })
			const root = createRoot(setup.renderer)
			const resumed = []
			act(() => {
				root.render(React.createElement(RegistryProvider, { initialValues: [[reviewSessionsAtom, [session]]] },
					React.createElement(ReviewsWorkspacePage, { width: 120, height: 6, onResume: (value) => resumed.push(value) })))
			})
			await act(async () => setup.renderOnce())
			const frame = setup.captureCharFrame()
			const row = frame.split("\\n").findIndex((line) => line.includes("resume"))
			const column = frame.split("\\n")[row].indexOf("resume")
			await act(async () => {
				await setup.mockMouse.click(column, row)
			})
			await act(async () => setup.renderOnce())
			console.log(JSON.stringify({ frame, resumed: resumed.map(({ id }) => id) }))
			act(() => root.unmount())
			setup.renderer.destroy()
		`
		const result = JSON.parse(await runIsolatedProbe(probe)) as { frame: string; resumed: string[] }
		expect(result.frame).toContain("Repository: All repositories")
		expect(result.frame).toContain("#28 Migrate Reviews into the workspace page")
		expect(result.resumed).toEqual(["kitlangton/ghui#28"])
	})
})
