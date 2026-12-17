import { definePlugin } from "@decky/api"
import { useContext, useEffect } from "react"
import { FaCogs } from "react-icons/fa"

import { ShareDeckContext, ShareDeckProvider } from "./context"
import GamePicker from "./pages/gamePicker"
import GameReports from "./pages/reportViewer"
import { reportLinkEvent, takeReportLink } from "./reportLinks"
import {
	getSettings,
	getToastedGames,
	hasAnyReports,
	reportToastHistoryKey,
	sendReportToast,
} from "./requests"

// This is a hack to remove ShareDeck-y (the old name for this plugin)
// if (window.DeckyPluginLoader?.hasPlugin("ShareDeck-y"))
// 	//@ts-ignore
// 	window.DeckyPluginLoader?.unloadPlugin("ShareDeck-y")

const ShareDecky = () => {
	// removePlugin("ShareDeck-y")

	const { selectedGame, setSelectedGame, setShowSettings } = useContext(ShareDeckContext)

	useEffect(() => {
		const openLinkedGame = () => {
			const linkedGame = takeReportLink()
			if (!linkedGame) return
			setSelectedGame(linkedGame)
			setShowSettings(false)
		}
		window.addEventListener(reportLinkEvent, openLinkedGame)
		openLinkedGame()
		return () => window.removeEventListener(reportLinkEvent, openLinkedGame)
	}, [setSelectedGame, setShowSettings])

	if (selectedGame === null) return <GamePicker />

	return <GameReports key={selectedGame.appId} />
}

export default definePlugin(() => {
	const notificationChecks = new Map<number, AbortController>()

	const checkForReports = async (appId: number) => {
		if (notificationChecks.has(appId)) return
		const settings = getSettings()
		if (!settings.showNotifications || (!settings.showAlways && getToastedGames().includes(appId))) return

		const controller = new AbortController()
		notificationChecks.set(appId, controller)
		const foundReports = await hasAnyReports(appId, controller.signal)
		if (controller.signal.aborted) return
		controller.abort()
		if (!foundReports) return

		const currentSettings = getSettings()
		if (!currentSettings.showNotifications) return
		sendReportToast(appId)

		if (!currentSettings.showAlways) {
			const toastedGames = getToastedGames()
			window.localStorage.setItem(
				reportToastHistoryKey,
				JSON.stringify([...toastedGames, appId])
			)
		}
	}

	const onGameChange =
		SteamClient.GameSessions.RegisterForAppLifetimeNotifications(
			// Using GameSessions.Register... because Apps.RegisterForGameActionStart
			// runs immediately upon hitting play, but toasts won't play sounds at that time.
			(appState) => {
				const appId = appState.unAppID
				if (appState.bRunning) {
					void checkForReports(appId)
				} else {
					notificationChecks.get(appId)?.abort()
					notificationChecks.delete(appId)
				}
			}
		)

	return {
		name: "DeckSettings",
		titleView: <div>DeckSettings</div>,
		content: (
			<ShareDeckProvider>
				<ShareDecky />
			</ShareDeckProvider>
		),
		icon: <FaCogs />,
		alwaysRender: true,
		onDismount() {
			onGameChange.unregister()
			for (const controller of notificationChecks.values()) controller.abort()
		},
	}
})
