import { createContext, useState } from "react"
import { formatReportUnit, reportSections } from "../reportDetails"

type ShareDeckContextType = {
	selectedGame: GameInfo | null
	setSelectedGame: (val: GameInfo | null) => void
	showSettings: boolean
	setShowSettings: (val: boolean) => void
	reports: Report[]
	setReports: (val: Report[]) => void
	isLoading: boolean
	setLoading: (val: boolean) => void
	openReports: number[]
	setOpenReports: (val: number[]) => void
}

export type GameInfo = {
	title: string
	appId?: number
	sortAs?: string
}

export type PluginSettings = {
	showNotifications: boolean
	showAlways: boolean
	showAllApps: boolean
}

const DEFAULT_CONTEXT: ShareDeckContextType = {
	selectedGame: null,
	setSelectedGame: () => {},
	showSettings: false,
	setShowSettings: () => {},
	reports: [],
	setReports: () => {},
	isLoading: false,
	setLoading: () => {},
	openReports: [],
	setOpenReports: () => {},
}

export const ShareDeckContext =
	createContext<ShareDeckContextType>(DEFAULT_CONTEXT)

export const ShareDeckProvider = (props: React.PropsWithChildren<{}>) => {
	const [selectedGame, setSelectedGame] = useState<GameInfo | null>(null)
	const [showSettings, setShowSettings] = useState<boolean>(false)
	const [reports, setReports] = useState<Report[]>([])
	const [isLoading, setLoading] = useState<boolean>(false)
	const [openReports, setOpenReports] = useState<number[]>([])

	return (
		<ShareDeckContext.Provider
			value={{
				selectedGame,
				setSelectedGame,
				showSettings,
				setShowSettings,
				reports,
				setReports,
				isLoading,
				setLoading,
				openReports,
				setOpenReports,
			}}
			{...props}
		/>
	)
}

const BATTERYSIZE = 2400
const shareDeckDevices = new Map([
	["steamdeck_lcd", "Steam Deck LCD"],
	["steamdeck_oled", "Steam Deck OLED"],
])

export function formatBatteryLife(minutes: number) {
	const totalMinutes = Math.round(minutes)
	if (!Number.isFinite(totalMinutes) || totalMinutes < 1) return

	const hours = Math.floor(totalMinutes / 60)
	const remainingMinutes = totalMinutes % 60
	return [hours && `${hours}h`, remainingMinutes && `${remainingMinutes}m`].filter(Boolean).join(" ")
}

export function formatRoundedHours(minutes: number | undefined) {
	if (minutes === undefined || !Number.isFinite(minutes) || minutes <= 0) return

	const hours = Math.round(minutes / 15) / 4
	return hours > 0 ? `${hours} h` : "<0.25 h"
}

export interface SteamUser {
	personaname?: string
}

export interface ReportInterface {
	id: number
	app_id: number
	device?: string | null
	app_build_id?: string
	user_id?: number
	proton_version?: string
	steamos_version?: string
	bios_version?: string
	power_draw?: number
	graphics_preset?: string
	halfrate_shading?: boolean
	resolution_horizontal?: number
	resolution_vertical?: number
	scaling_filter?: string
	framerate_limit?: number
	average_framerate?: number
	tdp_limit?: string
	gpu_clock?: string
	note?: string
	created_at?: string
	updated_at?: string
	favourites_count?: number
	screen_refresh_rate?: number
	user?: SteamUser
}

export interface TableItem {
	label: string
	value: any
	fullWidth?: boolean
}

export interface ShareDeckTable {
	title: string
	rows: TableItem[]
	unchanged?: boolean
}

export class Report implements ReportInterface {
	id: number
	app_id: number
	device?: string
	app_build_id?: string
	user_id?: number
	proton_version?: string
	steamos_version?: string
	bios_version?: string
	power_draw?: number
	graphics_preset?: string
	halfrate_shading?: boolean
	resolution_horizontal?: number
	resolution_vertical?: number
	scaling_filter?: string
	framerate_limit?: number
	average_framerate?: number
	tdp_limit?: string
	gpu_clock?: string
	note?: string
	created_at?: string
	updated_at?: string
	favourites_count?: number
	screen_refresh_rate?: number
	user?: SteamUser

	constructor(data: ReportInterface) {
		this.id = data.id
		this.app_id = data.app_id
		this.device = typeof data.device === "string" ? data.device.trim() || undefined : undefined
		this.app_build_id = data.app_build_id
		this.user_id = data.user_id
		this.proton_version = data.proton_version
		this.steamos_version = data.steamos_version
		this.bios_version = data.bios_version
		this.power_draw = data.power_draw
		this.graphics_preset = data.graphics_preset
		this.halfrate_shading = data.halfrate_shading
		this.resolution_horizontal = data.resolution_horizontal
		this.resolution_vertical = data.resolution_vertical
		this.scaling_filter = data.scaling_filter
		this.framerate_limit = data.framerate_limit
		this.average_framerate = data.average_framerate
		this.tdp_limit = data.tdp_limit
		this.gpu_clock = data.gpu_clock
		this.note = data.note
		this.created_at = data.created_at
		this.updated_at = data.updated_at
		this.favourites_count = data.favourites_count
		this.screen_refresh_rate = data.screen_refresh_rate
		this.user = data.user as SteamUser
	}

	public get resolution() {
		if (this.resolution_vertical && this.resolution_horizontal) {
			return `${this.resolution_horizontal} × ${this.resolution_vertical}`
		}
		return null
	}

	public get playtimeMinutes() {
		return this.power_draw ? BATTERYSIZE / this.power_draw : undefined
	}

	public get playtime() {
		const minutes = this.playtimeMinutes
		return minutes === undefined ? null : formatBatteryLife(minutes) ?? null
	}

	private get graphicsPreset() {
		return this.graphics_preset?.trim().replace(/^./, letter => letter.toUpperCase())
	}

	public get tables() {
		const tables: ShareDeckTable[] = [
			{
				title: reportSections.system,
				rows: [
					{ label: "Device", value: shareDeckDevices.get(this.device?.toLowerCase() ?? "") ?? this.device },
					{ label: "SteamOS version", value: this.steamos_version },
					{ label: "BIOS version", value: this.bios_version },
				],
			},
			{
				title: reportSections.gameProperties,
				rows: [{ label: "Proton version", value: this.proton_version }],
			},
			{
				title: reportSections.graphics,
				rows: [
					{ label: "Graphics preset", value: this.graphicsPreset },
					{ label: "Resolution", value: this.resolution },
				],
			},
			{
				title: reportSections.steamos,
				rows: [
					{ label: "Frame rate limit", value: formatReportUnit(this.framerate_limit, "FPS") },
					{ label: "Screen refresh rate", value: formatReportUnit(this.screen_refresh_rate, "Hz") },
					{ label: "TDP limit", value: formatReportUnit(this.tdp_limit, "W") },
					{ label: "GPU clock", value: formatReportUnit(this.gpu_clock, "MHz") },
					{ label: "Scaling filter", value: this.scaling_filter },
					{ label: "Half-rate shading", value: this.halfrate_shading == null ? undefined : this.halfrate_shading ? "On" : "Off" },
				],
			},
			{
				title: reportSections.performance,
				rows: [{ label: "Average frame rate", value: formatReportUnit(this.average_framerate, "FPS") }],
			},
			{
				title: reportSections.battery,
				rows: [
					{ label: "Estimated battery life", value: this.playtime },
					{ label: "Power draw", value: formatReportUnit(this.power_draw, "W") },
				],
			},
		]

		return tables.map(table => ({
			...table,
			rows: table.rows.filter(row => row.value != null && String(row.value).trim()),
		})).filter(table => table.rows.length > 0)
	}
}
