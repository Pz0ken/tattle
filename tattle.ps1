<#
  TATTLE - tells on your AI apps. (Windows)

  READ THIS FIRST. It is short on purpose.
    - Read-only. It looks at registry keys, config files, processes and open connections.
    - It writes ONE file: tattle-report.html, next to this script (or where -Out says).
    - It makes no network requests. The report blocks them too (see its Content-Security-Policy).
    - It needs no admin rights and installs nothing.
    - It never prints your keys, chats or prompts. It counts chat logs; it does not open them.

  Run:   powershell -ExecutionPolicy Bypass -File .\tattle.ps1
  JSON:  add -Json to print the raw findings and write nothing.
#>
param([string]$Out, [switch]$NoOpen, [switch]$Json)

$ErrorActionPreference = 'SilentlyContinue'
$H = $env:USERPROFILE; $R = $env:APPDATA; $L = $env:LOCALAPPDATA

# ---------------------------------------------------------------- 1. the apps we look for
# rx = program path, pkg = Microsoft Store package, host = browser bridge name, home = its servers
$Apps = @(
  @{ n='Claude Desktop'; by='Anthropic'; kind='app'; rx='\\WindowsApps\\Claude_|\\AnthropicClaude\\|\\Programs\\Claude\\'; pkg='^Claude_'; host='^com\.anthropic\.claude_browser'; home='claude|anthropic' }
  @{ n='Claude Code'; by='Anthropic'; kind='cli'; rx='claude-code|\\\.local\\bin\\claude\.exe'; host='^com\.anthropic\.claude_code'; home='claude|anthropic'; dir="$H\.claude"; logs="$H\.claude\projects" }
  @{ n='ChatGPT'; by='OpenAI'; kind='app'; rx='\\OpenAI\.ChatGPT|\\Programs\\ChatGPT\\'; pkg='^OpenAI\.ChatGPT'; host='^com\.openai\.(chatgpt|atlas)'; home='openai|chatgpt|oaiusercontent' }
  @{ n='Codex'; by='OpenAI'; kind='cli'; rx='\\OpenAI\.Codex|@openai\\codex|\\codex\.exe$'; pkg='^OpenAI\.Codex_'; host='^com\.openai\.codex'; home='openai|chatgpt|oaiusercontent'; dir="$H\.codex"; logs="$H\.codex\sessions" }
  @{ n='Copilot'; by='Microsoft'; kind='app'; rx='\\Microsoft\\Copilot\\|\\Microsoft\.Copilot_'; pkg='^Microsoft\.Copilot_'; home='copilot|microsoft|bing|msn|live\.com' }
  @{ n='Cursor'; by='Anysphere'; kind='app'; rx='\\Programs\\cursor\\'; host='cursor'; home='cursor'; un='^Cursor( |$)' }
  @{ n='Windsurf'; by='Cognition'; kind='app'; rx='\\Programs\\Windsurf\\'; home='windsurf|codeium'; un='^Windsurf' }
  @{ n='Antigravity'; by='Google'; kind='app'; rx='\\Programs\\Antigravity'; home='google|gstatic'; un='^Antigravity' }
  @{ n='Gemini CLI'; by='Google'; kind='cli'; rx='@google\\gemini-cli'; home='google|gstatic'; dir="$H\.gemini"; logs="$H\.gemini\tmp" }
  @{ n='Perplexity'; by='Perplexity'; kind='app'; rx='\\Perplexity\\|\\Comet\\Application\\'; pkg='Perplexity'; host='perplexity|comet'; home='perplexity|pplx'; un='^(Perplexity|Comet)' }
  @{ n='Orca'; by='Stably'; kind='app'; rx='\\orca\\'; home='orca|stably'; un='^Orca$' }
  @{ n='Ollama'; by='Ollama'; kind='app'; rx='\\Programs\\Ollama\\'; home='ollama'; un='^Ollama' }
  @{ n='LM Studio'; by='Element Labs'; kind='app'; rx='\\LM.?Studio\\'; home='lmstudio'; un='^LM Studio' }
  @{ n='Fireflies'; by='Fireflies.ai'; kind='app'; rx='\\fireflies'; home='fireflies'; un='^Fireflies' }
  @{ n='Granola'; by='Granola'; kind='app'; rx='\\granola\\'; home='granola'; un='^Granola' }
  @{ n='Otter'; by='Otter.ai'; kind='app'; rx='\\otter'; home='otter'; un='^Otter' }
)
foreach ($a in $Apps) { $a.f = New-Object System.Collections.ArrayList; $a.here = $false }

# ---------------------------------------------------------------- 2. small helpers
# One finding. pts are fixed per kind of access, the same for every company.
function Add-Finding($a, [string]$verb, [int]$pts, [string]$what, [string]$more, [string]$fix) {
  $a.here = $true
  [void]$a.f.Add([ordered]@{ verb=$verb; pts=$pts; what=$what; more=$more.Replace($H,'~'); fix=$fix })
}
function Step($t) { if ($Json) { [Console]::Error.WriteLine("looking at $t") } else { Write-Host "  looking at $t" -ForegroundColor DarkGray } }
function Size($b) { if ($b -ge 1GB) { '{0:n1} GB' -f ($b/1GB) } elseif ($b -ge 1MB) { '{0:n0} MB' -f ($b/1MB) } else { '{0:n0} KB' -f ($b/1KB) } }
function When($ft) { if ([int64]$ft -gt 0) { [DateTime]::FromFileTime([int64]$ft).ToString('d MMM yyyy, HH:mm', [Globalization.CultureInfo]::InvariantCulture) } }
function Plural($n, $w) { if ($n -eq 1) { "1 $w" } else { "$n ${w}s" } }
Add-Type -AssemblyName System.Web.Extensions
function Read-Json($path) {
  # Windows PowerShell's own JSON reader chokes on keys that differ only by case, so use .NET's.
  if (-not (Test-Path -LiteralPath $path)) { return $null }
  $s = New-Object System.Web.Script.Serialization.JavaScriptSerializer
  $s.MaxJsonLength = [int]::MaxValue
  $t = [IO.File]::ReadAllText($path)
  try { $s.DeserializeObject($t) } catch { try { $s.DeserializeObject(($t -replace '(?m)^\s*//.*$','' -replace ',(\s*[}\]])','$1')) } catch { $null } }
}
function Owner($ip) {
  # Windows did not remember a name, so say what we can from the address alone.
  if ($ip -match '^160\.79\.10[45]\.') { 'Anthropic' }
  elseif ($ip -match '^(192\.168|10|172\.(1[6-9]|2\d|3[01])|169\.254)\.|^fe80') { 'a device on your own network' }
  elseif ($ip -match '^104\.(1[6-9]|2[0-7])\.|^172\.(6[4-9]|7[01])\.') { 'behind Cloudflare' }
  else { 'name unknown' }
}
function App($name) { $Apps | Where-Object { $_.n -eq $name } }

if (-not $Json) { Write-Host "`n  TATTLE" -ForegroundColor Green -NoNewline; Write-Host "  tells on your AI apps`n" }

# ---------------------------------------------------------------- 3. installed
Step 'installed apps'
$pk = 'HKCU:\Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\Repository\Packages'
$pkgs = @(Get-ChildItem $pk | ForEach-Object PSChildName)
$uninst = @(Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*' | ForEach-Object DisplayName)
foreach ($a in $Apps) {
  if ($a.pkg -and ($pkgs -match $a.pkg)) { $a.here = $true }
  if ($a.un -and ($uninst -match $a.un)) { $a.here = $true }
  if ($a.dir -and (Test-Path $a.dir)) { $a.here = $true }
}

# ---------------------------------------------------------------- 4. RUNS: processes and autostart
Step 'running processes'
$procs = @(Get-Process | Where-Object Path)
foreach ($a in $Apps) {
  $a.p = @($procs | Where-Object { $_.Path -match $a.rx })
  if (-not $a.p.Count) { continue }
  $mb = Size (($a.p | Measure-Object WorkingSet64 -Sum).Sum)
  $hidden = $a.kind -eq 'app' -and -not ($a.p | Where-Object { $_.MainWindowHandle -ne 0 })
  if ($hidden) { Add-Finding $a 'RUNS' 8 'Running right now with no window open' "$(Plural $a.p.Count 'process' | ForEach-Object { $_ -replace 'processs','processes' }), $mb of memory" 'Quit it from the tray icon, not just the X button.' }
  else { Add-Finding $a 'RUNS' 3 'Running right now' "$(Plural $a.p.Count 'process' | ForEach-Object { $_ -replace 'processs','processes' }), $mb of memory" '' }
}

Step 'things that start with Windows'
$auto = @()
foreach ($hive in 'HKCU','HKLM') {
  $k = Get-Item "${hive}:\Software\Microsoft\Windows\CurrentVersion\Run"
  foreach ($v in $k.Property) {
    $state = (Get-ItemProperty "${hive}:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run").$v
    if ($state -and ($state[0] % 2)) { continue }          # switched off in Task Manager
    $auto += @{ how="Startup entry `"$v`""; cmd=[string]$k.GetValue($v) }
  }
}
Get-CimInstance Win32_Service | Where-Object StartMode -eq 'Auto' | ForEach-Object { $auto += @{ how="Windows service `"$($_.Name)`""; cmd=$_.PathName } }
Get-ScheduledTask | Where-Object State -ne 'Disabled' | ForEach-Object { $t=$_; $t.Actions | Where-Object Execute | ForEach-Object { $auto += @{ how="Scheduled task `"$($t.TaskName)`""; cmd="$($_.Execute) $($_.Arguments)" } } }
$sys = 'HKCU:\Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\SystemAppData'
foreach ($a in $Apps) {
  $hits = @($auto | Where-Object { $_.cmd -match $a.rx } | ForEach-Object how)
  if ($a.pkg) { Get-ChildItem $sys | Where-Object { $_.PSChildName -match $a.pkg } | Get-ChildItem | Where-Object { $_.GetValue('State') -in 2,4 } | ForEach-Object { $hits += "Startup task `"$($_.PSChildName)`"" } }
  if ($hits.Count) { Add-Finding $a 'RUNS' 8 'Starts by itself with Windows' (($hits | Select-Object -Unique) -join ', ') 'Settings > Apps > Startup, or the Services app.' }
}

# ---------------------------------------------------------------- 5. SEES: Windows privacy permissions
Step 'camera, microphone and screen permissions'
$caps = [ordered]@{ microphone=@('microphone',15); webcam=@('camera',15); graphicsCaptureProgrammatic=@('screen',15); location=@('location',10); broadFileSystemAccess=@('whole file system',15); contacts=@('contacts',10) }
foreach ($c in $caps.Keys) {
  $root = "HKCU:\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\$c"
  foreach ($e in @(Get-ChildItem $root) + @(Get-ChildItem "$root\NonPackaged")) {
    $id = $e.PSChildName.Replace('#','\'); $used = When $e.GetValue('LastUsedTimeStart'); $val = $e.GetValue('Value')
    foreach ($a in $Apps) {
      if (-not ($id -match $a.rx -or ($a.pkg -and $id -match $a.pkg))) { continue }
      if ($val -ne 'Allow' -and -not $used) { continue }   # "Prompt" means it still has to ask you
      if ($val -eq 'Deny') { continue }
      $m = if ($used) { "Last used $used" } else { 'Allowed, no use recorded' }
      Add-Finding $a 'SEES' $caps[$c][1] "Your $($caps[$c][0])" $m "Settings > Privacy & security > $((Get-Culture).TextInfo.ToTitleCase($caps[$c][0]))"
    }
  }
}

# ---------------------------------------------------------------- 6. TOUCHES: browser bridges, tools, no-ask modes
Step 'bridges into your browsers'
$browsers = @(
  @{ n='Chrome'; k='Google\Chrome'; exe='chrome.exe'; at='\\Google\\Chrome\\'; data="$L\Google\Chrome\User Data" }
  @{ n='Edge'; k='Microsoft\Edge'; exe='msedge.exe'; at='\\Microsoft\\Edge\\'; data="$L\Microsoft\Edge\User Data" }
  @{ n='Brave'; k='BraveSoftware\Brave-Browser'; exe='brave.exe'; at='Brave'; data="$L\BraveSoftware\Brave-Browser\User Data" }
  @{ n='Vivaldi'; k='Vivaldi'; exe='vivaldi.exe'; at='Vivaldi'; data="$L\Vivaldi\User Data" }
  @{ n='Chromium'; k='Chromium'; exe='chrome.exe'; at='\\Chromium\\'; data="$L\Chromium\User Data" }
)
foreach ($b in $browsers) {
  $p = foreach ($hive in 'HKCU','HKLM') { (Get-Item "${hive}:\Software\Microsoft\Windows\CurrentVersion\App Paths\$($b.exe)").GetValue('') }
  $b.here = [bool]($p -match $b.at) -or (Test-Path "$($b.data)\Local State")
  $b.hosts = @(foreach ($hive in 'HKCU','HKLM') { Get-ChildItem "${hive}:\Software\$($b.k)\NativeMessagingHosts" | ForEach-Object PSChildName })
}
foreach ($a in $Apps | Where-Object { $_.host }) {
  $in = @($browsers | Where-Object { $_.hosts -match $a.host })
  if (-not $in.Count) { continue }
  Add-Finding $a 'TOUCHES' 15 "A bridge into $(($in | ForEach-Object n) -join ', ')" 'Lets its browser extension talk to a program outside the browser. It does nothing until the matching extension is installed.' 'Remove the browser extension if you do not use it.'
  $ghost = @($in | Where-Object { -not $_.here } | ForEach-Object n)
  if ($ghost.Count) { Add-Finding $a 'TOUCHES' 5 "Set that bridge up for $(Plural $ghost.Count 'browser') you do not have" "Not found on this PC: $($ghost -join ', ')" '' }
}

Step 'tools plugged into your AI (MCP servers)'
$mcp = @{}
function Add-Mcp($name, $keys) { if ($keys) { $mcp[$name] = @(@($mcp[$name]) + @($keys) | Where-Object { $_ } | Select-Object -Unique) } }
$claudeDirs = @("$R\Claude","$L\Claude-Data") + @(Get-ChildItem "$L\Packages" -Filter 'Claude_*' | ForEach-Object { "$($_.FullName)\LocalCache\Roaming\Claude"; "$($_.FullName)\LocalCache\Local\Claude-Data" }) | Where-Object { Test-Path $_ }
foreach ($d in $claudeDirs) { $j = Read-Json "$d\claude_desktop_config.json"; if ($j.mcpServers) { Add-Mcp 'Claude Desktop' $j.mcpServers.Keys } }
$cj = Read-Json "$H\.claude.json"
if ($cj.mcpServers) { Add-Mcp 'Claude Code' $cj.mcpServers.Keys }
if ($cj.projects) { foreach ($p in $cj.projects.Values) { if ($p.mcpServers) { Add-Mcp 'Claude Code' $p.mcpServers.Keys } } }
foreach ($x in @('Cursor',"$H\.cursor\mcp.json"), @('Gemini CLI',"$H\.gemini\settings.json"), @('Windsurf',"$H\.codeium\windsurf\mcp_config.json"), @('Antigravity',"$H\.gemini\antigravity\mcp_config.json")) {
  $j = Read-Json $x[1]; if ($j.mcpServers -and (App $x[0]).here) { Add-Mcp $x[0] $j.mcpServers.Keys }
}
$toml = if (Test-Path "$H\.codex\config.toml") { [IO.File]::ReadAllText("$H\.codex\config.toml") } else { '' }
Add-Mcp 'Codex' @([regex]::Matches($toml,'(?m)^\s*\[mcp_servers\.("?)([^."\]]+)\1\]') | ForEach-Object { $_.Groups[2].Value })
foreach ($n in $mcp.Keys) { $k = $mcp[$n]; Add-Finding (App $n) 'TOUCHES' ([Math]::Min(15, 3*$k.Count)) "$(Plural $k.Count 'tool') plugged in" ($k -join ', ') 'Remove the ones you forgot about from its MCP settings.' }

Step 'modes that skip asking you'
$cs = Read-Json "$H\.claude\settings.json"
if ($cs.permissions.defaultMode -eq 'bypassPermissions') { Add-Finding (App 'Claude Code') 'TOUCHES' 20 'Runs commands without asking' 'permissions.defaultMode = bypassPermissions' 'Set defaultMode to "default" in ~/.claude/settings.json.' }
if ($toml -match '(?m)^\s*sandbox_mode\s*=\s*"danger-full-access"') { Add-Finding (App 'Codex') 'TOUCHES' 20 'Works with the sandbox off' 'sandbox_mode = danger-full-access' 'Set sandbox_mode to "workspace-write" in ~/.codex/config.toml.' }
if ($toml -match '(?m)^\s*approval_policy\s*=\s*"never"') { Add-Finding (App 'Codex') 'TOUCHES' 10 'Never asks for approval' 'approval_policy = never' 'Set approval_policy to "on-request".' }

# ---------------------------------------------------------------- 7. KEEPS: chat logs on disk (counted, never opened)
Step 'chat logs left on your disk'
foreach ($a in $Apps | Where-Object { $_.logs -and (Test-Path $_.logs) }) {
  $m = Get-ChildItem $a.logs -Recurse -File -Include *.jsonl,*.json | Measure-Object Length -Sum
  if ($m.Count) { Add-Finding $a 'KEEPS' 10 "$(Plural $m.Count 'chat log') on your disk" "$(Size $m.Sum) in $($a.logs), readable by any program you run" 'Delete old ones, or shorten how long they are kept.' }
}

# ---------------------------------------------------------------- 8. TALKS TO: open connections right now
Step 'who they are talking to'
$dns = @{}   # Windows already remembers which name each address came from. We only read that memory.
Get-DnsClientCache | Where-Object { $_.Type -in 1,28 -and $_.Data } | ForEach-Object { if (-not $dns[$_.Data]) { $dns[$_.Data] = @() }; if ($dns[$_.Data] -notcontains $_.Entry) { $dns[$_.Data] += $_.Entry } }
$conns = @(Get-NetTCPConnection | Where-Object { $_.State -in 'Established','Listen' })
$track = 'statsig|sentry|datadog|segment\.(io|com)|amplitude|mixpanel|posthog|honeycomb|launchdarkly|growthbook|applicationinsights|events\.data\.microsoft'
foreach ($a in $Apps | Where-Object { $_.p.Count }) {
  $ids = @($a.p | ForEach-Object Id)
  $mine = @($conns | Where-Object { $ids -contains $_.OwningProcess })
  $names = @(); $trk = @()
  foreach ($ip in @($mine | Where-Object { $_.State -eq 'Established' -and $_.RemoteAddress -notmatch '^(127\.|::1$|0\.0|::ffff:127)' } | ForEach-Object RemoteAddress | Select-Object -Unique)) {
    $c = @($dns[$ip] | Where-Object { $_ }); $own = @($c | Where-Object { $_ -match $a.home })
    if ($c.Count -eq 1) { $names += $c[0]; if ($c[0] -match $track) { $trk += $c[0] } }
    elseif ($own.Count) { $names += $own[0] }              # several names share this address: pick its own
    else { $names += "$ip ($(Owner $ip))" }
  }
  $names = @($names | Select-Object -Unique)
  if ($names.Count) { Add-Finding $a 'TALKS TO' 5 "$(Plural $names.Count 'open connection') right now" (($names | Select-Object -First 8) -join ', ') '' }
  if ($trk.Count) { Add-Finding $a 'TALKS TO' 8 'An analytics or crash-report service' (($trk | Select-Object -Unique) -join ', ') 'Look for a telemetry switch in its settings.' }
  $open = @($mine | Where-Object { $_.State -eq 'Listen' -and $_.LocalAddress -in '0.0.0.0','::' } | ForEach-Object LocalPort | Select-Object -Unique)
  if ($open.Count) { Add-Finding $a 'TALKS TO' 10 'Listening for other devices on your network' "Port $($open -join ', ')" 'Your firewall may still block it. Bind it to 127.0.0.1 if you can.' }
}

# ---------------------------------------------------------------- 9. Umber Finch: Claude Desktop's hidden device check, Dec 2026
# File names and log line from github.com/LayoutXML/Umber-Finch-check
Step 'Umber Finch traces'
$uf = 0   # 0 no trace, 1 switched on, 2 started, 3 report accepted
foreach ($d in $claudeDirs) {
  if (Test-Path "$d\umber-finch.json") { $uf = [Math]::Max($uf,1) }
  if (Test-Path "$d\umber-finch-2.json") { $uf = [Math]::Max($uf,2) }
  if (Test-Path "$d\umber-finch-3.json") { $uf = [Math]::Max($uf,3) }
  if (Get-ChildItem "$d\logs" -Filter *.log* | Select-String -SimpleMatch '[umber-finch] worker forked' -List) { $uf = [Math]::Max($uf,2) }
}
if ($uf) {
  $t = @('','was switched on for you','started on this PC','ran, and its report was accepted')[$uf]
  Add-Finding (App 'Claude Desktop') 'SEES' (10 + 5*$uf) "Umber Finch, the hidden device check, $t" 'Found in the records Claude Desktop saved on this PC.' 'Update Claude Desktop. Anthropic removed it in 20.3155.2.'
}

# ---------------------------------------------------------------- 10. AI browser extensions
Step 'AI browser extensions'
$ext = @()
foreach ($b in $browsers) {
  foreach ($m in Get-ChildItem "$($b.data)\*\Extensions\*\*\manifest.json") {
    $j = Read-Json $m.FullName; $name = [string]$j.name
    if ($name -match '^__MSG_(.+)__$') {
      $key = $Matches[1]; $loc = if ($j.default_locale) { $j.default_locale } else { 'en' }
      $ms = Read-Json "$($m.DirectoryName)\_locales\$loc\messages.json"
      $name = [string]($ms.Keys | Where-Object { $_ -eq $key } | Select-Object -First 1 | ForEach-Object { $ms[$_].message })
    }
    if ($name -cnotmatch '\b(AI|GPT)\b|Claude|ChatGPT|OpenAI|Codex|Copilot|Perplexity|Gemini|Grok|Monica|Sider|Merlin|HARPA|Grammarly|Fireflies|Otter') { continue }
    if ($ext | Where-Object { $_.n -eq "$name in $($b.n)" }) { continue }
    $a = @{ n="$name in $($b.n)"; by="$($b.n) extension"; kind='ext'; f=(New-Object System.Collections.ArrayList); here=$true }
    $perm = @($j.permissions) + @($j.host_permissions) + @($j.content_scripts | ForEach-Object { $_.matches }) | Where-Object { $_ -is [string] }
    $fix = "$($b.n) > Extensions > Details > Site access: On click."
    if ($perm -match '^(<all_urls>|(\*|https?)://\*/\*)$') { Add-Finding $a 'SEES' 25 'Every page you open' 'It asked for access to all websites' $fix }
    if ($perm -contains 'debugger') { Add-Finding $a 'TOUCHES' 20 'Can click and type in your tabs' 'It holds the "debugger" permission' '' }
    if ($perm -contains 'cookies') { Add-Finding $a 'SEES' 10 'Your login cookies' 'For the sites it can reach' '' }
    if ($perm -contains 'history') { Add-Finding $a 'SEES' 10 'Your browsing history' '' '' }
    if ($perm -contains 'tabCapture' -or $perm -contains 'desktopCapture') { Add-Finding $a 'SEES' 15 'Can record a tab or your screen' 'Browsers show a prompt or a badge when this happens' '' }
    $ext += $a
  }
}

# ---------------------------------------------------------------- 11. score and report
$found = @(@($Apps) + @($ext) | Where-Object { $_.here } | ForEach-Object {
  $s = 0; foreach ($f in $_.f) { $s += $f.pts }
  [pscustomobject]@{ name=$_.n; by=$_.by; score=[Math]::Min(100,$s); findings=@($_.f | Sort-Object { -$_.pts }) }
} | Sort-Object @{e='score';Descending=$true}, name)
$data = [ordered]@{ made=(Get-Date).ToString('d MMM yyyy, HH:mm',[Globalization.CultureInfo]::InvariantCulture); umber=$(if ((App 'Claude Desktop').here) { $uf } else { -1 }); checked=@($Apps | Where-Object { -not $_.here } | ForEach-Object { $_.n }); apps=$found }
$jsonText = (ConvertTo-Json $data -Depth 8 -Compress).Replace('<','\u003c')
if ($Json) { $jsonText; return }

Write-Host ''
foreach ($a in $found) {
  $c = if ($a.score -ge 60) { 'Red' } elseif ($a.score -ge 30) { 'Yellow' } else { 'Green' }
  Write-Host ('  {0,3}  ' -f $a.score) -ForegroundColor $c -NoNewline
  Write-Host (('=' * [int]($a.score/4)) + 'o').PadRight(28) -ForegroundColor $c -NoNewline
  Write-Host $a.name
}
$page = Join-Path $PSScriptRoot 'report.html'
if (-not (Test-Path $page)) { $page = Join-Path $PSScriptRoot 'dist\report.html' }   # where it sits in the repository
if (-not (Test-Path $page)) { Write-Host "`n  report.html is missing. Keep it next to tattle.ps1.`n"; return }
if (-not $Out) { $Out = Join-Path $PSScriptRoot 'tattle-report.html' }
[IO.File]::WriteAllText($Out, [IO.File]::ReadAllText($page).Replace('/*DATA*/null', $jsonText))
Write-Host "`n  Report: $Out`n"
if (-not $NoOpen) { Start-Process $Out }
