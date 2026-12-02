@echo off
cd /d "%~dp0"
set "SHIM_BUNDLED_PY=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\python\python.exe"
if exist "%SHIM_BUNDLED_PY%" (
  "%SHIM_BUNDLED_PY%" serve.py
  exit /b
)
where py.exe >nul 2>&1
if not errorlevel 1 (
  py -3 serve.py
  exit /b
)
where python.exe >nul 2>&1
if not errorlevel 1 (
  python serve.py
  exit /b
)
echo Python 3 is required. Then open http://127.0.0.1:8426/ in your browser.
pause
