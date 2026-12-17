import { assertValidSyntaxRegistry, createSyntaxTreeSitterClient, SYNTAX_LANGUAGES, type SyntaxClientEvent } from "@/libs/syntax/index.js"

const SLOW_HIGHLIGHT_THRESHOLD_MS = 1000
const FETCH_TIMEOUT_MS = 20_000

const LANGUAGE_FIXTURES: Readonly<Record<string, string>> = {
	// OpenTUI built-ins
	javascript: `export function greet(name) {\n\tconst message = \`Hello, \${name}\`\n\treturn message.trim()\n}\n`,
	javascriptreact: `export function Badge({ label }) {\n\treturn <span className="badge">{label}</span>\n}\n`,
	typescript: `export interface User {\n\treadonly id: number\n\treadonly name: string\n}\n\nexport const formatUser = (user: User): string => \`\${user.id}: \${user.name}\`\n`,
	typescriptreact: `interface Props {\n\treadonly title: string\n}\n\nexport const Header = ({ title }: Props) => <header data-testid="hdr">{title}</header>\n`,
	markdown: `# Release Notes\n\n- Added **syntax highlighting** with \`tree-sitter\`\n- See [docs](https://example.com)\n`,
	markdown_inline: `Use **bold**, *italic*, and \`inlineCode()\` in [links](https://example.com).`,
	zig: `const std = @import("std");\n\npub fn add(a: i32, b: i32) i32 {\n\treturn a + b;\n}\n`,

	// Systems & Compiled
	rust: `#[derive(Debug)]\npub struct Point { pub x: i32, pub y: i32 }\n\npub fn sum(p: &Point) -> i32 {\n\tp.x + p.y\n}\n`,
	go: `package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("hello", 42)\n}\n`,
	gomod: `module github.com/example/app\n\ngo 1.23.0\n\nrequire (\n\tgolang.org/x/sync v0.10.0\n)\n`,
	gosum: `golang.org/x/sync v0.10.0 h1:3NQrjMpgggwD2aRhBerGgm8w90Tf36TvjgLLWpLrA6k=\ngolang.org/x/sync v0.10.0/go.mod h1:Czt+wKu1gCyEFDUtn0jG5QVvpJ6rzVqr5aXyt9drQfk=\n`,
	c: `#include <stdio.h>\n\nint add(int a, int b) {\n\treturn a + b;\n}\n`,
	cpp: `#include <string>\n#include <vector>\n\nnamespace core {\nclass Engine {\npublic:\n\tint run(const std::vector<std::string>& args) const { return static_cast<int>(args.size()); }\n};\n}\n`,
	csharp: `namespace Demo;\n\npublic sealed class Greeter\n{\n\tpublic string Greet(string name) => $"Hello, {name}";\n}\n`,
	java: `public final class Greeter {\n\tpublic String greet(String name) {\n\t\treturn "Hello, " + name;\n\t}\n}\n`,
	kotlin: `data class User(val id: Int, val name: String)\n\nfun greet(user: User): String = "Hello, \${user.name}"\n`,
	swift: `struct Point {\n\tlet x: Int\n\tlet y: Int\n\tfunc sum() -> Int { x + y }\n}\n`,
	dart: `class Counter {\n\tint value = 0;\n\tvoid increment() => value += 1;\n}\n`,
	scala: `final case class User(id: Int, name: String)\n\nobject Main {\n\tdef greet(user: User): String = s"Hello, \${user.name}"\n}\n`,
	objc: `#import <Foundation/Foundation.h>\n\n@interface Greeter : NSObject\n- (NSString *)greet:(NSString *)name;\n@end\n`,
	haskell: `module Main where\n\nadd :: Int -> Int -> Int\nadd x y = x + y\n`,
	ocaml: `type user = { id : int; name : string }\n\nlet greet u = "Hello, " ^ u.name\n`,
	elixir: `defmodule Greeter do\n\tdef hello(name) when is_binary(name) do\n\t\t"Hello, #{name}"\n\tend\nend\n`,
	erlang: `-module(greeter).\n-export([hello/1]).\n\nhello(Name) ->\n\tlists:flatten(io_lib:format("Hello, ~s", [Name])).\n`,
	elm: `module Main exposing (greet)\n\ngreet : String -> String\ngreet name =\n    "Hello, " ++ name\n`,

	// Web, Markup & Scripting
	html: `<!DOCTYPE html>\n<html lang="en">\n\t<body>\n\t\t<main class="app"><h1>Hello</h1></main>\n\t</body>\n</html>\n`,
	css: `.card {\n\tdisplay: flex;\n\tcolor: #1f2937;\n\tpadding: 12px 16px;\n}\n`,
	scss: `$accent: #3b82f6;\n\n.button {\n\tcolor: $accent;\n\t&:hover {\n\t\topacity: 0.9;\n\t}\n}\n`,
	json: `{\n\t"name": "ghui",\n\t"version": "1.0.0",\n\t"private": true,\n\t"count": 42\n}\n`,
	jsonc: `{\n\t// Compiler options\n\t"strict": true,\n\t"target": "ES2022",\n}\n`,
	astro: `---\nconst title = "Hello Astro"\n---\n<section class="hero">\n\t<h1>{title}</h1>\n</section>\n`,
	svelte: `<script lang="ts">\n\tlet count: number = 0\n</script>\n\n<button on:click={() => (count += 1)}>Count: {count}</button>\n`,
	vue: `<template>\n\t<button class="btn">{{ label }}</button>\n</template>\n\n<script lang="ts">\nconst label: string = "Save"\n</script>\n`,
	graphql: `type PullRequest {\n\tid: ID!\n\ttitle: String!\n\tdraft: Boolean!\n}\n\nquery GetPr($id: ID!) {\n\tpullRequest(id: $id) {\n\t\ttitle\n\t}\n}\n`,
	python: `from dataclasses import dataclass\n\n@dataclass\nclass Item:\n    name: str\n    price: float\n\ndef total(items: list[Item]) -> float:\n    return sum(item.price for item in items)\n`,
	ruby: `class Greeter\n  def initialize(name)\n    @name = name\n  end\n\n  def call\n    "Hello, #{@name}"\n  end\nend\n`,
	php: `<?php\ndeclare(strict_types=1);\n\nfunction greet(string $name): string {\n    return "Hello, {$name}";\n}\n`,
	lua: `local function add(a, b)\n\treturn a + b\nend\n\nprint(add(2, 3))\n`,
	perl: `use strict;\nuse warnings;\n\nsub greet {\n\tmy ($name) = @_;\n\treturn "Hello, $name";\n}\n`,
	r: `compute_mean <- function(values) {\n\tmean(values, na.rm = TRUE)\n}\n`,
	julia: `struct Point\n\tx::Float64\n\ty::Float64\nend\n\nnorm2(p::Point) = p.x^2 + p.y^2\n`,
	bash: `#!/usr/bin/env bash\nset -euo pipefail\n\ngreet() {\n\tlocal name="$1"\n\techo "Hello, \${name}"\n}\n`,
	fish: `function greet --argument-names name\n\techo "Hello, $name"\nend\n`,
	powershell: `function Get-Greeting {\n\tparam([string]$Name = "world")\n\treturn "Hello, $Name"\n}\n`,
	vim: `let g:loaded_demo = 1\n\nfunction! s:Greet(name) abort\n\treturn 'Hello, ' . a:name\nendfunction\n`,
	clojure: `(ns demo.core)\n\n(defn greet [name]\n  (str "Hello, " name))\n`,
	groovy: `class Greeter {\n\tString greet(String name) {\n\t\treturn "Hello, \${name}"\n\t}\n}\n`,

	// Config, Data & Infrastructure
	yaml: `name: CI\non:\n  push:\n    branches: [main]\njobs:\n  test:\n    runs-on: ubuntu-latest\n`,
	toml: `[package]\nname = "ghui"\nversion = "0.9.1"\nedition = "2024"\n`,
	xml: `<?xml version="1.0" encoding="UTF-8"?>\n<project name="ghui">\n\t<target name="build" enabled="true" />\n</project>\n`,
	sql: `SELECT id, title\nFROM pull_requests\nWHERE state = 'OPEN'\nORDER BY updated_at DESC\nLIMIT 25;\n`,
	dockerfile: `FROM oven/bun:1.3.14-alpine AS base\nWORKDIR /app\nCOPY package.json bun.lock ./\nRUN bun install --frozen-lockfile\nCMD ["bun", "run", "start"]\n`,
	make: `.PHONY: test build\n\nbuild:\n\tbun run build:cli\n\ntest:\n\tbun run test\n`,
	hcl: `resource "aws_s3_bucket" "artifacts" {\n\tbucket = "ghui-artifacts"\n\tforce_destroy = false\n}\n`,
	nix: `{ pkgs ? import <nixpkgs> {} }:\npkgs.mkShell {\n\tpackages = [ pkgs.bun pkgs.git ];\n}\n`,
	proto: `syntax = "proto3";\n\npackage ghui.v1;\n\nmessage PullRequest {\n\tint64 id = 1;\n\tstring title = 2;\n}\n`,
	cmake: `cmake_minimum_required(VERSION 3.24)\nproject(ghui LANGUAGES CXX)\nadd_executable(app src/main.cpp)\n`,
	ini: `[server]\nhost = 127.0.0.1\nport = 8080\n\n# Environment override\nNODE_ENV=production\n`,
	diff: `diff --git a/src/app.ts b/src/app.ts\n--- a/src/app.ts\n+++ b/src/app.ts\n@@ -1,3 +1,3 @@\n-const count = 1\n+const count = 2\n`,
	latex: `\\documentclass{article}\n\\begin{document}\n\\section{Introduction}\nHello \\textbf{world}.\n\\end{document}\n`,
	prisma: `model PullRequest {\n\tid     Int     @id @default(autoincrement())\n\ttitle  String\n\tdraft  Boolean @default(false)\n}\n`,
	solidity: `// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n\ncontract Counter {\n\tuint256 public count;\n\tfunction increment() external {\n\t\tcount += 1;\n\t}\n}\n`,
}

interface VerificationRow {
	readonly filetype: string
	readonly source: "builtin" | "cache" | "fetched" | "error"
	readonly loadMs: number
	readonly highlightMs: number
	readonly captures: number
	readonly ok: boolean
	readonly error?: string
}

const padRight = (value: string, width: number): string => (value.length >= width ? value : `${value}${" ".repeat(width - value.length)}`)
const padLeft = (value: string, width: number): string => (value.length >= width ? value : `${" ".repeat(width - value.length)}${value}`)

const formatTable = (rows: readonly VerificationRow[]): string => {
	const header = `${padRight("LANGUAGE", 18)}  ${padRight("SOURCE", 8)}  ${padLeft("LOAD", 8)}  ${padLeft("PARSE", 8)}  ${padLeft("CAPTURES", 8)}  STATUS`
	const divider = "-".repeat(header.length)
	const lines = rows.map((row) => {
		const status = row.ok ? "PASS" : `FAIL (${row.error ?? "unknown error"})`
		return `${padRight(row.filetype, 18)}  ${padRight(row.source, 8)}  ${padLeft(`${row.loadMs.toFixed(0)}ms`, 8)}  ${padLeft(`${row.highlightMs.toFixed(0)}ms`, 8)}  ${padLeft(String(row.captures), 8)}  ${status}`
	})
	return [header, divider, ...lines].join("\n")
}

const main = async (): Promise<void> => {
	assertValidSyntaxRegistry(SYNTAX_LANGUAGES)

	const highlightableEntries = SYNTAX_LANGUAGES.filter((entry) => entry.builtin === true || entry.parser !== undefined)
	const highlightableSet = new Set(highlightableEntries.map((entry) => entry.filetype))

	const requestedArgs = process.argv
		.slice(2)
		.map((arg) => arg.trim().toLowerCase())
		.filter((arg) => arg.length > 0)
	const targets = requestedArgs.length > 0 ? highlightableEntries.filter((entry) => requestedArgs.includes(entry.filetype)) : highlightableEntries

	if (requestedArgs.length > 0) {
		const unknownArgs = requestedArgs.filter((arg) => !highlightableSet.has(arg))
		if (unknownArgs.length > 0) {
			console.error(`Unknown or non-highlightable filetype(s): ${unknownArgs.join(", ")}`)
			process.exitCode = 1
			return
		}
	}

	const staleFixtures = Object.keys(LANGUAGE_FIXTURES).filter((filetype) => !highlightableSet.has(filetype))
	if (staleFixtures.length > 0) {
		console.error(`Stale fixture entries not present in highlightable SYNTAX_LANGUAGES: ${staleFixtures.join(", ")}`)
		process.exitCode = 1
		return
	}

	let activeFiletype: string | null = null
	const activeErrors: string[] = []

	const handleEvent = (event: SyntaxClientEvent): void => {
		if (event.type === "grammar-failed") {
			if (!activeFiletype || event.filetype === activeFiletype) {
				activeErrors.push(`${event.reason}: ${event.message}`)
			}
			return
		}

		if (event.type === "worker-error") {
			activeErrors.push(`worker-error: ${event.message}`)
			return
		}

		if (event.type === "worker-warning") {
			activeErrors.push(`worker-warning: ${event.message}`)
			return
		}

		if (event.type === "worker-log" && event.logType === "error") {
			activeErrors.push(`worker-log(error): ${event.message}`)
		}
	}

	const client = createSyntaxTreeSitterClient({
		timeoutMs: FETCH_TIMEOUT_MS,
		onEvent: handleEvent,
	})

	const totalStart = performance.now()
	const rows: VerificationRow[] = []

	try {
		for (const entry of targets) {
			const filetype = entry.filetype
			const snippet = LANGUAGE_FIXTURES[filetype]
			if (!snippet) {
				rows.push({
					filetype,
					source: "error",
					loadMs: 0,
					highlightMs: 0,
					captures: 0,
					ok: false,
					error: "missing fixture snippet",
				})
				continue
			}

			activeFiletype = filetype
			activeErrors.length = 0

			const loadStart = performance.now()
			const prepared = await client.loader.ensureGrammar(filetype)
			const loadMs = performance.now() - loadStart

			if (prepared.status === "unsupported" || prepared.status === "unavailable") {
				const reason = prepared.status === "unavailable" ? `${prepared.reason}: ${prepared.message}` : "unsupported"
				rows.push({
					filetype,
					source: "error",
					loadMs,
					highlightMs: 0,
					captures: 0,
					ok: false,
					error: reason,
				})
				continue
			}

			const source = prepared.status === "builtin" ? "builtin" : prepared.fromCache ? "cache" : "fetched"

			const highlightStart = performance.now()
			const result = await client.highlightOnce(snippet, filetype)
			const highlightMs = performance.now() - highlightStart

			if (result.error) activeErrors.push(result.error)
			if (result.warning) activeErrors.push(`warning: ${result.warning}`)

			const captures = result.highlights?.length ?? 0
			if (captures === 0 && activeErrors.length === 0) {
				activeErrors.push("empty highlight output (0 captures)")
			}

			rows.push({
				filetype,
				source,
				loadMs,
				highlightMs,
				captures,
				ok: activeErrors.length === 0,
				...(activeErrors.length > 0 ? { error: activeErrors.join("; ") } : {}),
			})
		}
	} finally {
		activeFiletype = null
		await client.destroy()
	}

	const totalMs = performance.now() - totalStart
	const passedCount = rows.filter((row) => row.ok).length
	const failedRows = rows.filter((row) => !row.ok)
	const slowRows = rows.filter((row) => row.ok && row.highlightMs >= SLOW_HIGHLIGHT_THRESHOLD_MS)

	console.log(formatTable(rows))
	console.log("")
	console.log(`Cache dir: ${client.loader.cacheDir}`)
	console.log(`Verified: ${passedCount}/${rows.length} passed in ${(totalMs / 1000).toFixed(2)}s`)

	if (slowRows.length > 0) {
		const outlierSummary = slowRows.map((row) => `${row.filetype} (${row.highlightMs.toFixed(0)}ms)`).join(", ")
		console.warn(`Slow highlight outliers (>= ${SLOW_HIGHLIGHT_THRESHOLD_MS}ms): ${outlierSummary}`)
	}

	if (failedRows.length > 0) {
		console.error("")
		console.error(`Failed languages (${failedRows.length}):`)
		for (const row of failedRows) {
			console.error(`  - ${row.filetype}: ${row.error ?? "unknown error"}`)
		}
		process.exitCode = 1
	}
}

await main()
