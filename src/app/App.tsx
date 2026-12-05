import { WorkspaceFrame, workspaceFrameProps } from "./WorkspaceFrame.tsx"
import { CommandRuntimeSync } from "../surfaces/CommandRuntimeSync.tsx"
import { useAppShell } from "../hooks/useAppShell.ts"
import { AcceptableTerminalSizeBoundary } from "../boundaries/acceptable-terminal-size.boundary.tsx"
import { WorkspacePageStateProvider } from "../surfaces/item/ItemState.tsx"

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
