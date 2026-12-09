import {
	ButtonItem,
	PanelSection,
	PanelSectionRow,
	Router,
} from "@decky/ui"
import { useContext, useEffect, useState } from "react"

import { ignoreSteam } from "../constants"
import { GameInfo, ShareDeckContext } from "../context"
import { getSettings } from "../requests"
import SettingsPage from "./settings"

const getInstalledGames = async () =>
	SteamClient.InstallFolder.GetInstallFolders().then((installFolders) => {
		const games: Required<GameInfo>[] = []
		const currentRunningGame = Router.MainRunningApp
		let runningGame: GameInfo | undefined = undefined
		installFolders.forEach((folder) => {
			folder.vecApps.forEach((app) => {
				if (!ignoreSteam.includes(app.nAppID)) {
					if (
						!runningGame &&
						currentRunningGame?.appid == app.nAppID
					)
						runningGame = {
							title: app.strAppName,
							appId: app.nAppID,
						}
					games.push({
						title: app.strAppName,
						appId: app.nAppID,
						sortAs: app.strSortAs,
					})
				}
			})
		})
		games.sort((a, b) => (a.sortAs > b.sortAs ? 1 : -1))
		return { games, runningGame }
	})

const getAllGames = async () => {
	const { collectionStore }: { collectionStore: CollectionStore } =
		window as any
	const games: Required<GameInfo>[] = []
	const currentRunningGame = Router.MainRunningApp

	let runningGame: GameInfo | undefined = undefined

	collectionStore.allGamesCollection.allApps.forEach((app) => {
		if (!ignoreSteam.includes(app.appid)) {
			if (
				!runningGame &&
				currentRunningGame?.appid == app.appid
			)
				runningGame = {
					title: app.display_name,
					appId: app.appid,
				}
			games.push({
				title: app.display_name,
				appId: app.appid,
				sortAs: app.sort_as,
			})
		}
	})

	games.sort((a, b) => (a.sortAs > b.sortAs ? 1 : -1))
	return { games, runningGame }
}

const useGamePicker = () => {
	const { setSelectedGame, showSettings, setShowSettings } = useContext(ShareDeckContext)
	const { showAllApps } = getSettings()
	const [gameList, setGameList] = useState<{
		showAllApps: boolean
		games: GameInfo[]
		runningGame?: GameInfo
	}>()

	useEffect(() => {
		let cancelled = false
		const loadGames = showAllApps ? getAllGames : getInstalledGames
		loadGames().then(result => {
			if (!cancelled) setGameList({ showAllApps, ...result })
		})
		return () => { cancelled = true }
	}, [showAllApps])

	const visibleList = gameList?.showAllApps === showAllApps ? gameList : undefined

	return {
		runningGame: visibleList?.runningGame,
		games: visibleList?.games,
		setSelectedGame,
		showSettings,
		setShowSettings,
		showAllApps,
	}
}

const GamePicker = () => {
	const {
		runningGame,
		games,
		showSettings,
		setShowSettings,
		setSelectedGame,
		showAllApps,
	} = useGamePicker()

	if (showSettings) return <SettingsPage />

	return (
		<div>
			<PanelSection>
				<PanelSectionRow>
					<ButtonItem
						layout="below"
						onClick={() => setShowSettings(true)}
					>
						Go To Settings
					</ButtonItem>
				</PanelSectionRow>
			</PanelSection>
			{runningGame ? (
				<PanelSection title="Current Game">
					<PanelSectionRow>
						<ButtonItem
							layout="below"
							onClick={() => setSelectedGame(runningGame)}
						>
							{runningGame.title}
						</ButtonItem>
					</PanelSectionRow>
				</PanelSection>
			) : null}
			<PanelSection
				title={showAllApps ? "All Games" : "Installed Games"}
				spinner={!games}
			>
				{games?.map((game) => (
					<PanelSectionRow key={`${game.appId}${game.title}`}>
						<ButtonItem
							layout="below"
							onClick={() => setSelectedGame(game)}
						>
							{game.title}
						</ButtonItem>
					</PanelSectionRow>
				))}
			</PanelSection>
		</div>
	)
}

export default GamePicker
