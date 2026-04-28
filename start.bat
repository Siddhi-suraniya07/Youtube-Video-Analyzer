@echo off
REM YouTube Video Analyzer - Windows Startup Script

echo ==================================================
echo YouTube Video Analyzer - Starting Up
echo ==================================================
echo.

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo Python is not installed. Please install Python 3.9+
    pause
    exit /b 1
)

REM Check Node
node --version >nul 2>&1
if errorlevel 1 (
    echo Node.js is not installed. Please install Node.js 18+
    pause
    exit /b 1
)

echo Starting Backend Server...
cd backend

REM Create virtual environment if it doesn't exist
if not exist "venv" (
    echo Creating Python virtual environment...
    python -m venv venv
)

REM Activate virtual environment
call venv\Scripts\activate.bat

REM Install dependencies
echo Installing Python dependencies...
pip install -r requirements.txt -q

REM Create required directories
if not exist "chroma_db" mkdir chroma_db
if not exist "instance" mkdir instance

REM Start backend in new window
echo Starting Flask server on http://localhost:5000
start "Backend Server" python run.py
cd ..

echo.
echo Starting Frontend Server...
cd ..

REM Install dependencies if needed
if not exist "node_modules" (
    echo Installing Node.js dependencies...
    npm install
)

REM Start frontend in new window
echo Starting Vite dev server on http://localhost:5173
start "Frontend Server" npm run dev

echo.
echo ==================================================
echo YouTube Video Analyzer is running!
echo ==================================================
echo.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5000
echo Health:   http://localhost:5000/api/health
echo.
echo Close the terminal windows to stop the services
echo ==================================================

pause
