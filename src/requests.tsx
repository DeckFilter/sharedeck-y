import { fetchNoCors, toaster } from "@decky/api"
import {
	Navigation,
	QuickAccessTab,
	staticClasses,
} from "@decky/ui"

import sdhqlogo from "../assets/sdhqlogo.jpg"
import sharedecklogo from "../assets/sharedecklogo.png"
import { SDHQ_REPORT_ENDPOINT, SHAREDECK_REPORT_ENDPOINT } from "./constants"
import { PluginSettings, Report, ReportInterface } from "./context"
import { SDHQReport } from "./pages/sdhqReport"

export const getReports = async (appId: number | string) => {
	const url = SHAREDECK_REPORT_ENDPOINT.replaceAll("${appid}", `${appId}`)
	const res = await fetchNoCors(url, {
		method: "GET",
		cache: "no-store",
	}).catch(() => null)

	if (res?.ok) {
		const reports = await res.json() as ReportInterface[]
		return reports.map((reportData) => new Report(reportData))
	} else {
		return []
	}
}

export const getSDHQReview = async (
	appId: number | string,
	fields: string[]
) => {
	const url = SDHQ_REPORT_ENDPOINT.replaceAll("${appid}", `${appId}`)
	const fieldsParam = `&_fields=${fields.join()}`

	const res = await fetchNoCors(
		`${url}${fieldsParam}`,
		{
			headers: { "User-Agent": "PostmanRuntime/7.30.0" },
			method: "GET",
			cache: "no-store",
		}
	).catch(() => null)

	if (res?.ok) {
		const reports = await res.json() as Partial<SDHQReport>[]
		if (reports.length > 0) return reports[0]
	}
	return null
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
	return getLocalStorageItem("sharedecky-settings", {
		showShareDeckToasts: true,
		showSDHQToasts: true,
		showAlways: false,
		showAllApps: false,
	})
}

const sendToast = (title: string, img: string) => {
	toaster.toast({
		title: title,
		body: "Open DeckSettings Plugin for details...",
		className: staticClasses.FullHeight,
		playSound: true,
		sound: 8,
		eType: 1,
		onClick: () => {
			console.log("tapped")
			Navigation.OpenQuickAccessMenu(QuickAccessTab.Decky)
		},
		// duration: 1000000,  // For debugging/styling
		logo: <img height="40px" src={img} />,
	})
}

export const sendShareDeckToast = () => {
	sendToast("ShareDeck Reports Available", sharedecklogo)
}

export const sendSDHQToast = () => {
	sendToast("SteamDeckHQ Review Available", sdhqlogo)
}
