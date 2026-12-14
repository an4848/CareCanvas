@echo off
setlocal
cd /d "%~dp0"
set "PY=.venv\Scripts\python.exe"
if not exist "%PY%" (
 echo Extract these files directly into the original CareCanvasOCR folder containing .venv and hybrid.py.
 exit /b 1
)
"%PY%" -c "import fastapi, uvicorn, python_multipart, dotenv" >nul 2>&1
if errorlevel 1 (
 "%PY%" -m pip install -r requirements-api.txt
 if errorlevel 1 exit /b 1
)
"%PY%" api.py
