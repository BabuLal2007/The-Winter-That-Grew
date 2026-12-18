$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$sep = [System.IO.Path]::DirectorySeparatorChar

Write-Output "=== TEST 1: Original images/ Preservation Check ==="
$imagesDir = Join-Path $root "images"
if (Test-Path -LiteralPath $imagesDir) {
    $origFiles = Get-ChildItem -LiteralPath $imagesDir -File
    if ($origFiles.Count -ne 194) { throw "Expected 194 original images, found $($origFiles.Count)" }
    Write-Output "PASS: All 194 original images preserved."
} else {
    Write-Output "SKIP: Raw images/ archive not present in CI checkout."
}

Write-Output "=== TEST 2: Runtime Asset Manifest Path & Integrity Verification ==="
$manifest = Get-Content (Join-Path (Join-Path (Join-Path $root "assets") "manifests") "runtime_asset_manifest.json") -Raw | ConvertFrom-Json

function Verify-Path($rel) {
    $full = Join-Path $root ($rel -replace '/', $sep)
    if (-not (Test-Path -LiteralPath $full)) { throw "Broken asset path: $rel" }
    return 1
}

$checked = 0
$animNames = $manifest.animations.PSObject.Properties.Name
if ($animNames.Count -lt 50) { throw "Too few animations in manifest: $($animNames.Count)" }
foreach ($name in $animNames) {
    $anim = $manifest.animations.$name
    if ($anim.frames -is [string]) { throw "Animation $name frames serialized as string instead of array" }
    if ($anim.frames.Count -eq 0) { throw "Animation $name has 0 frames" }
    foreach ($fr in $anim.frames) { $checked += Verify-Path $fr }
}

function Collect-NodePaths($node, [System.Collections.Generic.List[string]]$list) {
    if ($null -eq $node) { return }
    if ($node -is [string]) { $list.Add($node); return }
    if ($node -is [System.Array]) { foreach ($item in $node) { Collect-NodePaths $item $list }; return }
    foreach ($p in $node.PSObject.Properties) { Collect-NodePaths $p.Value $list }
}

foreach ($cat in @("portraits", "backgrounds", "cinematics", "chapter_cards", "seeds", "props", "nature", "vfx", "ui", "tiles", "audio")) {
    $allCat = New-Object System.Collections.Generic.List[string]
    Collect-NodePaths $manifest.$cat $allCat
    foreach ($p in $allCat) { $checked += Verify-Path $p }
}
Write-Output "PASS: Verified $checked asset file references and $($animNames.Count) animations with zero broken paths."

Write-Output "=== TEST 3: Source File Presence, Relative Paths & Script Tag Check ==="
$html = Get-Content (Join-Path $root "index.html") -Raw
$matches = [regex]::Matches($html, '<script\s+src="([^"]+)"')
if ($matches.Count -lt 10) { throw "Expected >= 10 script tags in index.html, got $($matches.Count)" }
foreach ($m in $matches) {
    $srcRel = $m.Groups[1].Value
    if ($srcRel.StartsWith("/")) { throw "Absolute root path breaks GitHub Pages subpath: $srcRel" }
    $null = Verify-Path $srcRel
}
$iconMatch = [regex]::Match($html, '<link[^>]+rel="icon"[^>]+href="([^"]+)"')
if ($iconMatch.Success) { $null = Verify-Path $iconMatch.Groups[1].Value }
$null = Verify-Path "styles/game.css"
Write-Output "PASS: All $($matches.Count) script tags, favicon, and stylesheet exist on disk with relative paths."
