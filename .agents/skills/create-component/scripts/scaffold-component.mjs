#!/usr/bin/env node

import { access, mkdir, readFile, writeFile } from "node:fs/promises"
import { constants } from "node:fs"
import { fileURLToPath } from "node:url"
import path from "node:path"

const [name, kind, destination] = process.argv.slice(2)

if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name) || !["presentational", "compound"].includes(kind) || !destination) {
	console.error("Usage: scaffold-component.mjs <PascalCaseName> <presentational|compound> <directory>")
	process.exit(2)
}

const skillDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const templatePath = path.join(skillDir, "templates", `${kind}-component.tsx.tpl`)
const outputDir = path.resolve(destination)
const outputPath = path.join(outputDir, `${name}.tsx`)

try {
	await access(outputPath, constants.F_OK)
	console.error(`Refusing to overwrite existing file: ${outputPath}`)
	process.exit(1)
} catch {
	// The output does not exist; continue.
}

const template = await readFile(templatePath, "utf8")
await mkdir(outputDir, { recursive: true })
await writeFile(outputPath, template.replaceAll("{{Name}}", name), { flag: "wx" })
console.log(`Created ${outputPath}`)
