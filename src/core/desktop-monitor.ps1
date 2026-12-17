$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class T3WindowPlacement {
    [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hwnd, int command);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);

    // Keep the HWND and work area in the same coordinate space, including negative origins.
    [StructLayout(LayoutKind.Sequential)]
    public struct Rect {
        public int Left, Top, Right, Bottom;
    }
    [StructLayout(LayoutKind.Sequential)]
    private struct MonitorInfo {
        public int Size;
        public Rect Bounds, Work;
        public int Flags;
    }
    [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr hwnd, out Rect rect);
    [DllImport("user32.dll")] private static extern IntPtr MonitorFromRect(ref Rect rect, uint flags);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    private static extern bool GetMonitorInfo(IntPtr monitor, ref MonitorInfo info);
    [DllImport("user32.dll")]
    private static extern bool SetWindowPos(IntPtr hwnd, IntPtr after, int x, int y, int cx, int cy, uint flags);

    public static Rect Read(IntPtr hwnd) {
        Rect rect;
        GetWindowRect(hwnd, out rect);
        return rect;
    }
    private static int Position(int start, int end, int size, int low, int high, int snap) {
        int last = Math.Max(low, high - size);
        if (start <= low + snap) return low;
        if (end >= high - snap) return last;
        // Keep the center stable when changing shape away from the screen edges.
        return Math.Max(low, Math.Min(last, start + (end - start - size) / 2));
    }
    public static bool Fit(IntPtr hwnd, Rect anchor, int snap) {
        Rect current = Read(hwnd);
        int width = current.Right - current.Left, height = current.Bottom - current.Top;
        if (width <= 0 || height <= 0) return false;
        if (anchor.Right <= anchor.Left || anchor.Bottom <= anchor.Top) anchor = current;
        MonitorInfo info = new MonitorInfo();
        info.Size = Marshal.SizeOf(typeof(MonitorInfo));
        // MONITOR_DEFAULTTONEAREST also handles a disconnected display.
        if (!GetMonitorInfo(MonitorFromRect(ref anchor, 2), ref info)) return false;
        Rect area = info.Work;
        int x = Position(anchor.Left, anchor.Right, width, area.Left, area.Right, snap);
        int y = Position(anchor.Top, anchor.Bottom, height, area.Top, area.Bottom, snap);
        if (x == current.Left && y == current.Top) return false;
        // Preserve size, z-order and keyboard focus.
        return SetWindowPos(hwnd, IntPtr.Zero, x, y, 0, 0, 0x0015);
    }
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
$window.Height = 120
$window.Left = 32
$window.Top = 40
$window.Opacity = 0.94
$round = $false
$script:anchor = [T3WindowPlacement+Rect]::new()
$script:dragging = $false
$script:hwnd = [IntPtr]::Zero
try {
    $saved = Get-Content -LiteralPath $positionFile -Raw | ConvertFrom-Json
    foreach ($axis in @('Left', 'Top')) {
        if ($null -eq $saved.$axis) { continue }
        $value = [double]$saved.$axis
        if ([Math]::Abs($value) -lt 1000000) { $window.$axis = $value }
    }
    if ($saved.opacity -ge 0.45 -and $saved.opacity -le 1) { $window.Opacity = $saved.opacity }
    $round = $saved.round -eq $true
    if ($saved.rect.Count -eq 4) {
        $rect = [T3WindowPlacement+Rect]::new()
        $rect.Left, $rect.Top, $rect.Right, $rect.Bottom = $saved.rect
        if ($rect.Left -gt -1000000 -and $rect.Top -gt -1000000 -and
            $rect.Right -lt 1000000 -and $rect.Bottom -lt 1000000 -and
            $rect.Right -gt $rect.Left -and $rect.Bottom -gt $rect.Top) {
            $script:anchor = $rect
        }
    }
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
$metrics = [Windows.Controls.TextBlock]::new()
$metrics.FontSize = 12
$metrics.Foreground = '#C0B4D0'
$metrics.HorizontalAlignment = 'Center'
[Windows.Documents.Typography]::SetNumeralAlignment($metrics, [Windows.FontNumeralAlignment]::Tabular)
$metricBox = [Windows.Controls.Viewbox]::new()
$metricBox.StretchDirection = 'DownOnly'
$metricBox.Height = 17
$metricBox.Child = $metrics
$stack.Children.Add($metricBox) | Out-Null
$metrics.Text = '—'
$signal = [Windows.Controls.Canvas]::new()
$signal.Height = 22
$signal.Width = 114
$signal.HorizontalAlignment = 'Center'
$stack.Children.Add($signal) | Out-Null
$script:signalMode = 0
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
$hint = New-Object Windows.Controls.TextBlock -Property @{
    Text = '活动动画 · 双击返回'; Foreground = '#AEA3C2'; FontSize = 10; HorizontalAlignment = 'Center'
}
$stack.Children.Add($hint) | Out-Null
$script:motion = 'pro'
$script:lastStyle = ''
$script:remoteMode = ''
$script:lastDrawing = ''

function Set-MonitorStyle([string]$style) {
    if ($style -cnotmatch '^(?:#[0-9a-fA-F]{6}\|){5}(zen|pro|ultra)\|(wave|bars|pulse)$') {
        if (!$script:lastStyle) { return }
        $style = '#171527|#F0E9FF|#C0B4D0|#AB8FFF|#50DACE|pro|bars'
    }
    if ($style -ceq $script:lastStyle) { return }
    $bg, $ink, $muted, $accent, $cache, $motion, $mode = $style.Split('|')
    $script:motion = $motion
    $script:lastStyle = $style
    # A local button choice survives sampling until the dashboard changes signal mode.
    if ($mode -ne $script:remoteMode) {
        $script:remoteMode = $mode
        $script:signalMode = @{bars=0; wave=1; pulse=2}[$mode]
        $signalModeButton.Content = @('▥','∿','ϟ')[$script:signalMode]
    }
    $border.Background = if ($motion -eq 'zen') { $bg } else { '#F5' + $bg.Substring(1) }
    $border.BorderBrush = '#99' + $accent.Substring(1)
    $title.Foreground = $accent
    $status.Foreground = $ink
    $metrics.Foreground = $muted
    $hint.Foreground = $muted
    foreach ($control in @($close,$shape,$signalModeButton)) {
        $control.Background = $bg
        $control.Foreground = $ink
        $control.BorderBrush = $border.BorderBrush
    }
    $startColor = [Windows.Media.ColorConverter]::ConvertFromString($accent)
    $endColor = [Windows.Media.ColorConverter]::ConvertFromString($cache)
    $gradient = [Windows.Media.LinearGradientBrush]::new($startColor,$endColor,0.0)
    $gradient.Freeze()
    $curve.Stroke = $gradient
    $curve.StrokeThickness = if ($motion -eq 'ultra') { 2.5 } else { 2 }
    for ($i = 0; $i -lt $bars.Count; $i++) {
        $bars[$i].Fill = if ($i -lt 9) { $accent } else { $cache }
    }
    $signal.Effect = $null
    if ($motion -eq 'ultra') {
        $glow = [Windows.Media.Effects.DropShadowEffect]::new()
        $glow.Color = $startColor
        $glow.BlurRadius = 8
        $glow.ShadowDepth = 0
        $glow.Opacity = 0.55
        $glow.Freeze()
        $signal.Effect = $glow
    }
}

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
        $window.Height = 120
        $border.CornerRadius = [Windows.CornerRadius]::new(17)
        $border.Padding = [Windows.Thickness]::new(12, 7, 12, 8)
        $title.Visibility = 'Visible'
        $shape.Content = '○'
    }
}
function Ensure-Visible([int]$snap = 0, [switch]$persist) {
    if ($script:dragging -or $script:hwnd -eq [IntPtr]::Zero -or $window.WindowState -eq 'Minimized') { return }
    $moved = [T3WindowPlacement]::Fit($script:hwnd, $script:anchor, $snap)
    $script:anchor = [T3WindowPlacement+Rect]::new()
    if ($moved -or $persist) { Save-Position }
}
function Format-Elapsed($seconds) {
    if ($null -eq $seconds -or $seconds -lt 0) { return '—' }
    $span = [TimeSpan]::FromSeconds($seconds)
    return '{0:00}:{1:00}:{2:00}' -f [Math]::Floor($span.TotalHours), $span.Minutes, $span.Seconds
}
function Save-Position {
    try {
        $folder = Split-Path -Parent $positionFile
        if ($folder -and !(Test-Path -LiteralPath $folder)) { New-Item -ItemType Directory -Path $folder -Force | Out-Null }
        $rect = [T3WindowPlacement]::Read($script:hwnd)
        if ($rect.Right -le $rect.Left -or $rect.Bottom -le $rect.Top -or $window.WindowState -eq 'Minimized') { return }
        @{left=$window.Left; top=$window.Top; opacity=$window.Opacity; round=$script:round;
            rect=@($rect.Left,$rect.Top,$rect.Right,$rect.Bottom)} |
            ConvertTo-Json -Compress | Set-Content -LiteralPath $positionFile -Encoding UTF8
    } catch {}
}
$shape.Add_Click({
    $script:anchor = [T3WindowPlacement]::Read($script:hwnd)
    $script:round = !$script:round
    Set-Shape
    # Wait for WPF to finish resizing before fitting the new HWND rectangle.
    $window.Dispatcher.BeginInvoke([Windows.Threading.DispatcherPriority]::Loaded, [Action]{
        Ensure-Visible -persist
    }) | Out-Null
})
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
        $script:dragging = $true
        try { $window.DragMove() } catch {} finally { $script:dragging = $false }
        $source = [Windows.PresentationSource]::FromVisual($window)
        if ($null -ne $source) {
            $snap = [int](24 * $source.CompositionTarget.TransformToDevice.M11)
            Ensure-Visible -snap $snap -persist
        }
    }
})
$window.Add_SourceInitialized({
    $script:hwnd = [Windows.Interop.WindowInteropHelper]::new($window).Handle
})
$window.Add_Loaded({ Ensure-Visible })
Set-Shape

$labels = @{idle='待机';active='运行中';thinking='思考中';output='生成中';command='执行命令';
    agents='协作中';approval='等待审批';input='等待输入';queued='排队中';completed='已完成';failed='运行失败';stopped='已停止'}
$script:last = [DateTime]::MinValue
$script:phase = 'idle'
$reader = [IO.StreamReader]::new([Console]::OpenStandardInput())
$script:sample = $reader.ReadLineAsync()
$script:frame = 0
$placementClock = [Diagnostics.Stopwatch]::StartNew()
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
            Set-MonitorStyle $packet.style
            $script:last = [DateTime]::UtcNow
            $script:phase = $packet.phase
            $status.Text = $labels[$packet.phase]
            $elapsed = Format-Elapsed $packet.elapsed
            $metrics.Text = "$elapsed · $($packet.active) 个活动会话"
        }
        $stale = ([DateTime]::UtcNow - $script:last).TotalSeconds -gt 9
        if ($stale) { $status.Text = '等待状态'; $metrics.Text = '—' }
        $running = !$stale -and $script:phase -in 'active','thinking','output','command','agents'
        $animate = $running -and $script:motion -ne 'zen' -and [Windows.SystemParameters]::ClientAreaAnimation
        $interval = if (!$animate) { 400 } elseif ($script:motion -eq 'ultra') { 60 } else { 120 }
        if ($timer.Interval.TotalMilliseconds -ne $interval) { $timer.Interval = [TimeSpan]::FromMilliseconds($interval) }
        $script:frame++
        $drawing = "$script:signalMode/$running/$animate/$stale"
        if ($script:lastDrawing -ne $drawing -or $animate) {
            $script:lastDrawing = $drawing
            $signal.Opacity = if ($stale) { 0.2 } elseif ($running) { 1 } else { 0.55 }
            $hint.Text = if ($stale) { '等待同步 · 双击返回' } elseif ($animate) { '活动动画 · 双击返回' } else { '活动状态 · 双击返回' }
            $offset = if ($animate) { $script:frame * $interval * 0.00175 } else { 0 }
            if ($script:signalMode -eq 0) {
                $curve.Visibility = 'Collapsed'
                for ($index = 0; $index -lt $bars.Count; $index++) {
                    $height = if ($running) { 4 + 16 * [Math]::Abs([Math]::Sin($index * 0.55 + $offset)) } else { 3 }
                    $bars[$index].Height = $height
                    $bars[$index].Visibility = 'Visible'
                    [Windows.Controls.Canvas]::SetTop($bars[$index], (22 - $height) / 2)
                }
            } else {
                foreach ($bar in $bars) { $bar.Visibility = 'Collapsed' }
                $points = [Windows.Media.PointCollection]::new()
                foreach ($index in 0..48) {
                    $sample = if ($running) { [Math]::Sin($index * .32 + $offset) } else { 0 }
                    if ($script:signalMode -eq 2) { $sample = [Math]::Pow($sample, 7) }
                    $points.Add([Windows.Point]::new($index * 2.35, 11 + $sample * 8))
                }
                $curve.Points = $points
                $curve.Visibility = 'Visible'
            }
        }
        if ($placementClock.ElapsedMilliseconds -ge 2000) {
            $placementClock.Restart()
            Ensure-Visible
        }
    } catch { $window.Close() }
})
$window.Add_Closing({ $timer.Stop(); Save-Position })
$timer.Start()
[Console]::Out.WriteLine('ready')
$window.ShowDialog() | Out-Null
