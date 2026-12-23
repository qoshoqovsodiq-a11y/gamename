@echo off
title Sfera Kuch - Windows EXE Yig'ish
color 0E

echo ==================================================
echo   Sfera Kuch - Windows PC (.exe) tayyorlash
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [XATOLIK] Node.js topilmadi!
  echo Iltimos, https://nodejs.org saytidan Node.js LTS o'rnating
  echo va ushbu faylni qaytadan ikki marta bosing.
  echo.
  pause
  exit /b 1
)

echo [1/4] Veb-o'yin kutubxonalari o'rnatilmoqda...
cd /d "%~dp0\.."
call npm install
if errorlevel 1 goto :fail

echo.
echo [2/4] O'yin fayllari yig'ilmoqda (npm run build)...
call npm run build
if errorlevel 1 goto :fail

echo.
echo [3/4] Desktop (Electron) kutubxonalari o'rnatilmoqda...
cd /d "%~dp0"
call npm install
if errorlevel 1 goto :fail

echo.
echo [4/4] Windows .EXE fayllar yaratilmoqda...
set CSC_IDENTITY_AUTO_DISCOVERY=false
call npm run dist:win
if errorlevel 1 goto :fail

echo.
echo ==================================================
echo   TAYYOR! .EXE fayllar desktop\release papkasida!
echo ==================================================
if exist "%~dp0release" start "" "%~dp0release"
pause
exit /b 0

:fail
echo.
echo [XATOLIK] Yig'ish jarayonida muammo yuz berdi.
echo Internet aloqasini va Node.js versiyasini tekshiring.
pause
exit /b 1
