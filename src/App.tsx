import { WorkspaceFrame, workspaceFrameProps } from "./app/WorkspaceFrame.js"
import { CommandRuntimeSync } from "./surfaces/CommandRuntimeSync.js"
import { useAppShell } from "./hooks/useAppShell.js"
import { AcceptableTerminalSizeBoundary } from "./boundaries/acceptable-terminal-size.boundary.tsx"
import { WorkspacePageStateProvider } from "./surfaces/item/ItemState.js"

interface AppProps {
	readonly systemThemeGeneration?: number
}

const AppParts = {
	Runtime: CommandRuntimeSync,
	TerminalBoundary: AcceptableTerminalSizeBoundary,
	Workspace: WorkspaceFrame,
}

const AppRuntime = ({ systemThemeGeneration = 0 }: AppProps) => {
	const shell = useAppShell({ systemThemeGeneration })
	return (
		<>
			<AppParts.Runtime snapshot={shell.commandRuntimeSnapshot} />
			<AppParts.TerminalBoundary>
				<AppParts.Workspace {...workspaceFrameProps(shell)} />
			</AppParts.TerminalBoundary>
		</>
	)
}

const AppRoot = (props: AppProps) => (
	<WorkspacePageStateProvider>
		<AppRuntime {...props} />
	</WorkspacePageStateProvider>
)

/** Application composition root and its named infrastructure/view parts. */
export const App = Object.assign(AppRoot, AppParts)
