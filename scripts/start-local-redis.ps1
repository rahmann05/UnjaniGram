# Helper lokal untuk menjalankan Redis server portabel di 127.0.0.1:6379
# Berguna di Windows tanpa Docker Desktop / layanan Memurai.

$ErrorActionPreference = "Stop"

$Port = 6379
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BinDir = Join-Path $ProjectRoot ".data\redis-bin"
$DataDir = Join-Path $ProjectRoot ".data\redis-data"
$DownloadUrl = "https://github.com/redis-windows/redis-windows/releases/download/8.12.2/Redis-8.12.2-Windows-x64-msys2.zip"

$AlreadyListening = Test-NetConnection -ComputerName 127.0.0.1 -Port $Port -InformationLevel Quiet -WarningAction SilentlyContinue
if ($AlreadyListening) {
  Write-Host "Redis sudah aktif pada 127.0.0.1:$Port."
  exit 0
}

$RedisExe = Get-Command redis-server.exe -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
if (-not $RedisExe -and (Test-Path $BinDir)) {
  $RedisExe = Get-ChildItem -Recurse -Filter "redis-server.exe" $BinDir -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName -First 1
}

if (-not $RedisExe) {
  Write-Host "Mengunduh Redis portabel Windows ke $BinDir ..."
  New-Item -ItemType Directory -Path $BinDir -Force | Out-Null
  $ZipPath = Join-Path $env:TEMP "redis-win.zip"
  Invoke-WebRequest -Uri $DownloadUrl -OutFile $ZipPath -UseBasicParsing
  Expand-Archive -Path $ZipPath -DestinationPath $BinDir -Force
  Remove-Item -Path $ZipPath -Force
  $RedisExe = Get-ChildItem -Recurse -Filter "redis-server.exe" $BinDir | Select-Object -ExpandProperty FullName -First 1
}

if (-not $RedisExe) {
  Write-Error "redis-server.exe tidak ditemukan setelah ekstraksi."
  exit 1
}

New-Item -ItemType Directory -Path $DataDir -Force | Out-Null

Write-Host "Menjalankan Redis pada 127.0.0.1:$Port ..."
Start-Process -FilePath $RedisExe -ArgumentList @("--bind", "127.0.0.1", "--port", "$Port", "--dir", "`"$DataDir`"", "--save", '""', "--appendonly", "no") -WindowStyle Hidden

$Ready = $false
for ($i = 1; $i -le 15; $i++) {
  Start-Sleep -Seconds 1
  if (Test-NetConnection -ComputerName 127.0.0.1 -Port $Port -InformationLevel Quiet -WarningAction SilentlyContinue) {
    $Ready = $true
    break
  }
}

if (-not $Ready) {
  Write-Error "redis-server.exe gagal menyala pada port $Port."
  exit 1
}

Write-Host "Siap! Pastikan .env.local Anda memuat:"
Write-Host "REDIS_ENABLED=true"
Write-Host "REDIS_HOST=127.0.0.1"
Write-Host "REDIS_PORT=$Port"
