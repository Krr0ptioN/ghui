import { colors } from "@/libs/theme/index.js"
import { diffFileStats, diffFileStatsText, type DiffFilePatch } from "@/modules/pull-requests/diff/diff.js"
import { fitCell, TextLine } from "@/ui/primitives.js"
import { diffFileVariantPresentation, type DiffFileVariant } from "@/modules/pull-requests/diff/DiffReview.js"

const FileStats = ({ additions, deletions }: { additions: number; deletions: number }) => (
	<>
		{additions > 0 ? <span fg={colors.status.passing}>{`+${additions}`}</span> : null}
		{additions > 0 && deletions > 0 ? <span fg={colors.muted}> </span> : null}
		{deletions > 0 ? <span fg={colors.status.failing}>{`-${deletions}`}</span> : null}
	</>
)

export const DiffFileHeading = ({
	file,
	index,
	count,
	width,
	collapsed = false,
	variant = "remaining",
	annotation = "",
	annotationColor,
}: {
	file: DiffFilePatch
	index: number
	count: number
	width: number
	collapsed?: boolean
	variant?: DiffFileVariant
	annotation?: string
	annotationColor?: string
}) => {
	const counter = `${collapsed ? "▸ " : ""}${index + 1}/${count}`
	const stats = diffFileStats(file)
	const statsText = diffFileStatsText(stats)
	const presentation = diffFileVariantPresentation[variant]
	const suffix = annotation || (variant === "sticky" ? "" : presentation.label)
	const suffixColor = annotation ? (annotationColor ?? colors.muted) : presentation.color()
	const nameWidth = Math.max(1, width - counter.length - statsText.length - suffix.length - 5)
	return (
		<TextLine>
			<span fg={colors.muted}>{counter} </span>
			<span fg={colors.text}>{fitCell(file.name, nameWidth)}</span>
			{statsText ? <span fg={colors.muted}> </span> : null}
			<FileStats additions={stats.additions} deletions={stats.deletions} />
			{suffix ? <span fg={suffixColor}>{`  ${suffix}`}</span> : null}
		</TextLine>
	)
}
