import { ReportElement } from "./reportElement"
import ReportSummary from "../components/reportSummary"
import { formatBatteryLife, formatRoundedHours } from "../context"
import type { ShareDeckTable } from "../context"
import { formatReportUnit, reportSections } from "../reportDetails"

type SteamOSSettings = {
	fps_cap?: string | number | null
	fps_refresh_rate?: string | number | null
	half_rate_shading?: boolean | null
	tdp_limit?: string | number | null
	scaling_filter?: string | null
	gpu_clock_frequency?: string | number | null
}

type ReviewSettings = {
	proton_version?: string | null
	game_settings?: string | null
	projected_battery_usage_and_temperature?: {
		wattage?: string | null
		gameplay_time?: string | null
	} | null
}

type SteamDeckProfile = SteamOSSettings & ReviewSettings & { device?: string | null }

export type SDHQReport = {
	link: string
	date_gmt?: string
	date?: string
	modified_gmt?: string
	modified?: string
	excerpt: {
		rendered: string
	}
	acf?: {
		sdhq_rating?: string | number | null
		steamos_settings?: { steamos_setting?: SteamDeckProfile | null }[] | null
		optimized_and_recommended_settings?: (ReviewSettings & { steamos_settings?: SteamOSSettings | null }) | null
	}
}

function getSteamDeckProfile(report: SDHQReport): SteamDeckProfile | undefined {
	const profiles = report.acf?.steamos_settings
	if (Array.isArray(profiles)) {
		for (const row of profiles) {
			const profile = row?.steamos_setting
			if (profile?.device?.trim().toLowerCase() === "steam deck") return profile
		}
	}

	const legacy = report.acf?.optimized_and_recommended_settings
	if (!legacy) return undefined
	const { steamos_settings, ...details } = legacy
	return { ...steamos_settings, ...details }
}

function hasValue(value: unknown) {
	return value != null && value !== ""
}

export function SDHQReportElement({ report }: { report: SDHQReport }) {
	const profile = getSteamDeckProfile(report)
	const battery = profile?.projected_battery_usage_and_temperature
	const rating = String(report.acf?.sdhq_rating ?? "").trim()
	const score = Number(rating)
	const tables: ShareDeckTable[] = [
		{ title: reportSections.system, rows: [{ label: "Device", value: profile?.device?.trim() }] },
		{ title: reportSections.gameProperties, rows: [{ label: "Proton version", value: profile?.proton_version?.trim() }] },
		getGameSettingsTable(profile?.game_settings),
		...(profile ? [getSteamosTable(profile)] : []),
		{
			title: reportSections.performance,
			rows: [{ label: "Overall rating", value: rating && score >= 0 && score <= 5 ? `${rating} / 5` : rating }],
		},
		{
			title: reportSections.battery,
			rows: [
				{ label: "Battery life", value: formatGameplayTime(battery?.gameplay_time, true) },
				{ label: "Power draw", value: formatWattage(battery?.wattage) },
			],
		},
	].map(table => ({ ...table, rows: table.rows.filter(row => hasValue(row.value)) }))

	return (
		<ReportElement report={{
			tables,
			note: htmlToReportText(report.excerpt?.rendered).replaceAll("[…]", "…"),
		}} />
	)
}

function formatGameplayTime(value?: string | null, exact = false) {
	const duration = value?.trim()
	const match = duration?.match(/^(~\s*|around\s+)?(\d+(?:\.\d+)?)(?:\s*[-–—]\s*(\d+(?:\.\d+)?))?\s*(h|hrs?|hours?|m|mins?|minutes?)$/i)
	if (!match) return duration

	const [, approximate, start, end, unit] = match
	const inHours = /^h/i.test(unit)
	if (end !== undefined) return `${approximate ? "~" : ""}${start}–${end} ${inHours ? "h" : "min"}`

	const minutes = Number(start) * (inHours ? 60 : 1)
	if (exact) {
		const formatted = formatBatteryLife(minutes)
		return formatted ? `${approximate ? "~" : ""}${formatted}` : duration
	}

	const rounded = formatRoundedHours(minutes)
	return rounded && approximate && !rounded.startsWith("<") ? `~${rounded}` : rounded
}

function formatWattage(value?: string | null) {
	const power = value?.trim()
	const match = power?.match(/^(~\s*|around\s+)?(\d+(?:\.\d+)?)\s*(?:W?\s*[-–—]\s*(\d+(?:\.\d+)?)\s*)?W$/i)
	if (!match) return power

	const [, approximate, start, end] = match
	const amount = end === undefined ? start : `${start}–${end}`
	return `${approximate ? "~" : ""}${amount} W`
}

export function SDHQHeader({ report }: { report: SDHQReport }) {
	const profile = getSteamDeckProfile(report)
	const battery = profile?.projected_battery_usage_and_temperature
	const fps = String(profile?.fps_cap ?? "").trim().replace(/\s*fps$/i, "")

	return (
		<ReportSummary
			fps={/\d/.test(fps) ? `${fps} FPS` : undefined}
			battery={formatGameplayTime(battery?.gameplay_time)}
			power={formatWattage(battery?.wattage)}
		/>
	)
}

function getSteamosTable(settings: SteamDeckProfile): ShareDeckTable {
	const limit = String(settings.fps_cap ?? "").trim()
	return {
		title: reportSections.steamos,
		rows: [
			{
				label: "Frame-rate limit",
				value: /^(?:∞|infinity|unlimited|uncapped)$/i.test(limit) ? "Uncapped" : formatReportUnit(limit, "FPS"),
			},
			{
				label: "Screen refresh rate",
				value: formatReportUnit(settings.fps_refresh_rate, "Hz"),
			},
			{
				label: "Half-rate shading",
				value: settings.half_rate_shading == null ? null : settings.half_rate_shading ? "Yes" : "No",
			},
			{
				label: "TDP limit",
				value: formatReportUnit(settings.tdp_limit, "W"),
			},
			{
				label: "Scaling filter",
				value: settings.scaling_filter?.trim(),
			},
			{
				label: "GPU clock",
				value: formatReportUnit(settings.gpu_clock_frequency, "MHz"),
			},
		],
	}
}

function htmlToReportText(html?: string | null) {
	if (!html) return ""
	const template = document.createElement("template")
	template.innerHTML = html
	for (const node of template.content.querySelectorAll("script, style")) node.remove()
	for (const node of template.content.querySelectorAll("br, hr")) node.replaceWith("\n")
	for (const node of template.content.querySelectorAll("p, div, li, pre, blockquote, tr, h1, h2, h3, h4, h5, h6")) {
		node.before("\n")
		node.after("\n")
	}
	return (template.content.textContent ?? "").replace(/\n(?:[ \t]*\n){2,}/g, "\n\n").trim()
}

function getGameSettingsTable(html?: string | null): ShareDeckTable {
	const lines = htmlToReportText(html).split("\n").map(line => line.trim()).filter(Boolean)
	const isUnchanged = (line: string) => /^no changes needed[.!]?$/i.test(line)
	const rows = lines.filter(line => !isUnchanged(line)).map(line => {
		const setting = /^(?!https?:\/\/)([^:]+):\s*(\S.*)$/i.exec(line)
		return setting
			? { label: setting[1].trim(), value: setting[2] }
			: { label: "", value: line, fullWidth: true }
	})
	return { title: reportSections.graphics, rows, unchanged: lines.some(isUnchanged) }
}
