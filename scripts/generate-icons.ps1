Add-Type -AssemblyName System.Drawing

function New-Icon {
    param(
        [int]$Size,
        [string]$Path,
        [bool]$Maskable = $false
    )

    $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    # Background
    if ($Maskable) {
        # Maskable: full indigo bleed so safe-zone cropping looks good
        $bg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 79, 70, 229))
        $g.FillRectangle($bg, 0, 0, $Size, $Size)
    } else {
        # Rounded dark slate background with indigo border feel
        $bgColor = [System.Drawing.Color]::FromArgb(255, 15, 23, 42)   # slate-900/950
        $bg = New-Object System.Drawing.SolidBrush $bgColor
        $radius = [int]($Size * 0.22)
        $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
        $d = $radius * 2
        $gp.AddArc(0, 0, $d, $d, 180, 90)
        $gp.AddArc($Size - $d, 0, $d, $d, 270, 90)
        $gp.AddArc($Size - $d, $Size - $d, $d, $d, 0, 90)
        $gp.AddArc(0, $Size - $d, $d, $d, 90, 90)
        $gp.CloseFigure()
        $g.FillPath($bg, $gp)
    }

    # "HSB" text in indigo (or white on maskable)
    $fontSize = [int]($Size * 0.34)
    $font = New-Object System.Drawing.Font("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    if ($Maskable) {
        $textBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
    } else {
        $textBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 129, 140, 248)) # indigo-400
    }
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $rect = New-Object System.Drawing.RectangleF(0, 0, $Size, $Size)
    $g.DrawString("HSB", $font, $textBrush, $rect, $sf)

    $g.Dispose()
    $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Created $Path"
}

$pub = Join-Path $PSScriptRoot "..\public"
New-Icon -Size 192 -Path (Join-Path $pub "icon-192.png")
New-Icon -Size 512 -Path (Join-Path $pub "icon-512.png")
New-Icon -Size 512 -Path (Join-Path $pub "icon-maskable-512.png") -Maskable $true
New-Icon -Size 180 -Path (Join-Path $pub "apple-icon.png")
