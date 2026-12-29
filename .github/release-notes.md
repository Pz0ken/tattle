TATTLE now has an app. Same script underneath, still short enough to read.

- **Terminal app.** Eyes on stalks, one for each AI app. Use the arrow keys to see what each one can reach, and `r` to open the full report.
- **One command** with Node.js 22 or newer and Git: `npx github:Pz0ken/tattle`
- **`tattle.exe`** if you do not have Node.js. One file, nothing to install.
- **The script on its own** is in `tattle-script.zip`.

`tattle.exe` has no code-signing certificate, so Windows may warn you the first time. It was built on GitHub from this repository. To check that yourself:

```
gh attestation verify tattle.exe --repo Pz0ken/tattle
```

The numbers in `SHA256SUMS.txt` should match your downloads too.
