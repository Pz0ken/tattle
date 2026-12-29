# Changelog

## 2.2.0

- Runs on a Mac: macOS 14.4 or newer, Apple and Intel chips. The same checks and the same points. [What a Mac keeps to itself](README.md#what-it-cannot-tell-you)
- Results on Windows do not change

## 2.1.0

- Finds 11 more apps, 27 in all: Notion, Wispr Flow, OpenWhispr, Superwhisper, opencode, Goose, Kiro, Trae, Poe, Jan, Msty
- A permission counts once for each app. Apps that install every update in a new folder were counted once per version
- Reads which tools are plugged into opencode and Kiro

## 2.0.1

- Chat logs are counted correctly. Codex packs its older logs, and 2.0.0 missed those. For Claude Code, 2.0.0 also counted small settings files that are not chats. Scores do not change
- The note after saving a report shows `~` instead of your user name

## 2.0.0

- Rewritten in Blood. One file, `tattle.exe`, under 1 MB. No PowerShell and no Node.js
- A terminal app: eyes on stalks, one for each AI app, and `r` for the full report
- A scan takes about a second instead of ten
- The compiler refuses to build it with network access. Every change is tested for that
- `--demo` shows made-up results, for screenshots and videos
- The report is one file with its fonts inside
- The checks and the points have not changed

## 1.0.0

First release, for Windows.

- Finds 16 AI apps, plus AI extensions in Chrome, Edge, Brave, Vivaldi and Chromium
- Shows permissions, browser bridges, MCP servers, chat logs, startup entries and open connections
- Looks for traces of Umber Finch, the hidden device check in Claude Desktop
- Report page with a share card that holds app names and scores only
