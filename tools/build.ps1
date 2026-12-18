$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root "dist"
$sep = [System.IO.Path]::DirectorySeparatorChar

Write-Output "Building production bundle at $dist ..."
if (Test-Path -LiteralPath $dist) { Remove-Item -Recurse -Force $dist }
New-Item -ItemType Directory -Force -Path $dist | Out-Null

# Copy HTML, CSS, JS source files, and GitHub Pages .nojekyll marker
Copy-Item -LiteralPath (Join-Path $root "index.html") -Destination (Join-Path $dist "index.html")
Copy-Item -LiteralPath (Join-Path $root "styles") -Destination (Join-Path $dist "styles") -Recurse
Copy-Item -LiteralPath (Join-Path $root "src") -Destination (Join-Path $dist "src") -Recurse
New-Item -ItemType File -Force -Path (Join-Path $dist ".nojekyll") | Out-Null

# Copy only runtime-referenced assets from runtime_asset_manifest.json for a clean production bundle
$manifest = Get-Content (Join-Path (Join-Path (Join-Path $root "assets") "manifests") "runtime_asset_manifest.json") -Raw | ConvertFrom-Json
$paths = New-Object System.Collections.Generic.HashSet[string]

foreach ($name in $manifest.animations.PSObject.Properties.Name) {
    foreach ($fr in $manifest.animations.$name.frames) { [void]$paths.Add($fr) }
}
function Add-NodePaths($node, [System.Collections.Generic.HashSet[string]]$set) {
    if ($null -eq $node) { return }
    if ($node -is [string]) { [void]$set.Add($node); return }
    if ($node -is [System.Array]) { foreach ($item in $node) { Add-NodePaths $item $set }; return }
    foreach ($p in $node.PSObject.Properties) { Add-NodePaths $p.Value $set }
}

foreach ($cat in @("portraits", "backgrounds", "cinematics", "chapter_cards", "seeds", "props", "nature", "vfx", "ui", "tiles", "audio")) {
    Add-NodePaths $manifest.$cat $paths
}

$copied = 0
foreach ($rel in $paths) {
    $relOs = $rel -replace '/', $sep
    $src = Join-Path $root $relOs
    $dst = Join-Path $dist $relOs
    $parent = Split-Path -Parent $dst
    if (-not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
    Copy-Item -LiteralPath $src -Destination $dst
    $copied++
}

# Verify dist integrity
foreach ($rel in $paths) {
    $dst = Join-Path $dist ($rel -replace '/', $sep)
    if (-not (Test-Path -LiteralPath $dst)) { throw "Missing file in dist: $rel" }
}
$distSizeMB = [Math]::Round(((Get-ChildItem -LiteralPath $dist -Recurse -File | Measure-Object -Property Length -Sum).Sum) / 1MB, 2)
Write-Output "Production build SUCCEEDED: $copied runtime assets bundled into dist/ ($distSizeMB MB total)."
