import { useTerminalDimensions } from "@opentui/react"
import { isTerminalTooSmall } from "../workspace/layout.ts"

export const useTerminalView = () => {
	const { width, height } = useTerminalDimensions()
	const terminalWidth = width ?? 100
	const terminalHeight = height ?? 24
	const underSized = isTerminalTooSmall(terminalWidth, terminalHeight)

	return {
		width: terminalWidth,
		height: terminalHeight,
		underSized,
	}
}
