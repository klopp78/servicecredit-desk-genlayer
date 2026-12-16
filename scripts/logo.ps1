Add-Type -AssemblyName System.Drawing
$bitmap = New-Object System.Drawing.Bitmap 512,512
$g = [System.Drawing.Graphics]::FromImage($bitmap)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.ColorTranslator]::FromHtml('#184F43'))
$paper = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#F5FAF7'))
$green = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#73C7A7'))
$gold = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#EFC67A'))
$g.FillRectangle($paper,112,84,288,344)
$g.FillRectangle($green,153,137,206,24)
$g.FillRectangle($green,153,187,152,18)
$g.FillRectangle($green,153,227,178,18)
$g.FillEllipse($gold,231,280,110,110)
$pen = New-Object System.Drawing.Pen ([System.Drawing.ColorTranslator]::FromHtml('#184F43')),15
$g.DrawLines($pen,[System.Drawing.Point[]]@([System.Drawing.Point]::new(258,333),[System.Drawing.Point]::new(280,355),[System.Drawing.Point]::new(317,313)))
$bitmap.Save((Join-Path $PSScriptRoot '../public/logo.png'),[System.Drawing.Imaging.ImageFormat]::Png)
$pen.Dispose(); $paper.Dispose(); $green.Dispose(); $gold.Dispose(); $g.Dispose(); $bitmap.Dispose()
