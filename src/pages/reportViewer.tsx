import {
	ButtonItem,
	Field,
	Navigation,
	PanelSection,
	PanelSectionRow,
	Router,
} from "@decky/ui"
import { useContext, useEffect, useState } from "react"

import Subpage from "../components/subpage"
import LoadingPanel from "../components/loadingPanel"
import { Report, ShareDeckContext } from "../context"
import { getReports, getSDHQReview } from "../requests"
import { ReportElement, ReportText } from "./reportElement"
import { SDHQHeader, SDHQReport, SDHQReportElement } from "./sdhqReport"
import GameBanner from "../components/gameBanner"

const GameReports = () => {
	const { selectedGame, setSelectedGame } = useContext(ShareDeckContext)
	const [loadingSharedeck, setLoadingSharedeck] = useState(true)
	const [loadingSDHQ, setLoadingSDHQ] = useState(true)
	const [sdhqReport, setSdhqReport] = useState<SDHQReport | null>(null)
	const [reports, setReports] = useState<Report[]>([])
	const [selectedReport, setSelectedReport] = useState<Report | null>(null)
	const [selectedSDHQ, setSelectedSDHQ] = useState(false)

	useEffect(() => {
		if (typeof selectedGame?.appId === "number") {
			getReports(selectedGame.appId).then((res) => {
				if (res !== undefined) setReports(res)
				setLoadingSharedeck(false)
			})
			getSDHQReview(selectedGame.appId, [
				"acf.steamos_settings",
				"acf.optimized_and_recommended_settings.steamos_settings",
				"link",
				"acf.optimized_and_recommended_settings.proton_version",
				"acf.optimized_and_recommended_settings.game_settings",
				"acf.optimized_and_recommended_settings.projected_battery_usage_and_temperature",
				"acf.sdhq_rating,excerpt.rendered",
			]).then((res) => {
				if (res !== undefined) setSdhqReport(res as SDHQReport)
				setLoadingSDHQ(false)
			})
		} else {
			setLoadingSharedeck(false)
			setLoadingSDHQ(false)
		}
	}, [selectedGame])

	if (loadingSharedeck || loadingSDHQ)
		return (
			<Subpage key="loading" onBack={() => setSelectedGame(null)}>
				<Field focusable padding="none" bottomSeparator="none">
					<LoadingPanel />
				</Field>
			</Subpage>
		)

	if (selectedReport) {
		return (
			<Subpage key="sharedeck" onBack={() => setSelectedReport(null)}>
				{selectedGame && <GameBanner key={selectedGame.appId} {...selectedGame} />}
				<ReportElement report={selectedReport} />
			</Subpage>
		)
	}

	if (selectedSDHQ) {
		return (
			<Subpage key="sdhq" onBack={() => setSelectedSDHQ(false)}>
				{selectedGame && <GameBanner key={selectedGame.appId} {...selectedGame} />}
				<SDHQReportElement report={sdhqReport!} />
				<PanelSection>
					<PanelSectionRow>
						<ButtonItem
							layout="below"
							onClick={() => openWeb(sdhqReport!.link)}
						>
							Open in SteamDeckHQ
						</ButtonItem>
					</PanelSectionRow>
				</PanelSection>
			</Subpage>
		)
	}

	return (
		<Subpage onBack={() => setSelectedGame(null)}>
			{selectedGame && <GameBanner key={selectedGame.appId} {...selectedGame} />}
			{sdhqReport ? (
				<PanelSection title="SteamDeckHQ">
					<PanelSectionRow>
						<ButtonItem
							layout="below"
							onClick={() => setSelectedSDHQ(true)}
						>
							<SDHQHeader report={sdhqReport} />
						</ButtonItem>
					</PanelSectionRow>
				</PanelSection>
			) : null}
			<PanelSection title="ShareDeck Reports">
				{reports.map((report) => (
					<PanelSectionRow>
						<ButtonItem
							layout="below"
							onClick={() => setSelectedReport(report)}
						>
							{report.playtime} |{" "}
							<small>
								{report.power_draw}w | {report.fps} |{" "}
								{report.graphics_preset}
							</small>
						</ButtonItem>
					</PanelSectionRow>
				))}
				<ReportText
					text={reports.length === 0
						? "No ShareDeck Reports were found for this game. Maybe you can add one? Check out https://sharedeck.games"
						: "Using your own configuration? Share it at https://sharedeck.games"}
				/>
				{/* <ButtonItem
						onClick={() =>
							openWeb(
								SHAREDECK_NEW_REPORT_URL.replaceAll(
									"${appid}",
									selectedGame?.appId?.toString() || ""
								)
							)
						}
						layout="below"
						label={
							reports.length === 0
								? "No Reports were found for this game. Maybe you can add one?"
								: "Using your own configuration? Share it here!"
						}
					>
						Submit Report
					</ButtonItem> */}
			</PanelSection>
		</Subpage>
	)

	return <div></div>
}

export default GameReports

function openWeb(url: string) {
	Navigation.NavigateToExternalWeb(url)
	Router.CloseSideMenus()
}
