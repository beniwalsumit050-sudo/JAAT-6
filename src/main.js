import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { AudioManager } from './core/AudioManager.js';
import { InputManager } from './core/InputManager.js';
import { World } from './world/World.js';
import { Player } from './entities/Player.js';
import { ThirdPersonCamera } from './entities/ThirdPersonCamera.js';
import { HUD } from './ui/HUD.js';
import { MobileControls } from './ui/MobileControls.js';
import { MissionManager } from './missions/MissionManager.js';
import { CombatSystem } from './weapons/CombatSystem.js';
import { TrafficManager } from './entities/TrafficManager.js';
import { NPCManager } from './entities/NPCManager.js';
import { ActivityManager } from './world/ActivityManager.js';
import { PoliceManager } from './entities/PoliceManager.js';
import { VehicleInteractionManager } from './entities/VehicleInteractionManager.js';
import { CasinoGameEngine } from './core/CasinoGameEngine.js';
import { CasinoUI } from './ui/CasinoUI.js';
import { MissionSelectUI } from './ui/MissionSelectUI.js';
import { GPSManager } from './core/GPSManager.js';

/**
 * JAAT-6: Hodal Open World (Milestone 4.1: Weapon & Pre-Mission Loadout System)
 * Master entry point orchestrating player movement, vehicle driving,
 * weapon loadouts, tactical combat, procedural audio, chase camera, missions, and HUD/minimap.
 */
function initGame() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Canvas element #game-canvas not found.');
    return;
  }

  // 1. Core 3D Engine
  const engine = new Engine(canvas);

  // 2. Procedural Web Audio API Manager
  const audioManager = new AudioManager();

  // 3. Platform-agnostic Input Manager
  const inputManager = new InputManager(canvas);

  // 4. Procedural Open World (Hodal, Haryana)
  const world = new World(engine.scene);

  // 5. Playable Vehicles (Starter Motorcycle, BMW, Lamborghini, Moonlander, Military Helicopter & Rescued Murrah Buffalo)
  const motorcycle = world.getMotorcycle();
  const bmw = world.getBMW();
  const lamborghini = world.getLamborghini();
  const moonlander = world.getMoonlander();
  const helicopter = world.getHelicopter();
  const buffalo = world.getBuffalo();
  let activeVehicle = null;
  let heliLogTimer = 0;
  let lastHeliState = '';
  let oceanWarnTimer = 0;
  let heliBoundaryTimer = 0;

  inputManager.onFlightKey = (code, isPressed) => {
    if (activeVehicle === helicopter) {
      console.log(`[JAAT-6 HELI INPUT] Key ${code}: ${isPressed ? 'DOWN' : 'UP'}`);
    }
  };

  // 6. Upgraded Player with Health & Vitals
  const spawnPoint = new THREE.Vector3(2, 0.2, 10);
  const player = new Player(engine.scene, spawnPoint);

  // 7. Third-Person & Motorcycle Chase Camera
  const cameraController = new ThirdPersonCamera(engine.camera, player);
  cameraController.setMode('MENU');
  cameraController.setWorldBuildings(world.getBuildings());
  cameraController.setOnModeChangeCallback((modeName) => hud.showCameraModeToast(modeName));

  // Ambient Civilian Traffic & NPCs (Hodal Living World)
  const trafficManager = new TrafficManager(engine.scene);
  const npcManager = new NPCManager(engine.scene);

  // Recreational Sports, Law Enforcement & Universal Vehicle Interaction/Takeover
  const activityManager = new ActivityManager(world.getSportsComplex());
  const policeManager = new PoliceManager(engine.scene);
  const takeoverManager = new VehicleInteractionManager(engine.scene, {
    world,
    trafficManager,
    policeManager
  });

  // 8. HUD & Minimap Radar
  const hud = new HUD();
  hud.updatePlayerHealth(player.health, player.maxHealth);

  player.onHealthChanged = (health, maxHealth) => {
    hud.updatePlayerHealth(health, maxHealth);
  };
  player.onDamaged = () => {
    hud.triggerDamageFlash();
  };
  player.onDied = () => {
    console.log('[JAAT-6] Player was defeated.');
    const activeMission = missionManager.getActiveMission();
    if (activeMission && activeMission.status === 'ACTIVE') {
      const reason = activeMission.id === 'rickky_boss'
        ? 'Mauled by Rickky – The White Beast!'
        : 'Wasted in action!';
      activeMission.fail(reason);
    } else {
      hud.showDefeatNotification('WASTED', 'RESPAWNING...');
      setTimeout(() => {
        player.respawn();
      }, 2500);
    }
  };

  // 9. Open-World Mission System (Milestone 4, 4.3 Boss Battle & Milestone 5 Racing Championship)
  const missionManager = new MissionManager(engine.scene, world);
  takeoverManager.setDependencies({ missionManager });
  hud.updateWallet(missionManager.cash);

  // 9B. CASA TOPKA Casino Engine & Free Mission Selection UI
  const casinoZone = world.getCasinoZone();
  const casinoEngine = new CasinoGameEngine(missionManager, audioManager);
  const casinoUI = new CasinoUI(casinoEngine, missionManager, audioManager, hud);
  const missionSelectUI = new MissionSelectUI(missionManager, audioManager, player, hud);

  // 9C. Centralized Tactical GPS Navigation System & 3D Waypoint Arrow
  const gpsManager = new GPSManager(engine.scene, engine.camera);
  missionManager.setGPSManager(gpsManager);

  // Bind Header & World Map Mission Select Buttons
  const headerMissionBtn = document.getElementById('btn-open-missions');
  if (headerMissionBtn) {
    headerMissionBtn.addEventListener('click', () => {
      audioManager.playConfirm();
      missionSelectUI.toggle();
    });
  }
  const mapMissionBtn = document.getElementById('map-btn-open-missions');
  if (mapMissionBtn) {
    mapMissionBtn.addEventListener('click', () => {
      audioManager.playConfirm();
      hud.closeWorldMap();
      missionSelectUI.open();
    });
  }

  // Expose global debug & QA testing handles for automated verification
  window.THREE = THREE;
  window.__JAAT6 = {
    THREE,
    engine,
    player,
    cameraController,
    world,
    missionManager,
    gpsManager,
    casinoZone,
    casinoEngine,
    casinoUI,
    missionSelectUI,
    helicopter,
    bmw,
    lamborghini,
    moonlander,
    motorcycle,
    buffalo,
    trafficManager,
    npcManager,
    activityManager,
    policeManager,
    takeoverManager,
    vehicleInteractionManager: takeoverManager,
    audioManager,
    inputManager,
    hud,
    setActiveVehicle: (v) => { activeVehicle = v; },
    getActiveVehicle: () => activeVehicle
  };

  // 10. Weapon Selection, Pre-Mission Loadout & Combat System (Milestone 4.1)
  const combatSystem = new CombatSystem(engine.scene, engine.camera, player, audioManager);
  hud.selectPrimaryWeapon(combatSystem.primaryWeapon.id);

  combatSystem.onHitConfirmed = (hitTarget, hitPoint, weapon) => {
    const isDefeated = Boolean(hitTarget.isDead || hitTarget.isDefeated || hitTarget.isStunned || hitTarget.health <= 0);
    hud.triggerHitmarker(isDefeated);
  };

  hud.onLoadoutConfirmed = (chosenPrimaryId) => {
    audioManager.playConfirm();
    combatSystem.setLoadout(chosenPrimaryId, 'pistol');
    hud.updateAmmoHUD(combatSystem.getActiveWeaponInfo());
  };

  // Racing Championship Mission (Mission 3) Event Hooks
  const racingMission = missionManager.missions.get('racing_championship');
  if (racingMission) {
    racingMission.onRequestVehicleSelection = (onConfirm) => {
      hud.showRacingVehicleModal((chosenCategory) => {
        onConfirm(chosenCategory);
        if (chosenCategory === 'CAR') {
          audioManager.startCarEngine();
          bmw.enter(player);
          cameraController.setDrivingTarget(bmw, 'CAR');
          hud.setDrivingMode(true, 'BMW M-SPORT SEDAN', 180);
          activeVehicle = bmw;
        } else if (chosenCategory === 'MOTORCYCLE') {
          audioManager.startMotorcycleEngine();
          motorcycle.mount(player);
          cameraController.setDrivingTarget(motorcycle, 'BIKE');
          hud.setDrivingMode(true, 'ROYAL BULLET 350', 95);
          activeVehicle = motorcycle;
        } else if (chosenCategory === 'BUFFALO') {
          buffalo.mount(player);
          cameraController.setDrivingTarget(buffalo, 'BUFFALO');
          hud.setDrivingMode(true, 'MURRAH BUFFALO', 48);
          activeVehicle = buffalo;
        }
      });
    };

    racingMission.onCountdownTick = (text) => {
      hud.showRacingCountdown(text);
      if (text === 'GO!') {
        setTimeout(() => hud.hideRacingCountdown(), 1200);
      }
    };

    racingMission.onRaceStarted = () => {
      hud.hideRacingCountdown();
      hud.setRacingHUDVisible(true);
    };

    racingMission.onLeaderboardUpdate = (data) => {
      hud.updateRacingHUD(
        data.playerPosition,
        data.totalRacers,
        data.currentLap,
        data.totalLaps,
        data.raceTimer,
        data.bestLap
      );
    };

    racingMission.onRaceFinished = (data) => {
      hud.setRacingHUDVisible(false);
      hud.showRacingResults(data, () => {
        hud.updateWallet(missionManager.cash);
      });
    };
  }

  missionManager.onMissionStarted = (m) => {
    hud.updateMissionCard(m);
  };
  missionManager.onObjectiveUpdated = (m, obj) => {
    hud.updateMissionCard(m);
  };
  missionManager.onMissionCompleted = (m, rewardCash, rewardXp) => {
    hud.setRacingHUDVisible(false);
    hud.updateWallet(missionManager.cash);
    hud.showMissionPassed(m, rewardCash, rewardXp, () => {
      hud.updateWallet(missionManager.cash);
    });
  };
  missionManager.onMissionFailed = (m, reason) => {
    hud.setRacingHUDVisible(false);
    hud.hideRacingCountdown();
    hud.showMissionFailed(m, reason, () => {
      // Retry
      if (m.id === 'rickky_boss') {
        player.position.set(45, 0.15, 96); // Arena entrance north side
        player.mesh.position.copy(player.position);
      } else if (m.id === 'racing_championship') {
        player.position.set(-15, 0.1, -270); // Speedway entrance
        player.mesh.position.copy(player.position);
      } else if (m.id === 'school_takeover') {
        player.position.set(83, 0.15, -112); // School gate entrance
        player.mesh.position.copy(player.position);
      }
      player.resetHealth();
      missionManager.restartActiveMission(audioManager);
    }, () => {
      // Abandon
      player.position.set(2, 0.2, 10); // Hodal Chowk
      player.mesh.position.copy(player.position);
      player.resetHealth();
      missionManager.abandonActiveMission();
    });
  };

  // 9. Mobile Virtual Touch Controls
  const mobileControls = new MobileControls(inputManager);

  // 10. UI Elements & Modals
  const menuOverlay = document.getElementById('main-menu-overlay');
  const hudRoot = document.getElementById('ui-root');

  const btnNewGame = document.getElementById('btn-new-game');
  const btnSettings = document.getElementById('btn-settings');
  const btnAbout = document.getElementById('btn-about');

  const settingsModal = document.getElementById('settings-modal');
  const closeSettingsBtn = document.getElementById('close-settings-btn');
  const saveSettingsBtn = document.getElementById('save-settings-btn');

  const aboutModal = document.getElementById('about-modal');
  const closeAboutBtn = document.getElementById('close-about-btn');
  const confirmAboutBtn = document.getElementById('confirm-about-btn');

  const masterVolSlider = document.getElementById('master-vol-slider');
  const masterVolVal = document.getElementById('master-vol-val');
  const musicVolSlider = document.getElementById('music-vol-slider');
  const musicVolVal = document.getElementById('music-vol-val');
  const sfxVolSlider = document.getElementById('sfx-vol-slider');
  const sfxVolVal = document.getElementById('sfx-vol-val');
  const musicMuteBtn = document.getElementById('music-mute-btn');
  const mouseSensSlider = document.getElementById('mouse-sens-slider');
  const qualityBtns = document.querySelectorAll('.quality-btn');

  // Start continuous background music & ambience on first valid user gesture
  const ensureAudioUnlocked = () => {
    audioManager.init();
    audioManager.resume();
    if (!audioManager.bgmUserTriggered) {
      audioManager.startMusic();
      audioManager.startAmbience();
    } else if (audioManager.pendingBlockedTrackId || audioManager.musicStatus === 'AUTOPLAY_BLOCKED') {
      audioManager.startMusic();
    }
  };
  window.addEventListener('pointerdown', ensureAudioUnlocked);
  window.addEventListener('keydown', ensureAudioUnlocked);
  window.addEventListener('touchstart', ensureAudioUnlocked);

  audioManager.onAutoplayBlocked = () => {
    hud?.showNotification?.('🔇 Browser blocked autoplay audio — click or tap anywhere to start music!', 'warning');
  };

  // Optional Audio Debug Panel & Settings Audio Test Button
  const audioDebugPanel = document.getElementById('audio-debug-panel');
  const btnTestAudio = document.getElementById('btn-test-audio');
  const btnToggleAudioDebug = document.getElementById('btn-toggle-audio-debug');
  const audioTestStatus = document.getElementById('audio-test-status');
  let isAudioDebugOpen = false;

  const updateAudioDebugUI = (state) => {
    if (!state || !isAudioDebugOpen) return;
    const tEl = document.getElementById('adbg-track');
    const sEl = document.getElementById('adbg-source');
    const stEl = document.getElementById('adbg-status');
    const vEl = document.getElementById('adbg-vol');
    const cEl = document.getElementById('adbg-ctx');
    const eRow = document.getElementById('adbg-err-row');
    const eEl = document.getElementById('adbg-err');

    if (tEl) tEl.textContent = state.trackName;
    if (sEl) sEl.textContent = state.source ? decodeURIComponent(state.source.split('/').pop() || state.source) : 'NONE';
    if (stEl) stEl.textContent = state.status;
    if (vEl) vEl.textContent = `${state.volumePct}%`;
    if (cEl) cEl.textContent = state.ctxState;
    if (eRow && eEl) {
      if (state.error) {
        eRow.style.display = 'flex';
        eEl.textContent = state.error;
      } else {
        eRow.style.display = 'none';
      }
    }
  };

  audioManager.onAudioStateChange = updateAudioDebugUI;

  const toggleAudioDebug = () => {
    isAudioDebugOpen = !isAudioDebugOpen;
    if (audioDebugPanel) {
      audioDebugPanel.classList.toggle('audio-debug-hidden', !isAudioDebugOpen);
    }
    if (btnToggleAudioDebug) {
      btnToggleAudioDebug.textContent = isAudioDebugOpen ? '📊 DEBUG: ON' : '📊 DEBUG: OFF';
    }
    if (isAudioDebugOpen) {
      updateAudioDebugUI(audioManager.getAudioDebugState());
    }
  };

  btnToggleAudioDebug?.addEventListener('click', toggleAudioDebug);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F8') toggleAudioDebug();
  });

  btnTestAudio?.addEventListener('click', async () => {
    if (audioTestStatus) {
      audioTestStatus.textContent = '⏳ Testing audio playback...';
      audioTestStatus.style.color = '#38bdf8';
    }
    const res = await audioManager.playTestMusicSample();
    if (audioTestStatus) {
      if (res.ok) {
        audioTestStatus.textContent = `✅ Playing "${res.state.trackName}" (${res.state.volumePct}%, AudioCtx: ${res.state.ctxState})`;
        audioTestStatus.style.color = '#4ade80';
      } else {
        audioTestStatus.textContent = `⚠️ Audio issue: ${res.error}`;
        audioTestStatus.style.color = '#f87171';
      }
    }
    updateAudioDebugUI(audioManager.getAudioDebugState());
  });

  // Bind audio hover feedback on all interactive menu items
  const clickableButtons = document.querySelectorAll('.menu-btn:not(.disabled), .quality-btn, .btn-action, .modal-close');
  clickableButtons.forEach((btn) => {
    btn.addEventListener('mouseenter', () => {
      audioManager.playHover();
    });
  });

  // Action: NEW GAME -> Smooth transition into gameplay
  if (btnNewGame) {
    btnNewGame.addEventListener('click', () => {
      audioManager.init();
      audioManager.startMusic();
      audioManager.playConfirm();
      audioManager.startAmbience();
      document.activeElement?.blur?.();

      if (menuOverlay) {
        menuOverlay.classList.add('menu-hidden');
      }

      cameraController.setMode('TRANSITIONING');

      setTimeout(() => {
        if (hudRoot) {
          hudRoot.classList.remove('hud-hidden');
          hud.updateAmmoHUD(combatSystem.getActiveWeaponInfo());
        }
      }, 400);

      if (window.innerWidth > 768) {
        canvas.requestPointerLock?.();
      }
    });
  }

  // Action: SETTINGS MODAL
  if (btnSettings && settingsModal) {
    btnSettings.addEventListener('click', () => {
      audioManager.init();
      audioManager.playConfirm();
      settingsModal.classList.add('open');
    });
  }

  const closeSettings = () => {
    audioManager.playHover();
    document.activeElement?.blur?.();
    settingsModal?.classList.remove('open');
  };
  closeSettingsBtn?.addEventListener('click', closeSettings);
  saveSettingsBtn?.addEventListener('click', closeSettings);

  qualityBtns.forEach((qb) => {
    qb.addEventListener('click', () => {
      audioManager.playConfirm();
      qualityBtns.forEach((b) => b.classList.remove('active'));
      qb.classList.add('active');

      const preset = qb.dataset.preset;
      engine.setGraphicsQuality(preset);
    });
  });

  // Initialize audio sliders & mixer controls from persisted settings
  const initialAudioSettings = audioManager.getAudioSettings();

  if (masterVolSlider) {
    masterVolSlider.value = Math.round(initialAudioSettings.masterVolume * 100);
    if (masterVolVal) masterVolVal.textContent = `${masterVolSlider.value}%`;
    masterVolSlider.addEventListener('input', (e) => {
      const vol = parseFloat(e.target.value) / 100;
      audioManager.setMasterVolume(vol);
      if (masterVolVal) masterVolVal.textContent = `${e.target.value}%`;
    });
  }

  if (musicVolSlider) {
    musicVolSlider.value = Math.round(initialAudioSettings.musicVolume * 100);
    if (musicVolVal) musicVolVal.textContent = `${musicVolSlider.value}%`;
    musicVolSlider.addEventListener('input', (e) => {
      const vol = parseFloat(e.target.value) / 100;
      audioManager.setMusicVolume(vol);
      if (musicVolVal) musicVolVal.textContent = `${e.target.value}%`;
    });
  }

  if (sfxVolSlider) {
    sfxVolSlider.value = Math.round(initialAudioSettings.sfxVolume * 100);
    if (sfxVolVal) sfxVolVal.textContent = `${sfxVolSlider.value}%`;
    sfxVolSlider.addEventListener('input', (e) => {
      const vol = parseFloat(e.target.value) / 100;
      audioManager.setSfxVolume(vol);
      if (sfxVolVal) sfxVolVal.textContent = `${e.target.value}%`;
    });
  }

  if (musicMuteBtn) {
    const syncMuteBtn = () => {
      if (audioManager.isMusicMuted) {
        musicMuteBtn.textContent = '🔇 MUTED';
        musicMuteBtn.classList.add('muted');
      } else {
        musicMuteBtn.textContent = '🔊 ON';
        musicMuteBtn.classList.remove('muted');
      }
    };
    syncMuteBtn();
    musicMuteBtn.addEventListener('click', () => {
      audioManager.setMusicMuted(!audioManager.isMusicMuted);
      syncMuteBtn();
    });
  }

  if (mouseSensSlider) {
    mouseSensSlider.addEventListener('input', (e) => {
      const sens = parseFloat(e.target.value) * 0.0001;
      cameraController.mouseSensitivity = sens;
    });
  }

  // Action: ABOUT MODAL
  if (btnAbout && aboutModal) {
    btnAbout.addEventListener('click', () => {
      audioManager.init();
      audioManager.playConfirm();
      aboutModal.classList.add('open');
    });
  }

  const closeAbout = () => {
    audioManager.playHover();
    document.activeElement?.blur?.();
    aboutModal?.classList.remove('open');
  };
  closeAboutBtn?.addEventListener('click', closeAbout);
  confirmAboutBtn?.addEventListener('click', closeAbout);

  // 11. Master Game Update Loop
  engine.addUpdateCallback((delta) => {
    const isGameplay = cameraController.state !== 'MENU' && cameraController.state !== 'TRANSITIONING';
    const isModalOpen = hud.isAnyModalOpen() || settingsModal?.classList.contains('open') || aboutModal?.classList.contains('open');
    const isTyping = Boolean(document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA'));
    const isCombatBlocked = !isGameplay || isModalOpen || isTyping;

    if (isCombatBlocked) {
      inputManager.clearFireTriggers();
    }

    if (isGameplay) {
      const interactTriggered = inputManager.consumeInteract();

      if (!activeVehicle) {
        // --- ON-FOOT STATE ---
        // 1. Update character kinematics & building collisions (frozen during modal/map)
        if (!isModalOpen) {
          player.update(
            delta,
            inputManager,
            cameraController.getYaw(),
            world.getBuildings()
          );
        } else {
          const dummyIdleInput = {
            getMovement: () => ({ x: 0, z: 0 }),
            getSprint: () => false,
            keys: {},
            touchVec: { x: 0, y: 0 }
          };
          player.update(
            delta,
            dummyIdleInput,
            cameraController.getYaw(),
            world.getBuildings()
          );
        }

        // 2. Tactical Combat System update (Aiming, Shooting, Switching, Guard & Boss hit reactions)
        const combatTargets = missionManager.getAllTargets();
        combatSystem.update(delta, inputManager, combatTargets, false, isCombatBlocked);

        const wepInfo = combatSystem.getActiveWeaponInfo();
        player.setCombatAim(wepInfo.isAiming, cameraController.pitch, cameraController.getYaw(), wepInfo.id);
        cameraController.setAimMode(wepInfo.isAiming && !isCombatBlocked, wepInfo.isSniperZoom && !isCombatBlocked, wepInfo.id === 'sniper_rifle');
        hud.setAimReticleVisible(wepInfo.isAiming && !wepInfo.isSniperZoom && !isCombatBlocked);
        hud.setSniperScopeVisible(wepInfo.isAiming && wepInfo.isSniperZoom && !isCombatBlocked, '4X');
        hud.updateAmmoHUD(wepInfo);
        mobileControls.setZoomVisible(wepInfo.isAiming && wepInfo.hasScope && !isCombatBlocked);

        // 3. Proximity checks for available vehicles & mission objectives
        const objectiveInteraction = missionManager.getObjectiveInteraction(player.position);
        const canEnterHeli = helicopter.canInteract(player.position);
        const canDriveBMW = bmw.canInteract(player.position);
        const canRideBike = motorcycle.canInteract(player.position);
        const canRideBuffalo = buffalo && buffalo.canMount(player.position);
        const availableMission = missionManager.getAvailableMissionAt(player.position);
        const nearbyNPC = !activeVehicle ? npcManager.getClosestInteractable(player.position, 3.2) : null;

        // Landmark & Recreational Facility Proximity
        const casinoTrigger = casinoZone?.getNearbyTrigger(player.position);
        const templeZone = world.getTempleZone?.();
        const isNearMandirBell = templeZone && player.position.distanceTo(templeZone.bellWorldPos) < 3.2;
        const isNearMandirPrayer = templeZone && player.position.distanceTo(templeZone.prayerSpot) < 3.0;
        const poolZone = world.getSwimmingPoolZone?.();
        const poolTrigger = poolZone?.getNearbyTrigger(player.position);
        const sportsComplex = world.getSportsComplex?.();
        const isNearCricket = sportsComplex && player.position.distanceTo(sportsComplex.batsmanSpot) < 3.2;
        const isNearGolf = sportsComplex && player.position.distanceTo(sportsComplex.golfBall.position) < 2.8;
        const boatMission = missionManager.getMission('boat_race');
        const playerBoat = boatMission?.getPlayerBoat?.();
        const canBoardBoat = playerBoat && playerBoat.canInteract(player.position);

        // Vehicle takeover check when on foot (Press F or tap takeover)
        takeoverManager.update(delta, player, activeVehicle, hud);
        const takeoverRequested = inputManager.consumeExit() || inputManager.keys.exitVehicle;
        if (takeoverRequested && takeoverManager.nearbyVehicle) {
          inputManager.keys.exitVehicle = false;
          const commandeered = takeoverManager.takeoverNearbyVehicle(player, cameraController, hud, audioManager);
          if (commandeered) {
            activeVehicle = commandeered;
            audioManager.stopBulletMusic();
            audioManager.stopHelicopterMusic();
            mobileControls.setDrivingMode(true);
          }
        }

        if (objectiveInteraction) {
          hud.setInteractionPrompt(true, objectiveInteraction.label);
          mobileControls.setInteractButton(true, 'RELEASE');
        } else if (casinoTrigger) {
          if (casinoTrigger.type === 'ELENA') {
            hud.setInteractionPrompt(true, 'TALK TO ELENA: CASA TOPKA CASINO (E / TAP)');
            mobileControls.setInteractButton(true, 'ELENA');
          } else if (casinoTrigger.type === 'VIP_LOUNGE') {
            hud.setInteractionPrompt(true, 'ENTER VIP LOUNGE / COLLECT REWARDS (E / TAP)');
            mobileControls.setInteractButton(true, 'VIP');
          } else {
            hud.setInteractionPrompt(true, `PLAY ${casinoTrigger.name.toUpperCase()} (E / TAP)`);
            mobileControls.setInteractButton(true, 'PLAY');
          }
        } else if (isNearMandirBell) {
          hud.setInteractionPrompt(true, 'RING MANDIR BELL (E / TAP)');
          mobileControls.setInteractButton(true, 'BELL');
        } else if (isNearMandirPrayer) {
          hud.setInteractionPrompt(true, 'OFFER PRAYER & PRASAD (E / TAP)');
          mobileControls.setInteractButton(true, 'PRAY');
        } else if (poolTrigger) {
          hud.setInteractionPrompt(true, poolTrigger.label);
          mobileControls.setInteractButton(true, poolTrigger.type === 'CABANA' ? 'OUTFIT' : 'POOL');
        } else if (isNearCricket) {
          hud.setInteractionPrompt(true, 'BAT CRICKET SHOT (E / TAP / SWING)');
          mobileControls.setInteractButton(true, 'BAT');
        } else if (isNearGolf) {
          hud.setInteractionPrompt(true, 'PUTT GOLF BALL (E / TAP)');
          mobileControls.setInteractButton(true, 'PUTT');
        } else if (canBoardBoat) {
          hud.setInteractionPrompt(true, 'BOARD RACING SPEEDBOAT (E / TAP)');
          mobileControls.setInteractButton(true, 'BOARD');
        } else if (canEnterHeli) {
          hud.setInteractionPrompt(true, 'ENTER HELICOPTER');
          mobileControls.setInteractButton(true, 'PILOT');
        } else if (canDriveBMW) {
          hud.setInteractionPrompt(true, 'DRIVE BMW M-SPORT');
          mobileControls.setInteractButton(true, 'DRIVE');
        } else if (canRideBike) {
          hud.setInteractionPrompt(true, 'RIDE ROYAL BULLET');
          mobileControls.setInteractButton(true, 'RIDE');
        } else if (canRideBuffalo) {
          hud.setInteractionPrompt(true, 'RIDE MURRAH BUFFALO');
          mobileControls.setInteractButton(true, 'RIDE');
        } else if (availableMission) {
          const contactName = availableMission.contactName || (availableMission.id === 'rickky_boss'
            ? 'KRISHN'
            : (availableMission.id === 'racing_championship'
              ? 'HIMANSHU'
              : (availableMission.id === 'school_takeover' ? 'SAGAR' : 'BHUMIK')));

          hud.setInteractionPrompt(true, `TALK TO ${contactName.toUpperCase()}: ${availableMission.title}`);
          mobileControls.setInteractButton(true, 'MISSION');
        } else if (nearbyNPC) {
          hud.setInteractionPrompt(true, `TALK TO ${nearbyNPC.name.toUpperCase()} [E]`);
          mobileControls.setInteractButton(true, 'TALK');
        } else {
          hud.setInteractionPrompt(false);
          mobileControls.setInteractButton(false);
        }

        // 3. Enter/Mount/Interact trigger
        if (interactTriggered) {
          if (objectiveInteraction) {
            missionManager.interactObjective(objectiveInteraction, audioManager);
          } else if (casinoTrigger) {
            audioManager.playConfirm();
            if (casinoTrigger.type === 'ELENA') {
              const casinoMission = missionManager.getMission('the_casino_mission');
              if (casinoMission && casinoMission.status !== 'ACTIVE') {
                hud.showMissionBriefing(casinoMission, () => {
                  missionManager.switchMission('the_casino_mission', audioManager);
                }, () => {});
              } else {
                hud.showNPCDialogue('ELENA (FLOOR MANAGER)', 'Welcome to CASA TOPKA! Play the table games or slots on the gaming floor, score a major win, and visit the private VIP lounge.');
              }
            } else if (casinoTrigger.type === 'VIP_LOUNGE') {
              const casinoMission = missionManager.getMission('the_casino_mission');
              if (casinoMission && casinoMission.status === 'ACTIVE' && casinoMission.objectives[2].isCompleted && casinoMission.objectives[3].isCompleted) {
                casinoMission.completeObjective(4);
                casinoMission.complete();
              } else {
                hud.showNPCDialogue('VIP HIGH-ROLLER LOUNGE', 'Exclusive access granted. Luxury hospitality and private bar service at your command.');
              }
            } else {
              casinoUI.open(casinoTrigger.type);
            }
          } else if (isNearMandirBell) {
            templeZone.ringBell(audioManager, hud);
          } else if (isNearMandirPrayer) {
            templeZone.offerPrayer(player, audioManager, hud);
          } else if (poolTrigger) {
            poolZone.handleInteract(poolTrigger, player, audioManager, hud);
          } else if (isNearCricket) {
            sportsComplex.playCricketShot(audioManager, hud);
          } else if (isNearGolf) {
            sportsComplex.puttGolfBall(audioManager, hud);
          } else if (canBoardBoat) {
            audioManager.playConfirm();
            audioManager.startCarEngine();
            playerBoat.enter(player);
            cameraController.setDrivingTarget(playerBoat, 'CAR');
            hud.setDrivingMode(true, 'OFFSHORE SPEEDBOAT', 115);
            hud.setInteractionPrompt(true, 'EXIT SPEEDBOAT');
            mobileControls.setDrivingMode(true);
            mobileControls.setInteractButton(true, 'EXIT');
            activeVehicle = playerBoat;
          } else if (canEnterHeli) {
            audioManager.playConfirm();
            audioManager.startHelicopterEngine();
            audioManager.startHelicopterMusic();

            helicopter.enter(player);
            cameraController.setDrivingTarget(helicopter, 'HELI');
            hud.setHelicopterMode(true);
            hud.setInteractionPrompt(false);
            mobileControls.setHelicopterFlightMode(true);
            activeVehicle = helicopter;
            console.log('[JAAT-6 HELI] Boarded helicopter at:', helicopter.position);
            console.log('[JAAT-6 HELI] Active vehicle set to: HELICOPTER');
          } else if (canDriveBMW) {
            audioManager.playConfirm();
            audioManager.startCarEngine();
            audioManager.stopBulletMusic();
            audioManager.stopHelicopterMusic();

            bmw.enter(player);
            cameraController.setDrivingTarget(bmw, 'CAR');
            hud.setDrivingMode(true, 'BMW M-SPORT SEDAN', 180);
            hud.setInteractionPrompt(true, 'EXIT BMW');
            mobileControls.setDrivingMode(true);
            mobileControls.setInteractButton(true, 'EXIT');
            activeVehicle = bmw;
          } else if (canRideBike) {
            audioManager.playConfirm();
            audioManager.startMotorcycleEngine();
            audioManager.startBulletMusic();

            motorcycle.mount(player);
            cameraController.setDrivingTarget(motorcycle, 'BIKE');
            hud.setDrivingMode(true, 'ROYAL BULLET 350', 95);
            hud.setInteractionPrompt(true, 'DISMOUNT ROYAL BULLET');
            mobileControls.setDrivingMode(true);
            mobileControls.setInteractButton(true, 'EXIT');
            activeVehicle = motorcycle;
          } else if (canRideBuffalo) {
            audioManager.playConfirm();
            audioManager.stopBulletMusic();
            audioManager.stopHelicopterMusic();
            buffalo.mount(player);
            cameraController.setDrivingTarget(buffalo, 'BUFFALO');
            hud.setDrivingMode(true, 'RESCUED MURRAH BUFFALO', 48);
            hud.setInteractionPrompt(true, 'DISMOUNT BUFFALO');
            mobileControls.setDrivingMode(true);
            mobileControls.setInteractButton(true, 'EXIT');
            activeVehicle = buffalo;
          } else if (availableMission) {
            audioManager.playConfirm();
            hud.showMissionBriefing(availableMission, () => {
              missionManager.switchMission(availableMission.id, audioManager);
            }, () => {});
          } else if (nearbyNPC) {
            audioManager.playHover();
            const quote = nearbyNPC.startDialogue();
            hud.showNPCDialogue(nearbyNPC.name, quote);
          }
        }
      } else if (activeVehicle === bmw) {
        // --- DRIVING BMW SPORTS SEDAN STATE ---
        // 1. Update car physics, 4-wheel rotation, suspension pitch/roll, and building collision
        bmw.update(delta, inputManager, world.getBuildings(), audioManager);

        // Vehicle-to-vehicle collision detection with civilian traffic
        if (trafficManager) {
          const hitCar = trafficManager.checkCollision(bmw.position, bmw.collisionRadius);
          if (hitCar) {
            const relSpeed = Math.abs(bmw.speed - hitCar.speed) + 2.5;
            const pushVec = new THREE.Vector3().subVectors(hitCar.position, bmw.position).normalize();
            bmw.applyCollisionImpact(relSpeed, null, audioManager);
            hitCar.applyImpact(relSpeed, pushVec, audioManager);
          }
        }

        // Collision with destructible props
        if (world.getProps) {
          const props = world.getProps().getDestructibleProps();
          for (const prop of props) {
            if (!prop || prop.isDestroyed) continue;
            if (prop.position.distanceTo(bmw.position) < (bmw.collisionRadius + (prop.radius || 1.2))) {
              prop.takeDamage(45, bmw.position, audioManager, bmw.damageFX);
              bmw.applyCollisionImpact(Math.abs(bmw.speed) * 0.45, null, audioManager);
            }
          }
        }

        // Holster weapons & reset aim mode while driving
        combatSystem.update(delta, inputManager, [], true, true);
        cameraController.setAimMode(false, false, false);
        hud.setAimReticleVisible(false);
        hud.setSniperScopeVisible(false);
        hud.updateAmmoHUD(null);
        mobileControls.setZoomVisible(false);

        // Sync cockpit mode with player character head visibility
        const isCockpit = cameraController.getDrivingViewMode() === 'COCKPIT';
        player.setCockpitMode(isCockpit);

        // 2. Engine audio with authentic 6-speed gear shifts
        const moveInput = inputManager.getMovement();
        const isThrottling = moveInput.y > 0.05;
        const currentSpeed = bmw.getSpeedKmh();
        const currentGear = bmw.getGear();
        const driveStatus = bmw.getDriveStatus();

        audioManager.updateCarEngine(currentSpeed, isThrottling, currentGear);

        // Optional brake squeal on aggressive stop
        if (moveInput.y < -0.3 && currentSpeed > 35) {
          audioManager.playBrakeSqueal();
        }

        // 3. Update HUD Speedometer, gear readout, transmission mode, camera view & vehicle health
        hud.updateVehicleHUD(currentSpeed, driveStatus, currentGear, cameraController.getDrivingViewMode(), bmw.health);
        hud.setInteractionPrompt(true, 'EXIT BMW');
        mobileControls.setInteractButton(true, 'EXIT');

        // 4. Exit trigger (F key, E interact, or touch exit)
        const exitBMW = interactTriggered || inputManager.consumeExit() || inputManager.keys.exitVehicle;
        if (exitBMW) {
          inputManager.keys.exitVehicle = false;
          audioManager.playConfirm();
          audioManager.stopCarEngine();

          bmw.exit(player, engine.scene);
          player.setCockpitMode(false);
          cameraController.setDrivingTarget(null);
          hud.setDrivingMode(false);
          hud.setInteractionPrompt(false);
          mobileControls.setDrivingMode(false);
          mobileControls.setInteractButton(false);
          activeVehicle = null;
        }
      } else if (activeVehicle === motorcycle) {
        // --- RIDING MOTORCYCLE STATE ---
        // 1. Update motorcycle physics, acceleration, banking, damage & collision
        motorcycle.update(delta, inputManager, world.getBuildings(), audioManager, () => {
          audioManager.stopMotorcycleEngine();
          motorcycle.dismount(player, engine.scene);
          cameraController.setDrivingTarget(null);
          hud.setDrivingMode(false);
          hud.setInteractionPrompt(false);
          mobileControls.setDrivingMode(false);
          mobileControls.setInteractButton(false);
          activeVehicle = null;
          hud.showNotification('CRASH! KNOCKED OFF MOTORCYCLE', 'warning');
        });

        // Vehicle-to-vehicle collision detection with civilian traffic
        if (trafficManager) {
          const hitCar = trafficManager.checkCollision(motorcycle.position, motorcycle.collisionRadius);
          if (hitCar) {
            const relSpeed = Math.abs(motorcycle.speed - hitCar.speed) + 2.5;
            const pushVec = new THREE.Vector3().subVectors(hitCar.position, motorcycle.position).normalize();
            motorcycle.applyCollisionImpact(relSpeed, null, audioManager, () => {
              audioManager.stopMotorcycleEngine();
              motorcycle.dismount(player, engine.scene);
              cameraController.setDrivingTarget(null);
              hud.setDrivingMode(false);
              hud.setInteractionPrompt(false);
              mobileControls.setDrivingMode(false);
              mobileControls.setInteractButton(false);
              activeVehicle = null;
              hud.showNotification('CRASH! KNOCKED OFF MOTORCYCLE', 'warning');
            });
            hitCar.applyImpact(relSpeed, pushVec, audioManager);
          }
        }

        // Collision with destructible props
        if (world.getProps) {
          const props = world.getProps().getDestructibleProps();
          for (const prop of props) {
            if (!prop || prop.isDestroyed) continue;
            if (prop.position.distanceTo(motorcycle.position) < (motorcycle.collisionRadius + (prop.radius || 1.2))) {
              prop.takeDamage(40, motorcycle.position, audioManager, motorcycle.damageFX);
              motorcycle.applyCollisionImpact(Math.abs(motorcycle.speed) * 0.4, null, audioManager);
            }
          }
        }

        // Holster weapons & reset aim mode while riding motorcycle
        combatSystem.update(delta, inputManager, [], true, true);
        cameraController.setAimMode(false, false, false);
        hud.setAimReticleVisible(false);
        hud.setSniperScopeVisible(false);
        hud.updateAmmoHUD(null);
        mobileControls.setZoomVisible(false);

        // 2. Update engine audio pitch based on speed & throttle
        const moveInput = inputManager.getMovement();
        const isThrottling = moveInput.y > 0.05;
        audioManager.updateMotorcycleEngine(motorcycle.getSpeedKmh(), isThrottling);

        // 3. Update HUD Speedometer, status & vehicle health
        hud.updateVehicleHUD(motorcycle.getSpeedKmh(), motorcycle.getDriveStatus(), 'N/A', 'CHASE', motorcycle.health);
        hud.setInteractionPrompt(true, 'DISMOUNT ROYAL BULLET');
        mobileControls.setInteractButton(true, 'EXIT');

        // 4. Dismount trigger (F key, E interact, or touch exit)
        const exitBike = interactTriggered || inputManager.consumeExit() || inputManager.keys.exitVehicle;
        if (exitBike) {
          inputManager.keys.exitVehicle = false;
          audioManager.playConfirm();
          audioManager.stopMotorcycleEngine();
          audioManager.stopBulletMusic();

          motorcycle.dismount(player, engine.scene);
          cameraController.setDrivingTarget(null);
          hud.setDrivingMode(false);
          hud.setInteractionPrompt(false);
          mobileControls.setDrivingMode(false);
          mobileControls.setInteractButton(false);
          activeVehicle = null;
        }
      } else if (activeVehicle === buffalo) {
        // --- RIDING RESCUED MURRAH BUFFALO STATE ---
        // 1. Update buffalo 4-legged locomotion, gait animations & building collisions
        buffalo.update(delta, inputManager, world.getBuildings());

        // Holster weapons & reset on-foot aim mode while riding
        combatSystem.update(delta, inputManager, [], true, true);
        cameraController.setAimMode(false, false, false);
        hud.setAimReticleVisible(false);
        hud.setSniperScopeVisible(false);
        hud.updateAmmoHUD(null);
        mobileControls.setZoomVisible(false);

        // 2. Update HUD Speedometer & status (WALK / TROT / GALLOP)
        const currentSpeed = buffalo.getSpeedKmh();
        const driveStatus = buffalo.getDriveStatus();
        hud.updateVehicleHUD(currentSpeed, driveStatus, 'N/A', 'CHASE');
        hud.setInteractionPrompt(true, 'DISMOUNT BUFFALO (F / E)');
        mobileControls.setInteractButton(true, 'EXIT');

        // 3. Dismount trigger (F key, E interact, or mobile touch button)
        const exitBuffalo = interactTriggered || inputManager.consumeExit() || inputManager.keys.exitVehicle;
        if (exitBuffalo) {
          inputManager.keys.exitVehicle = false;
          audioManager.playConfirm();

          buffalo.dismount(player, engine.scene);
          cameraController.setDrivingTarget(null);
          hud.setDrivingMode(false);
          hud.setInteractionPrompt(false);
          mobileControls.setDrivingMode(false);
          mobileControls.setInteractButton(false);
          activeVehicle = null;
        }
      } else if (activeVehicle === helicopter) {
        // --- PILOTING MILITARY HELICOPTER STATE ---
        // 1. 3D Flight Physics (Turbine spool-up, collective pitch, banking, rotor wash, building collision)
        helicopter.update(delta, inputManager, world.getBuildings(), audioManager);

        // Holster weapons & reset on-foot aim mode while in helicopter (do not touch inputManager fire triggers)
        combatSystem.setAiming(false);
        combatSystem.isSniperZoom = false;
        player.setWeaponsVisible?.(false);
        cameraController.setAimMode(false, false, false);
        hud.updateAmmoHUD(null);
        mobileControls.setZoomVisible(false);

        // Sync cockpit mode with player character head visibility
        const camViewMode = cameraController.getDrivingViewMode();
        const isCockpit = camViewMode === 'COCKPIT';
        player.setCockpitMode(isCockpit);

        // 2. Rotary Minigun Turret Tracking & Aerial Combat
        // Project ray from camera center through crosshair
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), engine.camera);

        const allTargets = missionManager.getAllTargets();
        const aimTargetPoint = new THREE.Vector3();
        const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -helicopter.groundY);
        const hitsGround = raycaster.ray.intersectPlane(groundPlane, aimTargetPoint);

        if (!hitsGround || raycaster.ray.direction.y >= -0.01) {
          raycaster.ray.at(140, aimTargetPoint);
        }

        // Check direct target mesh intersections under crosshair
        const targetMeshes = allTargets.filter(g => !g.isStunned && !g.isDead && !g.isDefeated && g.mesh).map(g => g.mesh);
        if (targetMeshes.length > 0) {
          const targetIntersects = raycaster.intersectObjects(targetMeshes, true);
          if (targetIntersects.length > 0) {
            aimTargetPoint.copy(targetIntersects[0].point);
          }
        }

        helicopter.aimMountedGunAt(aimTargetPoint);

        // Gun Firing trigger (Enter key / left mouse / mobile FIRE button)
        const isFiring = Boolean(inputManager.isFiringRequested());
        if (isFiring) {
          const targetsContext = {
            guards: allTargets,
            vehicles: [bmw, motorcycle, world.getBuffalo()],
            traffic: trafficManager ? trafficManager.getVehicles() : [],
            npcs: npcManager ? npcManager.getNPCs() : [],
            props: world.getProps ? world.getProps().getDestructibleProps() : []
          };
          const fireResult = helicopter.fireMountedGun(engine.camera, targetsContext, audioManager, bmw.damageFX);
          if (fireResult && fireResult.hit) {
            hud.triggerHitmarker(fireResult.defeated);
            if (fireResult.defeated) {
              if (fireResult.targetType === 'guard') {
                const isBoss = Boolean(fireResult.target?.name?.includes('RICKKY'));
                hud.showDefeatNotification(isBoss ? 'BOSS DEFEATED' : 'GUARD ELIMINATED', isBoss ? '+500 COMBAT XP' : '+100 COMBAT XP');
                missionManager.xp += isBoss ? 500 : 100;
                missionManager.cash += isBoss ? 500 : 50;
                missionManager.saveGame();
              } else if (fireResult.targetType === 'vehicle' || fireResult.targetType === 'traffic') {
                hud.showNotification('VEHICLE DISABLED', 'info');
              } else if (fireResult.targetType === 'prop') {
                hud.showNotification('PROP DESTROYED', 'info');
              }
            }
          }
        }

        // 3. Audio pitch & blade slap update
        audioManager.updateHelicopterEngine(helicopter.rotorRpm, helicopter.getSpeedKmh(), helicopter.isBoosting);

        // 4. Update Helicopter HUD (Airspeed, Altitude, Status, Rotor RPM %, Ammo, Camera Mode, Firing Indicator)
        hud.updateHelicopterHUD(
          helicopter.getSpeedKmh(),
          helicopter.altitude,
          helicopter.flightState,
          (helicopter.rotorRpm / 1.0) * 100,
          helicopter.gunAmmo,
          helicopter.maxGunAmmo,
          camViewMode,
          isFiring
        );

        // Periodic diagnostic log (every 3 seconds or on flight state change)
        heliLogTimer += delta;
        if (heliLogTimer >= 3.0 || helicopter.flightState !== lastHeliState) {
          heliLogTimer = 0;
          lastHeliState = helicopter.flightState;
          console.log(`[JAAT-6 HELI] Update: State=${helicopter.flightState}, RPM=${(helicopter.rotorRpm * 100).toFixed(0)}%, Alt=${helicopter.altitude.toFixed(1)}m, Speed=${helicopter.getSpeedKmh()}km/h`);
        }

        // 5. Exit Helicopter trigger (F key or touch exit button)
        // IMPORTANT: E is strictly for Yaw Right while flying and must NOT trigger exit!
        const exitTriggered = inputManager.consumeExit() || inputManager.keys.exitVehicle;
        if (exitTriggered) {
          inputManager.keys.exitVehicle = false;
          console.log(`[JAAT-6 HELI] Exit requested. Altitude=${helicopter.altitude.toFixed(2)}m, canExit=${helicopter.canExit()}`);

          if (helicopter.canExit()) {
            audioManager.playConfirm();
            audioManager.stopHelicopterEngine();
            audioManager.stopHelicopterMusic();

            helicopter.exit(player, engine.scene);
            cameraController.setDrivingTarget(null);
            hud.setHelicopterMode(false);
            hud.setInteractionPrompt(false);
            mobileControls.setHelicopterFlightMode(false);
            inputManager.resetCombatInputs?.();
            activeVehicle = null;
            console.log('[JAAT-6 HELI] Dismounted safely. Player restored at:', player.position);
          } else {
            // Airborne - warn player to land first
            hud.setInteractionPrompt(true, `⚠️ LAND BEFORE EXITING (ALT: ${helicopter.altitude.toFixed(1)}M)`);
            setTimeout(() => {
              if (activeVehicle === helicopter) hud.setInteractionPrompt(false);
            }, 2200);
          }
        }
      } else if (activeVehicle && activeVehicle.isPlayerDriven) {
        // --- DRIVING COMMANDEERED CIVILIAN OR POLICE VEHICLE ---
        if (activeVehicle.type === 'POLICE SUV') {
          activeVehicle.updateDriven(delta, inputManager, world.getBuildings());
        } else {
          activeVehicle.updateDriven(delta, inputManager, audioManager, world.getBuildings());
        }
        combatSystem.update(delta, inputManager, [], true, true);
        cameraController.setAimMode(false, false, false);
        hud.setAimReticleVisible(false);
        hud.setSniperScopeVisible(false);
        hud.updateAmmoHUD(null);
        mobileControls.setZoomVisible(false);

        const currentSpeed = activeVehicle.getSpeedKmh();
        const currentGear = activeVehicle.getGear();
        const driveStatus = activeVehicle.getDriveStatus();
        audioManager.updateCarEngine(currentSpeed, inputManager.getMovement().y > 0.05, currentGear);
        hud.updateVehicleHUD(currentSpeed, driveStatus, currentGear, cameraController.getDrivingViewMode(), activeVehicle.health);
        const dName = activeVehicle.name || `CIVILIAN ${activeVehicle.type}`;
        hud.setInteractionPrompt(true, `[ E ] EXIT ${dName}`);
        mobileControls.setInteractButton(true, 'EXIT');

        const exitCivilian = interactTriggered || inputManager.consumeExit() || inputManager.keys.exitVehicle;
        if (exitCivilian) {
          inputManager.keys.exitVehicle = false;
          if (takeoverManager.exitVehicle(activeVehicle, player, cameraController, hud, audioManager, mobileControls)) {
            activeVehicle = null;
          }
        }
      } else if (activeVehicle && (activeVehicle.name === 'Speedboat' || activeVehicle.name === 'JAAT-6 Offshore Speedboat')) {
        // --- DRIVING RACING SPEEDBOAT ---
        activeVehicle.update(delta, inputManager, audioManager);
        const currentSpeed = activeVehicle.getSpeedKmh();
        const currentGear = activeVehicle.getGear();
        const driveStatus = activeVehicle.getDriveStatus();
        audioManager.updateCarEngine(currentSpeed, inputManager.getMovement().y > 0.05, currentGear);
        hud.updateVehicleHUD(currentSpeed, driveStatus, currentGear, cameraController.getDrivingViewMode(), activeVehicle.health);
        hud.setInteractionPrompt(true, '[ E ] EXIT SPEEDBOAT');
        mobileControls.setInteractButton(true, 'EXIT');

        const exitBoat = interactTriggered || inputManager.consumeExit() || inputManager.keys.exitVehicle;
        if (exitBoat) {
          inputManager.keys.exitVehicle = false;
          if (takeoverManager.exitVehicle(activeVehicle, player, cameraController, hud, audioManager, mobileControls)) {
            activeVehicle = null;
          }
        }
      }

      // Open-World Mission updates (objectives, patrol guards, safe zone triggers, boss battle)
      missionManager.update(delta, player, world, audioManager, inputManager);
      if (missionManager.isMissionActive()) {
        const activeM = missionManager.getActiveMission();
        const isChasing = Boolean(
          activeM?.guards?.some(g => g.state === 'CHASE') ||
          (activeM?.boss && activeM.boss.state === 'CHASE')
        );
        hud.updateMissionCard(activeM, isChasing, activeM.currentFloorName);

        // Dynamic Boss Health Bar overlay for Rickky Boss Battle and Vikram Boss Showdown
        if (activeM?.id === 'rickky_boss' && activeM.currentObjectiveIndex === 1 && activeM.boss && !activeM.boss.isDefeated) {
          hud.setBossHUDVisible(true);
          hud.updateBossHUD(
            activeM.boss.health,
            activeM.boss.maxHealth,
            activeM.boss.phase,
            activeM.boss.name
          );
        } else if (activeM?.id === 'school_takeover' && activeM.currentObjectiveIndex === 5 && activeM.boss && !activeM.boss.isDead) {
          hud.setBossHUDVisible(true);
          hud.updateBossHUD(
            activeM.boss.health,
            activeM.boss.maxHealth,
            'CABIN SHOWDOWN',
            'VIKRAM "THE DON"'
          );
        } else {
          hud.setBossHUDVisible(false);
        }
      } else {
        hud.setBossHUDVisible(false);
      }
    }

    // Camera follow (freeze look deltas when full world map is open)
    if (hud.isWorldMapOpen() && inputManager.mouseDelta) {
      inputManager.mouseDelta.x = 0;
      inputManager.mouseDelta.y = 0;
    }
    cameraController.update(delta, inputManager);

    // Active tracking coordinate (BMW or motorcycle or helicopter when driving/flying, player when on foot)
    const activePosition = activeVehicle ? activeVehicle.position : player.position;
    const activeHeading = activeVehicle ? activeVehicle.heading : player.mesh.rotation.y;

    // World environmental updates (water ripples, ocean waves, sunset clouds, dust motes)
    world.update(delta, activePosition, player, audioManager, hud);

    // Recreational Sports & Police System updates
    const isGunfire = Boolean(combatSystem && combatSystem.isFiring);
    if (isGameplay) {
      activityManager.update(delta, player, audioManager, hud);
      policeManager.update(delta, player, activeVehicle, audioManager, hud, isGunfire, world.getBuildings());
    }

    // Background vehicle damage FX & particle updates when unmounted
    if (activeVehicle !== bmw) {
      bmw.update(delta, null, null, null);
    }
    if (activeVehicle !== lamborghini) {
      lamborghini?.update(delta, null, null, null);
    }
    if (activeVehicle !== moonlander) {
      moonlander?.update(delta, null, null, null);
    }
    if (activeVehicle !== motorcycle) {
      motorcycle.update(delta, null, null, null);
    }

    // Ocean Boundary & Perimeter Handling
    const ocean = world.getOcean?.();
    if (ocean && activePosition) {
      const boundaryStatus = ocean.checkBoundary(activePosition);
      if (boundaryStatus.isNearEdge) {
        oceanWarnTimer += delta;
        if (oceanWarnTimer > 3.8) {
          hud.showNotification('⚠️ APPROACHING OPEN OCEAN - HODAL COASTLINE', 'warning');
          oceanWarnTimer = 0;
        }
      }
      if (boundaryStatus.isWaterDrag) {
        if (activeVehicle) {
          activeVehicle.speed *= 0.92;
        } else {
          player.velocity.multiplyScalar(0.92);
        }
      }
      if (boundaryStatus.isRepulsed) {
        if (activeVehicle) {
          activeVehicle.position.addScaledVector(boundaryStatus.repulsionVec, 1.2);
          activeVehicle.speed *= 0.5;
        } else {
          player.position.addScaledVector(boundaryStatus.repulsionVec, 1.2);
          player.mesh.position.copy(player.position);
        }
      }
      if (activeVehicle === helicopter && (boundaryStatus.maxCoord > 1160 || helicopter.altitude > 175)) {
        heliBoundaryTimer += delta;
        if (heliBoundaryTimer > 4.2) {
          hud.showNotification('⚠️ COASTAL TURBULENCE - RETURNING TO AIRSPACE', 'warning');
          heliBoundaryTimer = 0;
        }
        const toCenterHeading = Math.atan2(-helicopter.position.x, -helicopter.position.z);
        helicopter.heading = THREE.MathUtils.lerp(helicopter.heading, toCenterHeading, delta * 0.8);
      }
    }

    // Ambient civilian traffic and NPCs updates (Hodal Living Open World)
    if (isGameplay) {
      trafficManager.update(delta, activePosition, activeVehicle);
      npcManager.update(delta, activePosition, activeVehicle, isGunfire, world.getBuildings());
    }

    // HUD, GPS & Minimap update
    if (isGameplay) {
      gpsManager.update(delta, activePosition, cameraController);
      hud.update(
        delta,
        activePosition,
        activeHeading,
        motorcycle.position,
        motorcycle.isMounted,
        bmw.position,
        bmw.isMounted,
        missionManager.getMinimapMarkers(),
        helicopter.position,
        helicopter.isMounted
      );
    }
  });

  // Start engine loop
  engine.start();

  console.log('JAAT-6: Milestone 4 - Open-World Mission System Initialized Successfully.');
}

window.addEventListener('DOMContentLoaded', initGame);
