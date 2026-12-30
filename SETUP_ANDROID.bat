@echo off
setlocal
cd /d "%~dp0"
echo ========================================
echo  Yaqeen - Android project setup
echo ========================================
where node >nul 2>nul || (echo Node.js is not installed. Install Node.js 22 LTS first.& pause & exit /b 1)
where npm >nul 2>nul || (echo npm is not available.& pause & exit /b 1)
echo [1/4] Installing project packages...
call npm install || goto :error
echo [2/4] Building the web app...
call npm run build || goto :error
if not exist "android\app\build.gradle" (
  echo [3/4] Creating Android platform...
  call npx cap add android || goto :error
) else (
  echo [3/4] Android platform already exists.
)
echo [4/4] Syncing the Android project...
call npx cap sync android || goto :error
echo.
echo Setup complete. Opening Android Studio...
call npx cap open android
pause
exit /b 0
:error
echo.
echo Setup failed. Read the error above, then try again.
pause
exit /b 1
