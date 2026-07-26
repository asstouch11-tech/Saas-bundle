# Standalone Product Packager
# Extracts each product into its own deployable folder

$products = @{
  "sponsor-tracker" = @{name="Sponsor Tracker"; port=3001}
  "roommate-split" = @{name="Roommate Split"; port=3002}
  "allergy-list" = @{name="Allergy Alert"; port=3003}
  "photo-gallery" = @{name="Gallery Drop"; port=3004}
  "pet-sitter" = @{name="Pet Sitter Pro"; port=3005}
  "menu-sync" = @{name="Menu Sync"; port=3006}
}

foreach ($slug in $products.Keys) {
  $prod = $products[$slug]
  $outDir = Join-Path $PSScriptRoot "standalone\$slug"
  $null = New-Item -ItemType Directory -Path "$outDir\routes" -Force
  $null = New-Item -ItemType Directory -Path "$outDir\db" -Force
  $null = New-Item -ItemType Directory -Path "$outDir\views\partials" -Force
  
  # Copy shared files
  Copy-Item "$PSScriptRoot\package.json" "$outDir\"
  Copy-Item "$PSScriptRoot\db\setup.js" "$outDir\db\"
  Copy-Item "$PSScriptRoot\views\partials\header.ejs" "$outDir\views\partials\"
  Copy-Item "$PSScriptRoot\views\partials\footer.ejs" "$outDir\views\partials\"
  Copy-Item "$PSScriptRoot\public\css\style.css" "$outDir\public\css\" -Force
  
  # Copy product files
  Copy-Item "$PSScriptRoot\products\$slug\router.js" "$outDir\routes\"
  Copy-Item "$PSScriptRoot\products\$slug\views\*" "$outDir\views\" -Force
  
  # Generate standalone app.js
  $appJs = @"
const express = require('express');
const path = require('path');
const { initDb } = require('./db/setup');
const router = require('./routes/router');
const app = express();
const PORT = process.env.PORT || $($prod.port);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', [path.join(__dirname, 'views'), path.join(__dirname, '..', 'views')]);
initDb();

app.get('/', (req, res) => res.redirect('/$slug'));
app.use('/', router);

app.listen(PORT, () => console.log('$($prod.name) running on port ' + PORT));
"@
  Set-Content "$outDir\app.js" $appJs -Force
  
  Write-Host "Packaged $($prod.name) -> $outDir" -ForegroundColor Green
}
Write-Host "`nAll 6 products packaged! Run each with: cd standalone\<slug> && npm install && node app.js" -ForegroundColor Yellow
