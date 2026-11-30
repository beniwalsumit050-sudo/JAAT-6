/**
 * MissionSelectUI: Dedicated Free Mission Selection & Replay Modal
 * ---------------------------------------------------------------
 * Allows immediate, unrestricted access to all JAAT-6 missions in any order.
 * Shows completion history, rewards, contact location, and one-click
 * Mission Start and Fast Travel / Navigation options.
 */

export class MissionSelectUI {
  constructor(missionManager, audioManager, player = null, hud = null) {
    this.missionManager = missionManager;
    this.audioManager = audioManager;
    this.player = player;
    this.hud = hud;

    this.modalEl = null;
    this.isOpen = false;

    this.initDOM();
    this.bindKeyboardShortcut();
  }

  initDOM() {
    let modal = document.getElementById('free-mission-select-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'free-mission-select-modal';
      modal.className = 'mission-select-backdrop mission-select-hidden';
      document.body.appendChild(modal);
    }
    this.modalEl = modal;
    this.render();
  }

  bindKeyboardShortcut() {
    window.addEventListener('keydown', (e) => {
      // 'J' key toggles Free Mission Selection Menu
      if ((e.key === 'j' || e.key === 'J') && !e.target.matches('input, textarea')) {
        this.toggle();
      }
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    });
  }

  render() {
    if (!this.modalEl) return;
    const missions = this.missionManager ? this.missionManager.getAllMissionsList() : [];

    this.modalEl.innerHTML = `
      <div class="mission-select-card">
        <!-- Header -->
        <div class="mission-select-header">
          <div class="ms-title-group">
            <span class="ms-badge-free">FREE MISSION ACCESS</span>
            <h2 class="ms-main-title">JAAT-6 OPEN-WORLD MISSIONS</h2>
            <p class="ms-subtitle">Select and play any mission in any order • Replay anytime • 100% Unlocked</p>
          </div>
          <button class="ms-close-btn" id="ms-close-btn" title="Close (Esc or J)">&times;</button>
        </div>

        <!-- Mission Cards Grid -->
        <div class="mission-grid-container">
          ${missions.map((m, idx) => {
            const badgeClass = m.isActive ? 'badge-active' : (m.isCompleted ? 'badge-completed' : 'badge-available');
            const badgeText = m.isActive ? 'CURRENTLY ACTIVE' : (m.isCompleted ? 'COMPLETED (REPLAYABLE)' : 'UNLOCKED & AVAILABLE');

            return `
              <div class="mission-choice-card ${m.isActive ? 'card-active-mission' : ''}" data-mission-id="${m.id}">
                <div class="card-top-row">
                  <span class="mission-number-tag">MISSION ${idx + 1}</span>
                  <span class="mission-status-badge ${badgeClass}">${badgeText}</span>
                </div>

                <h3 class="mission-card-h3">${m.title}</h3>
                <h4 class="mission-card-h4">${m.subtitle}</h4>

                <div class="mission-meta-info">
                  <div class="meta-item"><span class="meta-icon">👤</span> <strong>Contact:</strong> ${m.contactName}</div>
                  <div class="meta-item"><span class="meta-icon">📍</span> <strong>Location:</strong> ${m.locationName}</div>
                </div>

                <p class="mission-desc-text">${m.description}</p>

                <div class="mission-rewards-bar">
                  <span class="reward-pill cash">💵 ₹ ${Number(m.rewardCash).toLocaleString('en-IN')}</span>
                  <span class="reward-pill xp">⭐ +${m.rewardXp} XP</span>
                </div>

                <div class="mission-actions-row">
                  <button class="btn-action ${m.isActive ? 'btn-danger' : 'btn-gold'} btn-start-mission" data-mission-id="${m.id}">
                    ${m.isActive ? 'RESTART MISSION' : (m.isCompleted ? 'REPLAY MISSION' : 'START MISSION')}
                  </button>
                  <button class="btn-action btn-blue btn-fast-travel" data-mission-id="${m.id}">
                    ⚡ FAST TRAVEL
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Footer -->
        <div class="mission-select-footer">
          <span>Press <strong>J</strong> at any time to open Free Mission Selection • Press <strong>M</strong> for Full Map</span>
        </div>
      </div>
    `;

    this.attachEvents();
  }

  attachEvents() {
    if (!this.modalEl) return;

    this.modalEl.addEventListener('click', (e) => {
      if (e.target.id === 'ms-close-btn') {
        this.close();
        return;
      }

      // Start / Replay Mission Button
      const startBtn = e.target.closest('.btn-start-mission');
      if (startBtn) {
        const id = startBtn.dataset.missionId;
        if (id) {
          this.audioManager?.playConfirm();
          this.missionManager.switchMission(id, this.audioManager);
          this.close();
          if (this.hud && this.hud.setInteractionPrompt) {
            this.hud.setInteractionPrompt(true, `MISSION STARTED!`);
            setTimeout(() => this.hud.setInteractionPrompt(false), 2400);
          }
        }
        return;
      }

      // Fast Travel / Set GPS Navigation to Mission Contact
      const travelBtn = e.target.closest('.btn-fast-travel');
      if (travelBtn) {
        const id = travelBtn.dataset.missionId;
        const mission = this.missionManager?.getMission(id);
        if (mission && mission.startPos) {
          this.audioManager?.playConfirm();
          window.__JAAT6?.gpsManager?.setMissionDestination(mission);
          if (this.player) {
            this.player.position.set(mission.startPos.x, mission.startPos.y || 0.1, mission.startPos.z);
          }
          this.close();
          if (this.hud && this.hud.showLocationBanner) {
            this.hud.showLocationBanner(mission.title, `GPS Active • Contact: ${mission.contactName}`);
          }
        }
        return;
      }
    });
  }

  open() {
    this.render();
    this.modalEl?.classList.remove('mission-select-hidden');
    this.isOpen = true;
    this.audioManager?.playHover();
  }

  close() {
    this.modalEl?.classList.add('mission-select-hidden');
    this.isOpen = false;
    this.audioManager?.playHover();
  }

  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }
}
