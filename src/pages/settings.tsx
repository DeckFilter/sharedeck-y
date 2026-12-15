import {
	ButtonItem,
	PanelSection,
	PanelSectionRow,
	ToggleField,
} from "@decky/ui"
import { useContext, useState } from "react"

import Subpage from "../components/subpage"
import { PluginSettings, ShareDeckContext } from "../context"
import { getNotificationPreviewAppId } from "../reportLinks"
import { getSettings, sendReportToast } from "../requests"

const SettingsPage = () => {
	const [currentSettings, setCurrentSettings] = useState(() => getSettings())
	const { setShowSettings } = useContext(ShareDeckContext)

	const updateSetting = (label: keyof PluginSettings, value: boolean) => {
		currentSettings[label] = value
		window.localStorage.setItem(
			"sharedecky-settings",
			JSON.stringify(currentSettings)
		)
		setCurrentSettings(Object.assign({}, currentSettings))
	}

	return (
		<Subpage onBack={() => setShowSettings(false)}>
			<PanelSection title="Settings">
				<PanelSectionRow>
					<ToggleField
						checked={currentSettings.showAllApps}
						label="Show Entire Library in Games List"
						description="If enabled, all Steam games in your library will be shown in the Games List. If disabled, only installed games will be shown."
						onChange={(n) => updateSetting("showAllApps", n)}
					/>
				</PanelSectionRow>
				<PanelSectionRow>
					<ToggleField
						checked={currentSettings.showNotifications}
						label="Show Notifications"
						description="Notify when you launch a game with reports from any source."
						onChange={(n) => updateSetting("showNotifications", n)}
					/>
				</PanelSectionRow>
				<PanelSectionRow>
					<ToggleField
						checked={!currentSettings.showAlways}
						disabled={!currentSettings.showNotifications}
						label="Only Notify Once per Game"
						description="Show only the first notification for each game."
						onChange={(n) => updateSetting("showAlways", !n)}
					/>
				</PanelSectionRow>
				<PanelSectionRow>
					<ButtonItem
						layout="below"
						disabled={!currentSettings.showNotifications}
						onClick={() => sendReportToast(getNotificationPreviewAppId())}
					>
						Test Notification
					</ButtonItem>
				</PanelSectionRow>
			</PanelSection>
		</Subpage>
	)
}

export default SettingsPage
