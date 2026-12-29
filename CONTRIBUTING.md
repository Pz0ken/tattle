# Contributing

## Add an app

An app is one line in [`src/apps.blood`](src/apps.blood):

```blood
Known { name: "App name", by: "Company", path: r"\programs\appfolder\", installed: "app name", servers: "their-domain" },
```

Write everything in lower case except `name` and `by`. `|` separates choices.

| Field | Meaning |
|---|---|
| `path` | Part of the path its program runs from |
| `package` | Start of its Microsoft Store name |
| `installed` | Start of its name in the list of installed apps |
| `bridge` | Part of the name of its browser bridge |
| `servers` | Part of the server names it owns |
| `folder`, `logs` | Its folder in your user folder, and where it keeps chat logs |

Build it, run `.\tattle.exe --json` with the app installed, and paste its part of the output in your pull request.

## Build it

You need Windows, [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26), [LLVM](https://github.com/llvm/llvm-project/releases) 16 or newer, and the C++ build tools from Visual Studio.

```
blood check                                          types and ownership
blood test                                           the checks, the screens and the report
blood build tattle.main -o tattle.exe --release      the program
.\tools\promises.ps1                                 the promises in the README
```

| File | |
|---|---|
| `package.blood` | What TATTLE may use |
| `src/look.blood` | The checks and their points |
| `src/apps.blood` | The apps it knows |
| `src/windows.blood` | Every question it asks Windows |
| `src/main.blood` | Options and keys |
| `src/view.blood`, `eyes.blood`, `draw.blood` | The terminal app |
| `src/report.blood`, `page.blood` | The report |
| `src/tattle_tests.blood` | The tests. They run against a made-up PC |

## Rules that do not bend

1. No network calls. No writes except the report. No admin rights. The build fails otherwise.
2. Count chat logs. Never open them.
3. The same access costs every company the same points.
4. Say what was found, not what it might mean. "Allowed, last used 27 Dec" is a finding. "Spying on you" is not.
5. No dependencies.
6. Keep `look.blood` short enough to read in one sitting.
