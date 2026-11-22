Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\vvija\.gemini\antigravity\brain\75183faa-8603-4eeb-9b2c-c03304c9223e\.user_uploaded\media_1795339415431_a16e68b8.jpg"
$outDir = "E:\Projects\SpringAI\quizzy-learning-app\public\images"
if (!(Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}
$outPng = Join-Path $outDir "logo.png"

$orig = [System.Drawing.Bitmap]::FromFile($srcPath)
$width = $orig.Width
$height = $orig.Height

$transparentBmp = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

# Bounding box coordinates for trimming whitespace
$minX = $width
$maxX = 0
$minY = $height
$maxY = 0

for ($y = 0; $y -lt $height; $y++) {
    for ($x = 0; $x -lt $width; $x++) {
        $c = $orig.GetPixel($x, $y)
        $r = [int]$c.R
        $g = [int]$c.G
        $b = [int]$c.B
        
        # Calculate brightness/lightness
        # In a white background with JPEG artifacts, pure white or near white has r,g,b > 240
        $brightness = [Math]::Min($r, [Math]::Min($g, $b))
        
        if ($brightness -ge 248) {
            # Fully transparent
            $transparentBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, $r, $g, $b))
        } elseif ($brightness -ge 220) {
            # Anti-aliasing fringe transition
            $alpha = [int](255 * (248 - $brightness) / 28)
            $transparentBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $r, $g, $b))
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
        } else {
            # Solid pixel
            $transparentBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $r, $g, $b))
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
        }
    }
}

$orig.Dispose()

# Calculate trimmed dimensions with a small 4px margin
$margin = 4
$cropX = [Math]::Max(0, $minX - $margin)
$cropY = [Math]::Max(0, $minY - $margin)
$cropW = [Math]::Min($width - $cropX, ($maxX - $minX) + ($margin * 2))
$cropH = [Math]::Min($height - $cropY, ($maxY - $minY) + ($margin * 2))

Write-Output "Cropping to: X=$cropX, Y=$cropY, W=$cropW, H=$cropH"

$cropRect = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
$croppedBmp = $transparentBmp.Clone($cropRect, $transparentBmp.PixelFormat)
$transparentBmp.Dispose()

# Save high-res trimmed transparent PNG
$croppedBmp.Save($outPng, [System.Drawing.Imaging.ImageFormat]::Png)

# Also save a copy directly in public/logo.png
$publicLogo = "E:\Projects\SpringAI\quizzy-learning-app\public\logo.png"
$croppedBmp.Save($publicLogo, [System.Drawing.Imaging.ImageFormat]::Png)

$croppedBmp.Dispose()
Write-Output "Successfully saved transparent PNG logo to $outPng and $publicLogo"
