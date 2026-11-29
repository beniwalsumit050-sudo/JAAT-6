/**
 * JAAT-6 Automated Git Sync Watcher
 * ---------------------------------
 * Monitors the JAAT-6 project for file changes, debounces rapid edits,
 * stages modified/added/deleted files (respecting .gitignore),
 * creates meaningful timestamped commits, and pushes safely to GitHub main branch.
 *
 * Excludes: node_modules, dist, .git, .env*, logs, scratch, temporary files.
 * Zero external dependencies: uses native Node.js fs, path, and child_process.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

const LOG_FILE = path.join(__dirname, 'git-sync.log');
const STATUS_FILE = path.join(__dirname, 'git-sync-status.json');
const PID_FILE = path.join(__dirname, 'git-sync.pid');

const DEBOUNCE_MS = 15000; // 15 seconds quiet period after last change
const REMOTE_NAME = 'origin';
const BRANCH_NAME = 'main';

// Directories and files to watch relative to PROJECT_ROOT
const WATCH_TARGETS = [
  'src',
  'public',
  'index.html',
  'package.json',
  'package-lock.json',
  'vite.config.js',
  'netlify.toml',
  'README.md',
  '.gitignore'
];

// Patterns and paths to strictly ignore
const IGNORED_PATTERNS = [
  /[\\/]\.git([\\/]|$)/i,
  /[\\/]node_modules([\\/]|$)/i,
  /[\\/]dist([\\/]|$)/i,
  /[\\/]\.netlify([\\/]|$)/i,
  /[\\/]scratch([\\/]|$)/i,
  /[\\/]qa_evidence([\\/]|$)/i,
  /[\\/]scripts[\\/].*\.log$/i,
  /[\\/]scripts[\\/].*\.json$/i,
  /[\\/]scripts[\\/]git-sync\.pid$/i,
  /\.env(\..+)?$/i,
  /\.tmp$/i,
  /\.log$/i
];

function log(message, level = 'INFO') {
  const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const formatted = `[${timestamp}] [${level}] ${message}`;
  console.log(formatted);
  try {
    fs.appendFileSync(LOG_FILE, formatted + '\n', 'utf8');
  } catch (err) {
    console.error('Failed to write log file:', err.message);
  }
}

function updateStatus(status) {
  try {
    const payload = {
      timestamp: new Date().toISOString(),
      ...status
    };
    fs.writeFileSync(STATUS_FILE, JSON.stringify(payload, null, 2), 'utf8');
  } catch (err) {
    // Non-fatal status write error
  }
}

function runGit(command) {
  try {
    const output = execSync(`git ${command}`, {
      cwd: PROJECT_ROOT,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    });
    return { success: true, output: output ? output.trim() : '' };
  } catch (err) {
    const stderr = err.stderr ? err.stderr.trim() : err.message;
    return { success: false, error: stderr, output: err.stdout ? err.stdout.trim() : '' };
  }
}

function isIgnored(filepath) {
  return IGNORED_PATTERNS.some((pattern) => pattern.test(filepath));
}

function getChangedFiles() {
  const statusRes = runGit('status --porcelain');
  if (!statusRes.success || !statusRes.output) {
    return [];
  }
  return statusRes.output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function performSync(triggerReason = 'Automatic change detected') {
  log(`--- Starting Git Sync cycle (${triggerReason}) ---`);
  updateStatus({ state: 'syncing', message: 'Analyzing local repository changes...' });

  // 1. Verify git repository and remote
  const remoteRes = runGit(`remote get-url ${REMOTE_NAME}`);
  if (!remoteRes.success) {
    log(`Sync aborted: Remote '${REMOTE_NAME}' not found. Error: ${remoteRes.error}`, 'ERROR');
    updateStatus({ state: 'error', message: `Remote '${REMOTE_NAME}' not configured.` });
    return false;
  }

  // 2. Check for working tree changes
  const changedLines = getChangedFiles();
  if (changedLines.length === 0) {
    log('No unstaged or staged changes detected in repository. Skipping commit.');
    updateStatus({
      state: 'idle',
      message: 'Clean repository - no changes to sync.',
      lastChecked: new Date().toISOString()
    });
    return true;
  }

  log(`Detected ${changedLines.length} changed file(s):`);
  changedLines.slice(0, 10).forEach((l) => log(`  ${l}`));
  if (changedLines.length > 10) {
    log(`  ... and ${changedLines.length - 10} more files`);
  }

  // 3. Stage changes safely (respecting .gitignore)
  log('Staging changes with git add -A ...');
  const addRes = runGit('add -A');
  if (!addRes.success) {
    log(`Failed to stage changes: ${addRes.error}`, 'ERROR');
    updateStatus({ state: 'error', message: `Staging error: ${addRes.error}` });
    return false;
  }

  // Verify staged status
  const stagedChanges = getChangedFiles();
  if (stagedChanges.length === 0) {
    log('All detected changes were ignored by .gitignore rules. No commit needed.');
    updateStatus({ state: 'idle', message: 'No trackable changes after applying .gitignore.' });
    return true;
  }

  // 4. Generate timestamped, descriptive commit message
  const now = new Date();
  const dateStr = now.toISOString().replace('T', ' ').substring(0, 19);
  const fileSummary = stagedChanges
    .slice(0, 5)
    .map((line) => line.replace(/^..\s*/, ''))
    .join(', ');
  const moreCount = stagedChanges.length > 5 ? ` (+${stagedChanges.length - 5} more)` : '';
  const commitMsg = `feat(jaat-6): update game assets and systems [${dateStr}]\n\nUpdated: ${fileSummary}${moreCount}`;

  // 5. Commit changes
  log('Committing changes...');
  const commitRes = runGit(`commit -m "${commitMsg.replace(/"/g, '\\"')}"`);
  if (!commitRes.success) {
    log(`Commit failed: ${commitRes.error}`, 'ERROR');
    updateStatus({ state: 'error', message: `Commit error: ${commitRes.error}` });
    return false;
  }

  // Retrieve new commit hash
  const revRes = runGit('rev-parse --short HEAD');
  const commitHash = revRes.success ? revRes.output : 'HEAD';
  log(`Created commit ${commitHash} successfully.`);

  // 6. Safe pull/rebase before pushing to protect remote history
  log(`Fetching latest remote refs from ${REMOTE_NAME}/${BRANCH_NAME}...`);
  const fetchRes = runGit(`fetch ${REMOTE_NAME} ${BRANCH_NAME}`);
  if (fetchRes.success) {
    const rebaseRes = runGit(`rebase ${REMOTE_NAME}/${BRANCH_NAME}`);
    if (!rebaseRes.success) {
      log(`Rebase warning: ${rebaseRes.error}. Aborting rebase to preserve local changes safely.`, 'WARN');
      runGit('rebase --abort');
    }
  } else {
    log(`Fetch notice: ${fetchRes.error || 'Fetch completed with info'}`);
  }

  // 7. Push to GitHub
  log(`Pushing commit ${commitHash} to ${REMOTE_NAME}/${BRANCH_NAME}...`);
  const pushRes = runGit(`push ${REMOTE_NAME} ${BRANCH_NAME}`);
  if (!pushRes.success) {
    log(`Push encountered an issue: ${pushRes.error}`, 'WARN');
    log('Local commit is preserved safely on branch main. It will be pushed in the next sync cycle.', 'WARN');
    updateStatus({
      state: 'push_failed',
      lastCommitHash: commitHash,
      message: `Local commit ${commitHash} created, but push failed: ${pushRes.error}`
    });
    return false;
  }

  log(`SUCCESS: Commit ${commitHash} pushed to ${REMOTE_NAME}/${BRANCH_NAME}.`);
  log('Netlify build webhook will automatically trigger continuous deployment.');
  updateStatus({
    state: 'synced',
    lastSyncTime: new Date().toISOString(),
    lastCommitHash: commitHash,
    commitMessage: commitMsg.split('\n')[0],
    changedFilesCount: stagedChanges.length,
    message: `Successfully committed and pushed ${commitHash} to GitHub.`
  });

  return true;
}

// Watcher Mode
function startWatcher() {
  // Check PID file
  if (fs.existsSync(PID_FILE)) {
    try {
      const existingPid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
      if (existingPid && !isNaN(existingPid)) {
        // Test if process is still running
        try {
          process.kill(existingPid, 0);
          console.log(`Watcher is already running with PID ${existingPid}.`);
          process.exit(0);
        } catch (e) {
          // Process not active, stale PID file
          fs.unlinkSync(PID_FILE);
        }
      }
    } catch (e) {
      // Ignore read error
    }
  }

  // Write current PID
  fs.writeFileSync(PID_FILE, String(process.pid), 'utf8');
  log(`Starting JAAT-6 Auto-Sync Watcher [PID: ${process.pid}]...`);
  log(`Debounce interval: ${DEBOUNCE_MS / 1000} seconds`);
  log(`Target repo remote: ${REMOTE_NAME}/${BRANCH_NAME}`);

  let debounceTimer = null;
  let pendingChanges = new Set();

  function triggerDebouncedSync(filepath) {
    if (isIgnored(filepath)) return;

    pendingChanges.add(filepath);
    log(`Change noticed: ${path.relative(PROJECT_ROOT, filepath)}`);

    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    updateStatus({
      state: 'debouncing',
      message: `Waiting ${DEBOUNCE_MS / 1000}s for changes to settle...`,
      pendingFiles: Array.from(pendingChanges).map((p) => path.relative(PROJECT_ROOT, p))
    });

    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      const count = pendingChanges.size;
      pendingChanges.clear();
      performSync(`Debounce window closed (${count} pending change events)`);
    }, DEBOUNCE_MS);
  }

  // Set up watchers
  WATCH_TARGETS.forEach((targetName) => {
    const fullPath = path.join(PROJECT_ROOT, targetName);
    if (!fs.existsSync(fullPath)) return;

    try {
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        fs.watch(fullPath, { recursive: true }, (eventType, filename) => {
          if (!filename) return;
          const fullFilePath = path.join(fullPath, filename);
          triggerDebouncedSync(fullFilePath);
        });
        log(`Watching directory: ${targetName}/ (recursive)`);
      } else {
        fs.watch(fullPath, (eventType) => {
          triggerDebouncedSync(fullPath);
        });
        log(`Watching file: ${targetName}`);
      }
    } catch (err) {
      log(`Could not watch ${targetName}: ${err.message}`, 'WARN');
    }
  });

  updateStatus({
    state: 'watching',
    pid: process.pid,
    message: 'Active and watching JAAT-6 files for modifications.'
  });

  // Keep event loop alive
  const heartbeat = setInterval(() => {}, 1000 * 60 * 60);

  // Handle clean exit
  const cleanExit = () => {
    clearInterval(heartbeat);
    log('Stopping JAAT-6 Auto-Sync Watcher...');
    try {
      if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);
    } catch (e) {}
    updateStatus({ state: 'stopped', message: 'Watcher stopped.' });
    process.exit(0);
  };

  process.on('SIGINT', cleanExit);
  process.on('SIGTERM', cleanExit);
}

// Command-line entry point
const args = process.argv.slice(2);
if (args.includes('--once')) {
  log('Manual single sync trigger requested (--once).');
  const success = performSync('Manual CLI invocation');
  process.exit(success ? 0 : 1);
} else {
  startWatcher();
}
