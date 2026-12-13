$ErrorActionPreference = "Stop"
Set-Location "$PSScriptRoot\backend"
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
& ".\venv\Scripts\Activate.ps1"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8013 --reload
