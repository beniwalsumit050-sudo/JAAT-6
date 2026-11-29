@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo       JAAT-6 AUTO-SYNC WATCHER - STOPPER
echo ========================================================

if not exist scripts\.git-sync.pid (
    echo [INFO] No active watcher PID file found.
    echo Searching for any running git-sync-watcher node processes...
    wmic process where "commandline like '%%git-sync-watcher.js%%'" call terminate >NUL 2>&1
    echo Done.
    goto :EOF
)

set /p WATCHER_PID=<scripts\.git-sync.pid

if "%WATCHER_PID%"=="" (
    echo [INFO] PID file empty. Removing.
    del scripts\.git-sync.pid >NUL 2>&1
    goto :EOF
)

tasklist /fi "PID eq %WATCHER_PID%" 2>NUL | find /i "%WATCHER_PID%" >NUL
if not errorlevel 1 (
    echo Terminating Auto-Sync Watcher process (PID: %WATCHER_PID%)...
    taskkill /F /PID %WATCHER_PID% >NUL 2>&1
    echo [SUCCESS] Auto-Sync Watcher stopped.
) else (
    echo [INFO] Process %WATCHER_PID% was not running.
)

if exist scripts\.git-sync.pid del scripts\.git-sync.pid >NUL 2>&1
echo ========================================================
