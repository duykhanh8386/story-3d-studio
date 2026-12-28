@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "STUDIO3D_DATA_DIR=%~dp0local_data"
set "TEMP=%~dp0local_data\tmp"
set "TMP=%~dp0local_data\tmp"
set "TMPDIR=%~dp0local_data\tmp"
if not exist "%TEMP%" mkdir "%TEMP%"
"d:\DuyKhanh\phoma\video\.venv\Scripts\python.exe" -u "%~dp0server.py" --port 8790 --open
pause
