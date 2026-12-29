<div align="center">

<img src="docs/card.png" alt="TATTLE. Eyes on green stalks, one per AI app. The taller the stalk, the more the app can reach." width="860">

<h3>It tells on your AI apps.</h3>

A read-only scanner for the AI apps on your Windows PC.<br>
One command. No admin rights, no network calls.

[![check](https://github.com/Pz0ken/tattle/actions/workflows/check.yml/badge.svg)](https://github.com/Pz0ken/tattle/actions/workflows/check.yml)
[![release](https://img.shields.io/github/v/release/Pz0ken/tattle?color=2fc35c&labelColor=0d1a12)](https://github.com/Pz0ken/tattle/releases/latest)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-2fc35c?labelColor=0d1a12)](src)
[![dependencies](https://img.shields.io/badge/runtime_dependencies-0-2fc35c?labelColor=0d1a12)](package.json)
[![license](https://img.shields.io/badge/license-MIT-2fc35c?labelColor=0d1a12)](LICENSE)

[Run it](#run-it) · [Check it yourself](#dont-trust-it-check-it) · [What it checks](#what-it-checks) · [Limits](#what-it-cannot-tell-you) · [Contribute](CONTRIBUTING.md)

</div>

```
npx github:Pz0ken/tattle
```

![TATTLE in a terminal. One big eye looks around while it works, then eight eyes on stalks grow, one per app.](docs/tattle.gif)

AI apps ask for a lot: your mic, your browser, your files, a place in your startup list. Those permissions are spread over a dozen settings pages and config files. TATTLE reads them all and tells you in one place.

Press `r` for the full report. Each line says what an app can reach, how many points that costs and, where Windows or the app lets you, how to turn it off.

![Details for one app in the report](docs/details.png)

<sub>Pictures show sample data, not a real PC.</sub>

## Run it

| | Needs | |
|---|---|---|
| **`npx github:Pz0ken/tattle`** | [Node.js](https://nodejs.org) 22 or newer, and Git | The terminal app |
| **[`tattle.exe`](https://github.com/Pz0ken/tattle/releases/latest/download/tattle.exe)** | Nothing | The same app in one file |
| **[`tattle-script.zip`](https://github.com/Pz0ken/tattle/releases/latest/download/tattle-script.zip)** | Nothing | Only the script and its report page |

The scan takes about ten seconds.

`tattle.exe` has no code-signing certificate, so Windows may warn you the first time. [GitHub builds it](.github/workflows/release.yml) from this repository and signs a record of that. Check your download with `gh attestation verify tattle.exe --repo Pz0ken/tattle`.

To run the script on its own, unzip it, open PowerShell in that folder and run:

```powershell
powershell -ExecutionPolicy Bypass -File .\tattle.ps1
```

| App option | |
|---|---|
| `--report` | Skip the terminal app and open the report |
| `--out <file>` | Save the report to this file |
| `--no-open` | Save the report, do not open it |
| `--plain` | Print the result as text |
| `--json` | Print the raw findings and write nothing |
| `--script` | Print the PowerShell script it runs, so you can read it |

## Don't trust it, check it

You should not run a stranger's script because they said it is safe.

All the looking happens in one file, [`tattle.ps1`](tattle.ps1). It is about 260 lines, with comments. The app only runs that script and draws what it says.

| Promise | How to check |
|---|---|
| **No network calls** | The search below prints nothing. The app cannot either: it loads [no network module](test/promises.test.ts) |
| **Writes one file** | Your report. In the script, search for `WriteAllText`. In the app, it is [`src/page.ts`](src/page.ts) |
| **The report cannot phone home** | Its `Content-Security-Policy` blocks every network request |
| **Never opens your chats** | It counts the log files and adds up their size |
| **You run what you read** | GitHub rebuilds [`dist`](dist) from the source on every change and fails if one byte differs |
| **Still true today** | [Every change is tested](.github/workflows/check.yml) on a clean Windows machine. If a promise breaks, the build fails |

```powershell
Select-String .\tattle.ps1 -Pattern 'Invoke-WebRequest|Invoke-RestMethod|WebClient|HttpClient|Sockets|https?://'
```

Not comfortable yet? Turn off your Wi-Fi first. Everything except the live connections still works.

## What it checks

| | |
|---|---|
| **Sees** | Camera, microphone, screen, location, and when each was last used. AI browser extensions that can read every page, your cookies or your history |
| **Touches** | Bridges into your browsers, including browsers you do not have. MCP servers. Modes that skip asking you |
| **Talks to** | Open connections, analytics services, ports open to your network |
| **Keeps** | Chat logs on your disk: how many, how big |
| **Runs** | Running now, running with no window, starting with Windows |
| **Umber Finch** | Traces of the hidden device check found in Claude Desktop in December 2026 |

**Apps it knows:** Claude Desktop, Claude Code, ChatGPT, Codex, Copilot, Cursor, Windsurf, Antigravity, Gemini CLI, Perplexity, Orca, Ollama, LM Studio, Fireflies, Granola, Otter, and AI extensions in Chrome, Edge, Brave, Vivaldi and Chromium. Missing one? [It is usually one line](CONTRIBUTING.md#add-an-app).

## What the score means

Each kind of access has fixed points, the same for every company. The score is their sum, up to 100. A high score means an app **can** reach a lot. It is not proof that anyone is spying.

## Share it

Your report lists the names of your own tools, so look before you post a screenshot. The **Save a card to share** button makes an image with app names and scores only, like the one at the top of this page.

## What it cannot tell you

- What is inside encrypted traffic, or what a company does with your data on its servers.
- What an app did last week. Connections are a snapshot of this moment.
- Which server an address belongs to, when Windows does not remember its name. Then you see the bare address.
- Whether an extension is switched off. It reports the ones installed.
- That Umber Finch never ran. Logs get rotated and deleted, so "no trace" is a good sign, not proof.

Windows only for now.

## Credits

The Umber Finch file names and log line come from [LayoutXML/Umber-Finch-check](https://github.com/LayoutXML/Umber-Finch-check), which goes deeper on that one question. The fonts are [Anybody](https://fonts.google.com/specimen/Anybody) and [Onest](https://fonts.google.com/specimen/Onest), both under the SIL Open Font License.

[MIT licensed](LICENSE). Not affiliated with any company named here.
