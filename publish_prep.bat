@echo off
setlocal
title ResuMatch AI — Pre-Deploy Check & GitHub Push

cd /d "%~dp0"

echo [1/4] Verifying backend tests...
call backend\.venv\Scripts\activate.bat
pushd backend
pytest
if errorlevel 1 (
    echo ERROR: Backend tests failed. Fix errors before deploying.
    popd
    pause
    exit /b 1
)
popd

echo [2/4] Verifying frontend TypeScript + Vite build...
pushd frontend
call npm run build
if errorlevel 1 (
    echo ERROR: Frontend build failed. Fix errors before deploying.
    popd
    pause
    exit /b 1
)
popd

echo [3/4] Preparing Git commit...
if not exist ".git" (
    git init
    git branch -M main
)
git add .
git commit -m "Deploy-ready ResuMatch AI"

echo [4/4] Push to GitHub:
set /p REPO_URL=Paste your empty GitHub repo URL (e.g. https://github.com/user/resumatch-ai.git): 
if "%REPO_URL%"=="" (
    echo No URL entered. Run: git remote add origin YOUR_URL ^&^& git push -u origin main
    pause
    exit /b 0
)

git remote remove origin 2>nul
git remote add origin "%REPO_URL%"
git push -u origin main

echo.
echo Pushed! Next:
echo 1. On https://render.com -> New + -> Blueprint -> select this repo (deploys backend + DB from render.yaml)
echo 2. On https://vercel.com -> Add New Project -> Root Directory: frontend -> Env: VITE_API_BASE_URL=your Render URL
pause
