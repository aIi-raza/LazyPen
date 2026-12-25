# Creates "LazyPen" shortcuts on the Desktop and in the Start menu.
# They open the tool in its own app window using Microsoft Edge (or Chrome).
$dir  = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$html = Join-Path $dir 'LazyPen.html'
$icon = Join-Path $dir 'windows\icon.ico'
$browser = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe' -ErrorAction SilentlyContinue).'(default)'
if (-not $browser) { $browser = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe' -ErrorAction SilentlyContinue).'(default)' }
if (-not $browser) { Write-Host 'Could not find Microsoft Edge or Google Chrome.'; exit 1 }
$url = 'file:///' + (($html -replace '\\','/') -replace ' ','%20')
$ws = New-Object -ComObject WScript.Shell
$places = @([Environment]::GetFolderPath('Desktop'), (Join-Path ([Environment]::GetFolderPath('StartMenu')) 'Programs'))
foreach ($p in $places) {
  $lnk = $ws.CreateShortcut((Join-Path $p 'LazyPen.lnk'))
  $lnk.TargetPath = $browser
  $lnk.Arguments = "--app=`"$url`""
  $lnk.IconLocation = $icon
  $lnk.WorkingDirectory = $dir
  $lnk.Description = 'LazyPen'
  $lnk.Save()
}
# Windows remembers old icons; this makes it read them again
try { & "$env:SystemRoot\System32\ie4uinit.exe" -show } catch {}
Write-Host ''
Write-Host 'Done! "LazyPen" is now on your Desktop and in the Start menu.'
Write-Host 'Tip: open it from the Start menu, then right-click its taskbar icon > Pin to taskbar.'
Write-Host 'Keep this folder where it is - the shortcut points to it.'
