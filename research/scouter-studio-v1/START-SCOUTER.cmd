@echo off
setlocal
cd /d "%~dp0"
if not exist "Scouter-Studio.html" (
 echo Extract the whole ZIP into a new folder first.
 pause
 exit /b 1
)
start "" "%CD%\Scouter-Studio.html"
