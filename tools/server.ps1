# server.ps1 — servidor local mínimo para abrir o site no navegador (sem instalar nada).
# Uso: dê dois cliques em abrir-site.bat, na pasta do projeto. Para parar, feche a janela.
# Só atende este computador (localhost) e só entrega arquivos de dentro da pasta do projeto.
param([int]$Port = 8080)

$root = [IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
if (-not $root.EndsWith('\')) { $root += '\' }

$mime = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'; '.md' = 'text/plain; charset=utf-8'; '.txt' = 'text/plain; charset=utf-8'
  '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'
  '.gif' = 'image/gif'; '.webp' = 'image/webp'; '.ico' = 'image/x-icon'
  '.webm' = 'video/webm'; '.mp4' = 'video/mp4'; '.mp3' = 'audio/mpeg'; '.opus' = 'audio/ogg'
}

# acha uma porta livre a partir da 8080
$listener = $null
for ($p = $Port; $p -lt $Port + 20; $p++) {
  try {
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add("http://localhost:$p/")
    $l.Start()
    $listener = $l; $Port = $p; break
  } catch { }
}
if (-not $listener) { Write-Host '  Não consegui abrir nenhuma porta entre 8080 e 8099.' -ForegroundColor Red; exit 1 }

$url = "http://localhost:$Port/"
Write-Host ''
Write-Host '  ==== SITE DO REKI! ====' -ForegroundColor Yellow
Write-Host "  Abrindo $url no navegador..." -ForegroundColor Green
Write-Host '  Deixe esta janela aberta enquanto usa o site. Para parar, feche a janela.'
Start-Process $url

function Send-Text($res, [int]$code, [string]$text) {
  $res.StatusCode = $code
  $b = [Text.Encoding]::UTF8.GetBytes($text)
  $res.ContentType = 'text/plain; charset=utf-8'
  $res.ContentLength64 = $b.Length
  $res.OutputStream.Write($b, 0, $b.Length)
}

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $req = $ctx.Request
  $res = $ctx.Response
  try {
    $rel = [Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart('/').Replace('/', '\')
    if ($rel -eq '' -or $rel.EndsWith('\')) { $rel += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $rel))

    if (-not $file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
      Send-Text $res 404 '404 - arquivo não encontrado'
      continue
    }

    $ext = [IO.Path]::GetExtension($file).ToLower()
    $res.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
    $res.AddHeader('Cache-Control', 'no-cache')
    $res.AddHeader('Accept-Ranges', 'bytes')

    $fs = [IO.File]::Open($file, 'Open', 'Read', 'ReadWrite')
    try {
      $len = $fs.Length
      [long]$start = 0
      [long]$end = $len - 1
      # pedaços de arquivo (o navegador pede assim para o vídeo de fundo)
      $range = $req.Headers['Range']
      if ($range -and $range -match '^bytes=(\d*)-(\d*)$' -and $len -gt 0) {
        $a = $Matches[1]; $z = $Matches[2]
        if ($a -ne '') { $start = [long]$a; if ($z -ne '') { $end = [Math]::Min([long]$z, $len - 1) } }
        elseif ($z -ne '') { $start = [Math]::Max(0, $len - [long]$z) }
        if ($start -le $end) {
          $res.StatusCode = 206
          $res.AddHeader('Content-Range', "bytes $start-$end/$len")
        } else { $start = 0; $end = $len - 1 }
      }
      [long]$left = $end - $start + 1
      $res.ContentLength64 = $left
      if ($req.HttpMethod -ne 'HEAD' -and $left -gt 0) {
        $fs.Position = $start
        $buf = New-Object byte[] 65536
        while ($left -gt 0) {
          [int]$want = [Math]::Min([long]$buf.Length, $left)
          $n = $fs.Read($buf, 0, $want)
          if ($n -le 0) { break }
          $res.OutputStream.Write($buf, 0, $n)
          $left -= $n
        }
      }
    } finally { $fs.Close() }
  } catch {
    # o navegador cancelou o download (normal com vídeo): ignora
  } finally {
    try { $res.OutputStream.Close() } catch { }
  }
}
