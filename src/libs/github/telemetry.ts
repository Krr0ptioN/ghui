const valueAfter = (args: readonly string[], flag: string, prefix: string) => {
	for (let index = 0; index < args.length - 1; index++) {
		if (args[index] === flag && args[index + 1]?.startsWith(prefix)) return args[index + 1]!.slice(prefix.length)
	}
	return null
}

const firstRestApiPath = (args: readonly string[]) => args.find((arg) => /^[a-z0-9_.-]+\//i.test(arg) || arg.startsWith("user")) ?? null

export const githubCommandTelemetryAttributes = (args: readonly string[]) => {
	const kind = args[0] === "api" && args[1] === "graphql" ? "graphql" : args[0] === "api" ? "rest" : (args[0] ?? "unknown")
	const first = valueAfter(args, "-F", "first=")
	const limit = valueAfter(args, "--limit", "")
	return {
		"process.command": "gh",
		"process.argv.count": args.length,
		"github.command.kind": kind,
		"github.graphql.has_cursor": args.some((arg) => arg.startsWith("after=")),
		...(first ? { "github.page_size": Number.parseInt(first, 10) } : {}),
		...(limit ? { "github.limit": Number.parseInt(limit, 10) } : {}),
		...(kind === "rest" ? { "github.rest.path": firstRestApiPath(args) ?? "unknown" } : {}),
	}
}
