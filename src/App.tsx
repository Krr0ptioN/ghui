import { WorkspaceFrame, workspaceFrameProps } from "./app/WorkspaceFrame.js"
import { WorkspaceKeymap } from "./surfaces/WorkspaceKeymap.js"
import { CommandRuntimeSync } from "./surfaces/CommandRuntimeSync.js"
import { useAppShell } from "./hooks/useAppShell.js"
import { AcceptableTerminalSizeBoundary } from "./boundaries/acceptable-terminal-size.boundary.tsx"

interface AppProps {
	readonly systemThemeGeneration?: number
}

const AppParts = {
	Keymap: WorkspaceKeymap,
	Runtime: CommandRuntimeSync,
	TerminalBoundary: AcceptableTerminalSizeBoundary,
	Workspace: WorkspaceFrame,
}

const AppRoot = ({ systemThemeGeneration = 0 }: AppProps) => {
	const shell = useAppShell({ systemThemeGeneration })
	return (
		<>
			<AppParts.Keymap {...shell.keymapProps} />
			<AppParts.Runtime snapshot={shell.commandRuntimeSnapshot} />
			<AppParts.TerminalBoundary>
				<AppParts.Workspace {...workspaceFrameProps(shell)} />
			</AppParts.TerminalBoundary>
		</>
	)
}

/** Application composition root and its named infrastructure/view parts. */
export const App = Object.assign(AppRoot, AppParts)
