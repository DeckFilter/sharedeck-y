import { FaBatteryHalf, FaBolt, FaTachometerAlt } from "react-icons/fa"

export type ReportSummaryData = {
	fps?: string
	battery?: string
	power?: string
}

export default function ReportSummary({ fps, battery, power }: ReportSummaryData) {
	const metrics = [
		{ Icon: FaTachometerAlt, name: "Frame rate", value: fps },
		{ Icon: FaBatteryHalf, name: "Battery life", value: battery },
		{ Icon: FaBolt, name: "Power draw", value: power },
	].filter(metric => metric.value)

	return (
		<>
			{metrics.map(({ Icon, name, value }) => (
				<span key={name} title={name}>
					<Icon role="img" aria-label={name} />
					<br />
					{value?.replace(/ (?=(?:FPS|W|h|hours?|min)\b)/gi, "\u00a0")}
				</span>
			))}
		</>
	)
}
