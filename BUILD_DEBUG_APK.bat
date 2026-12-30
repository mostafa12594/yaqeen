@echo off
setlocal
cd /d "%~dp0"
echo ========================================
echo  Yaqeen - Build debug APK
 echo ========================================
where node >nul 2>nul || (echo Install Node.js 22 LTS first.& pause & exit /b 1)
call npm install || goto :error
call npm run build || goto :error
if not exist "android\app\build.gradle" (
  echo Android project missing. Run SETUP_ANDROID.bat first.
  goto :error
)
call npx cap sync android || goto :error
if not exist "android\local.properties" (
  echo Android SDK path is not configured. Open the android folder in Android Studio once, let Gradle sync, then retry.
  call npx cap open android
  goto :error
)
pushd android
call gradlew.bat assembleDebug
if errorlevel 1 (popd & goto :error)
popd
echo.
echo APK created at:
echo android\app\build\outputs\apk\debug\app-debug.apk
pause
exit /b 0
:error
echo.
echo APK build did not complete. Check Android Studio and SDK setup.
pause
exit /b 1
