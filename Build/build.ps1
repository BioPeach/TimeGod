$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$target = '掌控时间的神.exe'
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/out:$target" /win32icon:Build\clock.ico /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.Security.dll Build\Clock.cs
if ($LASTEXITCODE) {throw 'Compile failed'}
