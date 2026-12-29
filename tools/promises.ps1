# Checks the promises in the README against the source and against the finished program: tattle.exe on Windows, tattle on
# a Mac or on Linux, where GitHub builds the Mac file.
$ErrorActionPreference = 'Stop'
function Fail($why) { throw "Promise broken: $why" }

# 1. The compiler refuses network code. Try two ways in on a copy, and expect "no" both times.
$copy = Join-Path ([IO.Path]::GetTempPath()) 'tattle-sneaky'
function Refused($name, $line, $needs, $code, $answer) {
  if (Test-Path $copy) { Remove-Item $copy -Recurse -Force }
  New-Item $copy -ItemType Directory | Out-Null
  Copy-Item package.blood, src, assets $copy -Recurse
  $main = (Get-Content "$copy/src/main.blood" -Raw) -replace "`r", ""
  $top = "std.sys.Clock } fails { std.sys.IoError } {`n    let o = Options {}`n"
  if (-not $main.Contains($top)) { Fail 'this test no longer fits main.blood' }
  $main = $main.Replace($top, "std.sys.Clock$needs } fails { std.sys.IoError } {`n$line`n    let o = Options {}`n")
  [IO.File]::WriteAllText("$copy/src/main.blood", $main)
  [IO.File]::WriteAllText("$copy/src/sneaky.blood", "namespace tattle`n$code`n")
  Push-Location $copy
  $ErrorActionPreference = 'Continue'; $out = (blood build tattle.main -o sneaky.exe 2>&1 | Out-String); $ok = $LASTEXITCODE; $ErrorActionPreference = 'Stop'
  Pop-Location
  if ($ok -eq 0 -or -not $out.Contains($answer)) { $out; Fail "$name was not refused" }
  "Refused as it should be: $name"
}
if (-not $IsLinux) {
Refused 'using the network' '    sneaky()' ', std.sys.Net' 'pub fn sneaky() needs { std.sys.Net } { }' 'does not declare capability `.Net`'
Refused 'calling an unlisted system function' '    provide { Sneaky } { let _ = Sneaky.go(2, 1, 6) }' '' 'pub extern service Sneaky { fn go(a: i32, b: i32, c: i32) -> u64 = "socket" }' 'does not admit C symbol socket'
}

# 2. All system functions are in two files, one for each system, and one place writes a file.
$native = @(Select-String ./src/*.blood -Pattern 'extern service' | ForEach-Object Filename | Sort-Object -Unique)
if ("$native" -ne 'mac.blood windows.blood') { Fail "native functions in $native" }
$writes = @(Select-String ./src/*.blood -Pattern 'Fs\.(write|save|remove|rename|create|make|copy|open|truncate)' | Where-Object Filename -ne 'tattle_tests.blood' | ForEach-Object Filename | Sort-Object -Unique)
if ("$writes" -ne 'report.blood') { Fail "files are changed in $writes" }

if ($IsMacOS -or $IsLinux) {
if ($IsLinux) {
  $llvm = '/usr/lib/llvm-18/bin'
  function otool { & $llvm/llvm-otool @args }
  function nm { & $llvm/llvm-nm -u --arch=all ./tattle }
  function strings { & $llvm/llvm-strings -a ./tattle }
}
# 3. What the finished program asks macOS for.
$libs = @(otool -L ./tattle | Select-String '^\s+(\S+)' | ForEach-Object { $_.Matches[0].Groups[1].Value } | Sort-Object -Unique)
$extra = @($libs | Where-Object { $_ -notmatch '^/usr/lib/lib(System\.B|sqlite3)\.dylib$|/(CoreFoundation|CoreServices)$' })
if ($libs.Count -lt 4 -or $extra) { Fail "libraries in the program: $libs" }
$all = @(nm -u -arch all ./tattle | Where-Object { $_ -match '^\s*_' } | ForEach-Object { $_.Trim().TrimStart('_') } | Sort-Object -Unique)
if ($all.Count -lt 20) { Fail 'could not read the imports' }
'The program asks macOS for:'
"  $($all -join ', ')"
$net = @($all | Where-Object { $_ -match '^(socket|connect|connectx|bind|listen|accept|send|sendto|sendmsg|sendfile|recv|recvfrom|recvmsg|getaddrinfo|gethostby|getnameinfo|res_|dns_|DNSService|nw_|CFSocket|CFStream|CFHTTP|CFNetwork|NSURL)' })
if ($net) { Fail "network functions in the program: $net" }
$danger = @($all | Where-Object { $_ -match '^(posix_spawn|fork|vfork|exec|system$|popen|ptrace|task_for_pid|mach_vm_|CGEvent|IOHID|dlopen|sqlite3_exec)' })
if ($danger) { Fail "functions in the program: $danger" }
# dlsym finds a function by name while a program runs. It is in every Blood program, whose core uses it to measure
# its own memory. So the names count too: no network function may be written anywhere in the file.
$words = @(strings -a -arch all ./tattle | Where-Object { $_ -match '^_?(socket|connect|connectx|send|sendto|sendmsg|getaddrinfo|gethostbyname|dlopen|nw_\w+|CFSocket\w*|CFStream\w*|NSURL\w*)$' })
if ($words) { Fail "network functions named in the program: $words" }
} else {
# 3. What the finished program asks Windows for. "blood" shares its code for closing files with network
#    connections, so four small functions for that are in every Blood program: closesocket (3),
#    ioctlsocket (10), setsockopt (21) and WSAGetLastError (111). None can open a connection or send.
$imports = llvm-readobj --coff-imports .\tattle.exe
$lib = ''; $all = @{}
foreach ($l in $imports) {
  if ($l -match '^\s*Name: (\S+)') { $lib = $Matches[1].ToLower(); $all[$lib] = @() }
  elseif ($l -match '^\s*Symbol:\s*(\S*)\s*\((\d+)\)') { $all[$lib] += $(if ($Matches[1]) { $Matches[1] } else { $Matches[2] }) }
}
if ($all.Count -lt 5) { Fail 'could not read the imports' }
$extra = @($all['ws2_32.dll'] | Where-Object { $_ -and $_ -notin '3', '10', '21', '111' })
if ($extra) { Fail "network functions in the exe: $extra" }
$bad = @($all.Keys | Where-Object { $_ -match 'winhttp|wininet|urlmon|webio|mswsock|rasapi|vcruntime|msvcp' })
if ($bad) { Fail "libraries in the exe: $bad" }
$danger = @($all.Values | ForEach-Object { $_ } | Where-Object { $_ -match '^(CreateProcess|WinExec|RegSetValue|RegCreateKey|RegDelete|WriteProcessMemory|ReadProcessMemory|CreateRemoteThread|SetWindowsHook|GetAsyncKeyState)' })
if ($danger) { Fail "functions in the exe: $danger" }
'The exe asks Windows for:'
$all.Keys | Sort-Object | Where-Object { $_ -notmatch '^api-ms' } | ForEach-Object { '  {0,-14} {1}' -f $_, ($all[$_] -join ', ') }
}

# 4. The fonts inside the program are the files in fonts\.
$text = Get-Content ./src/fonts.blood -Raw
foreach ($f in 'anybody', 'onest') {
  if (-not $text.Contains([Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD/fonts/$f-latin.woff2")))) { Fail "src\fonts.blood does not hold fonts\$f-latin.woff2" }
}
'Every promise holds.'
