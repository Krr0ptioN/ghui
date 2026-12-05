import type { AppCommand } from "@/libs/command-runner/commands/palette.js"
import type { CommandPaletteCtx } from "@/libs/command-runner/commands/keymap/commandPalette.js"

export interface BuildCommandPaletteCtxInput {
	readonly closeActiveModal: () => void
	readonly selectedCommand: AppCommand | null
	readonly runCommandPaletteCommand: (command: AppCommand) => void
	readonly moveCommandPaletteSelection: (delta: -1 | 1) => void
}

export const buildCommandPaletteCtx = ({
	closeActiveModal,
	selectedCommand,
	runCommandPaletteCommand,
	moveCommandPaletteSelection,
}: BuildCommandPaletteCtxInput): CommandPaletteCtx => ({
	closeModal: closeActiveModal,
	runSelected: () => {
		if (selectedCommand) runCommandPaletteCommand(selectedCommand)
	},
	moveSelection: moveCommandPaletteSelection,
})
