@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo       JAAT-6 AUTO-SYNC - IMMEDIATE SYNC NOW
echo ========================================================
echo Triggering immediate commit and push to GitHub...

node scripts\git-sync-watcher.js --once

echo.
echo ========================================================
pause
