import type { PaletteCommand } from "@/libs/command-runner/palette.js"
import { sortPaletteCommandsByActiveScope, sortPaletteCommandsByScope } from "@/libs/command-runner/palette.js"

export type CommandScope = "Global" | "View" | "Pull request" | "Issue" | "Diff" | "Runs" | "Comments" | "Labels" | "Navigation" | "System"
export type AppCommand = PaletteCommand<CommandScope>

const scopeOrder: readonly CommandScope[] = ["Global", "View", "Pull request", "Issue", "Diff", "Runs", "Comments", "Labels", "Navigation", "System"]

export const sortCommandsByScope = (commands: readonly AppCommand[]) => sortPaletteCommandsByScope(commands, scopeOrder)

export const sortCommandsByActiveScope = (commands: readonly AppCommand[], activeScope: CommandScope | null) => sortPaletteCommandsByActiveScope(commands, activeScope, scopeOrder)
