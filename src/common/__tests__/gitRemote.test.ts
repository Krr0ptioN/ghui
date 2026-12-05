import { describe, expect, test } from "bun:test"
import { parseGitRemoteUrl } from "@/common/gitRemote.js"

describe("parseGitRemoteUrl", () => {
	test("parses HTTPS and SSH GitHub remotes", () => {
		expect(parseGitRemoteUrl("https://github.com/owner/repo.git")).toBe("owner/repo")
		expect(parseGitRemoteUrl("git@github.com:owner/repo")).toBe("owner/repo")
	})

	test("trims whitespace and rejects remotes that do not identify GitHub repositories", () => {
		expect(parseGitRemoteUrl("  https://github.com/owner/repo  ")).toBe("owner/repo")
		expect(parseGitRemoteUrl("https://example.com/owner/repo")).toBeNull()
		expect(parseGitRemoteUrl("git@github.com:owner")).toBeNull()
	})
})
