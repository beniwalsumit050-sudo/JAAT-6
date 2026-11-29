@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo       JAAT-6 AUTO-SYNC WATCHER - LIVE STATUS
echo ========================================================

if exist scripts\.git-sync.pid (
    set /p WATCHER_PID=<scripts\.git-sync.pid
    tasklist /fi "PID eq %WATCHER_PID%" 2>NUL | find /i "%WATCHER_PID%" >NUL
    if not errorlevel 1 (
        echo STATUS: [RUNNING] Auto-Sync Watcher is ACTIVE (PID: %WATCHER_PID%)
    ) else (
        echo STATUS: [INACTIVE] Watcher PID %WATCHER_PID% is not running.
    )
) else (
    echo STATUS: [INACTIVE] Watcher is not running.
)

echo.
echo --- RECENT SYNC STATUS (scripts\git-sync-status.json) ---
if exist scripts\git-sync-status.json (
    type scripts\git-sync-status.json
) else (
    echo No sync status recorded yet.
)

echo.
echo --- RECENT LOGS (Last 15 lines of scripts\git-sync.log) ---
if exist scripts\git-sync.log (
    powershell -NoProfile -Command "Get-Content scripts\git-sync.log -Tail 15"
) else (
    echo Log file does not exist yet.
)

echo.
echo --- CURRENT GIT STATUS ---
git status -s
echo ========================================================
