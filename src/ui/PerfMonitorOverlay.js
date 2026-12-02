/**
 * PerfMonitorOverlay.js
 * ---------------------
 * Temporary, isolated in-game performance diagnostic overlay (F8 to toggle).
 * Reuses window.__JAAT6_DIAG and main.js's existing render loop (no extra rAF).
 */
export class PerfMonitorOverlay {
  constructor() {
    this.visible = true;
    this.samples = []; // { t, fps }
    this.windowMs = 30000;
    this.domTimer = 0;
    this.gpuName = null;

    this.el = document.createElement('div');
    this.el.id = 'jaat6-perf-overlay';
    this.el.style.cssText = [
      'position:fixed',
      'top:8px',
      'left:8px',
      'z-index:9999',
      'background:rgba(15,23,42,0.82)',
      'color:#e2e8f0',
      'font:11px/1.35 monospace',
      'padding:6px 8px',
      'border-radius:6px',
      'border:1px solid rgba(148,163,184,0.35)',
      'pointer-events:auto',
      'max-width:250px',
      'user-select:none'
    ].join(';');

    this.textEl = document.createElement('div');
    this.el.appendChild(this.textEl);

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'margin-top:4px;display:flex;gap:6px;';

    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'Reset Stats';
    resetBtn.style.cssText = 'font:10px monospace;padding:2px 6px;cursor:pointer;background:#334155;color:#fff;border:none;border-radius:3px;';
    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.resetStats();
    });

    const hideBtn = document.createElement('button');
    hideBtn.textContent = 'Hide (F8)';
    hideBtn.style.cssText = 'font:10px monospace;padding:2px 6px;cursor:pointer;background:#334155;color:#fff;border:none;border-radius:3px;';
    hideBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggle(false);
    });

    btnRow.appendChild(resetBtn);
    btnRow.appendChild(hideBtn);
    this.el.appendChild(btnRow);

    if (typeof document !== 'undefined' && document.body) {
      document.body.appendChild(this.el);
    }

    this._onKeyDown = (e) => {
      if (e.key === 'F8') {
        this.toggle();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
    }
  }

  toggle(force) {
    this.visible = typeof force === 'boolean' ? force : !this.visible;
    this.el.style.display = this.visible ? 'block' : 'none';
  }

  resetStats() {
    this.samples = [];
  }

  recordFrame(delta) {
    if (!delta || delta <= 0 || delta > 1.0) return; // ignore startup/tab-switch spikes
    const now = performance.now();
    const instFps = Math.min(240, 1.0 / delta);
    this.samples.push({ t: now, fps: instFps });

    const cutoff = now - this.windowMs;
    while (this.samples.length > 0 && this.samples[0].t < cutoff) {
      this.samples.shift();
    }

    this.domTimer += delta;
    if (this.visible && this.domTimer >= 0.5) {
      this.domTimer = 0;
      this.renderDOM(instFps);
    }
  }

  renderDOM(instFps) {
    const diag = typeof window !== 'undefined' ? window.__JAAT6_DIAG : null;
    if (!this.gpuName && diag?.getGPUInfo) {
      const info = diag.getGPUInfo();
      this.gpuName = info?.renderer || 'unknown';
    }
    const stats = diag?.getRenderStats ? diag.getRenderStats() : {};

    let sum = 0;
    let minFps = Infinity;
    let maxFps = 0;
    for (const s of this.samples) {
      sum += s.fps;
      if (s.fps < minFps) minFps = s.fps;
      if (s.fps > maxFps) maxFps = s.fps;
    }
    const avgFps = this.samples.length > 0 ? (sum / this.samples.length) : instFps;
    if (minFps === Infinity) minFps = instFps;

    this.textEl.innerHTML = [
      `<b>PERF MONITOR</b>`,
      `FPS: ${instFps.toFixed(1)} | Avg: ${avgFps.toFixed(1)}`,
      `Min: ${minFps.toFixed(1)} | Max: ${maxFps.toFixed(1)}`,
      `Calls: ${stats.calls ?? '-'} | Tris: ${stats.triangles ?? '-'}`,
      `Alloc Geo: ${stats.geometries ?? '-'} | Tex: ${stats.textures ?? '-'}`,
      `DPR: ${stats.pixelRatio ?? '-'} | Shadows: ${stats.shadows ?? '-'}`,
      `GPU: ${(this.gpuName || 'unknown').slice(0, 34)}`
    ].join('<br>');
  }

  dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
    }
    if (this.el && this.el.parentNode) {
      this.el.parentNode.removeChild(this.el);
    }
  }
}
