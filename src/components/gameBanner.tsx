import { PanelSection, PanelSectionRow } from "@decky/ui"
import { useState } from "react"

import type { GameInfo } from "../context"

export default function GameBanner({ appId, title }: GameInfo) {
	const [sources, setSources] = useState(() => {
		if (appId == null) return []

		const filename = window.appStore?.GetAppOverviewByAppID?.(appId)?.header_filename
		const filenames = filename?.includes("/") ? [filename, "header.jpg"] : ["header.jpg"]
		return filenames.flatMap(file => [
			`/assets/${appId}/${file}`,
			`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/${file}`,
		])
	})
	const [source] = sources

	if (!source) return <PanelSection title={title} />

	return (
		<PanelSection>
			<PanelSectionRow>
				<img
					key={source}
					src={source}
					alt={title}
					width={460}
					height={215}
					style={{ display: "block", width: "100%", height: "auto" }}
					onError={() => setSources(sources.slice(1))}
				/>
			</PanelSectionRow>
		</PanelSection>
	)
}
