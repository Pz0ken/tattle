**2.1.0** finds 11 more apps, 27 in all: Notion, Wispr Flow, OpenWhispr, Superwhisper, opencode, Goose, Kiro, Trae, Poe, Jan, Msty. A permission now counts once for each app.

TATTLE is now written in [Blood](https://github.com/anomalyco/blood). One small program does everything: it looks, shows the result in your terminal and writes the report.

- **One file under 1 MB.** Nothing to install, no PowerShell script, no Node.js.
- **Fast.** A scan takes about a second. The first version took ten.
- **Held to its word.** `package.blood` lists what TATTLE may use. The network is not on the list, so the compiler refuses any code that needs it.
- **Terminal app.** Use the arrow keys to see what each AI app can reach, and `r` to open the full report.

```powershell
curl.exe -LO https://github.com/Pz0ken/tattle/releases/latest/download/tattle.exe; .\tattle.exe
```

`tattle.exe` has no code-signing certificate, so Windows may warn you the first time. It was built on GitHub from this repository. To check that yourself:

```
gh attestation verify tattle.exe --repo Pz0ken/tattle
```

The number in `SHA256SUMS.txt` should match your download too.
