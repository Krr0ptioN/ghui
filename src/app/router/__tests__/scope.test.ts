import { describe, expect, test } from "bun:test"
import { workspaceScopeForRepository, workspaceScopeRepository } from "@/app/router/scope.js"
import { runIsolatedProbe } from "@/test/isolatedProbe.js"

describe("Workspace Scope", () => {
	test("represents User and Repository scope explicitly", () => {
		expect(workspaceScopeRepository(workspaceScopeForRepository(null))).toBeNull()
		expect(workspaceScopeRepository(workspaceScopeForRepository("kitlangton/ghui"))).toBe("kitlangton/ghui")
	})

	test("owns repository selection and reachable registered pages", async () => {
		// Application atoms bind their runtime at import time. Isolate this graph
		// so importing workspace atoms cannot select the live runtime before the
		// terminal-render suite installs its mock environment.
		const probe = `
			import * as AtomRegistry from "effect/unstable/reactivity/AtomRegistry"
			import { activeViewAtom } from "./src/modules/pull-requests/state/atoms.ts"
			import { selectedRepositoryAtom, workspaceScopeAtom } from "./src/app/router/atoms.ts"
			import { visibleWorkspacePagesAtom } from "./src/app/router/pageRegistry.ts"
			import { workspaceScopeForRepository } from "./src/app/router/scope.ts"
			const registry = AtomRegistry.make()
			registry.set(activeViewAtom, { _tag: "Repository", repository: "ignored/pull-request-view" })
			const user = [registry.get(selectedRepositoryAtom), registry.get(visibleWorkspacePagesAtom).map((page) => page.id)]
			registry.set(workspaceScopeAtom, workspaceScopeForRepository("kitlangton/ghui"))
			const repository = [registry.get(selectedRepositoryAtom), registry.get(visibleWorkspacePagesAtom).map((page) => page.id)]
			console.log(JSON.stringify({ user, repository }))
		`
		const stdout = await runIsolatedProbe(probe)
		expect(JSON.parse(stdout)).toEqual({
			user: [null, ["repos", "pullRequests", "issues", "reviews"]],
			repository: ["kitlangton/ghui", ["pullRequests", "issues", "reviews"]],
		})
	})
})
