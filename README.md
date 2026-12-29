# STALK

**See what your AI apps can see.**

STALK looks at your Windows PC and shows what each AI app has access to: your camera and mic, your browser, the tools plugged into it, the chat logs it leaves on disk, and who it is talking to right now. Each app is an eye on a stalk. The taller the stalk, the more it can reach.

![Sample report](docs/preview.png)

<sub>Sample data, not a real PC.</sub>

## Run it

1. [Download the ZIP](../../archive/refs/heads/main.zip) and unzip it.
2. Read `stalk.ps1`. It is about 270 lines, with comments.
3. Open PowerShell in that folder and run:

```powershell
powershell -ExecutionPolicy Bypass -File .\stalk.ps1
```

It takes about ten seconds and opens a report in your browser. Nothing to install, no admin rights.

## Don't trust it, check it

You should not run a stranger's script because they said it is safe. So:

- **It makes no network requests.** This should print nothing:

  ```powershell
  Select-String .\stalk.ps1 -Pattern 'Invoke-WebRequest|Invoke-RestMethod|WebClient|HttpClient|Sockets|https?://'
  ```

- **It writes one file**, `stalk-report.html`. Search the script for `WriteAllText`. There is one.
- **The report cannot phone home either.** Its `Content-Security-Policy` blocks every network request.
- **It does not open your chats.** It counts the log files and adds up their size.
- **Not comfortable yet?** Turn off your Wi-Fi first. Everything except the live connections still works.

Your report lists the names of your own tools, so look before you share it. The **Save a card** button makes an image with app names and scores only.

## What it checks

| | |
|---|---|
| **Runs** | Running now, running with no window, starting with Windows |
| **Sees** | Camera, microphone, screen, location, and when each was last used. AI browser extensions that can read every page, your cookies or your history |
| **Touches** | Bridges into your browsers, including browsers you do not have. MCP servers. Modes that skip asking you |
| **Keeps** | Chat logs on your disk: how many, how big |
| **Talks to** | Open connections, analytics services, ports open to your network |
| **Umber Finch** | Traces of the hidden device check found in Claude Desktop in December 2026 |

It knows Claude Desktop, Claude Code, ChatGPT, Codex, Copilot, Cursor, Windsurf, Antigravity, Gemini CLI, Perplexity, Orca, Ollama, LM Studio, Fireflies, Granola and Otter, plus AI extensions in Chrome, Edge, Brave, Vivaldi and Chromium.

## What the score means

Each kind of access has fixed points, the same for every company. They are the numbers in the `Add-Finding` lines, and the score is their sum, up to 100. A high score means an app **can** reach a lot. It is not proof that anyone is spying.

## What it cannot tell you

- What is inside encrypted traffic, or what a company does with your data on its servers.
- What an app did last week. Connections are a snapshot of this moment.
- Which server an address belongs to, when Windows does not remember its name. Then you see the bare address.
- Whether an extension is switched off. It reports the ones installed.
- That Umber Finch never ran. Logs get rotated and deleted, so "no trace" is a good sign, not proof.

Windows only for now.

## Credits

The Umber Finch file names and log line come from [LayoutXML/Umber-Finch-check](https://github.com/LayoutXML/Umber-Finch-check), which goes deeper on that one question.

MIT licensed. Not affiliated with any company named here.
