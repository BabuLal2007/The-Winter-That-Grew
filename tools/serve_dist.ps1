param(
    [int]$Port = 4173,
    [string]$Root = "d:\The winter that grew\dist",
    [string]$BasePath = ""
)

$normalizedBase = $BasePath.Trim('/')
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$listener.Start()
$displayUrl = if ($normalizedBase) { "http://127.0.0.1:$Port/$normalizedBase/" } else { "http://127.0.0.1:$Port/" }
Write-Output "Serving '$Root' at $displayUrl"

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".svg"  = "image/svg+xml"
    ".wav"  = "audio/wav"
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        try {
            $rawPath = $ctx.Request.Url.AbsolutePath.TrimStart('/')

            if ($normalizedBase) {
                if ($rawPath -eq $normalizedBase) {
                    $ctx.Response.StatusCode = 301
                    $ctx.Response.RedirectLocation = "/$normalizedBase/"
                    $ctx.Response.Close()
                    continue
                }
                if ($rawPath.StartsWith("$normalizedBase/", [System.StringComparison]::OrdinalIgnoreCase)) {
                    $reqPath = $rawPath.Substring($normalizedBase.Length + 1)
                } else {
                    $ctx.Response.StatusCode = 404
                    $ctx.Response.Close()
                    continue
                }
            } else {
                $reqPath = $rawPath
            }

            if ([string]::IsNullOrEmpty($reqPath)) { $reqPath = "index.html" }
            $reqPath = [Uri]::UnescapeDataString($reqPath) -replace '/', [System.IO.Path]::DirectorySeparatorChar
            $fullPath = [System.IO.Path]::GetFullPath((Join-Path $Root $reqPath))
            $rootFull = [System.IO.Path]::GetFullPath($Root)

            if (-not $fullPath.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }

            $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $ctx.Response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
            $bytes = [System.IO.File]::ReadAllBytes($fullPath)
            $ctx.Response.ContentLength64 = $bytes.Length
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            $ctx.Response.Close()
        } catch {
            try { $ctx.Response.Abort() } catch {}
        }
    }
} finally {
    $listener.Stop()
}
