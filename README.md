# DeckSettings

[![Original repository downloads](https://img.shields.io/github/downloads/davocarli/sharedeck-y/total?label=upstream%20downloads)](https://github.com/davocarli/sharedeck-y/releases)
[![Fork downloads](https://img.shields.io/github/downloads/DeckFilter/sharedeck-y/total?label=fork%20downloads)](https://github.com/DeckFilter/sharedeck-y/releases)
[![Latest release downloads](https://img.shields.io/github/downloads/DeckFilter/sharedeck-y/latest/total?label=latest%20downloads)](https://github.com/DeckFilter/sharedeck-y/releases/latest)
[![Latest release](https://img.shields.io/github/v/release/DeckFilter/sharedeck-y)](https://github.com/DeckFilter/sharedeck-y/releases/latest)

## Description

A Decky Plugin for browsing recommended Steam Deck game settings from [ShareDeck](https://sharedeck.games), [SteamDeckHQ](https://steamdeckhq.com/), [DeckSettings.com](https://www.decksettings.com), and [DeckVerified.games](https://deckverified.games)

> [!IMPORTANT]  
> This is a fork of @davocarli's [DeckSettings](https://github.com/davocarli/sharedeck-y) plugin with updates to support the latest versions of Decky.

Allows you to see the recommended settings, and supports sending notifications when you open a game that has reported settings.

Built with [Decky Plugin Loader](https://github.com/SteamDeckHomebrew/PluginLoader).

## Current Features

DeckSettingsEX currently supports browsing reports for any steam games in your Steam Library.

### Game/Report Selection

Games List             |  Reports List
:-------------------------:|:-------------------------:
![](screenshots/001_games_list.png)  |  ![](screenshots/002_reports_list.png)

### View Reports/Settings

ShareDeck             |  SteamDeckHQ
:-------------------------:|:-------------------------:
![](screenshots/003_sharedeck_report.png)  |  ![](screenshots/004_sdhq_report.png)

### Notifications

ShareDeck             |  SteamDeckHQ
:-------------------------:|:-------------------------:
![](screenshots/005_sharedeck_toast.png)  |  ![](screenshots/006_sdhq_toast.png)

### Settings

![](screenshots/007_settings.png)

## Planned Features

-   Search for games outside your library.
-   Partial Support for non-steam games (search for closest match).
-   Full Support for non-steam games (to be added when support comes to ShareDeck).
-   Submit ShareDeck reports from the plugin.
-   Auto-detect current settings when submitting a report from the plugin.
