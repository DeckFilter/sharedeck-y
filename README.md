# DeckSettings

[![Original repository downloads](https://img.shields.io/github/downloads/davocarli/sharedeck-y/total?label=upstream%20downloads)](https://github.com/davocarli/sharedeck-y/releases)
[![Fork downloads](https://img.shields.io/github/downloads/DeckFilter/sharedeck-y/total?label=fork%20downloads)](https://github.com/DeckFilter/sharedeck-y/releases)
[![Latest release downloads](https://img.shields.io/github/downloads/DeckFilter/sharedeck-y/latest/total?label=latest%20downloads)](https://github.com/DeckFilter/sharedeck-y/releases/latest)
[![Latest release](https://img.shields.io/github/v/release/DeckFilter/sharedeck-y)](https://github.com/DeckFilter/sharedeck-y/releases/latest)

## Description

A Decky Plugin for browsing recommended Steam Deck game settings from [ShareDeck](https://sharedeck.games), [SteamDeckHQ](https://steamdeckhq.com/), [DeckSettings.com](https://www.decksettings.com), and [DeckVerified.games](https://deckverified.games)

Allows you to see the recommended settings, and supports sending notifications when you open a game that has reported settings.

Built with [Decky Plugin Loader](https://github.com/SteamDeckHomebrew/PluginLoader).

> [!IMPORTANT]  
> This is a fork of @davocarli's [DeckSettings](https://github.com/davocarli/sharedeck-y) plugin with updates to support the latest versions of Decky.

## Manual installation in Decky

1. Switch to Desktop Mode on your Steam Deck and open a web browser.
2. Go to the [latest DeckSettings release](https://github.com/DeckFilter/sharedeck-y/releases/latest). Under **Assets**, download `sharedeck-y-<version>.zip` and save it in **Downloads**.
3. Return to Gaming Mode. Open Quick Access (`…`), select **Decky**, and open the settings gear.
4. In **General**, turn on **Developer mode**.
5. Open the **Developer** tab and select **Browse** under **Install Plugin from ZIP File**.
6. Select the ZIP you downloaded and follow Decky's prompts to install it.

You can also install from a URL. Copy the download link for the ZIP asset, paste it into **Install Plugin from URL** in the **Developer** tab, and select **Install**.

Check the installed version under **Decky Settings** → **Plugins**. If **DeckSettings** still shows the previous version, open its menu and select **Reload**.

## Current Features

DeckSettings currently supports browsing reports for any steam games in your Steam Library.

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
