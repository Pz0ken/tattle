<div align="center">

<img src="docs/card.png" alt="TATTLE. Eyes on green stalks, one per AI app. The taller the stalk, the more the app can reach." width="860">

<h3>It tells on your AI apps.</h3>

A read-only privacy scanner for the AI apps on your Windows PC or Mac.<br>
One small program, written in <a href="https://github.com/anomalyco/blood">Blood</a>. No admin rights, no network calls.

[![check](https://github.com/Pz0ken/tattle/actions/workflows/check.yml/badge.svg)](https://github.com/Pz0ken/tattle/actions/workflows/check.yml)
[![release](https://img.shields.io/github/v/release/Pz0ken/tattle?color=2fc35c&labelColor=0d1a12)](https://github.com/Pz0ken/tattle/releases/latest)
[![written in Blood](https://img.shields.io/badge/written_in-Blood-e5362a?labelColor=0d1a12)](src)
[![dependencies](https://img.shields.io/badge/dependencies-0-2fc35c?labelColor=0d1a12)](package.blood)
[![license](https://img.shields.io/badge/license-MIT-2fc35c?labelColor=0d1a12)](LICENSE)

[Run it](#run-it) · [Check it yourself](#dont-trust-it-check-it) · [Why Blood](#why-blood) · [What it checks](#what-it-checks) · [Limits](#what-it-cannot-tell-you) · [Contribute](CONTRIBUTING.md)

</div>

Windows, in PowerShell:

```powershell
curl.exe -LO https://github.com/Pz0ken/tattle/releases/latest/download/tattle.exe; .\tattle.exe
```

Mac, in Terminal:

```sh
curl -L https://github.com/Pz0ken/tattle/releases/latest/download/tattle-mac.tar.gz | tar xz && ./tattle
```

![TATTLE in a terminal. One big eye looks around for a moment, then eight eyes on stalks grow, one per app.](docs/tattle.gif)

AI apps ask for a lot: your mic, your browser, your files, a place in your startup list. Those permissions are spread over a dozen settings pages and config files. TATTLE reads them all and tells you in one place.

Press `r` for the full report. Each line says what an app can reach, how many points that costs and, where the system or the app lets you, how to turn it off.

![Details for one app in the report](docs/details.png)

<sub>Pictures show sample data, not a real computer.</sub>

## Run it

**Windows 10 or 11.** Paste the first line above into PowerShell, or [download `tattle.exe`](https://github.com/Pz0ken/tattle/releases/latest/download/tattle.exe) and double-click it. It is one file, under 1 MB, with nothing to install. A scan takes about a second.

**macOS 14.4 or newer, Apple or Intel chip.** Paste the second line above into Terminal. Use that line rather than your browser: we do not pay Apple to approve the file, so a Mac refuses to open it when a browser downloaded it.

**Is the file safe?** You do not have to take our word for it: [check the file yourself](#check-the-file-you-downloaded).

| Option | |
|---|---|
| `--report` | Skip the terminal app and open the report |
| `--out <file>` | Save the report to this file |
| `--no-open` | Save the report, do not open it |
| `--plain` | Print the result as text |
| `--json` | Print the raw findings and write nothing |
| `--demo` | Show made-up results, for screenshots and videos |

## Don't trust it, check it

You should not run a stranger's program because they said it is safe. Start with [`package.blood`](package.blood). It is the whole list of what TATTLE may use, and the compiler holds us to it.

| Promise | How to check |
|---|---|
| **No network calls** | `caps` in [`package.blood`](package.blood) has no `.Net`, and `symbols` lists every system function we call. Use anything else and the compiler refuses to build. [We try it on every change](tools/promises.ps1) |
| **Only reads** | Everything it asks the system is in two files, [`windows.blood`](src/windows.blood) and [`mac.blood`](src/mac.blood). It opens the Windows registry and the Mac permission list for reading only |
| **Writes one file** | Your report, in [`report.blood`](src/report.blood) |
| **The report cannot phone home** | Its `Content-Security-Policy` blocks every network request |
| **Never opens your chats** | It counts the log files and adds up their size. See `logs` in [`look.blood`](src/look.blood) |
| **Still true today** | [Every change is tested](.github/workflows/check.yml) on a clean Windows machine and a clean Mac. If a promise breaks, the build fails |

### Check the file you downloaded

`tattle.exe` has no code-signing certificate, so Windows may warn you the first time. That warning means "we do not know who made this", not "we found something". Here is how to find out for yourself, the easiest first:

1. **Have it scanned.** Drop the file on [virustotal.com](https://www.virustotal.com/gui/home/upload). It runs it past about 70 virus scanners.
2. **Check that it came from this code.** We do not build the file on our own computers. [GitHub does](.github/workflows/release.yml), in public, and signs a record of which commit it came from. With [GitHub's command line tool](https://cli.github.com), this checks yours:
   ```
   gh attestation verify tattle.exe --repo Pz0ken/tattle
   ```
   On a Mac, use `tattle` instead of `tattle.exe`. If one byte was changed, it fails.
3. **Run it where it can do no harm.** Turn off your Wi-Fi, or use [Windows Sandbox](https://learn.microsoft.com/windows/security/application-security/application-isolation/windows-sandbox/), a throwaway Windows inside Windows Pro.
4. **Skip our file.** [Build it yourself](CONTRIBUTING.md#build-it) from the code you just read.

**One thing you will find if you look inside the exe:** four functions from Windows' network library: `closesocket`, `ioctlsocket`, `setsockopt` and `WSAGetLastError`. Blood uses the same code to close files and connections, so they come with it. None of them can open a connection or send anything, and the build fails if a fifth one shows up.

## Why Blood

[Blood](https://github.com/anomalyco/blood) is a new programming language, first published in December 2026. As far as we know, this is the first AI privacy scanner written in it.

We picked it because of one idea: a program has to say what it may touch. In `package.blood`, TATTLE says files, settings and the terminal. In the code, each check says what it needs:

```blood
priv fn no_ask(mut cases: Vec<Case>) needs { std.sys.Fs, std.sys.Env } {
```

Files and settings, nothing else. You can read that without knowing the language, and the compiler checks that it is true. A tool that tells on other programs should be held to that.

The rest is small: about 2,300 lines, no packages. The older version in PowerShell and TypeScript is [still in the history](https://github.com/Pz0ken/tattle/tree/7b43096), and both gave the same scores on the same PC.

Blood is young, and its makers call it pre-alpha. If something breaks, [tell us](../../issues/new/choose).

## What it checks

| | |
|---|---|
| **Sees** | Camera, microphone, screen, location, and when each was last used. AI browser extensions that can read every page, your cookies or your history |
| **Touches** | Bridges into your browsers, including browsers you do not have. MCP servers. Modes that skip asking you |
| **Talks to** | Open connections, analytics services, ports open to your network |
| **Keeps** | Chat logs on your disk: how many, how big |
| **Runs** | Running now, running with no window, starting by itself |
| **Umber Finch** | Traces of the hidden device check found in Claude Desktop in December 2026 |

**Apps it knows:** Claude Desktop, Claude Code, ChatGPT, Codex, Copilot, Cursor, Windsurf, Antigravity, Gemini CLI, Perplexity, Orca, Ollama, LM Studio, Fireflies, Granola, Otter, Notion, Wispr Flow, OpenWhispr, Superwhisper, opencode, Goose, Kiro, Trae, Poe, Jan, Msty, and AI extensions in Chrome, Edge, Brave, Vivaldi and Chromium. Missing one? [It is one line](CONTRIBUTING.md#add-an-app).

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


On a Mac it sees a little less, because macOS keeps more to itself:

- **Permissions.** macOS shows your answers only to programs with Full Disk Access. Without it, TATTLE tells you what an app can ask for, not what you said. We do not suggest giving Full Disk Access to a program you just met.
- **Open at Login.** Only an administrator may read that list. TATTLE finds launch agents and daemons.
- **Server names.** You see addresses, not names, so TATTLE cannot point out analytics services.
- **Hidden apps.** It does not say whether a running app has a window.

## Credits

TATTLE is written in [Blood](https://github.com/anomalyco/blood), by the people behind opencode. The Umber Finch file names and log line come from [LayoutXML/Umber-Finch-check](https://github.com/LayoutXML/Umber-Finch-check), which goes deeper on that one question. The fonts are [Anybody](https://fonts.google.com/specimen/Anybody) and [Onest](https://fonts.google.com/specimen/Onest), both under the SIL Open Font License.

[MIT licensed](LICENSE). Not affiliated with any company named here.
