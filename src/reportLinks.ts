import { Navigation, QuickAccessTab, Router } from "@decky/ui"
import type { GameInfo } from "./context"

export const reportLinkEvent = "decksettings:open-reports"
const reportLinkKey = "decksettings-report-link"

export function openReportWebsite(url: string) {
	Navigation.NavigateToExternalWeb(url)
	Router.CloseSideMenus()
}

export function getReportGameTitle(appId: number) {
	return window.appStore?.GetAppOverviewByAppID?.(appId)?.display_name ?? `App ${appId}`
}

export function takeReportLink(): GameInfo | undefined {
	const appId = Number(window.sessionStorage.getItem(reportLinkKey))
	if (!Number.isSafeInteger(appId) || appId <= 0) return
	window.sessionStorage.removeItem(reportLinkKey)
	return { appId, title: getReportGameTitle(appId) }
}

export function openReportLink(appId?: number) {
	if (appId !== undefined) {
		window.sessionStorage.setItem(reportLinkKey, String(appId))
		window.dispatchEvent(new Event(reportLinkEvent))
	}

	// Decky's notification tray closes the side menus after running the click handler.
	setTimeout(() => {
		Navigation.OpenQuickAccessMenu(QuickAccessTab.Decky)
		const decky = window as Window & {
			DeckyPluginLoader?: { deckyState?: { setActivePlugin?: (name: string) => void } }
		}
		decky.DeckyPluginLoader?.deckyState?.setActivePlugin?.("DeckSettings")
	}, 250)
}

export function getNotificationPreviewAppId() {
	const path = Router.WindowStore?.GamepadUIMainWindowInstance?.m_locationPathname
	const appId = Number(path?.match(/^\/library\/app\/(\d+)\/?$/)?.[1])
	return Number.isSafeInteger(appId) && appId > 0 ? appId : Router.MainRunningApp?.appid
}
