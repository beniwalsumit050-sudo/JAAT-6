/**
 * HUD manages the in-game UI:
 * - Dynamic circular 2D minimap radar with road network, bike blip, and player orientation
 * - Vehicle speedometer HUD (speed in km/h, vehicle title, drive mode, speed progress bar)
 * - Floating vehicle interaction prompt ([E] RIDE MOTORCYCLE)
 * - Location detection banner & in-game day/night clock
 */
export class HUD {
  constructor() {
    this.canvas = document.getElementById('minimap-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.locationEl = document.getElementById('location-name');
    this.timeEl = document.getElementById('time-display');

    // Vehicle HUD Elements
    this.vehicleHud = document.getElementById('vehicle-hud');
    this.speedValue = document.getElementById('speed-value');
    this.vehicleName = document.getElementById('vehicle-name');
    this.vehicleStatus = document.getElementById('vehicle-status');
    this.gearValue = document.getElementById('gear-value');
    this.speedBarFill = document.getElementById('speed-bar-fill');
    this.camViewBadge = document.getElementById('cam-view-badge');
    this.posP = document.getElementById('pos-p');
    this.posR = document.getElementById('pos-r');
    this.posN = document.getElementById('pos-n');
    this.posD = document.getElementById('pos-d');

    // Helicopter Tactical HUD Elements
    this.heliHud = document.getElementById('heli-hud');
    this.heliSpeedValue = document.getElementById('heli-speed-value');
    this.heliAltValue = document.getElementById('heli-alt-value');
    this.heliAmmoValue = document.getElementById('heli-ammo-value');
    this.heliStatusBadge = document.getElementById('heli-status-badge');
    this.heliRotorPct = document.getElementById('heli-rotor-pct');
    this.heliRotorFill = document.getElementById('heli-rotor-fill');
    this.heliTerrainWarning = document.getElementById('heli-terrain-warning');
    this.heliCamBadge = document.getElementById('heli-cam-badge');
    this.heliDebugBar = document.getElementById('heli-debug-bar');
    this.controlsHeli = document.getElementById('controls-heli');
    this.isPilotingHeli = false;

    // Interaction Prompt
    this.promptEl = document.getElementById('interaction-prompt');
    this.promptLabel = document.getElementById('prompt-label');

    // Controls card switcher
    this.controlsOnFoot = document.getElementById('controls-on-foot');
    this.controlsDriving = document.getElementById('controls-driving');

    // Mission HUD & Wallet Elements
    this.walletDisplay = document.getElementById('wallet-display');
    this.missionCard = document.getElementById('mission-hud-card');
    this.missionTitle = document.getElementById('hud-mission-title');
    this.missionObjective = document.getElementById('hud-mission-objective');
    this.missionProgress = document.getElementById('hud-mission-progress');
    this.missionAlert = document.getElementById('hud-mission-alert');

    // Mission Briefing Dialog Elements
    this.briefingModal = document.getElementById('mission-briefing-modal');
    this.closeBriefingBtn = document.getElementById('close-briefing-btn');
    this.declineMissionBtn = document.getElementById('decline-mission-btn');
    this.startMissionBtn = document.getElementById('start-mission-btn');
    this.briefingTitle = document.getElementById('briefing-title');
    this.briefingSubtitle = document.getElementById('briefing-subtitle');
    this.briefingDesc = document.getElementById('briefing-desc');
    this.briefingObjList = document.getElementById('briefing-obj-list');
    this.briefingRewardCash = document.getElementById('briefing-reward-cash');
    this.briefingRewardXp = document.getElementById('briefing-reward-xp');
    this.btnChooseLoadout = document.getElementById('btn-choose-loadout');

    // Player Health & Damage Feedback
    this.playerHpFill = document.getElementById('player-hp-fill');
    this.playerHpVal = document.getElementById('player-hp-val');
    this.damageFlash = document.getElementById('player-damage-flash');
    this.damageFlashTimeout = null;
    this.lastPlayerHp = 100;

    // Boss Battle HUD (Rickky - The White Beast)
    this.bossHud = document.getElementById('boss-hud');
    this.bossName = document.getElementById('boss-name');
    this.bossPhaseBadge = document.getElementById('boss-phase-badge');
    this.bossHealthLag = document.getElementById('boss-health-lag');
    this.bossHealthFill = document.getElementById('boss-health-fill');
    this.bossHpText = document.getElementById('boss-hp-text');

    // Weapon Loadout Elements
    this.loadoutModal = document.getElementById('weapon-loadout-modal');
    this.closeLoadoutBtn = document.getElementById('close-loadout-btn');
    this.cancelLoadoutBtn = document.getElementById('cancel-loadout-btn');
    this.confirmLoadoutBtn = document.getElementById('confirm-loadout-btn');
    this.cardAR = document.getElementById('card-assault-rifle');
    this.cardSniper = document.getElementById('card-sniper-rifle');
    this.btnSelectAR = document.getElementById('btn-select-ar');
    this.btnSelectSniper = document.getElementById('btn-select-sniper');
    this.selectedPrimaryId = 'assault_rifle';
    this.onLoadoutConfirmed = null;

    // Tactical Reticle & Sniper Scope
    this.aimReticle = document.getElementById('aim-reticle');
    this.hitmarker = document.getElementById('reticle-hitmarker');
    this.defeatBanner = document.getElementById('combat-defeat-banner');
    this.defeatTitle = document.getElementById('defeat-title');
    this.defeatSubtitle = document.getElementById('defeat-subtitle');
    this.hitmarkerTimeout = null;
    this.defeatTimeout = null;

    this.sniperScopeOverlay = document.getElementById('sniper-scope-overlay');
    this.scopeZoomTag = document.getElementById('scope-zoom-tag');

    // Tactical Ammo HUD
    this.ammoHud = document.getElementById('ammo-hud');
    this.slotPrimaryPill = document.getElementById('slot-primary-pill');
    this.slotSecondaryPill = document.getElementById('slot-secondary-pill');
    this.ammoWeaponName = document.getElementById('ammo-weapon-name');
    this.ammoClip = document.getElementById('ammo-clip');
    this.ammoReserve = document.getElementById('ammo-reserve');
    this.ammoReloadFill = document.getElementById('ammo-reload-fill');
    this.ammoStatusIndicator = document.getElementById('ammo-status-indicator');

    // Mission Outcome Elements (Passed & Failed)
    this.passedOverlay = document.getElementById('mission-passed-overlay');
    this.passedTitle = document.getElementById('passed-mission-title');
    this.passedCash = document.getElementById('passed-cash-reward');
    this.passedXp = document.getElementById('passed-xp-reward');
    this.passedContinueBtn = document.getElementById('passed-continue-btn');

    this.failedOverlay = document.getElementById('mission-failed-overlay');
    this.failedReason = document.getElementById('failed-reason');
    this.failedRetryBtn = document.getElementById('failed-retry-btn');
    this.failedAbandonBtn = document.getElementById('failed-abandon-btn');

    // Mission 3: Grand Hodal Racing Championship UI Elements
    this.racingVehicleModal = document.getElementById('racing-vehicle-modal');
    this.closeRacingModalBtn = document.getElementById('close-racing-modal-btn');
    this.cancelRacingModalBtn = document.getElementById('cancel-racing-modal-btn');
    this.confirmRacingModalBtn = document.getElementById('confirm-racing-modal-btn');
    this.cardRaceCar = document.getElementById('card-race-car');
    this.cardRaceBike = document.getElementById('card-race-bike');
    this.cardRaceBuffalo = document.getElementById('card-race-buffalo');
    this.btnSelectRaceCar = document.getElementById('btn-select-race-car');
    this.btnSelectRaceBike = document.getElementById('btn-select-race-bike');
    this.btnSelectRaceBuffalo = document.getElementById('btn-select-race-buffalo');
    this.selectedRaceCategory = 'CAR';
    this.onRacingVehicleConfirmed = null;

    this.racingHud = document.getElementById('racing-hud');
    this.racingPosNum = document.getElementById('racing-pos-num');
    this.racingLapNum = document.getElementById('racing-lap-num');
    this.racingTimerVal = document.getElementById('racing-timer-val');
    this.racingBestLapVal = document.getElementById('racing-best-lap-val');

    this.raceCountdownOverlay = document.getElementById('race-countdown-overlay');
    this.raceCountdownText = document.getElementById('race-countdown-text');

    this.raceResultsOverlay = document.getElementById('race-results-overlay');
    this.raceFinishRankText = document.getElementById('race-finish-rank-text');
    this.resultsTotalTime = document.getElementById('results-total-time');
    this.resultsBestLap = document.getElementById('results-best-lap');
    this.raceRewardCash = document.getElementById('race-reward-cash');
    this.raceRewardXp = document.getElementById('race-reward-xp');
    this.raceResultsContinueBtn = document.getElementById('race-results-continue-btn');
    this.onRaceResultsContinue = null;

    this.onBriefingStart = null;
    this.onBriefingDecline = null;
    this.onOutcomeContinue = null;
    this.onOutcomeRetry = null;
    this.onOutcomeAbandon = null;

    this.initMissionEventListeners();
    this.initLoadoutEventListeners();
    this.initRacingEventListeners();
    this.initWorldMap();

    // In-game day-night clock (starts at 12:00 PM)
    this.gameMinutes = 12 * 60;
    this.lastLocation = '';
    this.isDriving = false;
    this.maxSpeed = 95;
  }

  initMissionEventListeners() {
    this.closeBriefingBtn?.addEventListener('click', () => this.hideMissionBriefing());
    this.declineMissionBtn?.addEventListener('click', () => {
      this.hideMissionBriefing();
      this.onBriefingDecline?.();
    });
    this.startMissionBtn?.addEventListener('click', () => {
      this.hideMissionBriefing();
      this.onBriefingStart?.();
    });

    this.passedContinueBtn?.addEventListener('click', () => {
      this.hideMissionOutcomes();
      this.onOutcomeContinue?.();
    });

    this.failedRetryBtn?.addEventListener('click', () => {
      this.hideMissionOutcomes();
      this.onOutcomeRetry?.();
    });

    this.failedAbandonBtn?.addEventListener('click', () => {
      this.hideMissionOutcomes();
      this.onOutcomeAbandon?.();
    });
  }

  initLoadoutEventListeners() {
    this.btnChooseLoadout?.addEventListener('click', () => {
      this.hideMissionBriefing();
      this.showLoadoutModal();
    });

    this.btnSelectAR?.addEventListener('click', () => {
      this.selectPrimaryWeapon('assault_rifle');
    });
    this.cardAR?.addEventListener('click', (e) => {
      if (e.target !== this.btnSelectAR) this.selectPrimaryWeapon('assault_rifle');
    });

    this.btnSelectSniper?.addEventListener('click', () => {
      this.selectPrimaryWeapon('sniper_rifle');
    });
    this.cardSniper?.addEventListener('click', (e) => {
      if (e.target !== this.btnSelectSniper) this.selectPrimaryWeapon('sniper_rifle');
    });

    const closeOrBack = () => {
      this.hideLoadoutModal();
      if (this.briefingModal) {
        this.briefingModal.classList.add('open');
      }
    };

    this.closeLoadoutBtn?.addEventListener('click', closeOrBack);
    this.cancelLoadoutBtn?.addEventListener('click', closeOrBack);

    this.confirmLoadoutBtn?.addEventListener('click', () => {
      this.hideLoadoutModal();
      this.onLoadoutConfirmed?.(this.selectedPrimaryId);
      if (this.briefingModal) {
        this.briefingModal.classList.add('open');
      }
    });
  }

  initRacingEventListeners() {
    this.cardRaceCar?.addEventListener('click', () => this.selectRacingCategory('CAR'));
    this.btnSelectRaceCar?.addEventListener('click', () => this.selectRacingCategory('CAR'));

    this.cardRaceBike?.addEventListener('click', () => this.selectRacingCategory('MOTORCYCLE'));
    this.btnSelectRaceBike?.addEventListener('click', () => this.selectRacingCategory('MOTORCYCLE'));

    this.cardRaceBuffalo?.addEventListener('click', () => this.selectRacingCategory('BUFFALO'));
    this.btnSelectRaceBuffalo?.addEventListener('click', () => this.selectRacingCategory('BUFFALO'));

    const closeOrBack = () => {
      this.hideRacingVehicleModal();
      if (this.briefingModal) {
        this.briefingModal.classList.add('open');
      }
    };

    this.closeRacingModalBtn?.addEventListener('click', closeOrBack);
    this.cancelRacingModalBtn?.addEventListener('click', closeOrBack);

    this.confirmRacingModalBtn?.addEventListener('click', () => {
      this.hideRacingVehicleModal();
      this.onRacingVehicleConfirmed?.(this.selectedRaceCategory);
    });

    this.raceResultsContinueBtn?.addEventListener('click', () => {
      this.hideRacingResults();
      this.onRaceResultsContinue?.();
    });
  }

  selectRacingCategory(category) {
    this.selectedRaceCategory = category;

    // Reset card classes
    this.cardRaceCar?.classList.toggle('selected', category === 'CAR');
    this.cardRaceBike?.classList.toggle('selected', category === 'MOTORCYCLE');
    this.cardRaceBuffalo?.classList.toggle('selected', category === 'BUFFALO');

    if (this.btnSelectRaceCar) {
      this.btnSelectRaceCar.classList.toggle('active', category === 'CAR');
      this.btnSelectRaceCar.textContent = category === 'CAR' ? 'EQUIPPED (CAR)' : 'SELECT CAR';
    }
    if (this.btnSelectRaceBike) {
      this.btnSelectRaceBike.classList.toggle('active', category === 'MOTORCYCLE');
      this.btnSelectRaceBike.textContent = category === 'MOTORCYCLE' ? 'EQUIPPED (BULLET)' : 'SELECT BULLET';
    }
    if (this.btnSelectRaceBuffalo) {
      this.btnSelectRaceBuffalo.classList.toggle('active', category === 'BUFFALO');
      this.btnSelectRaceBuffalo.textContent = category === 'BUFFALO' ? 'EQUIPPED (BUFFALO)' : 'SELECT BUFFALO';
    }
  }

  showRacingVehicleModal(onConfirm) {
    if (onConfirm) {
      this.onRacingVehicleConfirmed = onConfirm;
    }
    this.racingVehicleModal?.classList.add('open');
  }

  hideRacingVehicleModal() {
    this.racingVehicleModal?.classList.remove('open');
  }

  setRacingHUDVisible(visible) {
    if (!this.racingHud) return;
    if (visible) {
      this.racingHud.classList.remove('racing-hud-hidden');
    } else {
      this.racingHud.classList.add('racing-hud-hidden');
    }
  }

  updateRacingHUD(pos, totalRacers = 8, lap = 1, totalLaps = 3, timeSec = 0, bestLapSec = null) {
    if (this.racingPosNum) this.racingPosNum.textContent = pos;
    if (this.racingLapNum) this.racingLapNum.textContent = lap;

    if (this.racingTimerVal) {
      const mins = Math.floor(timeSec / 60);
      const secs = Math.floor(timeSec % 60);
      const ms = Math.floor((timeSec * 100) % 100);
      this.racingTimerVal.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
    }

    if (this.racingBestLapVal && bestLapSec && bestLapSec < 900) {
      const bMins = Math.floor(bestLapSec / 60);
      const bSecs = Math.floor(bestLapSec % 60);
      const bMs = Math.floor((bestLapSec * 100) % 100);
      this.racingBestLapVal.textContent = `${String(bMins).padStart(2, '0')}:${String(bSecs).padStart(2, '0')}.${String(bMs).padStart(2, '0')}`;
    }
  }

  showRacingCountdown(text) {
    if (!this.raceCountdownOverlay || !this.raceCountdownText) return;
    this.raceCountdownText.textContent = text;
    this.raceCountdownOverlay.classList.remove('countdown-hidden');
  }

  hideRacingCountdown() {
    this.raceCountdownOverlay?.classList.add('countdown-hidden');
  }

  showRacingResults(data, onContinue) {
    this.onRaceResultsContinue = onContinue;

    if (this.raceFinishRankText) {
      const suffix = data.position === 1 ? '1ST PLACE - CHAMPION!' : (data.position === 2 ? '2ND PLACE' : (data.position === 3 ? '3RD PLACE' : `${data.position}TH PLACE`));
      this.raceFinishRankText.textContent = suffix;
    }

    if (this.resultsTotalTime) {
      const m = Math.floor(data.totalTime / 60);
      const s = Math.floor(data.totalTime % 60);
      const ms = Math.floor((data.totalTime * 100) % 100);
      this.resultsTotalTime.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
    }

    if (this.resultsBestLap) {
      if (data.bestLap && data.bestLap < 900) {
        const m = Math.floor(data.bestLap / 60);
        const s = Math.floor(data.bestLap % 60);
        const ms = Math.floor((data.bestLap * 100) % 100);
        this.resultsBestLap.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
      } else {
        this.resultsBestLap.textContent = '--:--.--';
      }
    }

    if (this.raceRewardCash) {
      this.raceRewardCash.textContent = `💵 + ₹ ${Number(data.rewardCash).toLocaleString('en-IN')} CASH`;
    }
    if (this.raceRewardXp) {
      this.raceRewardXp.textContent = `⭐ + ${data.rewardXp} XP`;
    }

    this.raceResultsOverlay?.classList.remove('outcome-hidden');
  }

  hideRacingResults() {
    this.raceResultsOverlay?.classList.add('outcome-hidden');
  }

  selectPrimaryWeapon(weaponId) {
    this.selectedPrimaryId = weaponId;

    if (weaponId === 'assault_rifle') {
      this.cardAR?.classList.add('selected');
      this.cardSniper?.classList.remove('selected');
      if (this.btnSelectAR) {
        this.btnSelectAR.classList.add('active');
        this.btnSelectAR.textContent = 'EQUIPPED (SLOT 1)';
      }
      if (this.btnSelectSniper) {
        this.btnSelectSniper.classList.remove('active');
        this.btnSelectSniper.textContent = 'SELECT PRIMARY';
      }
    } else if (weaponId === 'sniper_rifle') {
      this.cardSniper?.classList.add('selected');
      this.cardAR?.classList.remove('selected');
      if (this.btnSelectSniper) {
        this.btnSelectSniper.classList.add('active');
        this.btnSelectSniper.textContent = 'EQUIPPED (SLOT 1)';
      }
      if (this.btnSelectAR) {
        this.btnSelectAR.classList.remove('active');
        this.btnSelectAR.textContent = 'SELECT PRIMARY';
      }
    }
  }

  showLoadoutModal(currentPrimaryId, onConfirm) {
    if (currentPrimaryId) {
      this.selectPrimaryWeapon(currentPrimaryId);
    }
    if (onConfirm) {
      this.onLoadoutConfirmed = onConfirm;
    }
    this.loadoutModal?.classList.add('open');
  }

  hideLoadoutModal() {
    this.loadoutModal?.classList.remove('open');
  }

  setAimReticleVisible(visible) {
    if (!this.aimReticle) return;
    if (visible) {
      this.aimReticle.classList.remove('reticle-hidden');
    } else {
      this.aimReticle.classList.add('reticle-hidden');
    }
  }

  /**
   * Tactical Hitmarker Tick Flash
   */
  triggerHitmarker(isDefeat = false) {
    if (!this.hitmarker) return;

    if (this.hitmarkerTimeout) {
      clearTimeout(this.hitmarkerTimeout);
    }

    if (isDefeat) {
      this.hitmarker.classList.add('hitmarker-kill');
    } else {
      this.hitmarker.classList.remove('hitmarker-kill');
    }

    this.hitmarker.classList.add('hitmarker-active');

    this.hitmarkerTimeout = setTimeout(() => {
      this.hitmarker.classList.remove('hitmarker-active');
      this.hitmarker.classList.remove('hitmarker-kill');
    }, 130);
  }

  /**
   * Banner Notification when enemy guard is eliminated
   */
  showDefeatNotification(title = 'GUARD ELIMINATED', subtitle = '+100 COMBAT XP') {
    if (!this.defeatBanner) return;

    if (this.defeatTitle) this.defeatTitle.textContent = title;
    if (this.defeatSubtitle) this.defeatSubtitle.textContent = subtitle;

    if (this.defeatTimeout) {
      clearTimeout(this.defeatTimeout);
    }

    this.defeatBanner.classList.remove('banner-hidden');

    this.defeatTimeout = setTimeout(() => {
      this.defeatBanner.classList.add('banner-hidden');
    }, 2800);
  }

  showCameraModeToast(modeName) {
    let el = document.getElementById('camera-mode-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'camera-mode-toast';
      document.body.appendChild(el);
    }
    el.innerHTML = `<span class="cam-icon">📷</span> <span class="cam-label">CAMERA:</span> <span class="cam-mode">${modeName}</span>`;
    el.classList.add('visible');

    if (this.camToastTimeout) clearTimeout(this.camToastTimeout);
    this.camToastTimeout = setTimeout(() => {
      el.classList.remove('visible');
    }, 1600);
  }

  showNotification(message, type = 'info') {
    let el = document.getElementById('game-toast-notification');
    if (!el) {
      el = document.createElement('div');
      el.id = 'game-toast-notification';
      el.style.position = 'fixed';
      el.style.top = '72px';
      el.style.left = '50%';
      el.style.transform = 'translateX(-50%)';
      el.style.padding = '8px 18px';
      el.style.borderRadius = '8px';
      el.style.fontFamily = 'system-ui, sans-serif';
      el.style.fontWeight = 'bold';
      el.style.fontSize = '14px';
      el.style.letterSpacing = '0.5px';
      el.style.zIndex = '10000';
      el.style.boxShadow = '0 6px 20px rgba(0,0,0,0.6)';
      el.style.transition = 'opacity 0.25s, transform 0.25s';
      document.body.appendChild(el);
    }

    if (type === 'success') {
      el.style.background = 'rgba(21, 128, 61, 0.95)';
      el.style.color = '#ffffff';
      el.style.border = '1px solid #4ade80';
    } else if (type === 'warning') {
      el.style.background = 'rgba(180, 83, 9, 0.95)';
      el.style.color = '#ffffff';
      el.style.border = '1px solid #facc15';
    } else {
      el.style.background = 'rgba(15, 23, 42, 0.95)';
      el.style.color = '#38bdf8';
      el.style.border = '1px solid #0284c7';
    }

    el.textContent = message;
    el.style.opacity = '1';
    el.style.display = 'block';

    if (this.notifTimeout) clearTimeout(this.notifTimeout);
    this.notifTimeout = setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => { el.style.display = 'none'; }, 250);
    }, 2800);
  }

  showNPCDialogue(speakerName, quote) {
    let box = document.getElementById('npc-dialogue-modal');
    if (!box) {
      box = document.createElement('div');
      box.id = 'npc-dialogue-modal';
      document.body.appendChild(box);
    }
    box.innerHTML = `
      <div class="npc-dialogue-header">
        <span class="npc-speaker-badge">💬 ${speakerName}</span>
        <span class="npc-subtext">Hodal Resident</span>
      </div>
      <div class="npc-dialogue-body">"${quote}"</div>
    `;
    box.classList.add('dialogue-visible');

    if (this.npcDialogueTimeout) clearTimeout(this.npcDialogueTimeout);
    this.npcDialogueTimeout = setTimeout(() => {
      box.classList.remove('dialogue-visible');
    }, 4500);
  }

  hideNPCDialogue() {
    const box = document.getElementById('npc-dialogue-modal');
    if (box) box.classList.remove('dialogue-visible');
  }

  setSniperScopeVisible(visible, zoomFactor = '4X') {
    if (!this.sniperScopeOverlay) return;
    if (visible) {
      this.sniperScopeOverlay.classList.remove('scope-hidden');
      if (this.scopeZoomTag) {
        this.scopeZoomTag.textContent = `MAG: ${zoomFactor}`;
      }
    } else {
      this.sniperScopeOverlay.classList.add('scope-hidden');
    }
  }

  updateAmmoHUD(weaponInfo) {
    if (!this.ammoHud) return;

    if (!weaponInfo || this.isDriving) {
      this.ammoHud.style.display = 'none';
      return;
    }

    this.ammoHud.style.display = 'flex';

    if (this.slotPrimaryPill && this.slotSecondaryPill) {
      const isPrimary = (weaponInfo.slot === 1 || weaponInfo.slotIndex === 0);
      if (isPrimary) {
        this.slotPrimaryPill.classList.add('active');
        this.slotSecondaryPill.classList.remove('active');
      } else {
        this.slotPrimaryPill.classList.remove('active');
        this.slotSecondaryPill.classList.add('active');
      }
    }

    if (this.ammoWeaponName) {
      this.ammoWeaponName.textContent = weaponInfo.name || 'WEAPON';
    }

    const cur = weaponInfo.currentAmmo !== undefined ? weaponInfo.currentAmmo : (weaponInfo.currentClip || 0);
    const reserve = weaponInfo.reserveAmmo !== undefined ? weaponInfo.reserveAmmo : 0;

    if (this.ammoReserve) {
      this.ammoReserve.textContent = reserve;
    }

    // Ammunition state display (respecting EMPTY and RELOADING indicators)
    if (weaponInfo.isReloading) {
      if (this.ammoClip) {
        this.ammoClip.textContent = 'RELOAD';
        this.ammoClip.style.color = '#eab308';
      }
      if (this.ammoStatusIndicator) {
        this.ammoStatusIndicator.style.display = 'block';
        this.ammoStatusIndicator.textContent = 'RELOADING...';
        this.ammoStatusIndicator.className = 'ammo-status-indicator status-reloading';
      }
    } else if (cur === 0 && reserve === 0) {
      if (this.ammoClip) {
        this.ammoClip.textContent = 'EMPTY';
        this.ammoClip.style.color = '#ef4444';
      }
      if (this.ammoStatusIndicator) {
        this.ammoStatusIndicator.style.display = 'block';
        this.ammoStatusIndicator.textContent = 'OUT OF AMMO';
        this.ammoStatusIndicator.className = 'ammo-status-indicator status-empty';
      }
    } else if (cur === 0 && reserve > 0) {
      if (this.ammoClip) {
        this.ammoClip.textContent = '0';
        this.ammoClip.style.color = '#ef4444';
      }
      if (this.ammoStatusIndicator) {
        this.ammoStatusIndicator.style.display = 'block';
        this.ammoStatusIndicator.textContent = 'PRESS R TO RELOAD';
        this.ammoStatusIndicator.className = 'ammo-status-indicator status-empty';
      }
    } else {
      if (this.ammoClip) {
        this.ammoClip.textContent = cur;
        this.ammoClip.style.color = '#f8fafc';
      }
      if (this.ammoStatusIndicator) {
        this.ammoStatusIndicator.style.display = 'none';
      }
    }

    if (this.ammoReloadFill) {
      if (weaponInfo.isReloading) {
        const pct = Math.min(100, Math.max(0, (weaponInfo.reloadProgress || 0) * 100));
        this.ammoReloadFill.style.width = `${pct}%`;
        this.ammoReloadFill.style.background = '#eab308';
      } else {
        this.ammoReloadFill.style.width = '100%';
        this.ammoReloadFill.style.background = '#38bdf8';
      }
    }
  }

  isAnyModalOpen() {
    return Boolean(
      this.isMapOpen ||
      this.briefingModal?.classList.contains('open') ||
      this.loadoutModal?.classList.contains('open') ||
      this.racingVehicleModal?.classList.contains('open') ||
      (this.passedOverlay && !this.passedOverlay.classList.contains('outcome-hidden')) ||
      (this.failedOverlay && !this.failedOverlay.classList.contains('outcome-hidden')) ||
      (this.raceResultsOverlay && !this.raceResultsOverlay.classList.contains('outcome-hidden'))
    );
  }

  updateWallet(amount) {
    if (this.walletDisplay) {
      this.walletDisplay.textContent = `₹ ${Number(amount).toLocaleString('en-IN')}`;
    }
  }

  showMissionBriefing(mission, onStart, onDecline) {
    if (!this.briefingModal) return;
    this.onBriefingStart = onStart;
    this.onBriefingDecline = onDecline;

    if (this.briefingTitle) this.briefingTitle.textContent = mission.title;
    if (this.briefingSubtitle) this.briefingSubtitle.textContent = mission.subtitle;
    if (this.briefingDesc && mission.description) this.briefingDesc.textContent = mission.description;

    // Dynamically render mission objectives list
    if (this.briefingObjList && Array.isArray(mission.objectives)) {
      this.briefingObjList.innerHTML = mission.objectives
        .map((obj, i) => `<li>${i + 1}. ${obj.text}</li>`)
        .join('');
    }

    // Dynamically render mission rewards
    if (this.briefingRewardCash) {
      this.briefingRewardCash.textContent = `💵 ₹ ${Number(mission.rewardCash || 0).toLocaleString('en-IN')} CASH`;
    }
    if (this.briefingRewardXp) {
      this.briefingRewardXp.textContent = `⭐ +${mission.rewardXp || 0} XP`;
    }

    this.briefingModal.classList.add('open');
  }

  /**
   * Player Health & Damage Feedback
   */
  updatePlayerHealth(current, max = 100) {
    const pct = Math.min(100, Math.max(0, (current / max) * 100));

    if (this.playerHpFill) {
      this.playerHpFill.style.width = `${pct}%`;
      if (pct <= 25) {
        this.playerHpFill.style.background = '#dc2626';
      } else if (pct <= 50) {
        this.playerHpFill.style.background = '#f59e0b';
      } else {
        this.playerHpFill.style.background = 'linear-gradient(90deg, #ef4444 0%, #22c55e 100%)';
      }
    }

    if (this.playerHpVal) {
      this.playerHpVal.textContent = `${Math.round(current)} HP`;
    }

    // Trigger red damage vignette flash on hit
    if (current < this.lastPlayerHp) {
      this.triggerDamageFlash();
    }
    this.lastPlayerHp = current;
  }

  triggerDamageFlash() {
    if (!this.damageFlash) return;
    if (this.damageFlashTimeout) clearTimeout(this.damageFlashTimeout);

    this.damageFlash.classList.remove('damage-flash-hidden');
    this.damageFlashTimeout = setTimeout(() => {
      this.damageFlash.classList.add('damage-flash-hidden');
    }, 280);
  }

  /**
   * Boss Battle HUD (Rickky - The White Beast)
   */
  setBossHUDVisible(visible) {
    if (!this.bossHud) return;
    if (visible) {
      this.bossHud.classList.remove('boss-hud-hidden');
    } else {
      this.bossHud.classList.add('boss-hud-hidden');
    }
  }

  updateBossHUD(currentHp, maxHp, phase = 1, name = 'RICKKY – THE WHITE BEAST') {
    if (!this.bossHud) return;

    const pct = Math.min(100, Math.max(0, (currentHp / maxHp) * 100));

    if (this.bossName) this.bossName.textContent = name;
    if (this.bossHealthFill) this.bossHealthFill.style.width = `${pct}%`;
    if (this.bossHealthLag) this.bossHealthLag.style.width = `${pct}%`;
    if (this.bossHpText) this.bossHpText.textContent = `${Math.round(currentHp)} / ${maxHp} HP (${Math.round(pct)}%)`;

    if (this.bossPhaseBadge) {
      if (phase === 3) {
        this.bossPhaseBadge.textContent = 'PHASE 3 • ENRAGED!';
        this.bossPhaseBadge.className = 'boss-phase-badge phase-enraged';
      } else if (phase === 2) {
        this.bossPhaseBadge.textContent = 'PHASE 2 • AGGRESSIVE';
        this.bossPhaseBadge.className = 'boss-phase-badge';
      } else {
        this.bossPhaseBadge.textContent = 'PHASE 1 • NORMAL';
        this.bossPhaseBadge.className = 'boss-phase-badge';
      }
    }
  }

  hideMissionBriefing() {
    this.briefingModal?.classList.remove('open');
  }

  updateMissionCard(mission, isAlert = false, floorName = null) {
    if (!this.missionCard) return;

    if (!mission || mission.status !== 'ACTIVE') {
      this.missionCard.classList.add('mission-card-hidden');
      return;
    }

    this.missionCard.classList.remove('mission-card-hidden');
    if (this.missionTitle) {
      if (floorName) {
        this.missionTitle.textContent = `${mission.title} • ${floorName}`;
      } else {
        this.missionTitle.textContent = mission.title;
      }
    }

    const currentObj = mission.getCurrentObjective();
    if (this.missionObjective && currentObj) {
      this.missionObjective.textContent = currentObj.text;
    }

    if (this.missionProgress) {
      this.missionProgress.style.width = `${mission.getProgress()}%`;
    }

    if (this.missionAlert) {
      if (isAlert) {
        this.missionAlert.classList.remove('alert-hidden');
      } else {
        this.missionAlert.classList.add('alert-hidden');
      }
    }
  }

  hideMissionCard() {
    this.missionCard?.classList.add('mission-card-hidden');
  }

  showMissionPassed(mission, cash, xp, onContinue) {
    this.hideMissionCard();
    this.onOutcomeContinue = onContinue;

    if (this.passedTitle) this.passedTitle.textContent = mission.title;
    if (this.passedCash) this.passedCash.textContent = `💵 + ₹ ${Number(cash).toLocaleString('en-IN')} CASH`;
    if (this.passedXp) this.passedXp.textContent = `⭐ + ${xp} XP`;

    this.passedOverlay?.classList.remove('outcome-hidden');
  }

  showMissionFailed(mission, reason, onRetry, onAbandon) {
    this.hideMissionCard();
    this.onOutcomeRetry = onRetry;
    this.onOutcomeAbandon = onAbandon;

    if (this.failedReason) this.failedReason.textContent = reason || 'Mission Failed';
    this.failedOverlay?.classList.remove('outcome-hidden');
  }

  hideMissionOutcomes() {
    this.passedOverlay?.classList.add('outcome-hidden');
    this.failedOverlay?.classList.add('outcome-hidden');
  }

  setInteractionPrompt(visible, label = 'RIDE ROYAL BULLET') {
    if (!this.promptEl) return;
    if (visible) {
      if (this.promptLabel) this.promptLabel.textContent = label;
      this.promptEl.classList.remove('prompt-hidden');
    } else {
      this.promptEl.classList.add('prompt-hidden');
    }
  }

  setDrivingMode(isDriving, vehicleName = 'ROYAL BULLET 350', maxSpeed = 95) {
    this.isDriving = isDriving;
    this.maxSpeed = maxSpeed;

    if (this.vehicleHud) {
      if (isDriving) {
        this.vehicleHud.classList.remove('vehicle-hud-hidden');
      } else {
        this.vehicleHud.classList.add('vehicle-hud-hidden');
      }
    }

    if (this.vehicleName) {
      this.vehicleName.textContent = vehicleName;
    }

    if (this.controlsOnFoot && this.controlsDriving) {
      this.controlsOnFoot.style.display = isDriving ? 'none' : 'block';
      this.controlsDriving.style.display = isDriving ? 'block' : 'none';
      if (this.controlsHeli) this.controlsHeli.style.display = 'none';
    }

    if (this.heliHud) {
      this.heliHud.classList.add('vehicle-hud-hidden');
    }

    if (isDriving) {
      this.setAimReticleVisible(false);
      this.setSniperScopeVisible(false);
      if (this.ammoHud) this.ammoHud.style.display = 'none';
    } else {
      if (this.ammoHud && !this.isPilotingHeli) this.ammoHud.style.display = 'flex';
    }
  }

  setHelicopterMode(isPiloting) {
    this.isPilotingHeli = isPiloting;
    this.isDriving = false;

    if (this.heliHud) {
      if (isPiloting) {
        this.heliHud.classList.remove('vehicle-hud-hidden');
      } else {
        this.heliHud.classList.add('vehicle-hud-hidden');
      }
    }

    if (this.vehicleHud) {
      this.vehicleHud.classList.add('vehicle-hud-hidden');
    }

    if (this.controlsOnFoot && this.controlsDriving && this.controlsHeli) {
      this.controlsOnFoot.style.display = isPiloting ? 'none' : 'block';
      this.controlsDriving.style.display = 'none';
      this.controlsHeli.style.display = isPiloting ? 'block' : 'none';
    }

    if (isPiloting) {
      this.setAimReticleVisible(true);
      this.setSniperScopeVisible(false);
      if (this.ammoHud) this.ammoHud.style.display = 'none';
    } else {
      this.setAimReticleVisible(false);
      if (this.ammoHud) this.ammoHud.style.display = 'flex';
    }
  }

  updateHelicopterHUD(speedKmh, altitudeM, flightState, rotorRpmPct, ammo = 500, maxAmmo = 500, cameraMode = 'COCKPIT', isFiring = false) {
    if (!this.isPilotingHeli) return;

    if (this.heliSpeedValue) {
      this.heliSpeedValue.textContent = Math.round(speedKmh);
    }

    if (this.heliAltValue) {
      this.heliAltValue.textContent = Math.max(0, altitudeM).toFixed(1);
    }

    if (this.heliAmmoValue) {
      this.heliAmmoValue.textContent = ammo;
    }

    if (this.heliStatusBadge) {
      if (isFiring) {
        this.heliStatusBadge.textContent = 'MINIGUN FIRING';
        this.heliStatusBadge.className = 'heli-status-badge status-landing';
      } else if (ammo <= 0) {
        this.heliStatusBadge.textContent = 'AMMO DEPLETED';
        this.heliStatusBadge.className = 'heli-status-badge status-spooling';
      } else {
        this.heliStatusBadge.textContent = flightState.replace('_', ' ');
        this.heliStatusBadge.className = 'heli-status-badge';
        if (flightState === 'HOVER') {
          this.heliStatusBadge.classList.add('status-hover');
        } else if (flightState === 'CRUISE') {
          this.heliStatusBadge.classList.add('status-cruise');
        } else if (flightState === 'SPOOLING_UP') {
          this.heliStatusBadge.classList.add('status-spooling');
        } else if (flightState === 'LANDING') {
          this.heliStatusBadge.classList.add('status-landing');
        }
      }
    }

    if (this.heliRotorPct) {
      this.heliRotorPct.textContent = `${Math.round(rotorRpmPct)}%`;
    }

    if (this.heliRotorFill) {
      this.heliRotorFill.style.width = `${Math.min(100, Math.max(0, rotorRpmPct))}%`;
    }

    if (this.heliTerrainWarning) {
      const isDangerousLow = altitudeM < 3.2 && altitudeM > 0.4 && speedKmh > 20 && flightState !== 'GROUNDED';
      if (isDangerousLow) {
        this.heliTerrainWarning.classList.remove('alert-hidden');
      } else {
        this.heliTerrainWarning.classList.add('alert-hidden');
      }
    }

    if (this.heliCamBadge) {
      let camText = '🎥 PILOT COCKPIT (V)';
      if (cameraMode === 'GUNNER') {
        camText = '🎥 GUNNER TARGETING (V)';
      } else if (cameraMode === 'CHASE') {
        camText = '🎥 EXTERIOR CHASE (V)';
      }
      this.heliCamBadge.textContent = camText;
    }

    if (this.heliDebugBar) {
      this.heliDebugBar.textContent = `VEHICLE: HELICOPTER • VIEW: ${cameraMode} • AMMO: ${ammo}/${maxAmmo} • ALT: ${altitudeM.toFixed(1)}m`;
    }
  }

  updateVehicleHUD(speedKmh, driveStatus, gear = 'P', cameraMode = 'CHASE', vehicleHealth = 100) {
    if (!this.isDriving) return;

    if (this.speedValue) {
      this.speedValue.textContent = speedKmh;
    }

    if (this.vehicleStatus) {
      let statusText = driveStatus;
      if (vehicleHealth !== undefined && vehicleHealth < 100) {
        statusText += ` [${Math.round(vehicleHealth)}%]`;
      }
      this.vehicleStatus.textContent = statusText;
      if (vehicleHealth <= 0) {
        this.vehicleStatus.textContent = 'DISABLED';
        this.vehicleStatus.style.color = '#ef4444';
        this.vehicleStatus.style.borderColor = 'rgba(239, 68, 68, 0.7)';
      } else if (vehicleHealth < 25) {
        this.vehicleStatus.style.color = '#ef4444';
        this.vehicleStatus.style.borderColor = 'rgba(239, 68, 68, 0.5)';
      } else if (driveStatus === 'REVERSE') {
        this.vehicleStatus.style.color = '#f59e0b';
        this.vehicleStatus.style.borderColor = 'rgba(245, 158, 11, 0.4)';
      } else if (driveStatus === 'DRIVE') {
        this.vehicleStatus.style.color = '#4ade80';
        this.vehicleStatus.style.borderColor = 'rgba(74, 222, 128, 0.4)';
      } else {
        this.vehicleStatus.style.color = '#94a3b8';
        this.vehicleStatus.style.borderColor = 'rgba(148, 163, 184, 0.4)';
      }
    }

    // Dynamic Gear Indicator & PRND Strip
    if (this.gearValue) {
      this.gearValue.textContent = gear;
      if (gear === 'R') {
        this.gearValue.style.color = '#f59e0b';
        this.gearValue.style.borderColor = 'rgba(245, 158, 11, 0.6)';
        this.gearValue.style.background = 'rgba(245, 158, 11, 0.2)';
      } else if (gear === 'P' || gear === 'N') {
        this.gearValue.style.color = '#94a3b8';
        this.gearValue.style.borderColor = 'rgba(148, 163, 184, 0.5)';
        this.gearValue.style.background = 'rgba(148, 163, 184, 0.15)';
      } else {
        this.gearValue.style.color = '#60a5fa';
        this.gearValue.style.borderColor = 'rgba(96, 165, 250, 0.5)';
        this.gearValue.style.background = 'rgba(37, 99, 235, 0.25)';
      }
    }

    // Update PRND selector strip
    const positions = [this.posP, this.posR, this.posN, this.posD];
    positions.forEach((pos) => pos?.classList.remove('active', 'gear-pos-r'));

    if (gear === 'P') {
      this.posP?.classList.add('active');
    } else if (gear === 'R') {
      this.posR?.classList.add('active', 'gear-pos-r');
    } else if (gear === 'N') {
      this.posN?.classList.add('active');
    } else if (gear.startsWith('D')) {
      this.posD?.classList.add('active');
    }

    // Update Camera Mode Badge
    if (this.camViewBadge) {
      this.camViewBadge.textContent = cameraMode === 'COCKPIT' ? '🎥 COCKPIT' : '🎥 CHASE';
    }

    // Dynamic Tachometer / Speed progress bar
    if (this.speedBarFill) {
      const percentage = Math.min(100, Math.round((speedKmh / this.maxSpeed) * 100));
      this.speedBarFill.style.width = `${percentage}%`;
    }
  }

  update(delta, activePosition, activeRotation, bikePos = null, isBikeMounted = false, bmwPos = null, isBmwMounted = false, missionMarkers = [], heliPos = null, isHeliMounted = false) {
    if (!activePosition) return;

    // 1. Advance in-game time
    this.gameMinutes += delta * 15;
    if (this.gameMinutes >= 24 * 60) this.gameMinutes = 0;

    const hours = Math.floor(this.gameMinutes / 60);
    const mins = Math.floor(this.gameMinutes % 60);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 === 0 ? 12 : hours % 12;
    const formattedTime = `${displayHours}:${mins < 10 ? '0' : ''}${mins} ${period}`;

    if (this.timeEl) {
      this.timeEl.textContent = formattedTime;
    }

    // 2. Dynamic Location Detection
    const loc = this.detectLocation(activePosition);
    if (loc !== this.lastLocation) {
      this.lastLocation = loc;
      if (this.locationEl) {
        this.locationEl.textContent = loc;
      }
    }

    // 3. Render Minimap
    this._minimapTimer = (this._minimapTimer || 0) + delta;
    if (this._minimapTimer >= 0.05) {
      this._minimapTimer = 0;
      this.drawMinimap(activePosition, activeRotation, bikePos, isBikeMounted, bmwPos, isBmwMounted, missionMarkers, heliPos, isHeliMounted);
    }

    // 4. Save state & Render Fullscreen World Map if open
    this.lastPlayerPos = activePosition;
    this.lastPlayerRot = activeRotation;
    this.lastBikePos = bikePos;
    this.lastIsBikeMounted = isBikeMounted;
    this.lastBmwPos = bmwPos;
    this.lastIsBmwMounted = isBmwMounted;
    this.lastMissionMarkers = missionMarkers;
    this.lastHeliPos = heliPos;
    this.lastIsHeliMounted = isHeliMounted;

    if (this.isMapOpen) {
      this.drawFullscreenMap();
    }
  }

  detectLocation(pos) {
    const x = pos.x;
    const y = pos.y || 0;
    const z = pos.z;

    // 1. Govt Senior Secondary School (Mission 4 District) & Vertical Floor Recognition
    if (x >= 64 && x <= 106 && z >= -170 && z <= -112) {
      if (y >= 13.8) return 'GOVT SCHOOL – ROOFTOP TERRACE';
      if (y >= 10.2) return 'GOVT SCHOOL – 3RD FLOOR (PRINCIPAL CABIN)';
      if (y >= 6.6) return 'GOVT SCHOOL – 2ND FLOOR (LIBRARY)';
      if (y >= 3.0) return 'GOVT SCHOOL – 1ST FLOOR (SCIENCE LAB)';
      return 'GOVT SENIOR SECONDARY SCHOOL – HODAL';
    }

    // 2. Grand Hodal Racing District (Mission 3 Speedway Circuit)
    if (z <= -250 && Math.abs(x) <= 200) {
      if (z <= -280 && z >= -350 && Math.abs(x) <= 25) return 'SPEEDWAY – START/FINISH GRANDSTAND';
      if (x >= 60 && z <= -400) return 'SPEEDWAY – DESI HAIRPIN SECTOR';
      if (x <= -60 && z <= -400) return 'SPEEDWAY – YAMUNA S-CURVES';
      return 'GRAND HODAL RACING SPEEDWAY';
    }

    // 3. Central Named Landmarks
    if (Math.hypot(x - 42, z - (-60)) < 24) return 'KAALI MURTI MANDIR & TEMPLE COMPLEX';
    if (Math.hypot(x - 30, z - 85) < 24) return 'GOVINDAM PALACE & MARRIAGE GROUNDS';
    if (Math.hypot(x - (-60), z - 75) < 24) return 'SHRI RADHA RANI PALACE & RESORT';
    if (Math.hypot(x - 25, z - 55) < 22) return 'KISHAN SINGH MEMORIAL HOSPITAL & TRAUMA CENTER';
    if (Math.hypot(x - (-70), z - 25) < 22) return 'SUB-DIVISIONAL TEHSIL & REVENUE OFFICE';
    if (Math.hypot(x - (-28), z - (-35)) < 18) return 'JAAT DHABA (DESI TANDOORI CHAI)';
    if (Math.hypot(x - 28, z - (-35)) < 18) return 'HODAL MISTHAN BHANDAR (SPECIAL GHEVAR)';
    if (Math.hypot(x - 32, z - (-26)) < 18) return 'HODAL NORTH HELIPAD & FLIGHT STATION';
    if (Math.hypot(x - (-230), z - (-85)) < 44) return 'HODAL ROYAL OASIS LUXURY POOL RESORT';
    if (Math.hypot(x - (-170), z - (-140)) < 30) return 'HODAL BRICK KILN (EENT KA BHATTA)';

    // 4. Mission Specific Locations
    if (Math.hypot(x - (-118), z - 68) < 32) return 'MISSION 1: WHEAT FARMLAND BUFFALO CORRAL';
    if (Math.hypot(x - 45, z - 125) < 32) return 'MISSION 2: RICKKY’S TERRITORY (MANGO ORCHARD)';

    // 5. Surrounding Rural Villages
    if (Math.hypot(x - (-550), z - 110) < 65) return 'VILLAGE BAKASUA PATTI (पहलवानों का गाँव)';
    if (Math.hypot(x - (-620), z - 220) < 65) return 'VILLAGE RAVIA PATTI';
    if (Math.hypot(x - (-520), z - (-500)) < 75) return 'VILLAGE SONDHAD & GANESH VATIKA';
    if (Math.hypot(x - 620, z - (-80)) < 65) return 'VILLAGE KHIRBI (HASANPUR SECTOR)';
    if (Math.hypot(x - 920, z - (-120)) < 70) return 'VILLAGE BAPTOLI & CANAL EMBANKMENT';
    if (Math.hypot(x - 750, z - 320) < 75) return 'VILLAGE HATANA & KARWAN';

    // 6. Waterways
    if (x > 145 && Math.abs(z) < 400) return 'YAMUNA RIVER JETTY & BOAT DOCK';
    // Diagonal Agra Canal detection
    const canalDist = Math.abs((180 - 1100) * x - (1080 - 380) * z + 1080 * 1100 - 180 * 380) / Math.hypot(180 - 1100, 1080 - 380);
    if (canalDist < 30 && x > 300) return 'AGRA CANAL & IRRIGATION DRAINAGE CORRIDOR';

    // 7. Central Chowk
    if (Math.hypot(x, z) < 22) return 'HODAL CHOWK – NH-19 VICTORY MONUMENT';

    // 8. Highway and Major Arterial Corridors
    if (Math.abs(x) < 18) {
      return z < 0 ? 'NH-19 HIGHWAY (NORTH TO PALWAL & DELHI)' : 'NH-19 HIGHWAY (SOUTH TO MATHURA & AGRA)';
    }

    if (x < -100 && z > 0 && z < 450) return 'MDR-131 (HODAL – PUNHANA RURAL HIGHWAY)';
    if (x < -100 && z < -100) return 'MDR-132 (HODAL – SONDHAD / NUH HIGHWAY)';
    if (x > 100 && Math.abs(z) < 200) return 'HODAL – HASANPUR REGIONAL ROAD';

    // 9. Farmlands & Countryside
    if (x < -200 && z < -200) return 'SONDHAD AGRICULTURAL BELT (SARSON & GEHUN)';
    if (x < -200 && z > 200) return 'BAKASUA RURAL FARMLANDS';
    if (x > 200 && z > 200) return 'HATANA CANAL BASIN FARMLAND';
    if (x > 200 && z < -200) return 'KHIRBI WHEAT FARMLAND';

    return 'HODAL OPEN WORLD (HARYANA)';
  }

  drawMinimap(centerPos, centerRot, bikePos, isBikeMounted, bmwPos = null, isBmwMounted = false, missionMarkers = [], heliPos = null, isHeliMounted = false) {
    if (!this.ctx || !this.canvas) return;

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    // Adaptive Radar Zoom: Tactical aerial scale for Helicopter (0.13x) or Ground scale (0.28x)
    const scale = isHeliMounted ? 0.13 : 0.28;

    ctx.clearRect(0, 0, w, h);

    ctx.save();
    // Clip circular radar
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.clip();

    // Background terrain fill (rich Haryana agricultural earth)
    ctx.fillStyle = '#2d3b22';
    ctx.fillRect(0, 0, w, h);

    // Center on active player/vehicle
    ctx.translate(cx, cy);
    ctx.rotate(centerRot);
    ctx.translate(-centerPos.x * scale, -centerPos.z * scale);

    // Surrounding Ocean and Shoreline Coast
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(-3000 * scale, -3000 * scale, 6000 * scale, 6000 * scale);

    ctx.fillStyle = '#d4a373';
    ctx.fillRect(-1220 * scale, -1220 * scale, 2440 * scale, 2440 * scale);

    ctx.fillStyle = '#2d3b22';
    ctx.fillRect(-1200 * scale, -1200 * scale, 2400 * scale, 2400 * scale);

    // 1. Agricultural Zones (Yellow Mustard, Green Wheat, Fallow Brown)
    // Mustard Parcels (Sarson)
    ctx.fillStyle = '#9cb528';
    [
      { x: -110, z: -110, w: 90, h: 80 },
      { x: -110, z: -25, w: 85, h: 70 },
      { x: 30, z: -130, w: 95, h: 75 },
      { x: -320, z: -280, w: 180, h: 140 },
      { x: -380, z: -520, w: 190, h: 180 },
      { x: -490, z: 120, w: 200, h: 170 },
      { x: -840, z: 240, w: 220, h: 210 },
      { x: 620, z: -320, w: 240, h: 190 },
      { x: 320, z: 280, w: 180, h: 160 },
      { x: 880, z: 220, w: 240, h: 200 }
    ].forEach((f) => {
      ctx.fillRect((f.x - f.w / 2) * scale, (f.z - f.h / 2) * scale, f.w * scale, f.h * scale);
    });

    // Wheat Parcels (Gehun)
    ctx.fillStyle = '#426922';
    [
      { x: -120, z: 65, w: 80, h: 85 },
      { x: -110, z: 155, w: 90, h: 75 },
      { x: 35, z: 140, w: 100, h: 80 },
      { x: -520, z: -340, w: 210, h: 160 },
      { x: -680, z: -580, w: 260, h: 220 },
      { x: -280, z: 180, w: 170, h: 150 },
      { x: -650, z: 380, w: 250, h: 200 },
      { x: 380, z: -260, w: 210, h: 170 },
      { x: 540, z: 320, w: 220, h: 180 },
      { x: 740, z: 460, w: 250, h: 220 }
    ].forEach((f) => {
      ctx.fillRect((f.x - f.w / 2) * scale, (f.z - f.h / 2) * scale, f.w * scale, f.h * scale);
    });

    // 2. Waterways: Eastern River & Agra Canal Corridor
    // Eastern Yamuna channel
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(150 * scale, -400 * scale, 90 * scale, 800 * scale);

    // Agra Canal diagonal corridor
    ctx.save();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 18 * scale;
    ctx.beginPath();
    ctx.moveTo(380 * scale, 1100 * scale);
    ctx.lineTo(1080 * scale, 180 * scale);
    ctx.stroke();
    ctx.restore();

    // 3. Road Network: Asphalt Corridors
    ctx.fillStyle = '#1e242b';

    // NH-19 4-lane Highway Spine (Full 2400m corridor)
    ctx.fillRect(-11 * scale, -1200 * scale, 22 * scale, 2400 * scale);

    // NH-19 Yellow Central Median
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-0.6 * scale, -1200 * scale, 1.2 * scale, 2400 * scale);

    // Draw Connected Road Ribbons with Stroke
    ctx.save();
    ctx.strokeStyle = '#1e242b';
    ctx.lineCap = 'round';

    // MDR-131 Punhana Road (SW corridor)
    ctx.lineWidth = 12 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-220 * scale, 25 * scale);
    ctx.lineTo(-550 * scale, 110 * scale);
    ctx.lineTo(-820 * scale, 240 * scale);
    ctx.lineTo(-1180 * scale, 420 * scale);
    ctx.stroke();

    // MDR-132 Sondhad Road (NW corridor)
    ctx.lineWidth = 12 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-180 * scale, -210 * scale);
    ctx.lineTo(-480 * scale, -480 * scale);
    ctx.lineTo(-980 * scale, -960 * scale);
    ctx.stroke();

    // Hodal-Hasanpur Road (East corridor)
    ctx.lineWidth = 12 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(240 * scale, -15 * scale);
    ctx.lineTo(580 * scale, -65 * scale);
    ctx.lineTo(920 * scale, -110 * scale);
    ctx.lineTo(1180 * scale, -140 * scale);
    ctx.stroke();

    // Internal Town Commercial & Residential Grid
    ctx.lineWidth = 9 * scale;
    ctx.beginPath();
    // West & East parallel market streets
    ctx.moveTo(-45 * scale, -160 * scale); ctx.lineTo(-45 * scale, 160 * scale);
    ctx.moveTo(45 * scale, -160 * scale); ctx.lineTo(45 * scale, 160 * scale);
    // Cross streets (including Royal Oasis Pool Resort Drive to X=-192)
    ctx.moveTo(-192 * scale, -80 * scale); ctx.lineTo(140 * scale, -80 * scale);
    ctx.moveTo(-120 * scale, 80 * scale); ctx.lineTo(120 * scale, 80 * scale);
    // School approach
    ctx.moveTo(45 * scale, -112 * scale); ctx.lineTo(85 * scale, -112 * scale);
    ctx.stroke();
    ctx.restore();

    // Relocated Royal Oasis Luxury Pool Resort Footprint (-230, -85)
    ctx.save();
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect((-236 - 16) * scale, (-91 - 8) * scale, 32 * scale, 16 * scale);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect((-240 - 7) * scale, (-67 - 5.5) * scale, 14 * scale, 11 * scale);
    ctx.restore();

    // Central Hodal Chowk Monument
    ctx.beginPath();
    ctx.arc(0, 0, 14 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#4d7c0f';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    // 4. Village & Landmark Badges on Minimap
    const mapBadges = [
      { text: 'CHOWK', x: 0, z: 0, col: '#facc15', bg: '#0f172a' },
      { text: 'SCHOOL', x: 85, z: -145, col: '#93c5fd', bg: '#1e3a8a' },
      { text: 'SPEEDWAY', x: 0, z: -430, col: '#f97316', bg: '#18181b' },
      { text: 'MANDIR', x: 42, z: -65, col: '#fef08a', bg: '#dc2626' },
      { text: 'CLUB', x: 85, z: -120, col: '#f43f5e', bg: '#0f172a' },
      { text: 'POOL', x: -230, z: -85, col: '#38bdf8', bg: '#0369a1' },
      { text: 'SPORTS', x: -270, z: 110, col: '#4ade80', bg: '#14532d' },
      { text: 'POLICE', x: -45, z: -35, col: '#93c5fd', bg: '#1e3a8a' },
      { text: 'BOAT DOCK', x: 165, z: 15, col: '#38bdf8', bg: '#0c4a6e' },
      { text: 'DEFENSE', x: -65, z: -150, col: '#f87171', bg: '#7f1d1d' },
      { text: 'PALACE', x: 30, z: 85, col: '#fed7aa', bg: '#9a3412' },
      { text: 'BAKASUA', x: -550, z: 110, col: '#ffffff', bg: '#065f46' },
      { text: 'RAVIA', x: -620, z: 220, col: '#ffffff', bg: '#065f46' },
      { text: 'SONDHAD', x: -520, z: -500, col: '#ffffff', bg: '#065f46' },
      { text: 'KHIRBI', x: 620, z: -80, col: '#ffffff', bg: '#065f46' },
      { text: 'BAPTOLI', x: 920, z: -120, col: '#ffffff', bg: '#065f46' },
      { text: 'HATANA', x: 750, z: 320, col: '#ffffff', bg: '#065f46' }
    ];

    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    mapBadges.forEach((b) => {
      const bx = b.x * scale;
      const bz = b.z * scale;
      const tw = ctx.measureText(b.text).width + 4;
      ctx.fillStyle = b.bg;
      ctx.fillRect(bx - tw / 2, bz - 5, tw, 10);
      ctx.strokeStyle = b.col;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(bx - tw / 2, bz - 5, tw, 10);
      ctx.fillStyle = b.col;
      ctx.fillText(b.text, bx, bz);
    });

    // 5. Helipad Concrete Surface Marker
    const hpx = 32 * scale;
    const hpz = -26 * scale;
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(hpx, hpz, 8.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', hpx, hpz);

    // If motorcycle is parked, draw red bike blip
    if (!isBikeMounted && bikePos) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(bikePos.x * scale, bikePos.z * scale, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }

    // If BMW is parked, draw metallic blue car blip
    if (!isBmwMounted && bmwPos) {
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(bmwPos.x * scale, bmwPos.z * scale, 5.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#60a5fa';
      ctx.stroke();
    }

    // If Helicopter is parked, draw cyan heli blip
    if (!isHeliMounted && heliPos) {
      const hx = heliPos.x * scale;
      const hz = heliPos.z * scale;
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(hx, hz, 6.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#22d3ee';
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', hx, hz);
    }

    // Render Open-World Mission Markers on Radar
    if (missionMarkers && missionMarkers.length > 0) {
      missionMarkers.forEach((marker) => {
        const mx = marker.x * scale;
        const mz = marker.z * scale;

        if (marker.type === 'MISSION_START') {
          // Yellow pulsing star/circle
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(mx, mz, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 7px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('M', mx, mz);
        } else if (marker.type === 'DESTINATION') {
          // Yellow diamond
          ctx.fillStyle = '#eab308';
          ctx.beginPath();
          ctx.moveTo(mx, mz - 5);
          ctx.lineTo(mx + 5, mz);
          ctx.lineTo(mx, mz + 5);
          ctx.lineTo(mx - 5, mz);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else if (marker.type === 'BUFFALO') {
          // Green blip (green dot)
          ctx.fillStyle = marker.color || '#22c55e';
          ctx.beginPath();
          ctx.arc(mx, mz, marker.isChained ? 4.0 : 3.0, 0, Math.PI * 2);
          ctx.fill();
          if (marker.isChained) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        } else if (marker.type === 'GUARD') {
          // Red blip
          ctx.fillStyle = marker.isChasing ? '#ef4444' : '#f97316';
          ctx.beginPath();
          ctx.arc(mx, mz, marker.isChasing ? 4.5 : 3.2, 0, Math.PI * 2);
          ctx.fill();
          if (marker.isChasing) {
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        } else if (marker.type === 'SAFE_ZONE') {
          // Emerald pulsing circle
          ctx.fillStyle = 'rgba(16, 185, 129, 0.4)';
          ctx.beginPath();
          ctx.arc(mx, mz, 9.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 1.8;
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 7px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('S', mx, mz);
        } else if (marker.type === 'BOSS') {
          // Boss icon: pulsing crimson skull / red combat ring
          ctx.save();
          ctx.fillStyle = marker.isEnraged ? '#dc2626' : '#ef4444';
          ctx.shadowColor = marker.isEnraged ? '#ef4444' : '#f87171';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(mx, mz, marker.isEnraged ? 7.0 : 5.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.lineWidth = 2;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 8px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('☠', mx, mz);
          ctx.restore();
        } else if (marker.type === 'RACER') {
          // Orange / Red vibrant racing opponent blip
          ctx.save();
          ctx.fillStyle = marker.color || '#f97316';
          ctx.beginPath();
          ctx.arc(mx, mz, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.restore();
        }
      });
    }

    // Draw GPS Navigation Route on Minimap Radar
    if (window.__JAAT6?.gpsManager) {
      window.__JAAT6.gpsManager.drawMinimapRoute(ctx, centerPos, centerRot, scale);
    }

    ctx.restore();

    // Draw Active Heading Arrow in Center
    ctx.save();
    ctx.translate(cx, cy);

    ctx.fillStyle = this.isDriving ? '#38bdf8' : '#fbbf24'; // Cyan arrow when driving, gold on foot
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // ==========================================================
  // FULL-SCREEN INTERACTIVE WORLD MAP SYSTEM
  // ==========================================================
  initWorldMap() {
    this.mapModal = document.getElementById('fullscreen-map-modal');
    this.mapCanvas = document.getElementById('fullscreen-map-canvas');
    this.mapCtx = this.mapCanvas ? this.mapCanvas.getContext('2d') : null;
    this.closeMapBtn = document.getElementById('close-map-btn');
    this.mapLocLabel = document.getElementById('map-loc-label');
    this.mapCoordsLabel = document.getElementById('map-coords-label');
    this.mapHeadingLabel = document.getElementById('map-heading-label');
    this.btnMapZoomIn = document.getElementById('map-btn-zoom-in');
    this.btnMapZoomOut = document.getElementById('map-btn-zoom-out');
    this.btnMapRecenter = document.getElementById('map-btn-recenter');
    this.btnMapFit = document.getElementById('map-btn-fit');

    this.isMapOpen = false;
    this.mapPan = { x: 0, z: 0 };
    this.mapZoom = 0.85; // Default tactical zoom
    this.minZoom = 0.22; // Overview of all 2400m
    this.maxZoom = 3.5;  // Zoom in to street level
    this.isDraggingMap = false;
    this.dragStart = { x: 0, y: 0 };
    this.panStart = { x: 0, z: 0 };
    this.pinchStartDist = 0;
    this.pinchStartZoom = 1.0;

    // Interactive circular minimap trigger
    this.minimapContainer = document.querySelector('.minimap-container');
    const openTrigger = (e) => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      this.toggleWorldMap();
    };
    if (this.minimapContainer) {
      this.minimapContainer.style.cursor = 'pointer';
      this.minimapContainer.setAttribute('title', 'Click or tap to open Full World Map (M)');
      this.minimapContainer.addEventListener('click', openTrigger);
      this.minimapContainer.addEventListener('touchend', openTrigger);
    }
    if (this.canvas) {
      this.canvas.style.cursor = 'pointer';
      this.canvas.addEventListener('click', openTrigger);
      this.canvas.addEventListener('touchend', openTrigger);
    }

    // Modal close button
    this.closeMapBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeWorldMap();
    });

    // Zoom & View Navigation buttons
    this.btnMapZoomIn?.addEventListener('click', () => this.zoomMap(1.35));
    this.btnMapZoomOut?.addEventListener('click', () => this.zoomMap(0.72));
    this.btnMapRecenter?.addEventListener('click', () => this.recenterMap());
    this.btnMapFit?.addEventListener('click', () => this.fitOverview());

    // Desktop Mouse Drag & Wheel Zoom
    if (this.mapCanvas) {
      this.mapCanvas.addEventListener('mousedown', (e) => {
        this.isDraggingMap = true;
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
        this.panStart.x = this.mapPan.x;
        this.panStart.z = this.mapPan.z;
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.isDraggingMap || !this.isMapOpen) return;
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        this.mapPan.x = this.panStart.x - dx / this.mapZoom;
        this.mapPan.z = this.panStart.z - dy / this.mapZoom;
        this.clampMapPan();
        this.drawFullscreenMap();
      });

      window.addEventListener('mouseup', () => {
        this.isDraggingMap = false;
      });

      this.mapCanvas.addEventListener('wheel', (e) => {
        if (!this.isMapOpen) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.2 : 0.82;
        this.zoomMap(factor, e.clientX, e.clientY);
      }, { passive: false });

      // Mobile Touch Drag & Pinch-to-Zoom
      this.mapCanvas.addEventListener('touchstart', (e) => {
        if (!this.isMapOpen) return;
        if (e.touches.length === 1) {
          this.isDraggingMap = true;
          this.dragStart.x = e.touches[0].clientX;
          this.dragStart.y = e.touches[0].clientY;
          this.panStart.x = this.mapPan.x;
          this.panStart.z = this.mapPan.z;
        } else if (e.touches.length === 2) {
          this.isDraggingMap = false;
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          this.pinchStartDist = Math.hypot(dx, dy);
          this.pinchStartZoom = this.mapZoom;
        }
      }, { passive: false });

      this.mapCanvas.addEventListener('touchmove', (e) => {
        if (!this.isMapOpen) return;
        e.preventDefault();
        if (e.touches.length === 1 && this.isDraggingMap) {
          const dx = e.touches[0].clientX - this.dragStart.x;
          const dy = e.touches[0].clientY - this.dragStart.y;
          this.mapPan.x = this.panStart.x - dx / this.mapZoom;
          this.mapPan.z = this.panStart.z - dy / this.mapZoom;
          this.clampMapPan();
          this.drawFullscreenMap();
        } else if (e.touches.length === 2 && this.pinchStartDist > 0) {
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          const dist = Math.hypot(dx, dy);
          const ratio = dist / this.pinchStartDist;
          this.mapZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.pinchStartZoom * ratio));
          this.drawFullscreenMap();
        }
      }, { passive: false });

      this.mapCanvas.addEventListener('touchend', (e) => {
        if (e.touches.length === 0) {
          this.isDraggingMap = false;
          this.pinchStartDist = 0;
        }
      });
    }

    // Keyboard ESC & M Key Shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM') {
        if (!this.isAnyOtherModalOpen()) {
          this.toggleWorldMap();
        }
      } else if (e.code === 'Escape' && this.isMapOpen) {
        this.closeWorldMap();
      }
    });

    window.addEventListener('resize', () => {
      if (this.isMapOpen) {
        this.resizeMapCanvas();
        this.drawFullscreenMap();
      }
    });
  }

  isAnyOtherModalOpen() {
    return Boolean(
      this.briefingModal?.classList.contains('open') ||
      this.loadoutModal?.classList.contains('open') ||
      this.racingVehicleModal?.classList.contains('open') ||
      (this.passedOverlay && !this.passedOverlay.classList.contains('outcome-hidden')) ||
      (this.failedOverlay && !this.failedOverlay.classList.contains('outcome-hidden')) ||
      (this.raceResultsOverlay && !this.raceResultsOverlay.classList.contains('outcome-hidden'))
    );
  }

  resizeMapCanvas() {
    if (!this.mapCanvas) return;
    const rect = this.mapCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);

    if (this.mapCanvas.width !== w || this.mapCanvas.height !== h) {
      this.mapCanvas.width = w;
      this.mapCanvas.height = h;
    }
  }

  toggleWorldMap() {
    if (this.isMapOpen) {
      this.closeWorldMap();
    } else {
      this.openWorldMap();
    }
  }

  openWorldMap() {
    if (!this.mapModal) return;
    document.exitPointerLock?.();
    this.isMapOpen = true;
    this.mapModal.classList.remove('modal-hidden');

    if (this.lastPlayerPos) {
      this.mapPan.x = this.lastPlayerPos.x;
      this.mapPan.z = this.lastPlayerPos.z;
    } else {
      this.mapPan.x = 0;
      this.mapPan.z = 0;
    }

    this.resizeMapCanvas();
    this.drawFullscreenMap();
  }

  closeWorldMap() {
    if (!this.mapModal) return;
    this.isMapOpen = false;
    this.mapModal.classList.add('modal-hidden');
  }

  isWorldMapOpen() {
    return this.isMapOpen;
  }

  clampMapPan() {
    const limit = 1150;
    this.mapPan.x = Math.max(-limit, Math.min(limit, this.mapPan.x));
    this.mapPan.z = Math.max(-limit, Math.min(limit, this.mapPan.z));
  }

  zoomMap(factor, focusClientX = null, focusClientY = null) {
    const prevZoom = this.mapZoom;
    this.mapZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.mapZoom * factor));

    if (focusClientX !== null && focusClientY !== null && this.mapCanvas) {
      const rect = this.mapCanvas.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const fx = focusClientX - rect.left - cx;
      const fy = focusClientY - rect.top - cy;

      this.mapPan.x += fx / prevZoom - fx / this.mapZoom;
      this.mapPan.z += fy / prevZoom - fy / this.mapZoom;
      this.clampMapPan();
    }

    this.drawFullscreenMap();
  }

  recenterMap() {
    if (this.lastPlayerPos) {
      this.mapPan.x = this.lastPlayerPos.x;
      this.mapPan.z = this.lastPlayerPos.z;
    } else {
      this.mapPan.x = 0;
      this.mapPan.z = 0;
    }
    this.mapZoom = 1.0;
    this.drawFullscreenMap();
  }

  fitOverview() {
    this.mapPan.x = 0;
    this.mapPan.z = 0;
    this.mapZoom = 0.32;
    this.drawFullscreenMap();
  }

  /**
   * Draws the complete geographically reconstructed 2400m x 2400m Hodal map
   */
  drawFullscreenMap() {
    if (!this.mapCtx || !this.mapCanvas || !this.isMapOpen) return;

    const ctx = this.mapCtx;
    const w = this.mapCanvas.width;
    const h = this.mapCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const zoom = this.mapZoom;

    // Clear background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Save world transform
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(zoom, zoom);
    ctx.translate(-this.mapPan.x, -this.mapPan.z);

    // 0. Surrounding Vast Ocean & Sandy Coastline
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(-3000, -3000, 6000, 6000);

    ctx.fillStyle = '#d4a373';
    ctx.fillRect(-1225, -1225, 2450, 2450);

    // 1. Base Agricultural Earth (Full 2400m x 2400m bounds)
    ctx.fillStyle = '#223018';
    ctx.fillRect(-1200, -1200, 2400, 2400);

    // Surrounding Ocean Water Labels
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.font = 'bold 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌊 OPEN OCEAN / REGIONAL WATERS', 0, -1450);
    ctx.fillText('🌊 OPEN OCEAN / REGIONAL WATERS', 0, 1450);
    ctx.fillText('🌊 OPEN OCEAN', -1450, 0);
    ctx.fillText('🌊 OPEN OCEAN', 1450, 0);

    // Coordinate Grid (every 200m)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1 / zoom;
    ctx.beginPath();
    for (let g = -1200; g <= 1200; g += 200) {
      ctx.moveTo(g, -1200); ctx.lineTo(g, 1200);
      ctx.moveTo(-1200, g); ctx.lineTo(1200, g);
    }
    ctx.stroke();

    // 2. Farmland Parcels (Mustard, Wheat, Fallow)
    // Sarson / Mustard Fields (Vibrant Gold-Yellow)
    ctx.fillStyle = '#9cb528';
    [
      { x: -110, z: -110, w: 90, h: 80 },
      { x: -110, z: -25, w: 85, h: 70 },
      { x: 30, z: -130, w: 95, h: 75 },
      { x: -320, z: -280, w: 180, h: 140 },
      { x: -380, z: -520, w: 190, h: 180 },
      { x: -490, z: 120, w: 200, h: 170 },
      { x: -840, z: 240, w: 220, h: 210 },
      { x: 620, z: -320, w: 240, h: 190 },
      { x: 320, z: 280, w: 180, h: 160 },
      { x: 880, z: 220, w: 240, h: 200 }
    ].forEach((f) => {
      ctx.fillRect(f.x - f.w / 2, f.z - f.h / 2, f.w, f.h);
      ctx.strokeStyle = '#71851b';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(f.x - f.w / 2, f.z - f.h / 2, f.w, f.h);
    });

    // Gehun / Wheat Fields (Deep Haryana Green)
    ctx.fillStyle = '#3e6320';
    [
      { x: -120, z: 65, w: 80, h: 85 },
      { x: -110, z: 155, w: 90, h: 75 },
      { x: 35, z: 140, w: 100, h: 80 },
      { x: -520, z: -340, w: 210, h: 160 },
      { x: -680, z: -580, w: 260, h: 220 },
      { x: -280, z: 180, w: 170, h: 150 },
      { x: -650, z: 380, w: 250, h: 200 },
      { x: 380, z: -260, w: 210, h: 170 },
      { x: 540, z: 320, w: 220, h: 180 },
      { x: 740, z: 460, w: 250, h: 220 }
    ].forEach((f) => {
      ctx.fillRect(f.x - f.w / 2, f.z - f.h / 2, f.w, f.h);
      ctx.strokeStyle = '#274211';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(f.x - f.w / 2, f.z - f.h / 2, f.w, f.h);
    });

    // 3. Waterways: Eastern Yamuna River Channel & Agra Canal Corridor
    // Eastern Yamuna Channel (150m to 240m east, running north-south)
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(150, -1200, 90, 2400);

    // River embankment & water flow detail
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(150, -1200); ctx.lineTo(150, 1200);
    ctx.moveTo(240, -1200); ctx.lineTo(240, 1200);
    ctx.stroke();

    // Agra Canal diagonal corridor (from southeast across towards southwest)
    ctx.save();
    ctx.strokeStyle = '#64748b'; // Concrete Embankment
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(380, 1200); ctx.lineTo(1150, 140);
    ctx.stroke();

    ctx.strokeStyle = '#0284c7'; // Canal Water
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(380, 1200); ctx.lineTo(1150, 140);
    ctx.stroke();
    ctx.restore();

    // 4. Urban Settlements Footprints (Central Hodal & Surrounding Villages)
    ctx.fillStyle = 'rgba(51, 65, 85, 0.45)';
    // Central Hodal town polygon
    ctx.beginPath();
    ctx.rect(-140, -180, 280, 360);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 5. Road Corridors
    // NH-19 (Delhi-Agra 4-lane Highway Spine)
    ctx.fillStyle = '#181f26';
    ctx.fillRect(-11, -1200, 22, 2400);
    // White outer road shoulder marks
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-11, -1200); ctx.lineTo(-11, 1200);
    ctx.moveTo(11, -1200); ctx.lineTo(11, 1200);
    ctx.stroke();
    // Yellow Center Divider / Median
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-0.7, -1200, 1.4, 2400);

    // Secondary Highways and Corridors
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineCap = 'round';

    // MDR-131 Punhana Road (SW corridor)
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-220, 25);
    ctx.lineTo(-550, 110);
    ctx.lineTo(-820, 240);
    ctx.lineTo(-1180, 420);
    ctx.stroke();

    // MDR-132 Sondhad Road (NW corridor)
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-180, -210);
    ctx.lineTo(-480, -480);
    ctx.lineTo(-980, -960);
    ctx.stroke();

    // Hodal-Hasanpur Road (East corridor towards Yamuna)
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(240, -15);
    ctx.lineTo(580, -65);
    ctx.lineTo(920, -110);
    ctx.lineTo(1180, -140);
    ctx.stroke();

    // Central Hodal Bazaar & Commercial Streets
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-45, -160); ctx.lineTo(-45, 160);
    ctx.moveTo(45, -160); ctx.lineTo(45, 160);
    ctx.moveTo(-192, -80); ctx.lineTo(140, -80);
    ctx.moveTo(-120, 80); ctx.lineTo(120, 80);
    ctx.moveTo(45, -112); ctx.lineTo(85, -112); // School branch
    ctx.stroke();

    // Royal Oasis Pool Resort footprint on Full World Map (-230, -85)
    ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.fillRect(-269, -119, 78, 68);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(-252, -99, 32, 16);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(-247, -72.5, 14, 11);

    // Dashed Center Markings on Major State Highways
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.0;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    // MDR-131
    ctx.moveTo(0, 0); ctx.lineTo(-220, 25); ctx.lineTo(-550, 110); ctx.lineTo(-820, 240); ctx.lineTo(-1180, 420);
    // MDR-132
    ctx.moveTo(0, 0); ctx.lineTo(-180, -210); ctx.lineTo(-480, -480); ctx.lineTo(-980, -960);
    // Hasanpur
    ctx.moveTo(0, 0); ctx.lineTo(240, -15); ctx.lineTo(580, -65); ctx.lineTo(920, -110); ctx.lineTo(1180, -140);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Central Chowk Monument Ring
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#4d7c0f';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    // 6. Helipad Concrete Surface Marker
    const hpx = 32;
    const hpz = -26;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(hpx, hpz, 9.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', hpx, hpz);

    // 7. Surrounding Regional Villages
    const villageClusters = [
      { name: 'BAKASUA PATTI', x: -550, z: 110 },
      { name: 'RAVIA PATTI', x: -620, z: 220 },
      { name: 'SONDHAD', x: -520, z: -500 },
      { name: 'KHIRBI', x: 620, z: -80 },
      { name: 'BAPTOLI', x: 920, z: -120 },
      { name: 'HATANA', x: 750, z: 320 }
    ];

    villageClusters.forEach((v) => {
      // Village Chopal green circle
      ctx.beginPath();
      ctx.arc(v.x, v.z, 22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(6, 95, 70, 0.4)';
      ctx.fill();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Village Badge
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(v.name).width + 8;
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(v.x - tw / 2, v.z - 7, tw, 14);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1;
      ctx.strokeRect(v.x - tw / 2, v.z - 7, tw, 14);
      ctx.fillStyle = '#ecfdf5';
      ctx.fillText(`🏡 ${v.name}`, v.x, v.z);
    });

    // 8. Key Landmarks Badges
    const landmarks = [
      { name: 'HODAL CHOWK', x: 0, z: 0, icon: '🏛️', col: '#facc15', bg: '#0f172a' },
      { name: 'KAALI MURTI MANDIR', x: 42, z: -65, icon: '🛕', col: '#fef08a', bg: '#991b1b' },
      { name: 'CLUB HODAL NIGHTS', x: 85, z: -120, icon: '🎵', col: '#f43f5e', bg: '#0f172a' },
      { name: 'ROYAL OASIS POOL', x: -230, z: -85, icon: '🏊', col: '#38bdf8', bg: '#0369a1' },
      { name: 'SPORTS COMPLEX', x: -270, z: 110, icon: '⚽', col: '#4ade80', bg: '#14532d' },
      { name: 'HODAL POLICE STATION', x: -45, z: -35, icon: '🚔', col: '#93c5fd', bg: '#1e3a8a' },
      { name: 'OCEAN BOAT RACE', x: 165, z: 15, icon: '🚤', col: '#38bdf8', bg: '#0c4a6e' },
      { name: 'DEFENSE COMMUNICATIONS POST', x: -65, z: -150, icon: '🛡️', col: '#f87171', bg: '#7f1d1d' },
      { name: 'GOVINDAM PALACE', x: 30, z: 85, icon: '🏰', col: '#fed7aa', bg: '#9a3412' },
      { name: 'SHRI RADHA RANI PALACE', x: -35, z: 115, icon: '🏛️', col: '#fed7aa', bg: '#9a3412' },
      { name: 'KISHAN SINGH HOSPITAL', x: 38, z: 30, icon: '🏥', col: '#fca5a5', bg: '#881337' },
      { name: 'HODAL TEHSIL OFFICE', x: -30, z: 45, icon: '⚖️', col: '#cbd5e1', bg: '#1e293b' },
      { name: 'GOVT HIGH SCHOOL (M4)', x: 83, z: -110, icon: '🏫', col: '#93c5fd', bg: '#1e3a8a' },
      { name: 'GRAND SPEEDWAY (M3)', x: -15, z: -270, icon: '🏁', col: '#fdba74', bg: '#7c2d12' },
      { name: 'BUFFALO CORRAL (M1)', x: -95, z: 65, icon: '🐂', col: '#86efac', bg: '#14532d' },
      { name: 'RICKKY BOSS ARENA (M2)', x: 45, z: 125, icon: '🐺', col: '#f87171', bg: '#7f1d1d' },
      { name: 'MILITARY HELIPAD', x: 32, z: -26, icon: '🚁', col: '#fef08a', bg: '#334155' }
    ];

    landmarks.forEach((lm) => {
      ctx.font = 'bold 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = `${lm.icon} ${lm.name}`;
      const tw = ctx.measureText(label).width + 8;
      ctx.fillStyle = lm.bg;
      ctx.fillRect(lm.x - tw / 2, lm.z - 6.5, tw, 13);
      ctx.strokeStyle = lm.col;
      ctx.lineWidth = 1;
      ctx.strokeRect(lm.x - tw / 2, lm.z - 6.5, tw, 13);
      ctx.fillStyle = lm.col;
      ctx.fillText(label, lm.x, lm.z);
    });

    // 9. Story Mission Markers
    const storyMissions = [
      { id: 'M1', name: 'THE GREAT ESCAPE', x: -95, z: 65, color: '#22c55e' },
      { id: 'M2', name: 'RICKKY – WHITE BEAST', x: 45, z: 125, color: '#ef4444' },
      { id: 'M3', name: 'HODAL RACING CHAMPIONSHIP', x: -15, z: -270, color: '#f97316' },
      { id: 'M4', name: 'OPERATION SCHOOL TAKEOVER', x: 83, z: -110, color: '#38bdf8' }
    ];

    storyMissions.forEach((sm) => {
      // Pulsing outer beacon
      ctx.save();
      ctx.beginPath();
      ctx.arc(sm.x, sm.z, 14, 0, Math.PI * 2);
      ctx.strokeStyle = sm.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sm.x, sm.z, 6, 0, Math.PI * 2);
      ctx.fillStyle = sm.color;
      ctx.fill();

      // Mission Label
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const badge = `🚩 [${sm.id}] ${sm.name}`;
      const tw = ctx.measureText(badge).width + 6;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sm.x - tw / 2, sm.z - 22, tw, 12);
      ctx.strokeStyle = sm.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(sm.x - tw / 2, sm.z - 22, tw, 12);
      ctx.fillStyle = sm.color;
      ctx.fillText(badge, sm.x, sm.z - 16);
      ctx.restore();
    });

    // 10. Parked Vehicles (when not mounted)
    // BMW Sedan
    if (!this.lastIsBmwMounted && this.lastBmwPos) {
      ctx.save();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(this.lastBmwPos.x, this.lastBmwPos.z, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚗', this.lastBmwPos.x, this.lastBmwPos.z);
      ctx.restore();
    }

    // Royal Bullet 350
    if (!this.lastIsBikeMounted && this.lastBikePos) {
      ctx.save();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(this.lastBikePos.x, this.lastBikePos.z, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🏍️', this.lastBikePos.x, this.lastBikePos.z);
      ctx.restore();
    }

    // Combat Helicopter
    if (!this.lastIsHeliMounted && this.lastHeliPos) {
      ctx.save();
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(this.lastHeliPos.x, this.lastHeliPos.z, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚁', this.lastHeliPos.x, this.lastHeliPos.z);
      ctx.restore();
    }

    // 11. Live Player Marker (Golden Beacon + Directional Arrow)
    if (this.lastPlayerPos) {
      const px = this.lastPlayerPos.x;
      const pz = this.lastPlayerPos.z;
      const prot = this.lastPlayerRot || 0;

      ctx.save();
      // Outer radar pulse ring
      ctx.beginPath();
      ctx.arc(px, pz, 16, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Player Arrow translated and rotated to heading
      ctx.translate(px, pz);
      ctx.rotate(prot);

      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(9, 10);
      ctx.lineTo(0, 5);
      ctx.lineTo(-9, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // "YOU" Label
      ctx.save();
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const youLabel = '📍 YOU';
      const ytw = ctx.measureText(youLabel).width + 6;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px - ytw / 2, pz + 16, ytw, 13);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(youLabel, px, pz + 23);
      ctx.restore();
    }

    // Draw GPS Navigation Route on Fullscreen Map
    if (window.__JAAT6?.gpsManager?.target && this.lastPlayerPos) {
      const gps = window.__JAAT6.gpsManager;
      ctx.save();
      ctx.strokeStyle = gps.type === 'MISSION_START' ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 3.0 / zoom;
      ctx.setLineDash([8 / zoom, 6 / zoom]);
      ctx.lineDashOffset = -gps.time * 25;

      ctx.beginPath();
      ctx.moveTo(this.lastPlayerPos.x, this.lastPlayerPos.z);
      ctx.lineTo(gps.target.x, gps.target.z);
      ctx.stroke();

      // Pulsing waypoint ring
      ctx.setLineDash([]);
      ctx.fillStyle = gps.type === 'MISSION_START' ? '#facc15' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(gps.target.x, gps.target.z, 9 / zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 / zoom;
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();

    // 12. Update Top Telemetry Readouts
    if (this.lastPlayerPos) {
      if (this.mapLocLabel) {
        this.mapLocLabel.textContent = this.detectLocation(this.lastPlayerPos);
      }
      if (this.mapCoordsLabel) {
        this.mapCoordsLabel.textContent = `X: ${this.lastPlayerPos.x.toFixed(1)}, Z: ${this.lastPlayerPos.z.toFixed(1)}`;
      }
      if (this.mapHeadingLabel) {
        let deg = Math.round((-((this.lastPlayerRot || 0) * 180) / Math.PI) % 360);
        if (deg < 0) deg += 360;
        let card = 'N';
        if (deg >= 337.5 || deg < 22.5) card = 'N';
        else if (deg < 67.5) card = 'NE';
        else if (deg < 112.5) card = 'E';
        else if (deg < 157.5) card = 'SE';
        else if (deg < 202.5) card = 'S';
        else if (deg < 247.5) card = 'SW';
        else if (deg < 292.5) card = 'W';
        else card = 'NW';
        this.mapHeadingLabel.textContent = `${deg}° ${card}`;
      }
    }
  }

  initWantedStarsHUD() {
    this.wantedContainer = document.getElementById('wanted-stars-container');
    if (!this.wantedContainer) {
      this.wantedContainer = document.createElement('div');
      this.wantedContainer.id = 'wanted-stars-container';
      this.wantedContainer.style.position = 'fixed';
      this.wantedContainer.style.top = '16px';
      this.wantedContainer.style.right = '16px';
      this.wantedContainer.style.display = 'none';
      this.wantedContainer.style.alignItems = 'center';
      this.wantedContainer.style.gap = '4px';
      this.wantedContainer.style.background = 'rgba(15, 23, 42, 0.88)';
      this.wantedContainer.style.padding = '6px 14px';
      this.wantedContainer.style.borderRadius = '8px';
      this.wantedContainer.style.border = '1px solid rgba(239, 68, 68, 0.6)';
      this.wantedContainer.style.boxShadow = '0 4px 14px rgba(0, 0, 0, 0.5)';
      this.wantedContainer.style.zIndex = '999';
      document.body.appendChild(this.wantedContainer);
    }
  }

  updateWantedStars(stars = 0) {
    this.initWantedStarsHUD();
    if (!this.wantedContainer) return;

    if (stars <= 0) {
      this.wantedContainer.style.display = 'none';
      return;
    }

    this.wantedContainer.style.display = 'flex';
    let starHtml = '<span style="color:#ef4444;font-weight:900;font-size:12px;margin-right:6px;letter-spacing:1px;">WANTED</span>';
    for (let i = 1; i <= 5; i++) {
      if (i <= stars) {
        starHtml += '<span style="color:#facc15;font-size:18px;text-shadow:0 0 8px #facc15;">★</span>';
      } else {
        starHtml += '<span style="color:#475569;font-size:18px;">★</span>';
      }
    }
    this.wantedContainer.innerHTML = starHtml;
  }
}
