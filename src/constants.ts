export const SHAREDECK_REPORT_ENDPOINT =
	"https://sharedeck.games/api/experimental/reports?app_id=${appid}"
export const SDHQ_REPORT_ENDPOINT =
	"https://steamdeckhq.com/wp-json/wp/v2/game-reviews/?meta_key=steam_app_id&meta_value=${appid}"

export const DECKSETTINGS_REPORT_ENDPOINT =
	"https://www.decksettings.com/experimental/api/reports?appId=${appid}"
export const DECK_VERIFIED_REPORT_ENDPOINT =
	"https://deckverified.games/deck-verified/api/v1/game_details?appid=${appid}"

export const DECKSETTINGS_GAME_URL = "https://www.decksettings.com/games/${appid}"
export const DECK_VERIFIED_GAME_URL = "https://deckverified.games/app/${appid}"

export const SHAREDECK_NEW_REPORT_URL =
	"https://sharedeck.games/apps/${appid}/reports/new"
export const ignoreSteam = [
	1887720, // Proton 7.0
	1493710, // Proton Experimental
	1070560, // Steam Linux Runtime
	1391110, // Steam Linux Runtime - Soldier
	228980, // Steamworks Common Redistributables
]
export const ignoreNonSteam = [
	"EmulationStation-DE-x64_SteamDeck",
	"Google Chrome",
	"Cemu",
	"Citra",
	"Dolphin (emulator)",
	"DuckStation (Emulator)",
	"PCSX2",
	"PPSSPP",
	"PrimeHack",
	"RetroArch",
	"RPCS3",
	"xemu (emulator)",
	"Yuzu",
	"Moonlight",
	"pcsx2-qt",
	"Ryujinx",
	"ScummVM",
	"Vita3K",
	"Chiaki",
	"Heroic Games Launcher",
	"MAME",
]
