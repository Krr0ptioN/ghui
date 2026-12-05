import type { PropsWithChildren } from "react"
import { useTerminalView } from "@/hooks/use-terminal-view.js"
import { colors } from "@/libs/theme/index.js"
import { centerCell, TextLine } from "@/ui/primitives.js"

export const AcceptableTerminalSizeBoundary = ({ children }: PropsWithChildren) => {
	const { underSized, height, width } = useTerminalView()

	if (underSized) {
		const lines = ["Terminal too small", `Need 60x16; current ${width}x${height}`, "Resize to continue"]
		return (
			<box width={width} height={height} flexDirection="column" justifyContent="center" backgroundColor={colors.background}>
				{lines.map((line) => (
					<TextLine key={line} width={width}>
						{centerCell(line, width)}
					</TextLine>
				))}
			</box>
		)
	}

	return children
}
