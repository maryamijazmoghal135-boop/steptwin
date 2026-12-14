# Draws the StepTwin app icon (mint→cyan gradient with the Ionicons "footsteps"
# glyph, matching the logo on the welcome screen) at the sizes the web app and
# home screens need. Re-run after changing the design:
#   powershell -ExecutionPolicy Bypass -File scripts/make-icons.ps1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path $PSScriptRoot -Parent
$vendor = Join-Path $root 'node_modules\@expo\vector-icons\build\vendor\react-native-vector-icons'
$ttf = Join-Path $vendor 'Fonts\Ionicons.ttf'
$map = Get-Content (Join-Path $vendor 'glyphmaps\Ionicons.json') -Raw | ConvertFrom-Json
$glyph = [char]::ConvertFromUtf32([int]$map.footsteps)

$fonts = New-Object System.Drawing.Text.PrivateFontCollection
$fonts.AddFontFile($ttf)
$family = $fonts.Families[0]

$out = Join-Path $root 'assets\pwa'
New-Item -ItemType Directory -Force $out | Out-Null

function New-Icon([int]$size, [string]$file, [double]$glyphScale, [bool]$rounded) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.TextRenderingHint = 'AntiAliasGridFit'
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.Clear([System.Drawing.Color]::Transparent)

  $rect = New-Object System.Drawing.RectangleF 0, 0, $size, $size
  $mint = [System.Drawing.ColorTranslator]::FromHtml('#3DF5A7')
  $cyan = [System.Drawing.ColorTranslator]::FromHtml('#3DB8F5')
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, $mint, $cyan, 45.0
  if ($rounded) {
    $r = $size * 0.22
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc(0, 0, 2 * $r, 2 * $r, 180, 90)
    $path.AddArc($size - 2 * $r, 0, 2 * $r, 2 * $r, 270, 90)
    $path.AddArc($size - 2 * $r, $size - 2 * $r, 2 * $r, 2 * $r, 0, 90)
    $path.AddArc(0, $size - 2 * $r, 2 * $r, 2 * $r, 90, 90)
    $path.CloseFigure()
    $g.FillPath($brush, $path)
  } else {
    $g.FillRectangle($brush, $rect)
  }

  $font = New-Object System.Drawing.Font $family, ([float]($size * $glyphScale)), ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = 'Center'
  $fmt.LineAlignment = 'Center'
  $ink = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#06201A'))
  $g.DrawString($glyph, $font, $ink, $rect, $fmt)

  $bmp.Save((Join-Path $out $file), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

# "any" icons: rounded tile, as on the welcome screen.
New-Icon 192 'icon-192.png' 0.5 $true
New-Icon 512 'icon-512.png' 0.5 $true
# Maskable: full-bleed, glyph inside the central safe zone (Android crops it).
New-Icon 512 'icon-maskable-512.png' 0.4 $false
# iOS adds its own rounded corners, so full-bleed here too.
New-Icon 180 'apple-touch-icon.png' 0.5 $false
New-Icon 48 'favicon-48.png' 0.55 $true
"Icons written to $out"
