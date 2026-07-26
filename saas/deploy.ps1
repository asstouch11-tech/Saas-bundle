# 6 SaaS Products - Deploy Script
# Pick your hosting: Render, Railway, Fly.io, or any Node.js host

param(
  [string]$target = "local",
  [string]$port = "3000"
)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

function Deploy-Local {
  Write-Host "Starting locally on port $port..." -ForegroundColor Green
  $env:PORT = $port
  node "$root\app.js"
}

function Deploy-Render {
  Write-Host "Deploying to Render..." -ForegroundColor Green
  Write-Host "1. Push to GitHub"
  Write-Host "2. Go to https://dashboard.render.com"
  Write-Host "3. Create new Web Service, connect repo"
  Write-Host "4. Set Build Command: npm install"
  Write-Host "5. Set Start Command: node app.js"
  Write-Host "6. Add env var: NODE_VERSION=18"
  Write-Host "Done!" -ForegroundColor Yellow
}

function Deploy-Railway {
  Write-Host "Deploying to Railway..." -ForegroundColor Green
  Write-Host "1. Install Railway CLI: npm i -g @railway/cli"
  Write-Host "2. Run: railway login"
  Write-Host "3. Run: railway init"
  Write-Host "4. Run: railway up"
  Write-Host "Done!" -ForegroundColor Yellow
}

switch ($target) {
  "local" { Deploy-Local }
  "render" { Deploy-Render }
  "railway" { Deploy-Railway }
  default { Write-Host "Usage: .\deploy.ps1 -target [local|render|railway]" }
}
