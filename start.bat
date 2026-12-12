@echo off
setlocal
title ResuMatch AI — Free-First Setup & Launcher

echo ==================================================
echo   ResuMatch AI - Setting up Backend & Frontend
echo ==================================================

cd /d "%~dp0"

if not exist "backend\.venv\Scripts\python.exe" (
    echo [1/5] Creating Python virtual environment...
    python -m venv backend\.venv
    if errorlevel 1 (
        echo ERROR: Python venv creation failed.
        pause
        exit /b 1
    )
)

echo [2/5] Installing Python dependencies...
call backend\.venv\Scripts\activate.bat
pip install -r backend\requirements.txt
if errorlevel 1 (
    echo ERROR: pip install failed.
    pause
    exit /b 1
)

echo [3/5] Running backend test suite (pytest)...
pushd backend
pytest
if errorlevel 1 (
    echo ERROR: Backend tests failed.
    popd
    pause
    exit /b 1
)
popd

echo [4/5] Installing Frontend npm dependencies...
pushd frontend
if not exist "node_modules\.bin\vite.cmd" (
    call npm install
    if errorlevel 1 (
        echo ERROR: npm install failed.
        popd
        pause
        exit /b 1
    )
)
echo Running TypeScript + Vite production build check...
call npm run build
if errorlevel 1 (
    echo ERROR: Frontend build failed.
    popd
    pause
    exit /b 1
)
popd

echo [5/5] Launching FastAPI Backend (port 8000) and Vite Frontend (port 5173)...
start "ResuMatch AI Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\activate.bat && uvicorn app.main:app --reload --port 8000"
start "ResuMatch AI Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Open http://localhost:5173 in your browser!
pause
