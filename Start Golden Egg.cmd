@echo off
setlocal
cd /d "%~dp0"
set "PY=%LOCALAPPDATA%\Packages\PythonSoftwareFoundation.Python.3.11_qbz5n2kfra8p0\LocalCache\Local\GoldenEgg\phase1-env\Scripts\python.exe"
if exist ".venv\Scripts\python.exe" set "PY=.venv\Scripts\python.exe"
if not exist "%PY%" (
 echo The Python environment is missing. See README.md
 pause
 exit /b 1
)
if not exist "public\app.js" (
 call npm run build
 if errorlevel 1 exit /b 1
)
"%PY%" -c "from urllib.request import urlopen; import json; d=json.load(urlopen('http://127.0.0.1:8473/api/lab',timeout=2)); assert 'basket' in d and 'archive' in d" 2>nul
if not errorlevel 1 (
 start "" "http://127.0.0.1:8473/"
 exit /b
)
echo Golden Egg - local research simulation
echo Keep this window open. Press Ctrl+C to stop the service.
set "EGG_OPEN=1"
"%PY%" -B app.py
if errorlevel 1 pause
