@echo off
setlocal EnableExtensions
title Oh My Stream - Local Web App
cd /d "%~dp0"

set "NODE_BIN="
if exist "%~dp0runtime\node.exe" (
  set "NODE_BIN=%~dp0runtime\node.exe"
) else (
  where node >nul 2>nul
  if not errorlevel 1 (
    set "NODE_BIN=node"
  )
)

if "%NODE_BIN%"=="" (
  echo [OMS Error] Node.js tidak ditemukan di komputer ini atau folder runtime\node.exe.
  echo Silakan install Node.js LTS dari https://nodejs.org atau gunakan paket portabel OMS.
  pause
  exit /b 1
)

if not exist "%~dp0dist-server\server.mjs" goto :build_missing
if not exist "%~dp0dist\index.html" goto :build_missing
goto :start_oms

:build_missing
where npm >nul 2>nul
if errorlevel 1 (
  echo [OMS Error] File build produksi tidak ditemukan dan npm tidak tersedia.
  echo Pastikan folder dist dan dist-server sudah tersedia sebelum menjalankan Start OMS.bat.
  pause
  exit /b 1
)
echo [OMS] Build produksi belum tersedia. Menjalankan build otomatis...
call npm run build:prod
if errorlevel 1 (
  echo [OMS Error] Gagal membangun aplikasi Oh My Stream. Periksa output di atas.
  pause
  exit /b 1
)

:start_oms
"%NODE_BIN%" "%~dp0scripts\launch-oms.mjs"
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
  echo.
  echo [OMS Error] Oh My Stream berhenti dengan kode %EXIT_CODE%.
  echo Silakan periksa file logs\oms.log untuk melihat detail error.
  pause
)

exit /b %EXIT_CODE%
