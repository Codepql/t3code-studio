$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class T3WindowPlacement {
    [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hwnd, int command);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
}
'@

$positionFile = Join-Path $env:T3ZH_MONITOR_DATA 'monitor-position.json'
$window = [Windows.Window]::new()
$window.Title = 'T3 Code 悬浮监控'
$window.WindowStyle = 'None'
$window.ResizeMode = 'NoResize'
$window.AllowsTransparency = $true
$window.Background = [Windows.Media.Brushes]::Transparent
$window.Topmost = $true
$window.ShowInTaskbar = $false
$window.WindowStartupLocation = 'Manual'
$window.Width = 302
$window.Height = 106
$window.Left = 32
$window.Top = 40
$window.Opacity = 0.94
$round = $false
try {
    $saved = Get-Content -LiteralPath $positionFile -Raw | ConvertFrom-Json
    foreach ($axis in @('Left', 'Top')) {
        $value = [double]$saved.$axis
        if (![double]::IsNaN($value) -and ![double]::IsInfinity($value)) { $window.$axis = $value }
    }
    if ($saved.opacity -ge 0.45 -and $saved.opacity -le 1) { $window.Opacity = $saved.opacity }
    $round = $saved.round -eq $true
} catch {}

$border = [Windows.Controls.Border]::new()
$border.Padding = [Windows.Thickness]::new(12, 7, 12, 8)
$border.BorderThickness = [Windows.Thickness]::new(1)
$border.BorderBrush = '#986B63AD'
$border.Background = '#EE171527'
$border.CornerRadius = [Windows.CornerRadius]::new(17)
$window.Content = $border

$stack = [Windows.Controls.StackPanel]::new()
$border.Child = $stack
$header = [Windows.Controls.DockPanel]::new()
$stack.Children.Add($header) | Out-Null
$close = [Windows.Controls.Button]::new()
$close.Content = '×'
$close.ToolTip = '关闭悬浮窗'
$close.Add_Click({ $window.Close() })
[Windows.Controls.DockPanel]::SetDock($close, 'Right')
$header.Children.Add($close) | Out-Null
$shape = [Windows.Controls.Button]::new()
$shape.ToolTip = '切换迷你条和圆形仪表'
[Windows.Controls.DockPanel]::SetDock($shape, 'Right')
$header.Children.Add($shape) | Out-Null
$opacity = [Windows.Controls.Slider]::new()
$opacity.Minimum = 0.45
$opacity.Maximum = 1
$opacity.Value = $window.Opacity
$opacity.Width = 48
$opacity.ToolTip = '透明度'
$opacity.Add_ValueChanged({ $window.Opacity = $opacity.Value })
$opacity.Add_PreviewMouseUp({ Save-Position })
[Windows.Controls.DockPanel]::SetDock($opacity, 'Right')
$header.Children.Add($opacity) | Out-Null
$title = [Windows.Controls.TextBlock]::new()
$title.Text = '桌面监控'
$title.Foreground = '#AEA3C2'
$title.FontSize = 12
$title.VerticalAlignment = 'Center'
$header.Children.Add($title) | Out-Null

function New-Reading($size, $color) {
    $text = [Windows.Controls.TextBlock]::new()
    $text.Foreground = $color
    $text.FontSize = $size
    $text.HorizontalAlignment = 'Center'
    $stack.Children.Add($text) | Out-Null
    return $text
}

$status = New-Reading 19 '#F0E9FF'
$status.Text = '等待状态'
$metrics = New-Reading 12 '#C0B4D0'
$metrics.Text = '—'
$signal = [Windows.Controls.Canvas]::new()
$signal.Height = 22
$signal.Width = 114
$signal.HorizontalAlignment = 'Center'
$stack.Children.Add($signal) | Out-Null
$script:signalMode = 0
$script:lastSignalMode = -1
$signalModeButton = [Windows.Controls.Button]::new()
$signalModeButton.Content = '▥'
$signalModeButton.ToolTip = '切换频谱、波形与脉冲'
$signalModeButton.Add_Click({
    $script:signalMode = ($script:signalMode + 1) % 3
    $signalModeButton.Content = @('▥','∿','ϟ')[$script:signalMode]
})
[Windows.Controls.DockPanel]::SetDock($signalModeButton, 'Right')
$header.Children.Insert(2, $signalModeButton)
$curve = [Windows.Shapes.Polyline]::new()
$curve.Stroke = '#A194FF'
$curve.StrokeThickness = 2
$curve.Visibility = 'Collapsed'
$signal.Children.Add($curve) | Out-Null
$bars = foreach ($index in 0..16) {
    $bar = [Windows.Shapes.Rectangle]::new()
    $bar.Width = 4
    $bar.RadiusX = $bar.RadiusY = 2
    if ($index -lt 9) { $bar.Fill = '#AB8FFF' } else { $bar.Fill = '#50DACE' }
    [Windows.Controls.Canvas]::SetLeft($bar, $index * 7)
    $signal.Children.Add($bar) | Out-Null
    $bar
}
$stack.Children.Add((New-Object Windows.Controls.TextBlock -Property @{
    Text = '活动动画 · 双击返回'; Foreground = '#AEA3C2'; FontSize = 10; HorizontalAlignment = 'Center'
})) | Out-Null

function Set-Shape {
    if ($script:round) {
        $window.Width = 186
        $window.Height = 186
        $border.CornerRadius = [Windows.CornerRadius]::new(93)
        $border.Padding = [Windows.Thickness]::new(22, 29, 22, 0)
        $title.Visibility = 'Collapsed'
        $shape.Content = '▬'
    } else {
        $window.Width = 302
        $window.Height = 106
        $border.CornerRadius = [Windows.CornerRadius]::new(17)
        $border.Padding = [Windows.Thickness]::new(12, 7, 12, 8)
        $title.Visibility = 'Visible'
        $shape.Content = '○'
    }
}
function Place-Window {
    $monitor = [Windows.Forms.Screen]::FromPoint([Windows.Forms.Cursor]::Position)
    $source = [Windows.PresentationSource]::FromVisual($window)
    if ($null -eq $source) { return }
    $scale = $source.CompositionTarget.TransformFromDevice
    $bounds = $monitor.WorkingArea
    $x = $bounds.Left * $scale.M11
    $y = $bounds.Top * $scale.M22
    $right = [Math]::Max($x, $bounds.Right * $scale.M11 - $window.Width)
    $bottom = [Math]::Max($y, $bounds.Bottom * $scale.M22 - $window.Height)
    $left = [Math]::Max($x, [Math]::Min($right, $window.Left))
    $top = [Math]::Max($y, [Math]::Min($bottom, $window.Top))
    if ($left - $x -lt 24) { $left = $x } elseif ($right - $left -lt 24) { $left = $right }
    if ($top - $y -lt 24) { $top = $y } elseif ($bottom - $top -lt 24) { $top = $bottom }
    $window.Left = $left
    $window.Top = $top
}
function Ensure-Visible {
    $source = [Windows.PresentationSource]::FromVisual($window)
    if ($null -eq $source) { return }
    $scale = $source.CompositionTarget.TransformToDevice
    $center = [Drawing.Point]::new(
        [int](($window.Left + $window.Width / 2) * $scale.M11),
        [int](($window.Top + $window.Height / 2) * $scale.M22))
    foreach ($screen in [Windows.Forms.Screen]::AllScreens) {
        if ($screen.WorkingArea.Contains($center)) { return }
    }
    Place-Window
}
function Save-Position {
    try {
        $folder = Split-Path -Parent $positionFile
        if ($folder -and !(Test-Path -LiteralPath $folder)) { New-Item -ItemType Directory -Path $folder -Force | Out-Null }
        @{left=$window.Left; top=$window.Top; opacity=$window.Opacity; round=$script:round} |
            ConvertTo-Json -Compress | Set-Content -LiteralPath $positionFile -Encoding UTF8
    } catch {}
}
$shape.Add_Click({ $script:round = !$script:round; Set-Shape; Ensure-Visible; Save-Position })
$window.Add_MouseLeftButtonDown({
    param($sender, $event)
    if ($event.ClickCount -eq 2) {
        try {
            $parent = Get-Process -Id ([int]$env:T3ZH_MONITOR_PARENT)
            if ($parent.MainWindowHandle -ne [IntPtr]::Zero) {
                [T3WindowPlacement]::ShowWindowAsync($parent.MainWindowHandle, 9) | Out-Null
                [T3WindowPlacement]::SetForegroundWindow($parent.MainWindowHandle) | Out-Null
            }
        } catch {}
    } else {
        try { $window.DragMove(); Place-Window; Save-Position } catch {}
    }
})
$window.Add_SourceInitialized({ Ensure-Visible })
Set-Shape

$labels = @{idle='待机';active='运行中';thinking='思考中';output='生成中';command='执行命令';
    agents='协作中';approval='等待审批';input='等待输入';queued='排队中';completed='已完成';failed='运行失败';stopped='已停止'}
$script:last = [DateTime]::MinValue
$script:phase = 'idle'
$reader = [IO.StreamReader]::new([Console]::OpenStandardInput())
$script:sample = $reader.ReadLineAsync()
$script:frame = 0
$timer = [Windows.Threading.DispatcherTimer]::new()
$timer.Interval = [TimeSpan]::FromMilliseconds(120)
$timer.Add_Tick({
    try {
        while ($script:sample.IsCompleted) {
            $line = $script:sample.GetAwaiter().GetResult()
            if ($null -eq $line) { $window.Close(); return }
            $script:sample = $reader.ReadLineAsync()
            $packet = $line | ConvertFrom-Json
            if (!$labels.ContainsKey($packet.phase)) { continue }
            $script:last = [DateTime]::UtcNow
            $script:phase = $packet.phase
            $status.Text = $labels[$packet.phase]
            $elapsed = if ($null -eq $packet.elapsed) { '—' } else { '{0:hh\:mm\:ss}' -f [TimeSpan]::FromSeconds($packet.elapsed) }
            $metrics.Text = "$elapsed · $($packet.active) 个活动会话"
        }
        $stale = ([DateTime]::UtcNow - $script:last).TotalSeconds -gt 9
        if ($stale) { $status.Text = '等待状态'; $metrics.Text = '—' }
        $running = !$stale -and $script:phase -in 'active','thinking','output','command','agents'
        $interval = if ($running) { 120 } else { 400 }
        if ($timer.Interval.TotalMilliseconds -ne $interval) { $timer.Interval = [TimeSpan]::FromMilliseconds($interval) }
        $script:frame++
        if ($script:lastSignalMode -ne $script:signalMode -or ($running -and [Windows.SystemParameters]::ClientAreaAnimation)) {
            $script:lastSignalMode = $script:signalMode
            $offset = if ($running -and [Windows.SystemParameters]::ClientAreaAnimation) { $script:frame * 0.21 } else { 0 }
            if ($script:signalMode -eq 0) {
                $curve.Visibility = 'Collapsed'
                for ($index = 0; $index -lt $bars.Count; $index++) {
                    $height = 4 + 16 * [Math]::Abs([Math]::Sin($index * 0.55 + $offset))
                    $bars[$index].Height = $height
                    $bars[$index].Visibility = 'Visible'
                    [Windows.Controls.Canvas]::SetTop($bars[$index], (22 - $height) / 2)
                }
            } else {
                foreach ($bar in $bars) { $bar.Visibility = 'Collapsed' }
                $points = [Windows.Media.PointCollection]::new()
                foreach ($index in 0..48) {
                    $sample = [Math]::Sin($index * .32 + $offset)
                    if ($script:signalMode -eq 2) { $sample = [Math]::Pow($sample, 7) }
                    $points.Add([Windows.Point]::new($index * 2.35, 11 + $sample * 8))
                }
                $curve.Points = $points
                $curve.Visibility = 'Visible'
            }
        }
        if ($script:frame % 24 -eq 0) { Ensure-Visible }
    } catch { $window.Close() }
})
$window.Add_Closed({ $timer.Stop(); Save-Position })
$timer.Start()
[Console]::Out.WriteLine('ready')
$window.ShowDialog() | Out-Null
