@echo off
setlocal
cd /d "%~dp0"
set "PY=%LOCALAPPDATA%\Packages\PythonSoftwareFoundation.Python.3.11_qbz5n2kfra8p0\LocalCache\Local\GoldenEgg\phase1-env\Scripts\python.exe"
if exist ".venv\Scripts\python.exe" set "PY=.venv\Scripts\python.exe"
"%PY%" -B run_phase1.py daily --exchange NSE --research
pause
