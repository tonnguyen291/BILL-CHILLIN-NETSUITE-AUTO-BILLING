@echo off
title CHAOS DTC BILLING SYSTEM 🏎️

echo 🏎️  Starting CHAOS DTC BILLING SYSTEM...

:: Check for Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python is not installed. Please install Python 3.9+ and add it to PATH.
    pause
    exit /b
)

:: Check for Node
cmd /c npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js (LTS).
    pause
    exit /b
)

:: Setup Backend
echo 🔧 Setting up Backend...
cd backend
if not exist venv (
    echo    Creating virtual environment...
    python -m venv venv
)

:: Activate venv (Standard Windows path)
call venv\Scripts\activate

echo    Installing dependencies...
pip install -r requirements.txt

:: Check for API Key
if "%GEMINI_API_KEY%"=="" (
    set /p KEY="🔑 Enter your Gemini API Key: "
    set GEMINI_API_KEY=%KEY%
    setx GEMINI_API_KEY "%KEY%"
)

:: Start Backend in new window
echo 🚀 Starting Backend on port 8000...
start "CHAOS Backend" cmd /k "call venv\Scripts\activate && uvicorn main:app --reload --port 8000"

:: Setup Frontend
cd ..\frontend
echo 🔧 Setting up Frontend...
if not exist node_modules (
    echo    Installing npm packages (this might take a minute)...
    call npm install
)

:: Start Frontend in new window
echo 🚀 Starting Frontend on port 5174...
start "CHAOS Frontend" cmd /k "npm run dev -- --port 5174"

echo ✅ System is running!
echo 👉 Open http://localhost:5174
pause
