# Helper lokal untuk menjalankan MongoDB Single-Node Replica Set (rs0) di port 27018
# Dibutuhkan untuk menguji fitur Multi-Document ACID Transaction tanpa mengubah service MongoDB 27017.

$ErrorActionPreference = "Stop"

$Port = 27018
$ReplSetName = "rs0"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$DataPath = Join-Path $ProjectRoot ".data\mongo-rs"
$LogPath = Join-Path $ProjectRoot ".data\mongod-rs.log"

$MongodPath = "C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe"
if (-not (Test-Path $MongodPath)) {
  $Cmd = Get-Command mongod -ErrorAction SilentlyContinue
  if ($Cmd) {
    $MongodPath = $Cmd.Source
  } else {
    Write-Error "mongod.exe tidak ditemukan. Pastikan MongoDB Server terpasang atau gunakan 'docker compose up -d'."
    exit 1
  }
}

$MongoshCmd = Get-Command mongosh -ErrorAction SilentlyContinue
if (-not $MongoshCmd) {
  Write-Error "mongosh.exe tidak ditemukan di PATH."
  exit 1
}

if (-not (Test-Path $DataPath)) {
  New-Item -ItemType Directory -Path $DataPath -Force | Out-Null
}

$AlreadyListening = Test-NetConnection -ComputerName 127.0.0.1 -Port $Port -InformationLevel Quiet -WarningAction SilentlyContinue
if (-not $AlreadyListening) {
  Write-Host "Menjalankan mongod Replica Set '$ReplSetName' pada 127.0.0.1:$Port ..."
  $ArgsList = @(
    "--replSet", $ReplSetName,
    "--port", "$Port",
    "--bind_ip", "127.0.0.1",
    "--dbpath", "`"$DataPath`"",
    "--logpath", "`"$LogPath`"",
    "--logappend"
  )
  Start-Process -FilePath $MongodPath -ArgumentList $ArgsList -WindowStyle Hidden

  $MaxAttempts = 20
  $Ready = $false
  for ($i = 1; $i -le $MaxAttempts; $i++) {
    Start-Sleep -Seconds 1
    if (Test-NetConnection -ComputerName 127.0.0.1 -Port $Port -InformationLevel Quiet -WarningAction SilentlyContinue) {
      $Ready = $true
      break
    }
  }

  if (-not $Ready) {
    Write-Error "mongod gagal menyala pada port $Port. Periksa log di $LogPath"
    exit 1
  }
} else {
  Write-Host "MongoDB sudah aktif pada port $Port."
}

$InitScript = "try { const s = rs.status(); print('Replica set aktif: ' + s.set); } catch (e) { rs.initiate({ _id: '$ReplSetName', members: [{ _id: 0, host: '127.0.0.1:$Port' }] }); print('Replica set diinisialisasi: $ReplSetName'); }"
& $MongoshCmd.Source --port $Port --quiet --eval $InitScript

Write-Host ""
Write-Host "Siap untuk ACID Transaction!"
Write-Host "Perbarui .env.local Anda dengan:"
Write-Host "MONGODB_URI=mongodb://127.0.0.1:$Port/unjanigram?replicaSet=$ReplSetName&directConnection=true"
