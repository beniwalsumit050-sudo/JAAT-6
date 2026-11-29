@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo       JAAT-6 AUTO-SYNC WATCHER - LAUNCHER
echo ========================================================

if exist scripts\.git-sync.pid (
    set /p WATCHER_PID=<scripts\.git-sync.pid
    tasklist /fi "PID eq %WATCHER_PID%" 2>NUL | find /i "%WATCHER_PID%" >NUL
    if not errorlevel 1 (
        echo [INFO] Auto-sync watcher is ALREADY running (PID: %WATCHER_PID%).
        echo Use status_git_sync.bat to inspect, or stop_git_sync.bat to terminate.
        goto :EOF
    ) else (
        del scripts\.git-sync.pid >NUL 2>&1
    )
)

echo Starting JAAT-6 Auto-Sync Watcher in background...
start "JAAT-6 Git Auto-Sync" /min cmd /c "node scripts\git-sync-watcher.js"

timeout /t 2 /nobreak >NUL

if exist scripts\.git-sync.pid (
    set /p NEW_PID=<scripts\.git-sync.pid
    echo [SUCCESS] Auto-sync watcher started successfully (PID: %NEW_PID%).
    echo It is now monitoring your project for file changes.
    echo Log file: scripts\git-sync.log
) else (
    echo [NOTICE] Watcher launched. Check scripts\git-sync.log for output.
)

echo ========================================================
