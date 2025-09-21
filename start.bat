@echo off
echo 🚀 KPSPAMS TIRTA JAYA - Windows Startup
echo ======================================
echo.

echo 🔍 Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed!
    echo 📥 Please install Node.js from: https://nodejs.org
    pause
    exit /b 1
)

echo 🔍 Checking npm...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed!
    echo 📥 Please install npm
    pause
    exit /b 1
)

echo 📦 Installing dependencies...
if not exist "node_modules" (
    npm install
)

echo 🗄️ Initializing database...
if not exist "database\kpspams.db" (
    npm run init-db
    npm run seed
)

echo 🌟 Starting application...
echo 📊 Health check: http://localhost:3000/api/health
echo 📚 API Documentation: http://localhost:3000/api-docs
echo 🌐 Main application: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

npm start

pause
