import { FaBatteryHalf, FaBolt, FaPlug, FaTachometerAlt } from "react-icons/fa"

export type ReportSummaryData = {
	fps?: string
	battery?: string
	power?: string
	pluggedIn?: boolean
}

export default function ReportSummary({ fps, battery, power, pluggedIn }: ReportSummaryData) {
	const metrics = [
		{ Icon: FaTachometerAlt, name: "Frame rate", value: fps },
		...(pluggedIn ? [{ Icon: FaPlug, name: "Power source", value: "Docked" }] : [
			{ Icon: FaBatteryHalf, name: "Battery life", value: battery },
			{ Icon: FaBolt, name: "Power draw", value: power },
		]),
	]

	return (
		<>
			{metrics.map(({ Icon, name, value }) => {
				const label = value ? name : `${name} not provided`
				return (
					<span key={name} title={label}>
						<Icon role="img" aria-label={label} />
						<br />
						{value ? value.replace(/ (?=(?:FPS|W|h|hours?|min)\b)/gi, "\u00a0") : "--"}
					</span>
				)
			})}
		</>
	)
}
