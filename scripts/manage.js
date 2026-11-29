/**
 * JAAT-6 Sync Manager CLI
 * Handles start, stop, status, and manual sync commands reliably.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

const PID_FILE = path.join(__dirname, 'git-sync.pid');
const LOG_FILE = path.join(__dirname, 'git-sync.log');
const STATUS_FILE = path.join(__dirname, 'git-sync-status.json');
const WATCHER_SCRIPT = path.join(__dirname, 'git-sync-watcher.js');

function isPidRunning(pid) {
  try {
    const stdout = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`, {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore']
    });
    return stdout.includes(String(pid));
  } catch (e) {
    try {
      process.kill(pid, 0);
      return true;
    } catch (err) {
      return false;
    }
  }
}

function getRunningPid() {
  if (fs.existsSync(PID_FILE)) {
    try {
      const pidStr = fs.readFileSync(PID_FILE, 'utf8').trim();
      const pid = parseInt(pidStr, 10);
      if (pid && isPidRunning(pid)) {
        return pid;
      }
      // Stale PID file
      fs.unlinkSync(PID_FILE);
    } catch (e) {}
  }
  return null;
}

const command = process.argv[2] || 'status';

switch (command) {
  case 'start': {
    console.log('========================================================');
    console.log('       JAAT-6 AUTO-SYNC WATCHER - LAUNCHER');
    console.log('========================================================');

    const runningPid = getRunningPid();
    if (runningPid) {
      console.log(`[INFO] Auto-sync watcher is ALREADY RUNNING (PID: ${runningPid}).`);
      console.log('Use status_git_sync.bat to inspect, or stop_git_sync.bat to stop.');
      process.exit(0);
    }

    console.log('Starting JAAT-6 Auto-Sync Watcher in the background...');
    const child = spawn(process.execPath, [WATCHER_SCRIPT], {
      cwd: PROJECT_ROOT,
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    });
    child.unref();

    // Wait briefly for PID file
    setTimeout(() => {
      const newPid = getRunningPid();
      if (newPid) {
        console.log(`[SUCCESS] Watcher started in background (PID: ${newPid}).`);
        console.log('It will automatically commit and push any changes you make in JAAT-6.');
        console.log(`Log file: ${path.relative(PROJECT_ROOT, LOG_FILE)}`);
      } else {
        console.log(`[SUCCESS] Watcher process spawned (PID: ${child.pid}).`);
        console.log(`Check ${path.relative(PROJECT_ROOT, LOG_FILE)} for live logs.`);
      }
      console.log('========================================================');
      process.exit(0);
    }, 1200);
    break;
  }

  case 'stop': {
    console.log('========================================================');
    console.log('       JAAT-6 AUTO-SYNC WATCHER - STOPPER');
    console.log('========================================================');

    const runningPid = getRunningPid();
    if (!runningPid) {
      console.log('[INFO] No active Auto-Sync Watcher is currently running.');
      if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);
      process.exit(0);
    }

    console.log(`Stopping Auto-Sync Watcher process (PID: ${runningPid})...`);
    try {
      execSync(`taskkill /F /PID ${runningPid}`, { stdio: 'ignore' });
      console.log('[SUCCESS] Auto-Sync Watcher stopped cleanly.');
    } catch (e) {
      try {
        process.kill(runningPid, 'SIGKILL');
        console.log('[SUCCESS] Auto-Sync Watcher killed.');
      } catch (err) {
        console.log(`[WARN] Could not stop process: ${err.message}`);
      }
    }

    if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);
    console.log('========================================================');
    break;
  }

  case 'status': {
    console.log('========================================================');
    console.log('       JAAT-6 AUTO-SYNC WATCHER - LIVE STATUS');
    console.log('========================================================');

    const runningPid = getRunningPid();
    if (runningPid) {
      console.log(`STATUS: [RUNNING] Auto-Sync Watcher is ACTIVE (PID: ${runningPid})`);
    } else {
      console.log('STATUS: [INACTIVE] Auto-Sync Watcher is NOT running.');
      console.log('        Run start_git_sync.bat to start automatic syncing.');
    }

    console.log('\n--- RECENT STATUS METRICS ---');
    if (fs.existsSync(STATUS_FILE)) {
      try {
        const status = JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8'));
        console.log(`State:        ${status.state || 'N/A'}`);
        console.log(`Last Sync:    ${status.lastSyncTime || 'N/A'}`);
        console.log(`Commit Hash:  ${status.lastCommitHash || 'N/A'}`);
        console.log(`Message:      ${status.message || 'N/A'}`);
      } catch (e) {
        console.log('Could not parse status JSON.');
      }
    } else {
      console.log('No sync operations recorded yet.');
    }

    console.log('\n--- RECENT LOG ENTRIES ---');
    if (fs.existsSync(LOG_FILE)) {
      try {
        const lines = fs.readFileSync(LOG_FILE, 'utf8').trim().split('\n');
        const recent = lines.slice(-8);
        recent.forEach((l) => console.log(l));
      } catch (e) {
        console.log('Could not read log file.');
      }
    } else {
      console.log('Log file does not exist yet.');
    }

    console.log('\n--- CURRENT GIT STATUS ---');
    try {
      const gitStatus = execSync('git status -s', { cwd: PROJECT_ROOT, encoding: 'utf8' }).trim();
      console.log(gitStatus || '(Working tree clean - no untracked/modified files)');
    } catch (e) {
      console.log('Git error: ' + e.message);
    }

    console.log('========================================================');
    break;
  }

  case 'sync': {
    console.log('========================================================');
    console.log('       JAAT-6 AUTO-SYNC - IMMEDIATE SYNC NOW');
    console.log('========================================================');
    try {
      execSync(`"${process.execPath}" "${WATCHER_SCRIPT}" --once`, {
        cwd: PROJECT_ROOT,
        stdio: 'inherit'
      });
    } catch (e) {
      console.error('Sync failed:', e.message);
    }
    console.log('========================================================');
    break;
  }

  default:
    console.log(`Unknown command: ${command}. Use start, stop, status, or sync.`);
}
