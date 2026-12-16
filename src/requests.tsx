import { fetchNoCors, toaster } from "@decky/api"
import { staticClasses } from "@decky/ui"

import deckSettingsIcon from "../assets/decksettings-icon.png"
import type { ReportSummaryData } from "./components/reportSummary"
import {
	DECK_VERIFIED_GAME_URL,
	DECK_VERIFIED_REPORT_ENDPOINT,
	DECKSETTINGS_GAME_URL,
	DECKSETTINGS_REPORT_ENDPOINT,
	SDHQ_REPORT_ENDPOINT,
	SHAREDECK_REPORT_ENDPOINT,
} from "./constants"
import { formatRoundedHours, PluginSettings, Report, ReportInterface, ShareDeckTable, SteamUser } from "./context"
import { SDHQReport } from "./pages/sdhqReport"
import { getReportGameTitle, openReportLink } from "./reportLinks"

export const getReports = async (appId: number | string, signal?: AbortSignal) => {
	const url = SHAREDECK_REPORT_ENDPOINT.replaceAll("${appid}", `${appId}`)
	const res = await fetchNoCors(url, {
		method: "GET",
		cache: "no-store",
		signal,
	}).catch(error => {
		if (signal?.aborted) throw error
		return null
	})

	if (res?.ok) {
		const reports = await res.json() as ReportInterface[]
		return reports.map((reportData) => new Report(reportData))
	} else {
		return []
	}
}

export const getSDHQReview = async (
	appId: number | string,
	fields: string[],
	signal?: AbortSignal,
) => {
	const url = SDHQ_REPORT_ENDPOINT.replaceAll("${appid}", `${appId}`)
	const fieldsParam = `&_fields=${fields.join()}`

	const res = await fetchNoCors(
		`${url}${fieldsParam}`,
		{
			headers: { "User-Agent": "PostmanRuntime/7.30.0" },
			method: "GET",
			cache: "no-store",
			signal,
		}
	).catch(error => {
		if (signal?.aborted) throw error
		return null
	})

	if (res?.ok) {
		const reports = await res.json() as Partial<SDHQReport>[]
		if (reports.length > 0) return reports[0]
	}
	return null
}

const deckSettingsPageSize = 25

export type CommunityReport = {
	id: string
	createdAt?: string
	updatedAt?: string
	header: string
	summary: ReportSummaryData
	note?: string
	tables: ShareDeckTable[]
	user?: SteamUser
	sourceUrl: string
}

export type DeckSettingsReportPage = {
	reports: CommunityReport[]
	hasMore: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value)
}

function text(value: unknown) {
	if (typeof value === "string") return value.trim() || undefined
	return typeof value === "number" && Number.isFinite(value) ? String(value) : undefined
}

function withUnit(value: unknown, unit: string) {
	const label = text(value)
	return label && /^\d+(\.\d+)?$/.test(label) ? `${label} ${unit}` : label
}

function table(title: string, values: [string, unknown][]): ShareDeckTable {
	return {
		title,
		rows: values.flatMap(([label, raw]) => {
			const value = text(raw)
			return value ? [{ label, value }] : []
		}),
	}
}

const sectionTitles: Record<string, string> = {
	system: "System",
	gameProperties: "Game Properties",
	performanceMenu: "SteamOS Settings",
	graphics: "Graphics",
	configuration: "Configuration",
	performance: "Performance",
	batteryPowerUsage: "Battery and Power Usage",
	additionalInformation: "Additional Information",
}

const deckSettingsUnchanged: [string, string][] = [
	["game-properties", "Game Properties"],
	["steamos", "SteamOS Settings"],
	["graphics", "Graphics"],
]

function deckSettingsReport(wrapped: unknown, appId: number): CommunityReport | undefined {
	if (!isRecord(wrapped) || !isRecord(wrapped.entry)) return
	const { game, report } = wrapped.entry
	if (!isRecord(game) || game.appId !== appId || !isRecord(report) || typeof report.id !== "string" || !report.id) return

	const pluggedIn = report.batteryLifeSource === "plugged-in"
	const sections = isRecord(report.structuredSections) ? report.structuredSections : {
		system: report.system,
		configuration: report.configuration,
		graphics: report.graphics,
	}
	const tables = Object.entries(sections).flatMap(([section, rows]) => {
		if (!Array.isArray(rows)) return []
		const values: [string, unknown][] = rows.flatMap(row => {
			if (!isRecord(row) || typeof row.label !== "string") return []
			const value = pluggedIn && row.label === "Power source" ? "Docked" : row.value
			return [[row.label, value]]
		})
		return [table(sectionTitles[section] ?? section, values)]
	}).filter(section => section.rows.length)
	const unchanged = report.unchangedSections
	if (Array.isArray(unchanged)) {
		const defaults = table("Default Settings", deckSettingsUnchanged.filter(([id]) => unchanged.includes(id))
			.map(([, label]) => [label, "Unchanged"]))
		if (defaults.rows.length) tables.push(defaults)
	}
	const device = text(report.device)
	if (device) {
		const system = tables.find(section => section.title === "System")
		if (!system) tables.unshift(table("System", [["Device", device]]))
		else if (!system.rows.some(row => row.label === "Device")) system.rows.unshift({ label: "Device", value: device })
	}
	const fps = withUnit(text(report.averageFps) ?? report.targetFps, "FPS")
	const power = withUnit(report.powerDraw, "W")
	const preset = text(report.preset)
	const note = text(report.note)
	const noteInDetails = tables.some(section => section.title === sectionTitles.additionalInformation &&
		section.rows.some(row => row.label === "Additional information" && row.value === note))

	return {
		id: report.id,
		createdAt: text(wrapped.entry.createdAt),
		updatedAt: text(wrapped.entry.updatedAt),
		header: [device, fps, power, preset].filter(Boolean).join(" | ") || "View report",
		summary: {
			fps,
			battery: formatRoundedHours(Number(text(report.batteryMinutes))),
			power,
			pluggedIn,
		},
		note: noteInDetails ? undefined : note,
		tables,
		user: { personaname: text(report.reporter) },
		sourceUrl: `${DECKSETTINGS_GAME_URL.replaceAll("${appid}", `${appId}`)}#${encodeURIComponent(report.id)}`,
	}
}

function deckVerifiedReport(row: unknown, appId: number): CommunityReport | undefined {
	if (!isRecord(row) || typeof row.id !== "number" || !Number.isSafeInteger(row.id) || row.id <= 0) return
	const labels = Array.isArray(row.labels) ? row.labels : []
	if (labels.some(label => isRecord(label) && label.name === "community:duplicate-report")) return
	const data = isRecord(row.data) ? row.data : {}
	const deviceLabel = labels.map(label => isRecord(label) ? text(label.name) : undefined)
		.find(label => label?.toLowerCase().startsWith("device:"))
	const device = text(data.device) ?? text(deviceLabel?.slice("device:".length))
	const fps = withUnit(text(data.target_framerate) ?? data.frame_limit, "FPS")
	const power = text(data.average_battery_power_draw)
	const watts = power?.toLowerCase() === "unknown" ? undefined : withUnit(power, "W")
	const tables = [
		table("System", [
			["Device", device], ["OS version", data.os_version], ["Launcher", data.launcher],
			["Compatibility tool", data.steam_play_compatibility_tool_used],
			["Compatibility tool version", data.compatibility_tool_version],
			["Resolution", data.game_resolution], ["Launch options", data.custom_launch_options],
		]),
		table("Performance", [
			["Target frame rate", withUnit(data.target_framerate, "FPS")], ["Average power draw", watts],
			["Performance rating", data.performance_rating],
			["Battery life", withUnit(data.calculated_battery_life_minutes, "minutes")],
		]),
		table("SteamOS Settings", [
			["Frame limit", withUnit(data.frame_limit, "FPS")], ["Disable frame limit", data.disable_frame_limit],
			["TDP limit", withUnit(data.tdp_limit, "W")], ["GPU clock", withUnit(data.manual_gpu_clock, "MHz")],
			["Scaling mode", data.scaling_mode], ["Scaling filter", data.scaling_filter],
			["Variable refresh rate", data.enable_vrr], ["Allow tearing", data.allow_tearing],
			["Half-rate shading", data.half_rate_shading],
		]),
		table("Game Settings", [
			["Display settings", data.game_display_settings], ["Graphics settings", data.game_graphics_settings],
		]),
	].filter(section => section.rows.length)
	return {
		id: String(row.id),
		createdAt: text(row.created_at),
		updatedAt: text(row.updated_at),
		header: [device, fps, watts].filter(Boolean).join(" | ") || text(row.title) || "View report",
		summary: {
			fps,
			battery: formatRoundedHours(Number(text(data.calculated_battery_life_minutes))),
			power: watts,
		},
		note: [text(data.summary), text(data.additional_notes)].filter(Boolean).join("\n"),
		tables,
		sourceUrl: `${DECK_VERIFIED_GAME_URL.replaceAll("${appid}", `${appId}`)}?expandedId=${row.id}`,
	}
}

async function fetchRows(url: string, key: string, signal: AbortSignal) {
	const response = await fetchNoCors(url, { signal })
	if (response.status === 204 || response.status === 404) return []
	if (!response.ok) throw new Error(`Report request failed (${response.status})`)
	const data: unknown = await response.json()
	if (!isRecord(data) || !Array.isArray(data[key])) throw new Error("Invalid report response")
	return data[key] as unknown[]
}

export async function getDeckSettingsReports(appId: number, signal: AbortSignal): Promise<DeckSettingsReportPage> {
	const url = DECKSETTINGS_REPORT_ENDPOINT.replaceAll("${appid}", `${appId}`)
	const rows = await fetchRows(url, "entries", signal)
	return {
		reports: rows.flatMap(row => deckSettingsReport(row, appId) ?? []),
		hasMore: rows.length >= deckSettingsPageSize,
	}
}

export async function getDeckVerifiedReports(appId: number, signal: AbortSignal) {
	const url = DECK_VERIFIED_REPORT_ENDPOINT.replaceAll("${appid}", `${appId}`)
	const rows = await fetchRows(url, "reports", signal)
	return rows.flatMap(row => deckVerifiedReport(row, appId) ?? [])
}

export function hasAnyReports(appId: number, signal: AbortSignal): Promise<boolean> {
	const checks = [
		getReports(appId, signal).then(reports => reports.length > 0),
		getSDHQReview(appId, ["none"], signal).then(review => Boolean(review)),
		getDeckSettingsReports(appId, signal).then(page => page.reports.length > 0),
		getDeckVerifiedReports(appId, signal).then(reports => reports.length > 0),
	]
	return Promise.any(checks.map(async check => {
		if (!await check) throw new Error("No reports available")
		return true
	})).catch(() => false)
}

const getLocalStorageItem = <T,>(key: string, def: T): T => {
	const rawData = window.localStorage.getItem(key)
	if (rawData) return JSON.parse(rawData)

	return def
}

export const getToastedGames = (): number[] => {
	return getLocalStorageItem("sharedecky-toasted-games", [] as number[])
}

export const getSettings = (): PluginSettings => {
	const settings = getLocalStorageItem<Partial<PluginSettings> & {
		showShareDeckToasts?: boolean
		showSDHQToasts?: boolean
	}>("sharedecky-settings", {})

	return {
		showNotifications: settings.showNotifications ??
			((settings.showShareDeckToasts ?? true) || (settings.showSDHQToasts ?? true)),
		showAlways: settings.showAlways ?? false,
		showAllApps: settings.showAllApps ?? false,
	}
}

export const sendReportToast = (appId?: number) => {
	toaster.toast({
		title: "DeckSettings Reports Available",
		body: appId === undefined ? "Open DeckSettings for details." : getReportGameTitle(appId),
		className: staticClasses.FullHeight,
		playSound: true,
		sound: 8,
		eType: 1,
		onClick: () => openReportLink(appId),
		// duration: 1000000,  // For debugging/styling
		logo: <img height="40px" src={deckSettingsIcon} />,
	})
}
