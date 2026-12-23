@echo off
title Sfera Kuch - Android APK Yig'ish
color 0A

echo ==================================================
echo   Sfera Kuch - Android telefon (.apk) tayyorlash
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [XATOLIK] Node.js topilmadi!
  echo https://nodejs.org saytidan Node.js LTS o'rnating va qayta urining.
  echo.
  pause
  exit /b 1
)

where java >nul 2>nul
if errorlevel 1 (
  echo [XATOLIK] Java (JDK 21) topilmadi!
  echo Android Studio yoki Temurin JDK 21 o'rnating va qayta urining.
  echo (Oson yo'l: GitHub Actions orqali build-android-apk.yml ni ishga tushiring.)
  echo.
  pause
  exit /b 1
)

echo [1/5] Veb-o'yin kutubxonalari o'rnatilmoqda...
cd /d "%~dp0\.."
call npm install
if errorlevel 1 goto :fail

echo.
echo [2/5] O'yin fayllari yig'ilmoqda (npm run build)...
call npm run build
if errorlevel 1 goto :fail

echo.
echo [3/5] Android (Capacitor) kutubxonalari o'rnatilmoqda...
cd /d "%~dp0"
call npm install
if errorlevel 1 goto :fail

echo.
echo [4/5] Android loyihasi sinxronlanmoqda...
if not exist "%~dp0android" (
  call npx cap add android
  if errorlevel 1 goto :fail
)
call npx cap sync android
if errorlevel 1 goto :fail

echo.
echo [5/5] Haqiqiy Sfera-Kuch-Offline.apk yig'ilmoqda...
cd /d "%~dp0android"
call gradlew.bat assembleDebug
if errorlevel 1 goto :fail

if not exist "%~dp0release" mkdir "%~dp0release"
copy /Y "%~dp0android\app\build\outputs\apk\debug\app-debug.apk" "%~dp0release\Sfera-Kuch-Offline.apk" >nul
if errorlevel 1 goto :fail

echo.
echo ==================================================
echo   TAYYOR! APK fayl: mobile\release\Sfera-Kuch-Offline.apk
echo ==================================================
if exist "%~dp0release" start "" "%~dp0release"
pause
exit /b 0

:fail
echo.
echo [XATOLIK] APK yig'ishda muammo yuz berdi.
echo JDK 21, Android SDK va internet aloqasini tekshiring.
pause
exit /b 1
