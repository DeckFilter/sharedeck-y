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
import { formatBatteryLife, formatRoundedHours, PluginSettings, Report, ReportInterface, ShareDeckTable, SteamUser } from "./context"
import { SDHQReport } from "./pages/sdhqReport"
import { formatReportUnit, reportSections } from "./reportDetails"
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

const detailUnits = new Map([
	["Target frame rate", "FPS"],
	["Average frame rate", "FPS"],
	["Frame limit", "FPS"],
	["Frame-rate limit", "FPS"],
	["Screen refresh rate", "Hz"],
	["Average power draw", "W"],
	["TDP limit", "W"],
	["GPU clock", "MHz"],
])

function detailValue(label: string, raw: unknown) {
	if (typeof raw === "boolean") return raw ? "On" : "Off"

	const value = text(raw)
	if (!value) return
	if (label === "Battery life") {
		const duration = value.match(/^(\d+(?:\.\d+)?)\s*(?:min(?:ute)?s?)?$/i)
		if (duration) return formatBatteryLife(Number(duration[1])) ?? value
	}
	if (value.toLowerCase() === "default") return "Default"

	const unit = detailUnits.get(label)
	return unit ? formatReportUnit(value, unit) : value
}

function table(title: string, values: [string, unknown, boolean?][]): ShareDeckTable {
	return {
		title,
		rows: values.flatMap(([label, raw, fullWidth]) => {
			const value = detailValue(label, raw)
			return value ? [{ label, value, fullWidth }] : []
		}),
	}
}

const sectionTitles = new Map([
	["system", reportSections.system],
	["gameProperties", reportSections.gameProperties],
	["performanceMenu", reportSections.steamos],
	["graphics", reportSections.graphics],
	["configuration", "Configuration"],
	["performance", reportSections.performance],
	["batteryPowerUsage", reportSections.battery],
	["additionalInformation", reportSections.additional],
])

const deckSettingsUnchanged: [string, string][] = [
	["game-properties", reportSections.gameProperties],
	["steamos", reportSections.steamos],
	["graphics", reportSections.graphics],
]

function deckSettingsDeviceRows(device: string, label: string) {
	if (/\bSteam\s*Deck\b/i.test(device)) return [{ label, value: device }]

	const configuration: string[] = []
	const model = device.replace(/\s*\(([^()]*)\)/g, (_, details: string) => {
		if (details.trim()) configuration.push(details.trim())
		return ""
	}).trim()

	if (!model || /[()]/.test(model) || configuration.length === 0) return [{ label, value: device }]
	return [{ label, value: model }, { label: "Device configuration", value: configuration.join(", ") }]
}

function deckSettingsReport(wrapped: unknown, appId: number): CommunityReport | undefined {
	if (!isRecord(wrapped) || !isRecord(wrapped.entry)) return
	const { game, report } = wrapped.entry
	if (!isRecord(game) || game.appId !== appId || !isRecord(report) || typeof report.id !== "string" || !report.id) return

	const pluggedIn = report.batteryLifeSource === "plugged-in"
	const unchanged = Array.isArray(report.unchangedSections) ? report.unchangedSections : []
	const sections = isRecord(report.structuredSections) ? report.structuredSections : {
		system: report.system,
		configuration: report.configuration,
		graphics: report.graphics,
	}
	const tables = Object.entries(sections).flatMap(([section, rows]) => {
		if (!Array.isArray(rows)) return []
		const title = sectionTitles.get(section) ?? section
		const groups = new Map<string, [string, unknown, boolean?][]>()
		for (const row of rows) {
			if (!isRecord(row) || typeof row.label !== "string") continue
			const value = pluggedIn && row.label === "Power source" ? "Docked" : row.value
			const category = section === "graphics" && !unchanged.includes("graphics") ? text(row.category) : undefined
			const groupTitle = category && category !== "Graphics" ? `${title} — ${category}` : title
			const field: [string, unknown, boolean?] = [
				row.label, value, row.label === "Launch options" || row.label === "Additional information",
			]
			const group = groups.get(groupTitle)
			if (group) group.push(field)
			else groups.set(groupTitle, [field])
		}
		return Array.from(groups, ([groupTitle, values]) => table(groupTitle, values))
	}).filter(section => section.rows.length)
	for (const [id, title] of deckSettingsUnchanged) {
		if (!unchanged.includes(id)) continue
		const section = tables.find(section => section.title === title)
		if (section) {
			section.unchanged = true
			section.rows = section.rows.filter(row => row.value !== "Default")
		} else {
			tables.push({ title, rows: [], unchanged: true })
		}
	}
	const system = tables.find(section => section.title === reportSections.system)
	const deviceIndex = system?.rows.findIndex(row => row.label === "Device" || row.label === "Handheld") ?? -1
	const deviceRow = system?.rows[deviceIndex]
	const device = text(deviceRow?.value) ?? text(report.device)
	if (device) {
		const rows = deckSettingsDeviceRows(device, deviceRow?.label ?? "Device")
		if (!system) tables.unshift({ title: reportSections.system, rows })
		else {
			if (system.rows.some(row => row.label === "Device configuration")) rows.splice(1)
			system.rows.splice(Math.max(deviceIndex, 0), deviceRow ? 1 : 0, ...rows)
		}
	}
	const fps = withUnit(text(report.averageFps) ?? report.targetFps, "FPS")
	const power = withUnit(report.powerDraw, "W")
	const note = text(report.note)
	const noteInDetails = tables.some(section => section.title === reportSections.additional &&
		section.rows.some(row => row.label === "Additional information" && row.value === note))

	return {
		id: report.id,
		createdAt: text(wrapped.entry.createdAt),
		updatedAt: text(wrapped.entry.updatedAt),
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

function deckVerifiedSettings(value: unknown, fallbackTitle: string): ShareDeckTable[] {
	const settings = text(value)
	if (!settings) return []

	const tables: ShareDeckTable[] = []
	let section: ShareDeckTable = { title: fallbackTitle, rows: [] }
	let prose: string[] = []

	function addProse() {
		const value = prose.join("\n").trim()
		if (value) section.rows.push({ label: "", value, fullWidth: true })
		prose = []
	}

	for (const sourceLine of settings.split(/\r?\n/)) {
		const line = sourceLine.trim()
		const heading = line.match(/^#{1,6}\s+(.+?)(?:\s+#+)?$/)
		if (heading) {
			addProse()
			if (section.rows.length) tables.push(section)
			const name = heading[1]
			const title = name.toLowerCase() === reportSections.graphics.toLowerCase()
				? reportSections.graphics : `${reportSections.graphics} — ${name}`
			section = { title, rows: [] }
			continue
		}

		const plain = line.replace(/^[-*+]\s+/, "").replace(/\*\*([^*]+)\*\*/g, "$1")
		const setting = plain.match(/^(?!https?:\/\/|!?\[)([^:]+):\s*(\S.*)$/i)
		if (setting) {
			addProse()
			section.rows.push({ label: setting[1].trim(), value: setting[2] })
		} else {
			prose.push(line)
		}
	}
	addProse()
	if (section.rows.length) tables.push(section)
	return tables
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
		table(reportSections.system, [
			["Device", device], ["OS version", data.os_version], ["Launcher", data.launcher],
		]),
		table(reportSections.gameProperties, [
			["Compatibility tool", data.steam_play_compatibility_tool_used],
			["Compatibility tool version", data.compatibility_tool_version],
			["Resolution", data.game_resolution], ["Launch options", data.custom_launch_options, true],
		]),
		...deckVerifiedSettings(data.game_display_settings, `${reportSections.graphics} — Display`),
		...deckVerifiedSettings(data.game_graphics_settings, reportSections.graphics),
		table(reportSections.steamos, [
			["Frame limit", data.frame_limit], ["Disable frame limit", data.disable_frame_limit],
			["TDP limit", data.tdp_limit], ["GPU clock", data.manual_gpu_clock],
			["Scaling mode", data.scaling_mode], ["Scaling filter", data.scaling_filter],
			["Variable refresh rate", data.enable_vrr], ["Allow tearing", data.allow_tearing],
			["Half-rate shading", data.half_rate_shading],
		]),
		table(reportSections.performance, [
			["Target frame rate", data.target_framerate], ["Performance rating", data.performance_rating],
		]),
		table(reportSections.battery, [
			["Battery life", data.calculated_battery_life_minutes], ["Average power draw", watts],
		]),
	].filter(section => section.rows.length)
	return {
		id: String(row.id),
		createdAt: text(row.created_at),
		updatedAt: text(row.updated_at),
		summary: {
			fps,
			battery: formatRoundedHours(Number(text(data.calculated_battery_life_minutes))),
			power: watts,
		},
		note: [text(data.summary) ?? (!device && !fps && !watts ? text(row.title) : undefined), text(data.additional_notes)]
			.filter(Boolean).join("\n\n"),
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

export const reportToastHistoryKey = "decksettings-notified-games"

export const getToastedGames = (): number[] => {
	return getLocalStorageItem<number[]>(reportToastHistoryKey, [])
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
