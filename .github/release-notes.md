**2.2.0** runs on a Mac too: one file for Apple and Intel chips, macOS 14.4 or newer. It looks for the same 27 AI apps and works the same way as on Windows.

**Windows**

```powershell
curl.exe -LO https://github.com/Pz0ken/tattle/releases/latest/download/tattle.exe; .\tattle.exe
```

**Mac**

```sh
curl -L https://github.com/Pz0ken/tattle/releases/latest/download/tattle-mac.tar.gz | tar xz && ./tattle
```

The Mac version is new. If it misses an app or gets something wrong, please [open an issue](https://github.com/Pz0ken/tattle/issues).

**Check the file you downloaded**

TATTLE has no paid signing certificate, so your computer may warn you the first time. GitHub built these files from this repository and signed a record of it. To check that yourself:

```
gh attestation verify tattle.exe --repo Pz0ken/tattle
gh attestation verify tattle --repo Pz0ken/tattle
```

More ways to check are in the [README](https://github.com/Pz0ken/tattle#check-the-file-you-downloaded).
