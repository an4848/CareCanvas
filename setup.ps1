$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
npm.cmd run setup:python
if ($LASTEXITCODE -ne 0) { throw 'Python setup failed.' }
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
Write-Host 'Setup complete. Fill in .env, then run npm run dev:all.'
