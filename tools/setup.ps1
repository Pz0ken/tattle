# Puts the Blood compiler in .\.blood for the GitHub build, after checking that it is the file we expect.
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
$version = '0.0.26'
$sha256 = '99ce754484151e748bb0a02d67c5e2889c25ba56f1b1a805a28bc4d96d3f3cbb'
$zip = Join-Path $env:TEMP "blood-$version.zip"
Invoke-WebRequest "https://github.com/anomalyco/blood/releases/download/v$version/blood-$version-windows-x86_64.zip" -OutFile $zip
if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $sha256) { throw 'This is not the Blood download we expect.' }
Expand-Archive $zip .\.blood -Force
$bin = (Get-ChildItem .\.blood -Recurse -Filter blood.exe | Select-Object -First 1).DirectoryName
$llvm = 'C:\Program Files\LLVM\bin'
if ($env:GITHUB_PATH) { $bin, $llvm | Out-File $env:GITHUB_PATH -Append -Encoding utf8 }
& "$bin\blood.exe" --version
& "$llvm\clang.exe" --version
