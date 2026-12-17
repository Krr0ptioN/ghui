import type React from "react"
import { colors } from "@/libs/theme/index.js"
import { PlainLine } from "@/ui/primitives/text.js"

export const Filler = ({ rows, prefix }: { rows: number; prefix: string }) => (
	<>
		{Array.from({ length: rows }, (_, index) => (
			<box key={`${prefix}-${index}`} height={1} />
		))}
	</>
)

export const PaddedRow = ({ children, backgroundColor }: { children: React.ReactNode; backgroundColor?: string }) => (
	<box height={1} paddingLeft={1} paddingRight={1} {...(backgroundColor ? { backgroundColor } : {})}>
		{children}
	</box>
)

export const Divider = ({
	width,
	junctionAt,
	junctionChar,
	junctions = [],
}: {
	width: number
	junctionAt?: number
	junctionChar?: string
	junctions?: readonly { readonly at: number; readonly char: string }[]
}) => {
	if (junctions.length === 0 && (junctionAt === undefined || junctionChar === undefined)) {
		return <PlainLine text={"─".repeat(Math.max(1, width))} fg={colors.separator} />
	}

	const allJunctions = [...junctions, ...(junctionAt === undefined || junctionChar === undefined ? [] : [{ at: junctionAt, char: junctionChar }])]
	const visibleJunctions = new Map(allJunctions.filter((junction) => junction.at >= 0 && junction.at < width).map((junction) => [junction.at, junction.char]))
	if (visibleJunctions.size === 0) {
		return <PlainLine text={"─".repeat(Math.max(1, width))} fg={colors.separator} />
	}

	return <PlainLine text={Array.from({ length: Math.max(1, width) }, (_, index) => visibleJunctions.get(index) ?? "─").join("")} fg={colors.separator} />
}

export const SeparatorColumn = ({
	height,
	junctionRows,
	junctions = [],
}: {
	height: number
	junctionRows?: readonly number[]
	junctions?: readonly { readonly row: number; readonly char: string }[]
}) => {
	const junctionChars = new Map(junctions.map((junction) => [junction.row, junction.char]))
	for (const row of junctionRows ?? []) junctionChars.set(row, "├")
	return (
		<box width={1} height={height} flexDirection="column">
			{Array.from({ length: height }, (_, index) => (
				<PlainLine key={index} text={junctionChars.get(index) ?? "│"} fg={colors.separator} />
			))}
		</box>
	)
}
