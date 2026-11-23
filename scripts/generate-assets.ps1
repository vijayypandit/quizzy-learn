Add-Type -AssemblyName System.Drawing

$src = "C:/Users/vvija/.gemini/antigravity/brain/75183faa-8603-4eeb-9b2c-c03304c9223e/.user_uploaded/media_1795425440349_6e684cd5.png"
$badgeSrc = "C:/Users/vvija/.gemini/antigravity/brain/75183faa-8603-4eeb-9b2c-c03304c9223e/.user_uploaded/media_1795339488967_7be5b20a.jpg"

$bmp = New-Object System.Drawing.Bitmap($src)

# 1. Full Logo: Trim transparent / clean version and save to public/logo.png and public/images/logo.png
# Original image is 1024x256, content is roughly x=[45, 975], y=[58, 205]
$logoRect = New-Object System.Drawing.Rectangle(40, 50, 940, 160)
$croppedLogo = New-Object System.Drawing.Bitmap($logoRect.Width, $logoRect.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($croppedLogo)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.DrawImage($bmp, (New-Object System.Drawing.Rectangle(0, 0, $croppedLogo.Width, $croppedLogo.Height)), $logoRect, [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose()

# Make white background transparent for seamless look in light & dark modes
for ($y = 0; $y -lt $croppedLogo.Height; $y++) {
    for ($x = 0; $x -lt $croppedLogo.Width; $x++) {
        $c = $croppedLogo.GetPixel($x, $y)
        if ($c.R -gt 240 -and $c.G -gt 240 -and $c.B -gt 240) {
            $croppedLogo.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 255, 255, 255))
        }
    }
}

$croppedLogo.Save("public/logo.png", [System.Drawing.Imaging.ImageFormat]::Png)
$croppedLogo.Save("public/images/logo.png", [System.Drawing.Imaging.ImageFormat]::Png)
$croppedLogo.Dispose()
$bmp.Dispose()
Write-Host "Created public/logo.png and public/images/logo.png"

# 2. Icon & Favicons using the blue check badge
# If badgeSrc exists, use it; otherwise crop from logo
$badgeBmp = $null
if (Test-Path $badgeSrc) {
    $badgeBmp = New-Object System.Drawing.Bitmap($badgeSrc)
} else {
    $fullBmp = New-Object System.Drawing.Bitmap($src)
    $bRect = New-Object System.Drawing.Rectangle(48, 58, 146, 146)
    $badgeBmp = New-Object System.Drawing.Bitmap(146, 146)
    $bg = [System.Drawing.Graphics]::FromImage($badgeBmp)
    $bg.DrawImage($fullBmp, 0, 0, $bRect, [System.Drawing.GraphicsUnit]::Pixel)
    $bg.Dispose()
    $fullBmp.Dispose()
}

function Save-Resized($sourceBmp, $width, $height, $outPath) {
    $dest = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($dest)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.DrawImage($sourceBmp, 0, 0, $width, $height)
    $g.Dispose()

    # If white background exists, make transparent
    for ($y = 0; $y -lt $dest.Height; $y++) {
        for ($x = 0; $x -lt $dest.Width; $x++) {
            $c = $dest.GetPixel($x, $y)
            if ($c.R -gt 245 -and $c.G -gt 245 -and $c.B -gt 245) {
                $dest.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 255, 255, 255))
            }
        }
    }

    $dest.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $dest.Dispose()
    Write-Host "Saved $outPath ($width x $height)"
}

Save-Resized $badgeBmp 192 192 "public/icon.png"
Save-Resized $badgeBmp 180 180 "public/apple-icon.png"
Save-Resized $badgeBmp 32 32 "public/favicon-32x32.png"
Save-Resized $badgeBmp 32 32 "public/favicon.png"
Save-Resized $badgeBmp 16 16 "public/favicon-16x16.png"

# For favicon.ico, copy 32x32 png or write ico
$fav32 = New-Object System.Drawing.Bitmap("public/favicon-32x32.png")
$iconHandle = $fav32.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($iconHandle)
$fileStream = New-Object System.IO.FileStream("public/favicon.ico", [System.IO.FileMode]::Create)
$icon.Save($fileStream)
$fileStream.Close()
$fav32.Dispose()

$badgeBmp.Dispose()
Write-Host "All assets generated successfully!"
