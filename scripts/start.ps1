$ErrorActionPreference = "Stop"

Set-Location (Split-Path $PSScriptRoot -Parent)

Write-Host "Starting FlagShield infrastructure..." `
  -ForegroundColor Cyan

docker compose `
  -f infrastructure/flagsmith/docker-compose.yml `
  up -d

if ($LASTEXITCODE -ne 0) {
    throw "Flagsmith startup failed"
}

docker compose `
  -f infrastructure/prometheus/docker-compose.yml `
  up -d

if ($LASTEXITCODE -ne 0) {
    throw "Prometheus startup failed"
}

docker compose up -d --build

if ($LASTEXITCODE -ne 0) {
    throw "FlagShield startup failed"
}

Write-Host ""
Write-Host "Containers started. Verify readiness before use." `
  -ForegroundColor Green

Write-Host "Dashboard:  http://localhost:3000"
Write-Host "Backend:    http://localhost:8001/docs"
Write-Host "Flagsmith:  http://localhost:8010"
Write-Host "Prometheus: http://localhost:9090"