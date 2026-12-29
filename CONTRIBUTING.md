# Contributing

## Add an app

Most apps are one line in the `$Apps` table at the top of `tattle.ps1`:

```powershell
@{ n='App name'; by='Company'; kind='app'; rx='\\Programs\\AppFolder\\'; un='^App name'; home='their-domain' }
```

| Field | Meaning |
|---|---|
| `rx` | Matches the path of its program |
| `pkg` | Matches its Microsoft Store package |
| `un` | Matches its name in the list of installed programs |
| `host` | Matches the name of its browser bridge |
| `home` | Matches the servers it owns |
| `logs` | Folder where it keeps chat logs |

Run `powershell -ExecutionPolicy Bypass -File .\tattle.ps1 -Json` with the app installed, and paste its part of the output in your pull request.

## Rules that do not bend

1. No network calls. No writes except the report. No admin rights. The build fails otherwise.
2. Count chat logs. Never open them.
3. The same access costs every company the same points.
4. Say what was found, not what it might mean. "Allowed, last used 27 Dec" is a finding. "Spying on you" is not.
5. Keep the script short enough to read in one sitting.
