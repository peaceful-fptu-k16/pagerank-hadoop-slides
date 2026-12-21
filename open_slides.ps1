<#
.SYNOPSIS
    Mở bộ slide Reveal.js offline qua HTTP cục bộ để dùng trọn vẹn Speaker View (phím S).
.EXAMPLE
    .\slides\open_slides.ps1
#>
param(
    [int]$Port = 8765
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$url = "http://127.0.0.1:$Port/"

Write-Host "Đang khởi chạy máy chủ slide cục bộ tại $url" -ForegroundColor Cyan
Write-Host "Phím tắt: [->] / [Space] chuyển bước | [S] Speaker View | [N] Lời thoại tại chỗ | [F] Toàn màn hình" -ForegroundColor Gray
Write-Host "Nhấn Ctrl+C trong cửa sổ này để dừng máy chủ sau khi thuyết trình xong." -ForegroundColor Yellow

$py = Get-Command python -ErrorAction SilentlyContinue
if (-not $py) { $py = Get-Command py -ErrorAction SilentlyContinue }

Start-Process $url

if ($py) {
    Push-Location $root
    try {
        & $py.Source -m http.server $Port --bind 127.0.0.1
    } finally {
        Pop-Location
    }
    exit 0
}

# Fallback thuần PowerShell (.NET HttpListener) nếu máy không cài Python
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add($url)
$listener.Start()

$mime = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.woff2'= 'font/woff2'
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $rel = $ctx.Request.Url.AbsolutePath.TrimStart('/')
        if ([string]::IsNullOrWhiteSpace($rel)) { $rel = 'index.html' }
        $filePath = Join-Path $root ($rel -replace '/', '\')
        if (Test-Path -LiteralPath $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
            $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $ctx.Response.ContentLength64 = $bytes.Length
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $ctx.Response.StatusCode = 404
        }
        $ctx.Response.OutputStream.Close()
    }
} finally {
    $listener.Stop()
}
