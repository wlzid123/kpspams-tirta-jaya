@echo off
echo 🚀 KPSPAMS TIRTA JAYA - Windows Deployment Setup
echo ================================================
echo.

echo 📋 Persiapan untuk deploy aplikasi agar bisa diakses semua orang
echo.

echo 🔍 Mengecek Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js tidak ditemukan!
    echo 📥 Silakan install Node.js dari: https://nodejs.org
    pause
    exit /b 1
)
echo ✅ Node.js tersedia

echo 🔍 Mengecek npm...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm tidak ditemukan!
    echo 📥 Silakan install Node.js dari: https://nodejs.org
    pause
    exit /b 1
)
echo ✅ npm tersedia
echo.

echo ⚙️  Menyiapkan konfigurasi Railway...
echo.

REM Create railway.toml
echo [build] > railway.toml
echo builder = "NIXPACKS" >> railway.toml
echo. >> railway.toml
echo [deploy] >> railway.toml
echo healthcheckPath = "/api/health" >> railway.toml
echo healthcheckTimeout = 100 >> railway.toml
echo restartPolicyType = "ON_FAILURE" >> railway.toml
echo restartPolicyMaxRetries = 10 >> railway.toml
echo. >> railway.toml
echo [services.api] >> railway.toml
echo name = "kpspams-tirta-jaya" >> railway.toml
echo ✅ Created railway.toml
echo.

REM Create .env file
echo # Railway Environment Variables > .env
echo NODE_ENV=production >> .env
echo JWT_SECRET=kpspams-tirta-jaya-secret-key-%random% >> .env
echo CORS_ORIGIN=* >> .env
echo. >> .env
echo # Database will be auto-configured by Railway >> .env
echo ✅ Created .env file
echo.

REM Update database config for PostgreSQL
echo const { Pool } = require('pg'); > database\config.js
echo. >> database\config.js
echo const pool = new Pool({ >> database\config.js
echo   connectionString: process.env.DATABASE_URL, >> database\config.js
echo   ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false >> database\config.js
echo }); >> database\config.js
echo. >> database\config.js
echo // Test database connection >> database\config.js
echo pool.on('connect', () => { >> database\config.js
echo   console.log('✅ Connected to PostgreSQL database'); >> database\config.js
echo }); >> database\config.js
echo. >> database\config.js
echo pool.on('error', (err) => { >> database\config.js
echo   console.error('❌ Database connection error:', err); >> database\config.js
echo }); >> database\config.js
echo. >> database\config.js
echo const dbHelpers = { >> database\config.js
echo   run: (sql, params = []) => { >> database\config.js
echo     return new Promise((resolve, reject) => { >> database\config.js
echo       pool.query(sql, params, (err, result) => { >> database\config.js
echo         if (err) reject(err); >> database\config.js
echo         else resolve({ id: result.insertId, changes: result.affectedRows }); >> database\config.js
echo       }); >> database\config.js
echo     }); >> database\config.js
echo   }, >> database\config.js
echo. >> database\config.js
echo   get: (sql, params = []) => { >> database\config.js
echo     return new Promise((resolve, reject) => { >> database\config.js
echo       pool.query(sql, params, (err, result) => { >> database\config.js
echo         if (err) reject(err); >> database\config.js
echo         else resolve(result.rows[0]); >> database\config.js
echo       }); >> database\config.js
echo     }); >> database\config.js
echo   }, >> database\config.js
echo. >> database\config.js
echo   all: (sql, params = []) => { >> database\config.js
echo     return new Promise((resolve, reject) => { >> database\config.js
echo       pool.query(sql, params, (err, result) => { >> database\config.js
echo         if (err) reject(err); >> database\config.js
echo         else resolve(result.rows); >> database\config.js
echo       }); >> database\config.js
echo     }); >> database\config.js
echo   } >> database\config.js
echo }; >> database\config.js
echo. >> database\config.js
echo module.exports = { db: pool, dbHelpers }; >> database\config.js
echo ✅ Updated database configuration for PostgreSQL
echo.

REM Create deploy script
echo @echo off > deploy.bat
echo echo 🚀 Deploying KPSPAMS TIRTA JAYA to Railway... >> deploy.bat
echo echo. >> deploy.bat
echo echo 📥 Installing Railway CLI... >> deploy.bat
echo powershell -Command "iwr https://railway.app/install.sh -useb | iex" >> deploy.bat
echo. >> deploy.bat
echo echo 🔐 Please login to Railway: >> deploy.bat
echo railway login >> deploy.bat
echo. >> deploy.bat
echo echo 🗄️ Adding PostgreSQL database... >> deploy.bat
echo railway add postgresql >> deploy.bat
echo. >> deploy.bat
echo echo 📤 Deploying application... >> deploy.bat
echo railway up >> deploy.bat
echo. >> deploy.bat
echo echo ✅ Deployment completed! >> deploy.bat
echo echo 🌐 Your application will be available at: https://your-app.railway.app >> deploy.bat
echo echo 📊 Health check: https://your-app.railway.app/api/health >> deploy.bat
echo ✅ Created deploy.bat script
echo.

echo 🎉 Setup completed successfully!
echo.
echo 📋 LANGKAH SELANJUTNYA:
echo ================================================
echo.
echo 1. Install Git (opsional):
echo    Download dari: https://git-scm.com/download/win
echo.
echo 2. Deploy ke Railway:
echo    Jalankan: deploy.bat
echo    Atau manual:
echo    - Install Railway CLI: https://docs.railway.app/develop/cli
echo    - Login: railway login
echo    - Deploy: railway up
echo.
echo 3. Setup Admin User:
echo    Setelah deploy, akses aplikasi dan buat user admin
echo.
echo 4. Test Aplikasi:
echo    - Health check: https://your-app.railway.app/api/health
echo    - Login: https://your-app.railway.app/api/auth/login
echo.
echo ✅ Aplikasi KPSPAMS TIRTA JAYA siap diakses semua orang!
echo.
echo 🌐 Setelah deploy, semua orang bisa mengakses aplikasi melalui:
echo    - Web Browser: https://your-app.railway.app
echo    - Mobile: https://your-app.railway.app (PWA ready)
echo    - API: https://your-app.railway.app/api/*
echo.
pause
