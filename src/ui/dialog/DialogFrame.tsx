import type React from "react"
import { colors } from "@/libs/theme/index.js"
import { PlainLine } from "@/ui/primitives/text.js"

export interface ModalFrameProps {
	readonly children: React.ReactNode
	readonly left: number
	readonly top: number
	readonly width: number
	readonly height: number
	readonly junctionRows?: readonly number[]
	readonly topJunctionColumns?: readonly number[]
	readonly backgroundColor?: string
}

export const ModalFrame = ({ children, left, top, width, height, junctionRows = [], topJunctionColumns = [], backgroundColor = colors.modalBackground }: ModalFrameProps) => {
	const innerWidth = Math.max(1, width - 2)
	const innerHeight = Math.max(1, height - 2)
	const junctions = new Set(junctionRows)
	const topJunctions = new Set(topJunctionColumns)
	const topBorder = Array.from({ length: innerWidth }, (_, index) => (topJunctions.has(index) ? "┬" : "─")).join("")

	return (
		<box position="absolute" left={left} top={top} width={width} height={height} flexDirection="column" backgroundColor={backgroundColor}>
			<PlainLine text={`┌${topBorder}┐`} fg={colors.separator} />
			<box height={innerHeight} flexDirection="row">
				<box width={1} height={innerHeight} flexDirection="column">
					{Array.from({ length: innerHeight }, (_, index) => (
						<PlainLine key={index} text={junctions.has(index) ? "├" : "│"} fg={colors.separator} />
					))}
				</box>
				<box width={innerWidth} height={innerHeight} flexDirection="column">
					{children}
				</box>
				<box width={1} height={innerHeight} flexDirection="column">
					{Array.from({ length: innerHeight }, (_, index) => (
						<PlainLine key={index} text={junctions.has(index) ? "┤" : "│"} fg={colors.separator} />
					))}
				</box>
			</box>
			<PlainLine text={`└${"─".repeat(innerWidth)}┘`} fg={colors.separator} />
		</box>
	)
}

export const DialogFrame = ModalFrame
