import {
	ButtonItem,
	PanelSection,
	PanelSectionRow,
} from "@decky/ui"
import { useContext, useEffect, useState } from "react"
import type { ReactNode } from "react"

import deckSettingsIcon from "../../assets/decksettings-icon.png"
import deckVerifiedIcon from "../../assets/deckverified.png"
import sdhqIcon from "../../assets/sdhqlogo.jpg"
import shareDeckIcon from "../../assets/sharedecklogo.png"
import GameBanner from "../components/gameBanner"
import LoadingPanel from "../components/loadingPanel"
import ReportSummary from "../components/reportSummary"
import Subpage from "../components/subpage"
import { DECKSETTINGS_GAME_URL } from "../constants"
import { formatRoundedHours, Report, ShareDeckContext } from "../context"
import { openReportWebsite } from "../reportLinks"
import { getDeckSettingsReports, getDeckVerifiedReports, getReports, getSDHQReview } from "../requests"
import type { CommunityReport, DeckSettingsReportPage } from "../requests"
import { ReportElement, ReportText } from "./reportElement"
import { SDHQHeader, SDHQReport, SDHQReportElement } from "./sdhqReport"

const sources = {
	deckSettings: { name: "DeckSettings.com", icon: deckSettingsIcon },
	sdhq: { name: "SteamDeckHQ", icon: sdhqIcon },
	shareDeck: { name: "ShareDeck", icon: shareDeckIcon },
	deckVerified: { name: "Deck Verified Games", icon: deckVerifiedIcon },
}

type ReportRow = {
	source: keyof typeof sources
	id: string | number
	timestamp: number
	summary: ReactNode
	open: () => void
}

function reportTimestamp(...dates: (string | undefined)[]) {
	for (const date of dates) {
		if (!date) continue
		// WordPress GMT timestamps omit the timezone suffix.
		const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(date) ? date + "Z" : date
		const timestamp = Date.parse(normalized)
		if (Number.isFinite(timestamp)) return timestamp
	}
	return -Infinity
}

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
			"date_gmt",
			"date",
			"modified_gmt",
			"modified",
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
							<ButtonItem layout="below" onClick={() => openReportWebsite(sourceUrl)}>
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
						onClick={() => openReportWebsite(sdhqReport!.link)}
						>
							Open in SteamDeckHQ
						</ButtonItem>
					</PanelSectionRow>
				</PanelSection>
			</Subpage>
		)
	}

	const communityReports = [
		["deckSettings", deckSettingsPage?.reports ?? []],
		["deckVerified", deckVerified?.status === "fulfilled" ? deckVerified.value : []],
	] as const
	const rows: ReportRow[] = communityReports.flatMap(([source, reports]) => reports.map(report => ({
		source,
		id: report.id,
		timestamp: reportTimestamp(report.createdAt, report.updatedAt),
		summary: <ReportSummary {...report.summary} />,
		open: () => setSelectedReport(report),
	})))
	if (sdhqReport) {
		rows.push({
			source: "sdhq",
			id: sdhqReport.link,
			timestamp: reportTimestamp(sdhqReport.date_gmt, sdhqReport.date, sdhqReport.modified_gmt, sdhqReport.modified),
			summary: <SDHQHeader report={sdhqReport} />,
			open: () => setSelectedSDHQ(true),
		})
	}
	rows.push(...reports.map((report): ReportRow => {
		const fps = report.average_framerate ?? report.framerate_limit
		return {
			source: "shareDeck",
			id: report.id,
			timestamp: reportTimestamp(report.created_at, report.updated_at),
			summary: (
				<ReportSummary
					fps={fps != null ? `${fps} FPS` : undefined}
					battery={formatRoundedHours(report.playtimeMinutes)}
					power={report.power_draw ? `${report.power_draw} W` : undefined}
				/>
			),
			open: () => setSelectedReport(report),
		}
	}))
	rows.sort((a, b) => b.timestamp - a.timestamp)

	const failures = [
		deckSettings?.status === "rejected" && sources.deckSettings.name,
		sdhq?.status === "rejected" && sources.sdhq.name,
		shareDeck?.status === "rejected" && sources.shareDeck.name,
		deckVerified?.status === "rejected" && sources.deckVerified.name,
	].filter(Boolean)

	return (
		<Subpage onBack={() => setSelectedGame(null)}>
			{selectedGame && <GameBanner key={selectedGame.appId} {...selectedGame} />}
			{loadingReports && rows.length === 0 ? <LoadingPanel title="Reports" /> : (
				<PanelSection title="Reports" spinner={loadingReports}>
					{rows.map(({ source, id, summary, open }) => (
						<PanelSectionRow key={`${source}-${id}`}>
							<ButtonItem layout="below" onClick={open}>
								<span style={{
									display: "grid",
									gridTemplateColumns: "max-content",
									gridAutoColumns: "minmax(min(3.5em, 25%), auto)",
									gridAutoFlow: "column",
									columnGap: 6,
									marginInline: -12,
								}}>
									<span style={{
										alignSelf: "center",
										display: "inline-flex",
										marginInlineEnd: 8,
										padding: 4,
										borderRadius: "50%",
										backgroundColor: "var(--gpSystemDarkestGrey, #0E141B)",
									}}>
										<img
											src={sources[source].icon}
											alt={sources[source].name}
											width={16}
											height={16}
											style={{ borderRadius: "50%" }}
										/>
									</span>
									{summary}
								</span>
							</ButtonItem>
						</PanelSectionRow>
					))}
					{failures.length > 0 && <ReportText text={`Couldn't load reports from ${failures.join(", ")}.`} />}
					{rows.length === 0 && failures.length === 0 && <ReportText text="No reports found for this game." />}
					{deckSettingsPage?.hasMore && (
						<PanelSectionRow>
							<ButtonItem
								layout="below"
								onClick={() => openReportWebsite(DECKSETTINGS_GAME_URL.replaceAll("${appid}", `${appId}`))}
							>
								See More Reports
							</ButtonItem>
						</PanelSectionRow>
					)}
				</PanelSection>
			)}
		</Subpage>
	)
}

export default GameReports
