import {
	ButtonItem,
	Navigation,
	PanelSection,
	PanelSectionRow,
	Router,
} from "@decky/ui"
import { useContext, useEffect, useState } from "react"

import GameBanner from "../components/gameBanner"
import LoadingPanel from "../components/loadingPanel"
import Subpage from "../components/subpage"
import { DECKSETTINGS_GAME_URL } from "../constants"
import { Report, ShareDeckContext } from "../context"
import { getDeckSettingsReports, getDeckVerifiedReports, getReports, getSDHQReview } from "../requests"
import type { CommunityReport, DeckSettingsReportPage } from "../requests"
import { ReportElement, ReportText } from "./reportElement"
import { SDHQHeader, SDHQReport, SDHQReportElement } from "./sdhqReport"

const GameReports = () => {
	const { selectedGame, setSelectedGame } = useContext(ShareDeckContext)
	const appId = selectedGame?.appId
	const [shareDeck, setShareDeck] = useState<PromiseSettledResult<Report[]>>()
	const [sdhq, setSDHQ] = useState<PromiseSettledResult<Partial<SDHQReport> | null>>()
	const [deckSettings, setDeckSettings] = useState<PromiseSettledResult<DeckSettingsReportPage>>()
	const [deckVerified, setDeckVerified] = useState<PromiseSettledResult<CommunityReport[]>>()
	const [selectedReport, setSelectedReport] = useState<Report | CommunityReport | null>(null)
	const [selectedSDHQ, setSelectedSDHQ] = useState(false)
	const loadingReports = typeof appId === "number" && (!shareDeck || !sdhq || !deckSettings || !deckVerified)
	const reports = shareDeck?.status === "fulfilled" ? shareDeck.value : []
	const sdhqReport = sdhq?.status === "fulfilled" ? sdhq.value as SDHQReport | null : null
	const deckSettingsPage = deckSettings?.status === "fulfilled" ? deckSettings.value : undefined

	useEffect(() => {
		if (typeof appId !== "number") return

		const controller = new AbortController()
		const { signal } = controller

		async function load<T>(request: Promise<T>, publish: (result: PromiseSettledResult<T>) => void) {
			let result: PromiseSettledResult<T>
			try {
				result = { status: "fulfilled", value: await request }
			} catch (reason) {
				result = { status: "rejected", reason }
			}
			if (!signal.aborted) publish(result)
		}

		void load(getReports(appId, signal), setShareDeck)
		void load(getSDHQReview(appId, [
			"acf.steamos_settings",
			"acf.optimized_and_recommended_settings.steamos_settings",
			"link",
			"acf.optimized_and_recommended_settings.proton_version",
			"acf.optimized_and_recommended_settings.game_settings",
			"acf.optimized_and_recommended_settings.projected_battery_usage_and_temperature",
			"acf.sdhq_rating,excerpt.rendered",
		], signal), setSDHQ)
		void load(getDeckSettingsReports(appId, signal), setDeckSettings)
		void load(getDeckVerifiedReports(appId, signal), setDeckVerified)
		return () => controller.abort()
	}, [appId])

	if (selectedReport) {
		const sourceUrl = "sourceUrl" in selectedReport ? selectedReport.sourceUrl : undefined
		return (
			<Subpage key="report" onBack={() => setSelectedReport(null)}>
				{selectedGame && <GameBanner key={selectedGame.appId} {...selectedGame} />}
				<ReportElement report={selectedReport} />
				{sourceUrl && (
					<PanelSection>
						<PanelSectionRow>
							<ButtonItem layout="below" onClick={() => openWeb(sourceUrl)}>
								Open Original Report
							</ButtonItem>
						</PanelSectionRow>
					</PanelSection>
				)}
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
			{loadingReports && <LoadingPanel title="Reports" />}
			{(sdhqReport || sdhq?.status === "rejected") && (
				<PanelSection title="SteamDeckHQ">
					{sdhqReport ? (
						<PanelSectionRow>
							<ButtonItem
								layout="below"
								onClick={() => setSelectedSDHQ(true)}
							>
								<SDHQHeader report={sdhqReport} />
							</ButtonItem>
						</PanelSectionRow>
					) : <ReportText text="Couldn't load reports." />}
				</PanelSection>
			)}
			{(shareDeck || typeof appId !== "number") && (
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
						text={shareDeck?.status === "rejected"
							? "Couldn't load reports."
							: reports.length === 0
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
			)}
			{[
				{
					name: "DeckSettings.com",
					reports: deckSettingsPage?.reports,
					failed: deckSettings?.status === "rejected",
					moreUrl: deckSettingsPage?.hasMore
						? DECKSETTINGS_GAME_URL.replaceAll("${appid}", `${appId}`)
						: undefined,
				},
				{
					name: "Deck Verified Games",
					reports: deckVerified?.status === "fulfilled" ? deckVerified.value : undefined,
					failed: deckVerified?.status === "rejected",
				},
			].map(({ name, reports, failed, moreUrl }) => (failed || (reports?.length ?? 0) > 0 || moreUrl) && (
				<PanelSection key={name} title={name}>
					{failed && <ReportText text="Couldn't load reports." />}
					{reports?.map(report => (
						<PanelSectionRow key={report.id}>
							<ButtonItem layout="below" onClick={() => setSelectedReport(report)}>
								{report.header}
							</ButtonItem>
						</PanelSectionRow>
					))}
					{moreUrl && (
						<PanelSectionRow>
							<ButtonItem layout="below" onClick={() => openWeb(moreUrl)}>
								See More Reports
							</ButtonItem>
						</PanelSectionRow>
					)}
				</PanelSection>
			))}
		</Subpage>
	)

	return <div></div>
}

export default GameReports

function openWeb(url: string) {
	Navigation.NavigateToExternalWeb(url)
	Router.CloseSideMenus()
}
