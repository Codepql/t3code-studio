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

    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll", EntryPoint="GetWindowLongW")] static extern int Style(IntPtr h,int n);
    [DllImport("user32.dll", EntryPoint="SetWindowLongW")] static extern int Style(IntPtr h,int n,int value);
    [DllImport("user32.dll")] public static extern uint GetDoubleClickTime();
    public static void Pass(IntPtr h,bool pass) {
        int old=Style(h,-20), next=pass?old|32:old&~32;
        if(old!=next) Style(h,-20,next);
    }
    public static bool Covered(IntPtr h) {
        IntPtr f=GetForegroundWindow();
        if(f==h || f==IntPtr.Zero) return false;
        Rect r=Read(f), own=Read(h);
        MonitorInfo info=new MonitorInfo();
        info.Size=Marshal.SizeOf(typeof(MonitorInfo));
        if(!GetMonitorInfo(MonitorFromRect(ref own,2),ref info))return false;
        Rect m=info.Bounds;
        return r.Left<=m.Left && r.Top<=m.Top && r.Right>=m.Right && r.Bottom>=m.Bottom;
    }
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
$petImage = [Windows.Controls.Image]::new()
[Windows.Media.RenderOptions]::SetBitmapScalingMode($petImage,'NearestNeighbor')
$script:pet = $null
$script:capyFrames = @{}
$script:poseStart = 0
$script:peekStart=-1000
$script:poseIndex = -1
$petClock = [Diagnostics.Stopwatch]::StartNew()
$petPopup = [Windows.Controls.Primitives.Popup]::new()
$petPopup.PlacementTarget = $petImage
$petPopup.Placement = 'Top'
$petPopup.StaysOpen = $false
$petPopup.AllowsTransparency = $true
$card = [Windows.Controls.Border]::new()
$card.Background='#F518162A'
$card.BorderBrush='#997C70D6'
$card.BorderThickness=[Windows.Thickness]::new(1)
$card.Padding=[Windows.Thickness]::new(16)
$card.CornerRadius=[Windows.CornerRadius]::new(14)
$petReading = [Windows.Controls.TextBlock]::new()
$petReading.Foreground='#FFF1DF'
$petReading.FontSize=14
$card.Width=320
$body=[Windows.Controls.StackPanel]::new()
$scroll=[Windows.Controls.ScrollViewer]::new()
$scroll.VerticalScrollBarVisibility='Auto'
$scroll.MaxHeight=[Math]::Min(490,[Windows.SystemParameters]::WorkArea.Height*0.75)
$scroll.Content=$body
$card.Child=$scroll
$petReading.TextWrapping='Wrap'
[void]$body.Children.Add($petReading)
$scopeLabel=[Windows.Controls.TextBlock]::new()
$scopeLabel.Text='额度范围 · 当前供应商账户'
$scopeLabel.Foreground='#BAAED8'
$scopeLabel.Margin='0,7,0,3'
[void]$body.Children.Add($scopeLabel)
$fields=[ordered]@{context='上下文已用';five='5 小时剩余';week='每周剩余';model='模型';project='项目';tokens='本轮 Token';cache='缓存命中率';today='今日 Token · 当前环境';recent='最近任务'}
$lines=@{}
foreach ($k in $fields.Keys) {
    $row=[Windows.Controls.StackPanel]::new()
    $row.Margin='0,5,0,3'
    $text=[Windows.Controls.TextBlock]::new()
    $text.Foreground='#F1EDFF'
    $text.TextWrapping='Wrap'
    $meter=[Windows.Controls.ProgressBar]::new()
    $meter.Height=5
    $meter.Margin='0,4,0,0'
    $meter.Background='#43395B'
    $meter.BorderThickness=0
    $meter.Maximum=100
    [void]$row.Children.Add($text)
    [void]$row.Children.Add($meter)
    [void]$body.Children.Add($row)
    $lines[$k]=$row
}
$links=[Windows.Controls.WrapPanel]::new()
$links.Margin='0,8,0,0'
[void]$body.Children.Add($links)
$nav=@{}
foreach($entry in ([ordered]@{'return'='返回 T3';full='完整';pin='固定';dismiss='关闭';dashboard='星空驾驶舱';settings='设置'}).GetEnumerator()){
    $b=[Windows.Controls.Button]::new()
    $b.Content=$entry.Value
    $b.Tag=$entry.Key
    $b.Margin='2'
    $b.Padding='7,4'
    $b.Background='#443860'
    $b.Foreground='#FFF2E4'
    $b.BorderThickness=0
    $nav[$entry.Key]=$b
    $b.Add_Click({
        param($sender,$event)
        $key=$sender.Tag
        if ($key -eq 'pin') {
            $petPopup.StaysOpen=!$petPopup.StaysOpen
            $sender.Content=if($petPopup.StaysOpen){'取消固定'}else{'固定'}
            return
        }
        if ($key -ne 'full') { $petPopup.IsOpen=$false }
        if ($key -in 'dashboard','settings','return') { Return-T3 }
        if ($key -in 'full','dashboard','settings') { Send-Pet $key }
    })
    [void]$links.Children.Add($b)
}
$card.Add_PreviewKeyDown({
    param($sender,$event)
    if ($event.Key -eq 'Escape') { $petPopup.IsOpen=$false; $event.Handled=$true }
})
$script:lastPetDismiss=-1000
$petPopup.Add_Closed({
    if ([Windows.Input.Mouse]::LeftButton -eq 'Pressed') { $script:lastPetDismiss=$petClock.ElapsedMilliseconds }
})
$petPopup.Add_Opened({ [void]$nav['return'].Focus() })
$window.Add_PreviewKeyDown({
    param($sender,$event)
    if ($event.Key -eq 'Escape') { $petPopup.IsOpen=$false }
})
function Update-Readings($info) {
    $scopeLabel.Visibility='Collapsed'
    $nav.full.Content=if ($info.full) { '极简' } else { '完整' }
    $nav.dashboard.Visibility=$nav.settings.Visibility=if ($info.full) { 'Visible' } else { 'Collapsed' }
    foreach($k in $fields.Keys) {
        $row=$lines[$k]
        if (!$info -or !$info.PSObject.Properties[$k]) { $row.Visibility='Collapsed'; continue }
        $row.Visibility='Visible'
        $text=$row.Children[0]
        $bar=$row.Children[1]
        $v=$info.$k
        $percent=$k -in 'context','five','week','cache'
        $warn=$k -eq 'context' -and $v -ge 80
        $text.Foreground=if($warn){'#FFBE72'}else{'#F1EDFF'}
        $value=if($null -eq $v){'—'}elseif($percent){"$v%"}elseif($v -is [string]){[Uri]::UnescapeDataString($v)}else{'{0:N0}' -f $v}
        $text.Text=$fields[$k]+'    '+$value
        if($warn){ $text.Text+=' · 偏高' }
        $bar.Visibility='Collapsed'
        if($percent -and $null -ne $v) {
            $bar.Visibility='Visible'
            $bar.Value=$v
            $bar.Foreground=if($warn){'#FFB46D'}else{'#78DECF'}
        }
        if($k -in 'five','week') {
            $scopeLabel.Visibility='Visible'
            $due=$info.($k+'Reset')
            $row.ToolTip=$null
            $row.Focusable=$false
            if($due) {
                $mins=[Math]::Ceiling(($due-[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())/60000)
                if($mins -gt 0) {
                    $row.ToolTip='距重置 '+[Math]::Floor($mins/60)+' 小时 '+($mins%60)+' 分'
                    $row.Focusable=$true
                    if($row.IsKeyboardFocused){ $text.Text+=' · '+$row.ToolTip }
                }
            }
        }
    }
}

$petPopup.Child=$card
$speech=[Windows.Controls.Primitives.Popup]::new()
$speech.PlacementTarget=$petImage
$speech.Placement='Top'
$speech.AllowsTransparency=$true
$cloud=[Windows.Controls.Border]::new()
$cloud.Background='#F924203D'
$cloud.BorderBrush='#B59AF6'
$cloud.BorderThickness=[Windows.Thickness]::new(1)
$cloud.CornerRadius=[Windows.CornerRadius]::new(16,16,16,4)
$cloud.Padding=[Windows.Thickness]::new(15,10,15,10)
$cloud.MaxWidth=260
$cloud.Cursor='Hand'
$words=[Windows.Controls.TextBlock]::new()
$words.Foreground='#FFF1D9'
$words.FontSize=14
$words.TextWrapping='Wrap'
$cloud.Child=$words
$speech.Child=$cloud
$cloud.Add_MouseLeftButtonUp({ $speech.IsOpen=$false; Return-T3; Send-Pet "focus-$script:seenMessage" })
function Show-Message($blocked) {
    $msg=$script:pet.message
    if (!$msg -or $msg.until -le [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) {
        $speech.IsOpen=$false
        return
    }
    if ($blocked -or $petPopup.IsOpen -or $petMenu.IsOpen -or $script:dragging) {
        $script:seenMessage=$msg.id
        $speech.IsOpen=$false
        return
    }
    if ($script:seenMessage -eq $msg.id) { return }
    $script:seenMessage=$msg.id
    $words.Text=[Uri]::UnescapeDataString($msg.text)
    $speech.IsOpen=$true
    if ($msg.sound) {
        $sound=@([System.Media.SystemSounds]::Asterisk,[System.Media.SystemSounds]::Hand,[System.Media.SystemSounds]::Exclamation)
        $sound[[int]$msg.tone].Play()
    }
}
$petMenu=[Windows.Controls.ContextMenu]::new()
$petImage.ContextMenu=$petMenu
$border.ContextMenu=[Windows.Controls.ContextMenu]::new()
$enablePet=[Windows.Controls.MenuItem]::new()
$enablePet.Header='切换到桌面宠物'
$enablePet.Add_Click({ Send-Pet enabled })
[void]$border.ContextMenu.Items.Add($enablePet)
function Return-T3 {
    try {
        $parent = Get-Process -Id ([int]$env:T3ZH_MONITOR_PARENT)
        if ($parent.MainWindowHandle -ne [IntPtr]::Zero) {
            [T3WindowPlacement]::ShowWindowAsync($parent.MainWindowHandle,9) | Out-Null
            [T3WindowPlacement]::SetForegroundWindow($parent.MainWindowHandle) | Out-Null
        }
    } catch {}
}
function Send-Pet([string]$action) {
    [Console]::Out.WriteLine("pet:$action")
    [Console]::Out.Flush()
}
function Invoke-PetMenu {
    param($sender,$event)
    $key=$sender.Tag
    if ($key -eq 'return') { Return-T3; return }
    if ($key -eq 'peek') { if ($script:pet.inspect) { $petPopup.IsOpen=!$petPopup.IsOpen }; return }
    if ($key -in 'bar','round') { $script:round=$key -eq 'round'; Save-Position }
    if ($key -in 'dashboard','settings','sessions','tasks','next') { Return-T3 }
    Send-Pet $key
}
foreach ($entry in ([ordered]@{
    'return'='返回 T3 Code';dashboard='星空驾驶舱';sessions='切换会话';next='下一个待处理';tasks='查看任务';outfit='切换装扮';peek='迷你仪表盘';top='切换置顶'
    motion='切换动画';bubble='悬停气泡';pass='鼠标穿透（从外观恢复）'
    larger='放大';smaller='缩小';settings='装扮与设置';bar='迷你条';round='能量球'
    rest='休息 30 分钟';hide='隐藏';off='关闭桌宠'
}).GetEnumerator()) {
    $item=[Windows.Controls.MenuItem]::new()
    $item.Header=$entry.Value
    $item.Tag=$entry.Key
    $item.Add_Click(${function:Invoke-PetMenu})
    [void]$petMenu.Items.Add($item)
}
$clickTimer=[Windows.Threading.DispatcherTimer]::new()
$clickTimer.Interval=[TimeSpan]::FromMilliseconds([T3WindowPlacement]::GetDoubleClickTime())
$clickTimer.Add_Tick({
    $clickTimer.Stop()
    if ($script:pet.inspect -and !$script:dragging) { $petPopup.IsOpen=!$script:wasOpen }
})
$petImage.Add_MouseWheel({
    param($sender,$event)
    if ($script:pet.wheel) {
        if ($event.Delta -gt 0) { Send-Pet larger } else { Send-Pet smaller }
    }
})
$petImage.Add_LostMouseCapture({ $script:origin=$null })
$petImage.Add_MouseLeftButtonDown({
    param($sender,$event)
    $event.Handled=$true
    $clickTimer.Stop()
    if ($event.ClickCount -eq 2) { $script:origin=$null; $petPopup.IsOpen=$false; Return-T3; return }
    $script:wasOpen=$petPopup.IsOpen -or ($petClock.ElapsedMilliseconds-$script:lastPetDismiss -lt 100)
    $script:origin=$event.GetPosition($window)
    [void]$petImage.CaptureMouse()
})
$petImage.Add_MouseMove({
    param($sender,$event)
    if (!$script:origin -or $event.LeftButton -ne 'Pressed') { return }
    $point=$event.GetPosition($window)
    if ([Math]::Abs($point.X-$script:origin.X)+[Math]::Abs($point.Y-$script:origin.Y) -lt 6) { return }
    $script:origin=$null
    $petImage.ReleaseMouseCapture()
    $petPopup.IsOpen=$false
    $script:dragging=$true
    try { $window.DragMove() } catch {} finally { $script:dragging=$false }
    Ensure-Visible -snap 24 -persist
})
$petImage.Add_MouseLeftButtonUp({
    if (!$script:origin) { return }
    $script:origin=$null
    $petImage.ReleaseMouseCapture()
    $script:loveUntil=$petClock.ElapsedMilliseconds+750
    $clickTimer.Start()
})
function Set-Pet($packet) {
    if ($packet.sheet) {
        $stream=[IO.MemoryStream]::new([Convert]::FromBase64String($packet.sheet))
        try {
            $script:atlas=[Windows.Media.Imaging.BitmapFrame]::Create($stream,'PreservePixelFormat','OnLoad')
            if ($script:atlas.PixelWidth -ne 768 -or $script:atlas.PixelHeight -lt 80) { throw 'atlas' }
        } catch { $window.Close(); return } finally { $stream.Dispose() }
    }
    if ($packet.sheet) { $script:capyFrames.Clear() }
    if (!$script:pet -and $packet.pet) { $script:peekStart=$petClock.ElapsedMilliseconds }
    elseif ($script:pet -and $packet.pet.motion -and [Windows.SystemParameters]::ClientAreaAnimation -and ($packet.sheet -or $script:pet.outfit -ne $packet.pet.outfit)) {
        $petImage.BeginAnimation([Windows.UIElement]::OpacityProperty,[Windows.Media.Animation.DoubleAnimation]::new(0.4,1.0,[Windows.Duration]::new([TimeSpan]::FromMilliseconds(240))))
    }
    $script:pet=$packet.pet
    if (!$script:pet) {
        $speech.IsOpen=$false
        if ($window.Content -eq $petImage) {
            $petPopup.IsOpen=$false
            [T3WindowPlacement]::Pass($script:hwnd,$false)
            $petImage.Source=$null; $script:atlas=$null; $script:capyFrames.Clear()
            $window.Content=$border
            $window.Topmost=$true
            $window.Opacity=$opacity.Value
            Set-Shape
        }
        return
    }
    if ($window.Content -ne $petImage) { $window.Content=$petImage }
    $window.Width=$script:pet.size
    $window.Height=$script:pet.size*80/96
    $window.Topmost=$script:pet.top
    if ($script:pet.placement -and $script:placement -ne $script:pet.placement) {
        $script:placement=$script:pet.placement
        $window.WindowState='Normal'
        if ($script:placement -lt 0) {
            $script:anchor=[T3WindowPlacement+Rect]::new()
            $window.Left=32
            $window.Top=40
        }
        Ensure-Visible -persist
        $window.Activate() | Out-Null
    }
    $label=[Uri]::UnescapeDataString($script:pet.name)
    $countText=if ($script:pet.snapshot.known) { $packet.active } else { '—' }
    $petReading.Text="$label   ·   $($status.Text)  `n$elapsed · $countText 个活动会话"
    Update-Readings $script:pet.snapshot
    if (!$script:pet.inspect) { $petPopup.IsOpen=$false }
    $petImage.ToolTip=if ($script:pet.bubble) { "$label · $($status.Text)" } else { $null }
}
function Draw-Pet($stale) {
    $opt=$script:pet
    $hidden=$opt.hidden -or ($opt.fullscreen -and [T3WindowPlacement]::Covered($script:hwnd))
    [T3WindowPlacement]::Pass($script:hwnd,($hidden -or $opt.pass))
    Show-Message ($stale -or $hidden -or $opt.pass -or !$opt.bubble)
    if ($hidden -or $opt.pass) { $petPopup.IsOpen=$false }
    if ($hidden) { $window.Opacity=0; $timer.Interval=[TimeSpan]::FromMilliseconds(400); return }
    $window.Opacity=if ($opt.fade -and $petImage.IsMouseOver) {0.23} else {$opt.opacity/100.0}
    $now=$petClock.ElapsedMilliseconds
    $idx=[int]$opt.pose
    $step=0
    if ($opt.walk -and $opt.motion -and !$idx -and !$stale -and !$script:dragging -and !$petImage.IsMouseOver -and [Windows.SystemParameters]::ClientAreaAnimation) {
        $step=8*[Math]::Sin($now/1200)
    }
    $petImage.RenderTransform=[Windows.Media.TranslateTransform]::new($step,0)
    if ($stale) { Update-Readings $null; $idx=14; $petReading.Text='等待同步'; $petImage.ToolTip=$null }
    elseif ($script:dragging) { $idx=10 }
    elseif ($opt.eggs -and $idx -notin 5,6 -and $now -lt $script:loveUntil) { $idx=9 }
    elseif ($idx -eq 0 -and $opt.eggs -and $opt.motion -and [Windows.SystemParameters]::ClientAreaAnimation -and $now-$script:peekStart -lt 800) { $idx=15 }
    elseif ($idx -eq 0 -and $petImage.IsMouseOver) { $idx=8 }
    if ($idx -ne $script:poseIndex) { $script:poseIndex=$idx; $script:poseStart=$now }
    $ms=if ($idx -eq 4) { 75 } elseif ($idx -in 1,15) { 100 } elseif ($idx -eq 2) { 150 } else { 220 }
    $frame=[int][Math]::Floor(($now-$script:poseStart)/$ms)%8
    if ($idx -eq 15) { $frame=[int][Math]::Floor(($now-$script:peekStart)/100) }
    if (!$opt.motion -or ![Windows.SystemParameters]::ClientAreaAnimation) { $frame=3; $ms=750 }
    $timer.Interval=[TimeSpan]::FromMilliseconds($ms)
    if ($opt.size -lt 128) { $idx+=16 }
    $idx+=32*[int]$opt.outfit
    if (($idx+1)*80 -gt $script:atlas.PixelHeight) { $idx=$idx%16 }
    if (($idx+1)*80 -gt $script:atlas.PixelHeight) { $idx=0 }
    $key=$idx*8+$frame
    if (!$script:capyFrames.ContainsKey($key)) {
        $crop=[Windows.Int32Rect]::new(($frame*96),($idx*80),96,80)
        $script:capyFrames[$key]=[Windows.Media.Imaging.CroppedBitmap]::new($script:atlas,$crop)
    }
    $petImage.Source=$script:capyFrames[$key]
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
            Set-Pet $packet
        }
        $stale = ([DateTime]::UtcNow - $script:last).TotalSeconds -gt 9
        if ($stale) { $status.Text = '等待状态'; $metrics.Text = '—' }
        if ($script:pet) {
            Draw-Pet $stale
            if ($placementClock.ElapsedMilliseconds -ge 2000) { $placementClock.Restart(); Ensure-Visible }
            return
        }
        $running = !$stale -and $script:phase -in 'active','thinking','output','command','agents'
        $animate = $running -and $script:motion -ne 'zen' -and [Windows.SystemParameters]::ClientAreaAnimation
        $interval = if (!$animate) { 750 } elseif ($script:motion -eq 'ultra') { 60 } else { 120 }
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
$window.Add_Closing({ $timer.Stop(); $clickTimer.Stop(); $speech.IsOpen=$false; $petPopup.IsOpen=$false; Save-Position })
$timer.Start()
[Console]::Out.WriteLine('ready')
$window.ShowDialog() | Out-Null
