<div align="center">

<img src="docs/card.png" alt="TATTLE. Eyes on green stalks, one per AI app. The taller the stalk, the more the app can reach." width="860">

<h3>It tells on your AI apps.</h3>

A read-only scanner for the AI apps on your Windows PC.<br>
One script. No install, no admin rights, no network calls.

[![check](https://github.com/Pz0ken/tattle/actions/workflows/check.yml/badge.svg)](https://github.com/Pz0ken/tattle/actions/workflows/check.yml)
[![release](https://img.shields.io/github/v/release/Pz0ken/tattle?color=2fc35c&labelColor=0d1a12)](https://github.com/Pz0ken/tattle/releases/latest)
[![license](https://img.shields.io/badge/license-MIT-2fc35c?labelColor=0d1a12)](LICENSE)
[![PowerShell](https://img.shields.io/badge/PowerShell-5.1%2B-2fc35c?labelColor=0d1a12)](tattle.ps1)

[Run it](#run-it) · [Check it yourself](#dont-trust-it-check-it) · [What it checks](#what-it-checks) · [Limits](#what-it-cannot-tell-you) · [Contribute](CONTRIBUTING.md)

</div>

---

AI apps ask for a lot: your mic, your browser, your files, a place in your startup list. Those permissions are spread over a dozen settings pages and config files. TATTLE reads them all and tells you on one page.

![The report page. The eyes follow your cursor.](docs/tattle.gif)

Each line says what an app can reach, how many points that costs, and how to turn it off.

![Details for one app](docs/details.png)

<sub>Pictures show sample data, not a real PC.</sub>

## Run it

1. Download the ZIP from the [latest release](https://github.com/Pz0ken/tattle/releases/latest) and unzip it.
2. Read [`tattle.ps1`](tattle.ps1). It is about 260 lines, with comments. [`report.html`](report.html) is the page your results go into.
3. Open PowerShell in that folder and run:

```powershell
powershell -ExecutionPolicy Bypass -File .\tattle.ps1
```

It takes about ten seconds and opens a report in your browser.

| Option | |
|---|---|
| `-Json` | Print the raw findings and write nothing |
| `-NoOpen` | Write the report without opening it |
| `-Out <path>` | Save the report somewhere else. Keep the `fonts` folder next to it |

## Don't trust it, check it

You should not run a stranger's script because they said it is safe.

| Promise | How to check |
|---|---|
| **No network calls** | The search below prints nothing |
| **Writes one file** | Search the script for `WriteAllText`. There is one, for `tattle-report.html` |
| **The report cannot phone home** | Its `Content-Security-Policy` blocks every network request |
| **Never opens your chats** | It counts the log files and adds up their size |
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
