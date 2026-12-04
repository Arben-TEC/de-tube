Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class Win32 {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder sb, int max);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
}
"@

function Get-DetubeWindows {
  $proc = Get-Process detube -ErrorAction SilentlyContinue
  if (-not $proc) { return @() }
  $pids = @($proc | ForEach-Object { [uint32]$_.Id })
  $out = New-Object System.Collections.ArrayList
  $cb = [Win32+EnumWindowsProc]{
    param($hWnd, $lParam)
    $pid2 = [uint32]0
    [void][Win32]::GetWindowThreadProcessId($hWnd, [ref]$pid2)
    if ($pids -contains $pid2) {
      $sb = New-Object System.Text.StringBuilder 512
      [void][Win32]::GetWindowText($hWnd, $sb, 512)
      $title = $sb.ToString()
      if ($title) {
        [void]$out.Add([pscustomobject]@{
          Handle = $hWnd
          Title = $title
          Visible = [Win32]::IsWindowVisible($hWnd)
        })
      }
    }
    return $true
  }
  [void][Win32]::EnumWindows($cb, [IntPtr]::Zero)
  return $out
}

Write-Output "=== ANTES ==="
Get-DetubeWindows | Format-Table -AutoSize

$yt = Get-DetubeWindows | Where-Object { $_.Title -like '*YouTube*' } | Select-Object -First 1
if ($yt) {
  Write-Output "Cerrando ventana YouTube (WM_CLOSE)..."
  [void][Win32]::PostMessage($yt.Handle, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero)
  Start-Sleep -Seconds 4
  Write-Output "=== DESPUES ==="
  Get-DetubeWindows | Format-Table -AutoSize
} else {
  Write-Output "No hay ventana de YouTube."
}
