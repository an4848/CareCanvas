@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto install
py -3.11 -m venv .venv || py -3.12 -m venv .venv || python -m venv .venv || goto error
:install
set "PY=.venv\Scripts\python.exe"
if exist ".venv\ocr-ready" goto run
"%PY%" -m pip install --upgrade pip || goto error
"%PY%" -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu || goto error
"%PY%" -m pip install -r requirements.txt || goto error
"%PY%" -c "import easyocr" || goto error
echo ready>.venv\ocr-ready
:run
"%PY%" main.py %* || goto error
exit /b 0
:error
echo Check the message above. Use 64-bit Python 3.11 or 3.12 and an internet connection.
pause
exit /b 1
