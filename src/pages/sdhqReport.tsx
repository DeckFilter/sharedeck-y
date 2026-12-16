import { ReportText, Table } from "./reportElement"
import ReportSummary from "../components/reportSummary"
import { formatRoundedHours, ShareDeckTable } from "../context"
import { PanelSection } from "@decky/ui"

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

function ratingLabel(report: SDHQReport) {
	const rating = report.acf?.sdhq_rating
	return hasValue(rating) ? `${rating}★` : ""
}

export function SDHQReportElement({ report }: { report: SDHQReport }) {
	const profile = getSteamDeckProfile(report)
	const battery = profile?.projected_battery_usage_and_temperature
	const title = [ratingLabel(report), profile?.fps_cap, battery?.gameplay_time, battery?.wattage]
		.filter(hasValue).join(" | ")
	const steamOS = profile && getSteamosTable(profile)
	const gameTables = profile?.game_settings ? getGameSettingsTables(profile.game_settings) : []

	return (
		<>
			<PanelSection>
				<ReportText text={title || "SteamDeckHQ Review"} />
			</PanelSection>
			{steamOS && steamOS.rows.length > 0 && <Table tableObject={steamOS} />}
			{gameTables.map((table, index) => table.rows.length > 0 ? (
				<Table key={index} tableObject={table} />
			) : (
				<PanelSection key={index}>
					<ReportText text={table.title} />
				</PanelSection>
			))}
			<PanelSection>
				<ReportText text={removeHTMLTags(report.excerpt.rendered).replaceAll("[…]", "…")} />
			</PanelSection>
		</>
	)
}

function formatGameplayTime(value?: string | null) {
	const duration = value?.trim()
	const match = duration?.match(/^(~\s*|around\s+)?(\d+(?:\.\d+)?)(?:\s*[-–—]\s*(\d+(?:\.\d+)?))?\s*(h|hrs?|hours?|m|mins?|minutes?)$/i)
	if (!match) return duration

	const [, approximate, start, end, unit] = match
	const inHours = /^h/i.test(unit)
	if (end !== undefined) return `${approximate ? "~" : ""}${start}–${end} ${inHours ? "h" : "min"}`

	const minutes = Number(start) * (inHours ? 60 : 1)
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
	return {
		title: "SteamOS Settings",
		rows: [
			{
				label: "FPS Limit",
				value: settings.fps_cap,
			},
			{
				label: "Refresh Rate",
				value: settings.fps_refresh_rate,
			},
			{
				label: "Half-Rate Shading",
				value: settings.half_rate_shading == null ? null : settings.half_rate_shading ? "Yes" : "No",
			},
			{
				label: "TDP Limit",
				value: settings.tdp_limit,
			},
			{
				label: "Scaling Filter",
				value: settings.scaling_filter,
			},
			{
				label: "GPU Clock",
				value: settings.gpu_clock_frequency,
			},
			{
				label: "Proton Version",
				value: settings.proton_version,
			},
		].filter(row => hasValue(row.value)),
	}
}

function removeHTMLTags(html: string) {
	var tempDivElement = document.createElement("div")

	tempDivElement.innerHTML = html

	return tempDivElement.textContent || tempDivElement.innerText || ""
}

function getGameSettingsTables(html: string): ShareDeckTable[] {
	const lines = removeHTMLTags(html).split("\n").map(line => line.trim()).filter(Boolean)
	if (lines.length === 0) return []

	let result = []
	let currentTable: ShareDeckTable = { title: "Game Settings", rows: [] }
	for (const line of lines) {
		const [label, ...valueParts] = line.split(":")
		const value = valueParts.join(":").trim()
		if (!value) {
			if (
				currentTable.title !== "Game Settings" ||
				currentTable.rows.length > 0
			) {
				result.push(Object.assign({}, currentTable))
			}
			currentTable = { title: `Game Settings - ${label}`, rows: [] }
		} else {
			currentTable.rows.push({ label, value })
		}
	}
	result.push(currentTable)
	return result
}
