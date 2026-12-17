import { WorkspaceFrame, workspaceFrameProps } from "@/app/layout.js"
import { CommandRuntimeSync } from "@/app/shell/CommandRuntimeSync.js"
import { useAppShell } from "@/hooks/useAppShell.js"
import { AcceptableTerminalSizeBoundary } from "@/app/boundaries/index.js"
import { WorkspaceChromeProvider } from "@/app/shell/WorkspaceChromeContext.js"
import { WorkspacePageStateProvider } from "@/modules/items/ItemState.js"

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
	<WorkspaceChromeProvider>
		<WorkspacePageStateProvider>
			<AppRuntime {...props} />
		</WorkspacePageStateProvider>
	</WorkspaceChromeProvider>
)

/** Application composition root and its named infrastructure/view parts. */
export const App = Object.assign(AppRoot, AppParts)
