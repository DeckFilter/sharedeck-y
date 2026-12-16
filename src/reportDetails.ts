import type { ShareDeckTable, SteamUser } from "./context"

export const reportSections = {
	system: "System",
	gameProperties: "Game Properties",
	graphics: "Graphics Settings",
	steamos: "SteamOS Settings",
	performance: "Performance",
	battery: "Battery & Power",
	additional: "Additional Information",
} as const

export type ReportDetails = {
	tables: ShareDeckTable[]
	note?: string
	user?: SteamUser
}

const sectionOrder = Object.values(reportSections)

function sectionPosition(title: string) {
	const index = sectionOrder.findIndex(section => title === section || title.startsWith(`${section} — `))
	return index === -1 ? sectionOrder.length : index
}

export function orderReportTables(tables: ShareDeckTable[]) {
	return tables.filter(table => table.rows.length > 0 || table.unchanged)
		.sort((a, b) => sectionPosition(a.title) - sectionPosition(b.title))
}

export function formatReportUnit(value: unknown, unit: string) {
	const label = typeof value === "number" && Number.isFinite(value)
		? String(value)
		: typeof value === "string" ? value.trim() : ""
	if (!label) return

	const match = label.match(/^(-?\d+(?:\.\d+)?)\s*([a-z]+)?$/i)
	if (match && (!match[2] || match[2].toLowerCase() === unit.toLowerCase())) return `${match[1]} ${unit}`
	return label
}
