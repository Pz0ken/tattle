# Contributing

## Add an app

An app is one line in [`src/apps.blood`](src/apps.blood):

```blood
Known { name: "App name", by: "Company", path: r"\programs\appfolder\", installed: "app name", servers: "their-domain", mac: "App Name.app", mac_id: "com.company.app" },
```

Write everything in lower case except `name`, `by` and `mac`. `|` separates choices.

| Field | Meaning |
|---|---|
| `path` | Part of the path its program runs from |
| `package` | Start of its Microsoft Store name |
| `installed` | Start of its name in the list of installed apps |
| `bridge` | Part of the name of its browser bridge |
| `servers` | Part of the server names it owns |
| `folder`, `logs` | Its folder in your user folder, and where it keeps chat logs |
| `mac` | Its name in Applications on a Mac |
| `mac_id` | Part of its bundle id, so another app with the same name does not count |
| `mac_path` | Part of the path of its command line tool on a Mac |

You can leave out the Windows fields or the Mac fields if you only know one.

Build it, run `tattle --json` with the app installed, and paste its part of the output in your pull request.

## Build it

**On Windows** you need [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26), [LLVM](https://github.com/llvm/llvm-project/releases) 16 or newer, and the C++ build tools from Visual Studio.

```
blood check                                          types and ownership
blood test                                           the checks, the screens and the report
blood build tattle.main -o tattle.exe --release      the program
.\tools\promises.ps1                                 the promises in the README
```

**On a Mac** you need an Apple chip, macOS 15 and the Xcode Command Line Tools. `sh tools/setup.sh` gets Blood, and `sh tools/build-mac.sh` builds the program for Apple and Intel chips.

| File | |
|---|---|
| `package.blood` | What TATTLE may use |
| `src/look.blood` | The checks and their points |
| `src/apps.blood` | The apps it knows |
| `src/look_mac.blood` | The checks that work differently on a Mac |
| `src/windows.blood`, `src/mac.blood` | Every question it asks the system |
| `src/pc.blood` | What the checks may ask, the same for both |
| `src/main.blood` | Options and keys |
| `src/view.blood`, `eyes.blood`, `draw.blood` | The terminal app |
| `src/report.blood`, `page.blood` | The report |
| `src/tattle_tests.blood` | The tests. They run against a made-up PC and a made-up Mac |

## Rules that do not bend

1. No network calls. No writes except the report. No admin rights. The build fails otherwise.
2. Count chat logs. Never open them.
3. The same access costs every company the same points.
4. Say what was found, not what it might mean. "Allowed, last used 27 Dec" is a finding. "Spying on you" is not.
5. No dependencies.
6. Keep `look.blood` short enough to read in one sitting.
