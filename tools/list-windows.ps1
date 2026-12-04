Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class Win32List {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder sb, int max);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
}
"@
$proc = Get-Process detube -ErrorAction SilentlyContinue
if (-not $proc) { Write-Output "Sin proceso detube"; exit }
$pids = @($proc | ForEach-Object { [uint32]$_.Id })
$out = New-Object System.Collections.ArrayList
$cb = [Win32List+EnumWindowsProc]{
  param($hWnd, $lParam)
  $pid2 = [uint32]0
  [void][Win32List]::GetWindowThreadProcessId($hWnd, [ref]$pid2)
  if ($pids -contains $pid2) {
    $sb = New-Object System.Text.StringBuilder 512
    [void][Win32List]::GetWindowText($hWnd, $sb, 512)
    $title = $sb.ToString()
    if ($title) {
      [void]$out.Add([pscustomobject]@{ Title = $title; Visible = [Win32List]::IsWindowVisible($hWnd) })
    }
  }
  return $true
}
[void][Win32List]::EnumWindows($cb, [IntPtr]::Zero)
$out | Format-Table -AutoSize
