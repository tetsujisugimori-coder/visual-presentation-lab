@echo off
setlocal
if not exist "%~dp0Scouter-Studio-V6.html" (
  echo Extract all files to a new folder first.
  pause
  exit /b 1
)
start "" "%~dp0Scouter-Studio-V6.html"
