import { colors } from "@/libs/theme/index.js"
import { TextLine } from "@/ui/primitives/text.js"
import { Spinner } from "@/ui/spinner/index.js"

export type HintItem = {
	readonly key: string
	readonly label: string
	readonly when?: boolean
	readonly disabled?: boolean
	readonly keyFg?: string
	readonly spinner?: boolean
}

export const HintRow = ({ items }: { items: readonly HintItem[] }) => {
	const visible = items.filter((item) => item.when !== false)
	const hasSpinner = visible.some((item) => item.spinner)
	if (!hasSpinner) {
		return (
			<TextLine>
				{visible.flatMap((item, index) => {
					const keyFg = item.disabled ? colors.separator : (item.keyFg ?? colors.count)
					const labelFg = item.disabled ? colors.separator : colors.muted
					return [
						<span key={`k${index}`} fg={keyFg}>
							{item.key}
						</span>,
						<span key={`l${index}`} fg={labelFg}>{` ${item.label}${index < visible.length - 1 ? "  " : ""}`}</span>,
					]
				})}
			</TextLine>
		)
	}

	return (
		<box height={1} flexDirection="row">
			{visible.map((item, index) => {
				const keyFg = item.disabled ? colors.separator : (item.keyFg ?? colors.count)
				const labelFg = item.disabled ? colors.separator : colors.muted
				const suffix = ` ${item.label}${index < visible.length - 1 ? "  " : ""}`
				if (item.spinner) {
					return (
						<box key={`s${index}`} height={1} flexDirection="row">
							<Spinner color={keyFg} />
							<text wrapMode="none" truncate fg={labelFg}>
								{suffix}
							</text>
						</box>
					)
				}
				return (
					<text key={`i${index}`} wrapMode="none" truncate>
						<span fg={keyFg}>{item.key}</span>
						<span fg={labelFg}>{suffix}</span>
					</text>
				)
			})}
		</box>
	)
}
