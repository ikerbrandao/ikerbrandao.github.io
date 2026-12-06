# specs.ps1 — lê o hardware deste PC, as configs do CS2 e as horas jogadas na Steam, e grava:
#   data/specs.json        hardware, periféricos, CS2
#   data/steam-hours.json  soma das horas jogadas na Steam
# Uso: dê dois cliques em tools\specs.bat.
# Só LÊ informações do Windows; não muda nada no sistema.

$ErrorActionPreference = 'SilentlyContinue'
$STEAM_ACCOUNT_ID = 1142722162   # 76561199102987890 - 76561197960265728

function GB($bytes) { [math]::Round($bytes / 1GB) }
function Clean($s) { ($s -replace '\(R\)|\(TM\)|\(tm\)|CPU @.*$', '' -replace '\s+', ' ').Trim() }
function Item($k, $v) { if ($v) { [ordered]@{ k = $k; v = "$v" } } }

# ---------------- CPU ----------------
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$cpuName = Clean $cpu.Name
$cores = "$($cpu.NumberOfCores)C/$($cpu.NumberOfLogicalProcessors)T"

# ---------------- GPU (ignora adaptadores virtuais) ----------------
$gpus = Get-CimInstance Win32_VideoController |
  Where-Object { $_.Name -notmatch 'Basic Display|Remote|Virtual|Parsec|Meta|Hyper-V|DisplayLink|Mirage' }
# VRAM real fica no registro (o AdapterRAM do WMI trava em 4 GB)
$vram = @{}
Get-ChildItem 'HKLM:\SYSTEM\ControlSet001\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}' |
  ForEach-Object {
    $p = Get-ItemProperty $_.PSPath
    if ($p.DriverDesc -and $p.'HardwareInformation.qwMemorySize') { $vram[$p.DriverDesc] = GB $p.'HardwareInformation.qwMemorySize' }
  }
# GPU dedicada primeiro (NVIDIA/AMD Radeon/Intel Arc)
$gpus = $gpus | Sort-Object { if ($_.Name -match 'NVIDIA|Radeon RX|Arc') { 0 } else { 1 } }
$gpuList = $gpus | ForEach-Object {
  $n = Clean $_.Name
  if ($vram[$_.Name] -and $n -notmatch '\d+\s*GB') { "$n · $($vram[$_.Name]) GB" } else { $n }
}

# ---------------- placa-mãe ----------------
$mb = Get-CimInstance Win32_BaseBoard
$mbName = (Clean "$($mb.Manufacturer) $($mb.Product)") -replace 'ASUSTeK COMPUTER INC\.', 'ASUS' -replace 'Micro-Star International Co\., Ltd\.?', 'MSI' -replace 'Gigabyte Technology Co\., Ltd\.?', 'Gigabyte'

# ---------------- RAM ----------------
$sticks = @(Get-CimInstance Win32_PhysicalMemory)
$ramTotal = GB (($sticks | Measure-Object Capacity -Sum).Sum)
$ramType = switch (($sticks | Select-Object -First 1).SMBIOSMemoryType) { 20 { 'DDR' } 21 { 'DDR2' } 24 { 'DDR3' } 26 { 'DDR4' } 34 { 'DDR5' } default { '' } }
$ramSpeed = ($sticks | Select-Object -First 1).ConfiguredClockSpeed
if (-not $ramSpeed) { $ramSpeed = ($sticks | Select-Object -First 1).Speed }
$ramBrand = (($sticks | Select-Object -First 1).Manufacturer -replace 'Unknown|Undefined', '').Trim()
$ramSize = GB (($sticks | Select-Object -First 1).Capacity)
$ram = "$ramTotal GB ($($sticks.Count)×$ramSize) $ramBrand $ramType $(if ($ramSpeed) { "${ramSpeed}MHz" })" -replace '\s+', ' '

# ---------------- armazenamento ----------------
$disks = Get-PhysicalDisk | Sort-Object DeviceId | ForEach-Object {
  $kind = if ($_.BusType -eq 'NVMe') { 'NVMe' } elseif ($_.MediaType -eq 'SSD') { 'SSD' } elseif ($_.MediaType -eq 'HDD') { 'HDD' } else { "$($_.BusType)" }
  $size = if ($_.Size -ge 1TB) { "$([math]::Round($_.Size / 1TB, 1))TB" } else { "$(GB $_.Size)GB" }
  "$kind $(Clean $_.FriendlyName) $size"
}
if (-not $disks) { $disks = Get-CimInstance Win32_DiskDrive | ForEach-Object { "$(Clean $_.Model) $(GB $_.Size)GB" } }

# ---------------- sistema ----------------
$os = Get-CimInstance Win32_OperatingSystem
$ver = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion').DisplayVersion
$osName = (($os.Caption -replace 'Microsoft ', '') + $(if ($ver) { " $ver" })).Trim()

# ---------------- monitor ----------------
$mon = Get-CimInstance -Namespace root\wmi -ClassName WmiMonitorID | Select-Object -First 1
$monName = if ($mon.UserFriendlyName) { ([string]::new([char[]]($mon.UserFriendlyName | Where-Object { $_ -ne 0 }))).Trim() }
$g = $gpus | Where-Object { $_.CurrentRefreshRate } | Select-Object -First 1
$monStr = (@($monName, $(if ($g) { "$($g.CurrentHorizontalResolution)×$($g.CurrentVerticalResolution) · $($g.CurrentRefreshRate)Hz" })) | Where-Object { $_ }) -join ' · '

# ---------------- áudio (headset USB costuma aparecer aqui) ----------------
$audio = Get-CimInstance Win32_SoundDevice |
  Where-Object { $_.Name -notmatch 'High Definition Audio|NVIDIA|AMD|Realtek|Intel|Virtual|Steam|Oculus|Voicemeeter|VB-Audio' } |
  Select-Object -ExpandProperty Name -Unique | Select-Object -First 2

# ---------------- CS2 (configs na pasta da Steam) ----------------
$cs2 = @()
$cs2Video = @()
$steamPath = (Get-ItemProperty 'HKCU:\Software\Valve\Steam').SteamPath
if ($steamPath) {
  $cfgDir = Join-Path $steamPath "userdata\$STEAM_ACCOUNT_ID\730\local\cfg"
  function ReadKV($file) {
    $h = @{}
    if (Test-Path $file) {
      Get-Content $file | ForEach-Object { if ($_ -match '^\s*"([^"]+)"\s+"([^"]*)"') { $h[$matches[1]] = $matches[2] } }
    }
    $h
  }
  $cv = ReadKV (Join-Path $cfgDir 'cs2_user_convars_0_slot0.vcfg')
  $kb = ReadKV (Join-Path $cfgDir 'cs2_user_keys_0_slot0.vcfg')
  $vd = ReadKV (Join-Path $cfgDir 'cs2_video.txt')
  $all = $cv + @{}; foreach ($k in $kb.Keys) { if (-not $all.ContainsKey($k)) { $all[$k] = $kb[$k] } }

  $cs2 += Item 'Sensitivity' $all['sensitivity']
  $cs2 += Item 'Zoom Sensitivity' $all['zoom_sensitivity_ratio']
  $cs2 += Item 'm_yaw' $all['m_yaw']
  $cs2 += Item 'fps_max' $all['fps_max']
  $cs2 += Item 'Viewmodel FOV' $all['viewmodel_fov']
  if ($all['viewmodel_offset_x']) { $cs2 += Item 'Viewmodel Offset' "X $($all['viewmodel_offset_x']) · Y $($all['viewmodel_offset_y']) · Z $($all['viewmodel_offset_z'])" }

  if ($vd['setting.defaultres']) {
    $cs2Video += Item 'Resolution' "$($vd['setting.defaultres'])×$($vd['setting.defaultresheight'])"
    $cs2Video += Item 'Aspect Ratio' $(switch ($vd['setting.aspectratiomode']) { '0' { '4:3' } '1' { '16:9' } '2' { '16:10' } })
    if ($vd['setting.refreshrate_numerator'] -and $vd['setting.refreshrate_denominator'] -ne '0') {
      $cs2Video += Item 'Refresh Rate' "$([math]::Round([double]$vd['setting.refreshrate_numerator'] / [double]$vd['setting.refreshrate_denominator']))Hz"
    }
    $cs2Video += Item 'Display Mode' $(if ($vd['setting.fullscreen'] -eq '1') { if ($vd['setting.nowindowborder'] -eq '1') { 'Fullscreen Windowed' } else { 'Fullscreen' } } elseif ($vd['setting.fullscreen'] -eq '0') { 'Windowed' })
    $cs2Video += Item 'MSAA' $(if ($vd['setting.msaa_samples'] -in '0', '1') { 'None' } elseif ($vd['setting.msaa_samples']) { "$($vd['setting.msaa_samples'])x MSAA" })
    $cs2Video += Item 'V-Sync' $(switch ($vd['setting.mat_vsync']) { '0' { 'Disabled' } '1' { 'Enabled' } })
    $cs2Video += Item 'NVIDIA Reflex' $(switch ($vd['setting.r_low_latency']) { '0' { 'Disabled' } '1' { 'Enabled' } '2' { 'Enabled + Boost' } })
  }
}

# ---------------- monta o JSON no formato do site ----------------
$hw = @()
$hw += Item 'CPU' $cpuName
$first = $true
foreach ($gp in $gpuList) { $hw += Item $(if ($first) { 'GPU' } else { '' }) $gp; $first = $false }
$hw += Item 'Motherboard' $mbName
$hw += Item 'RAM' $ram
$first = $true
foreach ($d in $disks) { $hw += Item $(if ($first) { 'Storage' } else { '' }) $d; $first = $false }
$hw += Item 'OS' $osName

$per = @()
$per += Item 'Monitor' $monStr
$per += [ordered]@{ k = 'Keyboard'; v = '—' }
$per += [ordered]@{ k = 'Mouse'; v = 'Corsair Katar Pro · 2800 DPI' }
$per += Item 'Headset' $(if ($audio) { $audio -join ' · ' } else { '—' })

$sections = @(
  [ordered]@{ title = 'HARDWARE'; tag = '.sys'; meta = "$cores · $ramTotal GB"; wide = $true; items = @($hw | Where-Object { $_ }) },
  [ordered]@{ title = 'PERIPHERALS'; tag = '.cfg'; meta = 'I/O'; wide = $false; items = @($per | Where-Object { $_ }) }
)
if ($cs2) { $sections += [ordered]@{ title = 'CS2'; tag = '/input'; meta = 'convars'; wide = $false; items = @($cs2 | Where-Object { $_ }) } }
if ($cs2Video) { $sections += [ordered]@{ title = 'CS2'; tag = '/video.txt'; meta = ($cs2Video | Where-Object { $_.k -eq 'Resolution' }).v; wide = $true; items = @($cs2Video | Where-Object { $_ }) } }

# ---------------- horas jogadas na Steam (arquivo local da Steam) ----------------
# localconfig.vdf guarda o "Playtime" (minutos) de cada jogo da conta.
function ParseVdf([string]$text) {
  $tokens = [regex]::Matches($text, '"((?:[^"\\]|\\.)*)"|\{|\}')
  $i = 0
  function Block {
    $h = @{}
    while ($script:i -lt $tokens.Count) {
      $t = $tokens[$script:i]; $script:i++
      if ($t.Value -eq '}') { return $h }
      $key = $t.Groups[1].Value
      $n = $tokens[$script:i]; $script:i++
      if ($n.Value -eq '{') { $h[$key] = Block } else { $h[$key] = $n.Groups[1].Value }
    }
    return $h
  }
  $script:i = 0
  Block
}
$hours = $null
if ($steamPath) {
  $lc = Join-Path $steamPath "userdata\$STEAM_ACCOUNT_ID\config\localconfig.vdf"
  if (Test-Path $lc) {
    $vdf = ParseVdf (Get-Content $lc -Raw -Encoding UTF8)
    $apps = $vdf.UserLocalConfigStore.Software.Valve.Steam.apps
    if ($apps) {
      $mins = 0; $games = 0
      foreach ($k in $apps.Keys) {
        $pt = $apps[$k].Playtime
        if ($pt -and [int]$pt -gt 0) { $mins += [int]$pt; $games++ }
      }
      $hours = [ordered]@{ totalHours = [math]::Round($mins / 60, 1); games = $games; updated = (Get-Date).ToString('s') }
    }
  }
}

# ---------------- grava os arquivos ----------------
$dataDir = Join-Path (Split-Path $PSScriptRoot -Parent) 'data'
$utf8 = New-Object Text.UTF8Encoding($false)
function Save($name, $obj) {
  $j = $obj | ConvertTo-Json -Depth 8
  [IO.File]::WriteAllText((Join-Path $dataDir $name), $j, $utf8)
}
$specs = [ordered]@{ sections = $sections }
Save 'specs.json' $specs
if ($hours) { Save 'steam-hours.json' $hours }

# tudo junto na área de transferência, para colar no chat se precisar
$all = [ordered]@{ specs = $specs; steamHours = $hours } | ConvertTo-Json -Depth 8 -Compress
try { Set-Clipboard -Value $all } catch {}

Write-Host ''
Write-Host '  ==== SPECS DO REKI! ====' -ForegroundColor Yellow
foreach ($s in $sections) {
  Write-Host ''
  Write-Host "  [$($s.title)$($s.tag)]" -ForegroundColor Cyan
  foreach ($i in $s.items) { Write-Host ("  {0,-18} {1}" -f $i.k, $i.v) }
}
Write-Host ''
if ($hours) { Write-Host "  [STEAM] $($hours.totalHours) h em $($hours.games) jogos" -ForegroundColor Cyan }
else { Write-Host '  [STEAM] não achei o localconfig.vdf da sua conta (a Steam está instalada neste PC?)' -ForegroundColor DarkYellow }
Write-Host ''
Write-Host "  Arquivos salvos em: $dataDir" -ForegroundColor Green
Write-Host '  Tudo foi copiado para a área de transferência: é só colar (Ctrl+V) no chat.'
Write-Host '  Teclado e mouse o Windows não sabe o modelo: edite data\specs.json e troque o "—".'
