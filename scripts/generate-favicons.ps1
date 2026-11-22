Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\vvija\.gemini\antigravity\brain\75183faa-8603-4eeb-9b2c-c03304c9223e\.user_uploaded\media_1795339488967_7be5b20a.jpg"
$destDir = "E:\Projects\SpringAI\quizzy-learning-app\public"

$src = [System.Drawing.Bitmap]::FromFile($srcPath)
$w = $src.Width
$h = $src.Height
Write-Output "Original dimensions: ${w}x${h}"

# Create a transparent bitmap where white background outside the badge is transparent
$transparentBmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

for ($x = 0; $x -lt $w; $x++) {
    for ($y = 0; $y -lt $h; $y++) {
        $c = $src.GetPixel($x, $y)
        # Check if the pixel is white or near-white background outside badge
        if ($c.R -gt 245 -and $c.G -gt 245 -and $c.B -gt 245) {
            $transparentBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
        } else {
            $transparentBmp.SetPixel($x, $y, $c)
        }
    }
}

# Helper to resize
function Resize-Bitmap($bmp, $targetWidth, $targetHeight) {
    $target = New-Object System.Drawing.Bitmap($targetWidth, $targetHeight, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($target)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.DrawImage($bmp, 0, 0, $targetWidth, $targetHeight)
    $g.Dispose()
    return $target
}

# 1. Save public/icon.png (192x192)
$icon192 = Resize-Bitmap $transparentBmp 192 192
$icon192.Save("$destDir\icon.png", [System.Drawing.Imaging.ImageFormat]::Png)
$icon192.Dispose()

# 2. Save public/apple-icon.png (180x180)
$appleIcon = Resize-Bitmap $transparentBmp 180 180
$appleIcon.Save("$destDir\apple-icon.png", [System.Drawing.Imaging.ImageFormat]::Png)
$appleIcon.Dispose()

# 3. Save public/favicon-32x32.png
$icon32 = Resize-Bitmap $transparentBmp 32 32
$icon32.Save("$destDir\favicon-32x32.png", [System.Drawing.Imaging.ImageFormat]::Png)
$icon32.Save("$destDir\favicon.png", [System.Drawing.Imaging.ImageFormat]::Png)

# 4. Save public/favicon-16x16.png
$icon16 = Resize-Bitmap $transparentBmp 16 16
$icon16.Save("$destDir\favicon-16x16.png", [System.Drawing.Imaging.ImageFormat]::Png)

# 5. Create valid multi-size ICO file containing 16x16 and 32x32
$icoPath = "$destDir\favicon.ico"
$ms32 = New-Object System.IO.MemoryStream
$icon32.Save($ms32, [System.Drawing.Imaging.ImageFormat]::Png)
$bytes32 = $ms32.ToArray()
$ms32.Dispose()

$ms16 = New-Object System.IO.MemoryStream
$icon16.Save($ms16, [System.Drawing.Imaging.ImageFormat]::Png)
$bytes16 = $ms16.ToArray()
$ms16.Dispose()

$fs = [System.IO.File]::Create($icoPath)
$bw = New-Object System.IO.BinaryWriter($fs)

# ICO Header
$bw.Write([UInt16]0)      # Reserved
$bw.Write([UInt16]1)      # Type 1 = ICO
$bw.Write([UInt16]2)      # Number of images = 2

# Directory Entry 1: 32x32
$offset1 = 6 + (16 * 2)
$bw.Write([Byte]32)       # Width
$bw.Write([Byte]32)       # Height
$bw.Write([Byte]0)        # Color count
$bw.Write([Byte]0)        # Reserved
$bw.Write([UInt16]1)      # Color planes
$bw.Write([UInt16]32)     # Bits per pixel
$bw.Write([UInt32]$bytes32.Length) # Image data size
$bw.Write([UInt32]$offset1)        # Offset of image data

# Directory Entry 2: 16x16
$offset2 = $offset1 + $bytes32.Length
$bw.Write([Byte]16)       # Width
$bw.Write([Byte]16)       # Height
$bw.Write([Byte]0)        # Color count
$bw.Write([Byte]0)        # Reserved
$bw.Write([UInt16]1)      # Color planes
$bw.Write([UInt16]32)     # Bits per pixel
$bw.Write([UInt32]$bytes16.Length) # Image data size
$bw.Write([UInt32]$offset2)        # Offset of image data

# Write PNG bytes
$bw.Write($bytes32)
$bw.Write($bytes16)

$bw.Close()
$fs.Close()

$icon32.Dispose()
$icon16.Dispose()
$transparentBmp.Dispose()
$src.Dispose()

Write-Output "Successfully generated icon.png, apple-icon.png, favicon-32x32.png, favicon-16x16.png, and multi-size favicon.ico!"
