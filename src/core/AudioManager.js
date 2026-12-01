/**
 * AudioManager provides procedural sound synthesis using the Web Audio API.
 * Generates ambient wind, UI hover ticks, button confirms,
 * motorcycle single-cylinder thump, and BMW sports sedan 6-cylinder engine sound
 * with 0 external audio file dependencies.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientGain = null;

    // Audio Mix Buses: 70% Music prominence, 30% Combined SFX/Engines
    this.masterVolume = 0.70;
    this.musicVolume = 0.70; // 70% of total audio mix
    this.sfxVolume = 0.30;   // 30% of total audio mix
    this.isMusicMuted = false;
    this.isMuted = false;

    this.ambientPlaying = false;
    this.initialized = false;

    // Background Music Player State
    this.bgmAudio = null;
    this.bgmSourceNode = null;
    this.bgmPlaying = false;
    this.bgmUserTriggered = false;
    this.bgmPath = './audio/WhatsApp_Audio_2026-11-28_at_10.36.29_PM.mp3';
    this.bgmFallbackPath = './audio/bgm.mp3';

    // Temple, Club & Casino Ambient Audio Zones
    this.inTempleZone = false;
    this.templeAudio = null;
    this.inClubZone = false;
    this.clubAudio = null;
    this.inCasinoZone = false;
    this.casinoAudio = null;
    this.casinoPath = './audio/CASA TOPKA ANTHEM.mpeg';
    this.casinoFallbackPath = './music%20audios/CASA%20TOPKA%20ANTHEM.mpeg';

    // Centralized Priority-Based Music System
    // Exact priority order:
    // 1. Active Mission (100)
    // 2. Active Pool Activity (60) / Casino Activity (55)
    // 3. Helicopter Flight (40)
    // 4. Bullet Motorcycle (30)
    // 5. Normal Ambient Background Music (0)
    this.PRIORITY_LEVELS = {
      MISSION: 100,
      ACTIVITY: 60,
      CASINO: 55,
      HELICOPTER: 40,
      BULLET: 30,
      DEFAULT: 0
    };

    this.tracks = {
      BULLET_MONICA: {
        id: 'BULLET_MONICA',
        title: 'MONICA',
        contextKey: 'BULLET',
        priority: 30,
        sources: ['./audio/MONICA.mpeg', './music%20audios/MONICA.mpeg'],
        loop: true,
        volume: 0.85
      },
      HELI_OROCHI: {
        id: 'HELI_OROCHI',
        title: 'OROCHI GENSHIN',
        contextKey: 'HELICOPTER',
        priority: 40,
        sources: ['./audio/Orochi Genshin.mp3', './audio/Orochi Genshin.m4a'],
        loop: true,
        volume: 0.85
      },
      POOL_NAAL: {
        id: 'POOL_NAAL',
        title: 'NAAL NACHNA',
        contextKey: 'ACTIVITY',
        priority: 60,
        sources: ['./audio/naal nachna.mpeg', './music%20audios/naal%20nachna.mpeg'],
        loop: true,
        volume: 0.88
      },
      CASINO_ANTHEM: {
        id: 'CASINO_ANTHEM',
        title: 'CASA TOPKA ANTHEM',
        contextKey: 'ACTIVITY',
        priority: 55,
        sources: ['./audio/CASA TOPKA ANTHEM.mpeg', './music%20audios/CASA%20TOPKA%20ANTHEM.mpeg'],
        loop: true,
        volume: 0.85
      },
      BOAT_DHURANDHAR: {
        id: 'BOAT_DHURANDHAR',
        title: 'DHURANDHAR TITLE TRACK',
        contextKey: 'MISSION',
        priority: 100,
        sources: ['./audio/dhurandhar title track.mpeg', './music%20audios/dhurandhar%20title%20track.mpeg'],
        loop: true,
        volume: 0.90
      },
      LAST_LINE_HUM_PYAR: {
        id: 'LAST_LINE_HUM_PYAR',
        title: 'HUM PYAR KARNE WALE',
        contextKey: 'MISSION',
        priority: 100,
        sources: ['./audio/hum pyar karne wale.mpeg', './music%20audios/hum%20pyar%20karne%20wale.mpeg'],
        loop: true,
        volume: 0.90
      },
      SCHOOL_PLAYLIST: {
        id: 'SCHOOL_PLAYLIST',
        title: 'SCHOOL RESCUE SOUNDTRACK',
        contextKey: 'MISSION',
        priority: 100,
        isPlaylist: true,
        playlist: [
          { name: 'RAMBA HO', sources: ['./audio/ramba ho.mpeg', './music%20audios/ramba%20ho.mpeg'] },
          { name: 'JAAN SE GUZARTE HAI', sources: ['./audio/jaan se guzharte hain.mpeg', './music%20audios/jaan%20se%20guzharte%20hain.mpeg'] }
        ],
        loop: true,
        volume: 0.90
      }
    };

    // Priority request slots so ending a mission cleanly restores Bullet/Heli/Pool/BGM
    this.activeRequests = {
      MISSION: null,
      ACTIVITY: null,
      HELICOPTER: null,
      BULLET: null
    };

    this.activePriorityTrack = null;
    this.priorityAudio = null;
    this.playlistIndex = 0;
    this.priorityFadeInterval = null;
    this.bgmFadeInterval = null;
    this.pendingBlockedTrackId = null;

    // Live audio diagnostics state (never fakes 'PLAYING')
    this.musicStatus = 'IDLE'; // 'IDLE' | 'LOADING' | 'PLAYING' | 'PAUSED' | 'FADING_OUT' | 'AUTOPLAY_BLOCKED' | 'MUTED' | 'ERROR'
    this.currentTrackDisplayName = 'NONE';
    this.currentMusicSource = '';
    this.lastAudioError = '';
    this.onAudioStateChange = null;
    this.onAutoplayBlocked = null;

    // Auto-ducking & prominence manager
    this.duckTimeout = null;

    // Load persisted settings from localStorage
    this.loadSettings();

    // Motorcycle engine nodes
    this.motoPlaying = false;
    this.motoOsc1 = null;
    this.motoOsc2 = null;
    this.motoFilter = null;
    this.motoGain = null;

    // BMW Sports Car engine nodes
    this.carPlaying = false;
    this.carOsc1 = null;
    this.carOsc2 = null;
    this.carOscSub = null;
    this.carFilter = null;
    this.carGain = null;

    // Helicopter sound nodes
    this.heliPlaying = false;
    this.heliTurbineOsc = null;
    this.heliRotorOsc = null;
    this.heliLFO = null;
    this.heliLFOGain = null;
    this.heliRotorFilter = null;
    this.heliGain = null;
    this.lastMinigunFireTime = 0;

    this.lastBrakeTime = 0;
  }

  init() {
    if (this.initialized) return;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      // 1. Centralized Master Bus
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // 2. Independent Music Bus (70% relative mix default)
      this.musicGain = this.ctx.createGain();
      const currentMusicEffective = this.isMusicMuted ? 0 : this.musicVolume;
      this.musicGain.gain.setValueAtTime(currentMusicEffective, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      // 3. Independent SFX Bus (30% relative mix default)
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      // 4. Ambient Countryside Wind Bus (routes through sfxGain)
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      this.ambientGain.connect(this.sfxGain);

      this.initialized = true;

      // Initialize Background Music Element
      this.initBgmElement();

      // Listen for tab visibility changes
      this.setupVisibilityListener();
    } catch (e) {
      console.warn('Web Audio API not supported or blocked:', e);
    }
  }

  /**
   * Initializes HTML5 audio element for high-performance streaming background music.
   * Uses native HTMLMediaElement output directly so AudioContext suspension never silences music.
   */
  initBgmElement() {
    if (this.bgmAudio) return;

    let audio = document.getElementById('jaat6-bgm');
    if (!audio) {
      audio = document.createElement('audio');
      audio.id = 'jaat6-bgm';
      audio.loop = true;
      audio.preload = 'auto';

      const s1 = document.createElement('source');
      s1.src = this.bgmPath;
      s1.type = 'audio/mpeg';

      const s2 = document.createElement('source');
      s2.src = this.bgmFallbackPath;
      s2.type = 'audio/mpeg';

      const s3 = document.createElement('source');
      s3.src = './audio/WhatsApp_Audio_2026-11-28_at_10.36.29_PM.mpeg';
      s3.type = 'audio/mpeg';

      audio.appendChild(s1);
      audio.appendChild(s2);
      audio.appendChild(s3);
      document.body.appendChild(audio);
    }

    audio.addEventListener('playing', () => {
      if (!this.activePriorityTrack) {
        this.bgmPlaying = true;
        this.musicStatus = (this.isMusicMuted || this.isMuted) ? 'MUTED' : 'PLAYING';
        this.currentTrackDisplayName = 'OPEN WORLD BGM';
        this.currentMusicSource = audio.currentSrc || this.bgmPath;
        this.lastAudioError = '';
        this.emitDebugState();
      }
    });

    audio.addEventListener('pause', () => {
      this.bgmPlaying = false;
      if (!this.activePriorityTrack && this.musicStatus === 'PLAYING') {
        this.musicStatus = 'PAUSED';
        this.emitDebugState();
      }
    });

    audio.addEventListener('error', () => {
      const code = audio.error?.code;
      this.lastAudioError = `BGM media error (code ${code || 'unknown'})`;
      if (!this.activePriorityTrack) {
        this.musicStatus = 'ERROR';
      }
      console.error('[AudioManager] BGM error:', this.lastAudioError);
      this.emitDebugState();
    });

    this.bgmAudio = audio;
    this.updateBgmVolume();
  }

  setupVisibilityListener() {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.pauseMusic();
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        this.resumeMusic();
      }
    });
  }

  /**
   * Continuously plays background music throughout gameplay.
   * Guaranteed single instance, no duplicate playback.
   */
  startMusic() {
    this.init();
    this.resume();
    this.bgmUserTriggered = true;

    if (!this.bgmAudio) {
      this.initBgmElement();
    }

    // If a priority track was blocked waiting for interaction, retry it instead of BGM
    if (this.pendingBlockedTrackId || this.activePriorityTrack) {
      this.reconcileMusic();
      return;
    }

    if (this.bgmAudio) {
      this.updateBgmVolume();
      if (this.bgmAudio.paused) {
        this.musicStatus = 'LOADING';
        this.currentTrackDisplayName = 'OPEN WORLD BGM';
        this.currentMusicSource = this.bgmAudio.currentSrc || this.bgmPath;
        const playPromise = this.bgmAudio.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              this.bgmPlaying = true;
              this.lastAudioError = '';
              this.musicStatus = (this.isMusicMuted || this.isMuted) ? 'MUTED' : 'PLAYING';
              this.emitDebugState();
            })
            .catch((err) => {
              this.bgmPlaying = false;
              const isAutoplay = err?.name === 'NotAllowedError';
              this.musicStatus = isAutoplay ? 'AUTOPLAY_BLOCKED' : 'ERROR';
              this.lastAudioError = err?.message || 'Playback rejected';
              console.warn('[AudioManager] Music playback rejected:', err);
              if (isAutoplay) this.onAutoplayBlocked?.(this.lastAudioError);
              this.emitDebugState();
            });
        }
      } else {
        this.bgmPlaying = true;
      }
    }
  }

  pauseMusic() {
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
      this.bgmPlaying = false;
    }
    if (this.priorityAudio && !this.priorityAudio.paused) {
      this.priorityAudio.pause();
    }
    if (this.musicStatus === 'PLAYING') {
      this.musicStatus = 'PAUSED';
      this.emitDebugState();
    }
  }

  resumeMusic() {
    if (!this.bgmUserTriggered || this.isMusicMuted || this.isMuted) return;
    if (this.activePriorityTrack && this.priorityAudio) {
      if (this.priorityAudio.paused) {
        this.priorityAudio.play().then(() => {
          this.musicStatus = 'PLAYING';
          this.emitDebugState();
        }).catch(() => {});
      }
      return;
    }
    if (this.bgmAudio && this.bgmAudio.paused) {
      this.bgmAudio.play().then(() => {
        this.bgmPlaying = true;
        this.musicStatus = 'PLAYING';
        this.emitDebugState();
      }).catch(() => {});
    }
  }

  isMusicActive() {
    const priorityPlaying = Boolean(this.priorityAudio && !this.priorityAudio.paused);
    return (this.bgmPlaying || priorityPlaying) && !this.isMusicMuted && !this.isMuted;
  }

  updateBgmVolume() {
    if (!this.bgmAudio) return;
    const effectiveMusic = (this.isMusicMuted || this.isMuted) ? 0 : this.musicVolume;
    const directVolume = Math.max(0, Math.min(1, this.masterVolume * effectiveMusic));
    try {
      this.bgmAudio.volume = directVolume;
    } catch (_) {}
    this.emitDebugState();
  }

  /**
   * Automatic prominence maintenance: ensures gunshots and engine bursts
   * never overpower background music.
   */
  maintainMusicProminence() {
    if (!this.sfxGain || !this.ctx) return;
    // Cap sfxGain smoothly to 0.30 relative ceiling
    const targetGain = Math.min(this.sfxVolume, 0.30);
    this.sfxGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Procedural UI hover tick
   */
  playHover() {
    if (!this.initialized || this.isMuted) return;
    this.resume();

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.04);

      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.06);
    } catch (_) {}
  }

  /**
   * Procedural button confirm tone
   */
  playConfirm() {
    if (!this.initialized || this.isMuted) return;
    this.resume();

    try {
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.03);

        gain.gain.setValueAtTime(0.2, this.ctx.currentTime + idx * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.45 + idx * 0.05);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(this.ctx.currentTime + idx * 0.03);
        osc.stop(this.ctx.currentTime + 0.55);
      });
    } catch (_) {}
  }

  /**
   * Start ambient countryside wind breeze
   */
  startAmbience() {
    if (!this.initialized || this.ambientPlaying || this.isMuted) return;
    this.resume();

    try {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.5;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380, this.ctx.currentTime);

      noise.connect(filter);
      filter.connect(this.ambientGain);
      noise.start();

      this.ambientSource = noise;
      this.ambientPlaying = true;
    } catch (_) {}
  }

  // ==========================================
  // MOTORCYCLE ENGINE SOUND (Single-Cylinder Thump)
  // ==========================================
  startMotorcycleEngine() {
    if (!this.initialized || this.motoPlaying || this.isMuted) return;
    this.resume();

    try {
      const now = this.ctx.currentTime;

      this.motoOsc1 = this.ctx.createOscillator();
      this.motoOsc1.type = 'triangle';
      this.motoOsc1.frequency.setValueAtTime(44, now);

      this.motoOsc2 = this.ctx.createOscillator();
      this.motoOsc2.type = 'sawtooth';
      this.motoOsc2.frequency.setValueAtTime(22, now);

      this.motoFilter = this.ctx.createBiquadFilter();
      this.motoFilter.type = 'lowpass';
      this.motoFilter.frequency.setValueAtTime(260, now);

      this.motoGain = this.ctx.createGain();
      this.motoGain.gain.setValueAtTime(0.01, now);
      this.motoGain.gain.linearRampToValueAtTime(0.24, now + 0.3);

      this.motoOsc1.connect(this.motoFilter);
      this.motoOsc2.connect(this.motoFilter);
      this.motoFilter.connect(this.motoGain);
      this.motoGain.connect(this.sfxGain);

      this.motoOsc1.start();
      this.motoOsc2.start();
      this.motoPlaying = true;
    } catch (_) {}
  }

  updateMotorcycleEngine(speedKmh, isThrottling) {
    if (!this.motoPlaying || !this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const normalizedSpeed = Math.min(1.0, speedKmh / 95.0);

      const targetFreq = 44 + normalizedSpeed * 110 + (isThrottling ? 12 : 0);
      this.motoOsc1.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.motoOsc2.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.08);

      const filterFreq = 260 + normalizedSpeed * 450 + (isThrottling ? 140 : 0);
      this.motoFilter.frequency.setTargetAtTime(filterFreq, now, 0.08);

      const targetGain = 0.22 + (isThrottling ? 0.08 : 0) + normalizedSpeed * 0.06;
      this.motoGain.gain.setTargetAtTime(targetGain, now, 0.08);
    } catch (_) {}
  }

  stopMotorcycleEngine() {
    if (!this.motoPlaying || !this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      this.motoGain.gain.linearRampToValueAtTime(0.001, now + 0.35);

      setTimeout(() => {
        try {
          this.motoOsc1?.stop();
          this.motoOsc2?.stop();
          this.motoOsc1?.disconnect();
          this.motoOsc2?.disconnect();
        } catch (_) {}
        this.motoPlaying = false;
      }, 400);
    } catch (_) {
      this.motoPlaying = false;
    }
  }

  // ==========================================
  // BMW SPORTS SEDAN ENGINE SOUND (6-Cylinder Growl)
  // ==========================================
  startCarEngine() {
    if (!this.initialized || this.carPlaying || this.isMuted) return;
    this.resume();

    try {
      const now = this.ctx.currentTime;

      // Primary tone (sawtooth for aggressive cylinder firing)
      this.carOsc1 = this.ctx.createOscillator();
      this.carOsc1.type = 'sawtooth';
      this.carOsc1.frequency.setValueAtTime(55, now);

      // Secondary harmonizer (triangle for smooth engine body)
      this.carOsc2 = this.ctx.createOscillator();
      this.carOsc2.type = 'triangle';
      this.carOsc2.frequency.setValueAtTime(110, now);

      // Deep sub-rumble
      this.carOscSub = this.ctx.createOscillator();
      this.carOscSub.type = 'sine';
      this.carOscSub.frequency.setValueAtTime(27.5, now);

      // Resonant Low-Pass Exhaust Filter
      this.carFilter = this.ctx.createBiquadFilter();
      this.carFilter.type = 'lowpass';
      this.carFilter.Q.setValueAtTime(2.5, now);
      this.carFilter.frequency.setValueAtTime(320, now);

      // Gain node
      this.carGain = this.ctx.createGain();
      this.carGain.gain.setValueAtTime(0.01, now);
      this.carGain.gain.linearRampToValueAtTime(0.28, now + 0.3);

      this.carOsc1.connect(this.carFilter);
      this.carOsc2.connect(this.carFilter);
      this.carOscSub.connect(this.carFilter);
      this.carFilter.connect(this.carGain);
      this.carGain.connect(this.sfxGain);

      this.carOsc1.start();
      this.carOsc2.start();
      this.carOscSub.start();
      this.carPlaying = true;
    } catch (_) {}
  }

  updateCarEngine(speedKmh, isThrottling, gear = 'D1') {
    if (!this.carPlaying || !this.ctx) return;

    try {
      const now = this.ctx.currentTime;

      // Calculate gear-based RPM oscillation for authentic automatic transmission shifts!
      // In each gear, RPM climbs from 1200 to 6500, then drops on upshift
      let gearSpeedRatio = 0;
      if (gear === 'D1') gearSpeedRatio = speedKmh / 35.0;
      else if (gear === 'D2') gearSpeedRatio = (speedKmh - 30) / 35.0;
      else if (gear === 'D3') gearSpeedRatio = (speedKmh - 60) / 40.0;
      else if (gear === 'D4') gearSpeedRatio = (speedKmh - 95) / 40.0;
      else if (gear === 'D5') gearSpeedRatio = (speedKmh - 130) / 35.0;
      else if (gear === 'D6') gearSpeedRatio = (speedKmh - 160) / 30.0;
      else gearSpeedRatio = Math.min(1.0, speedKmh / 40.0);

      gearSpeedRatio = Math.max(0.0, Math.min(1.0, gearSpeedRatio));

      // Base idle at 55Hz, revving up to 180Hz per gear
      const baseFreq = 55 + gearSpeedRatio * 85 + (isThrottling ? 15 : 0);
      this.carOsc1.frequency.setTargetAtTime(baseFreq, now, 0.06);
      this.carOsc2.frequency.setTargetAtTime(baseFreq * 2.0, now, 0.06);
      this.carOscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);

      // Exhaust filter opens aggressively on throttle
      const filterFreq = 340 + gearSpeedRatio * 650 + (isThrottling ? 250 : 0);
      this.carFilter.frequency.setTargetAtTime(filterFreq, now, 0.06);

      const targetGain = 0.24 + (isThrottling ? 0.09 : 0) + Math.min(0.08, (speedKmh / 180.0) * 0.08);
      this.carGain.gain.setTargetAtTime(targetGain, now, 0.06);
    } catch (_) {}
  }

  stopCarEngine() {
    if (!this.carPlaying || !this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      this.carGain.gain.linearRampToValueAtTime(0.001, now + 0.35);

      setTimeout(() => {
        try {
          this.carOsc1?.stop();
          this.carOsc2?.stop();
          this.carOscSub?.stop();
          this.carOsc1?.disconnect();
          this.carOsc2?.disconnect();
          this.carOscSub?.disconnect();
        } catch (_) {}
        this.carPlaying = false;
      }, 400);
    } catch (_) {
      this.carPlaying = false;
    }
  }

  /**
   * Procedural tire brake squeal / skid sound
   */
  playBrakeSqueal() {
    if (!this.initialized || this.isMuted) return;
    const now = performance.now();
    if (now - this.lastBrakeTime < 600) return;
    this.lastBrakeTime = now;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1400, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(1250, this.ctx.currentTime + 0.25);

      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.28);
    } catch (_) {}
  }

  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
    this.updateBgmVolume();
    this.updatePriorityVolume();
    this.saveSettings();
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, val));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.isMusicMuted ? 0 : this.musicVolume, this.ctx.currentTime);
    }
    this.updateBgmVolume();
    this.updatePriorityVolume();
    this.saveSettings();
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, val));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
    this.saveSettings();
  }

  setMusicMuted(isMuted) {
    this.isMusicMuted = Boolean(isMuted);
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.isMusicMuted ? 0 : this.musicVolume, this.ctx.currentTime);
    }
    this.updateBgmVolume();
    this.updatePriorityVolume();
    if (this.casinoAudio) {
      this.casinoAudio.volume = this.isMusicMuted ? 0 : 0.85;
    }
    this.saveSettings();
  }

  saveSettings() {
    try {
      const data = {
        masterVolume: this.masterVolume,
        musicVolume: this.musicVolume,
        sfxVolume: this.sfxVolume,
        isMusicMuted: this.isMusicMuted
      };
      localStorage.setItem('jaat6_audio_settings', JSON.stringify(data));
    } catch (_) {}
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem('jaat6_audio_settings');
      if (saved) {
        const data = JSON.parse(saved);
        if (typeof data.masterVolume === 'number') this.masterVolume = data.masterVolume;
        if (typeof data.musicVolume === 'number') this.musicVolume = data.musicVolume;
        if (typeof data.sfxVolume === 'number') this.sfxVolume = data.sfxVolume;
        if (typeof data.isMusicMuted === 'boolean') this.isMusicMuted = data.isMusicMuted;
      }
    } catch (_) {}
  }

  getAudioSettings() {
    return {
      masterVolume: this.masterVolume,
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
      isMusicMuted: this.isMusicMuted
    };
  }

  /**
   * Mission start brass fanfare
   */
  playMissionStart() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      [220, 277.18, 329.63, 440].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.08 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.6);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.65);
      });
    } catch (_) {}
  }

  /**
   * Positive objective completion chime
   */
  playObjectiveComplete() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);

        gain.gain.setValueAtTime(0, now + idx * 0.07);
        gain.gain.linearRampToValueAtTime(0.25, now + idx * 0.07 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.45);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.5);
      });
    } catch (_) {}
  }

  /**
   * Triumphant Mission Passed victory fanfare
   */
  playMissionSuccess() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [
        { f: 392.00, t: 0.00, d: 0.18 }, // G4
        { f: 523.25, t: 0.18, d: 0.18 }, // C5
        { f: 659.25, t: 0.36, d: 0.18 }, // E5
        { f: 783.99, t: 0.54, d: 0.55 }, // G5 (sustained)
        { f: 1046.5, t: 0.90, d: 0.85 }  // C6 (grand finish)
      ];

      notes.forEach((note) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.f, now + note.t);

        gain.gain.setValueAtTime(0, now + note.t);
        gain.gain.linearRampToValueAtTime(0.28, now + note.t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.d);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + note.t);
        osc.stop(now + note.t + note.d + 0.05);
      });
    } catch (_) {}
  }

  /**
   * Mission Failed low dramatic impact tone
   */
  playMissionFail() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 1.2);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.25);
    } catch (_) {}
  }

  /**
   * Heavy iron chain snap / metallic release clank
   */
  playChainBreak() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      // High metal clink
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1800, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.22);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.25);

      // Noise burst for mechanical snap
      const bufferSize = this.ctx.sampleRate * 0.15;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.Q.setValueAtTime(3, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.25, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      whiteNoise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.sfxGain);
      whiteNoise.start(now);
      whiteNoise.stop(now + 0.16);
    } catch (_) {}
  }

  /**
   * Buffalo deep resonant low moo/snort
   */
  playBuffaloMoo() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';

      osc.frequency.setValueAtTime(95, now);
      osc.frequency.linearRampToValueAtTime(120, now + 0.35);
      osc.frequency.exponentialRampToValueAtTime(70, now + 1.1);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.25, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380, now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 1.15);
    } catch (_) {}
  }

  /**
   * Guard detection sharp alert stinger
   */
  playGuardAlert() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';

      osc.frequency.setValueAtTime(680, now);
      osc.frequency.setValueAtTime(880, now + 0.1);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.38);
    } catch (_) {}
  }

  /**
   * Procedural 9mm Tactical Pistol gunshot
   */
  playPistolFire() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      // Mechanical transient pop
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.12);
      oscGain.gain.setValueAtTime(0.4, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(oscGain);
      oscGain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);

      // Gunpowder blast noise burst
      const bufSize = this.ctx.sampleRate * 0.18;
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(300, now + 0.18);
      filter.Q.setValueAtTime(1.8, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.5, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.19);
    } catch (_) {}
  }

  /**
   * Procedural Assault Rifle (AK-47) burst report
   */
  playRifleFire() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      // Punchy sub-kick
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(260, now);
      sub.frequency.exponentialRampToValueAtTime(55, now + 0.14);
      subGain.gain.setValueAtTime(0.55, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      sub.connect(subGain);
      subGain.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 0.15);

      // Heavy 7.62mm crack noise
      const bufSize = this.ctx.sampleRate * 0.16;
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(600, now + 0.16);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.65, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.17);
    } catch (_) {}
  }

  /**
   * Procedural .338 Heavy Sniper Rifle thunderous crack & echo
   */
  playSniperFire() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      // Tremendous bass impact
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(180, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 0.45);
      subGain.gain.setValueAtTime(0.85, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      sub.connect(subGain);
      subGain.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 0.48);

      // Supersonic muzzle blast with long reverb tail
      const bufSize = this.ctx.sampleRate * 0.65;
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(200, now + 0.65);
      filter.Q.setValueAtTime(1.5, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.8, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.66);
    } catch (_) {}
  }

  /**
   * Mechanical reload sound (slide pull and magazine lock)
   */
  playReload() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      // Mag eject click
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(1600, now);
      osc1.frequency.exponentialRampToValueAtTime(400, now + 0.1);
      gain1.gain.setValueAtTime(0.25, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc1.connect(gain1);
      gain1.connect(this.sfxGain);
      osc1.start(now);
      osc1.stop(now + 0.12);

      // Mag insert click
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(800, now + 0.45);
      osc2.frequency.exponentialRampToValueAtTime(1400, now + 0.55);
      gain2.gain.setValueAtTime(0.3, now + 0.45);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc2.connect(gain2);
      gain2.connect(this.sfxGain);
      osc2.start(now + 0.45);
      osc2.stop(now + 0.58);

      // Slide rack snap
      const osc3 = this.ctx.createOscillator();
      const gain3 = this.ctx.createGain();
      osc3.type = 'sawtooth';
      osc3.frequency.setValueAtTime(1100, now + 0.85);
      osc3.frequency.exponentialRampToValueAtTime(250, now + 0.98);
      gain3.gain.setValueAtTime(0.35, now + 0.85);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
      osc3.connect(gain3);
      gain3.connect(this.sfxGain);
      osc3.start(now + 0.85);
      osc3.stop(now + 1.0);
    } catch (_) {}
  }

  /**
   * Empty weapon dry-fire click
   */
  playDryFire() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.04);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch (_) {}
  }

  /**
   * Bullet impact on object / enemy hit
   */
  playHitImpact() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch (_) {}
  }

  /**
   * Non-graphic guard stun groan
   */
  playGuardGroan() {
    if (!this.initialized || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.3);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.36);
    } catch (_) {}
  }

  // ==========================================
  // HELICOPTER ENGINE & AERIAL AUDIO SYSTEM
  // ==========================================
  startHelicopterEngine() {
    if (!this.initialized || this.heliPlaying || this.isMuted) return;
    this.resume();

    try {
      const now = this.ctx.currentTime;

      // 1. High-Pitch Turbine Whine (Jet Engine)
      this.heliTurbineOsc = this.ctx.createOscillator();
      this.heliTurbineOsc.type = 'sine';
      this.heliTurbineOsc.frequency.setValueAtTime(220, now);
      this.heliTurbineOsc.frequency.exponentialRampToValueAtTime(620, now + 1.8);

      // 2. Low-Frequency Rotor Blade Thump Carrier (Sawtooth)
      this.heliRotorOsc = this.ctx.createOscillator();
      this.heliRotorOsc.type = 'sawtooth';
      this.heliRotorOsc.frequency.setValueAtTime(45, now);

      // 3. Rhythmic Blade Slap LFO (Modulates gain and filter for "chop-chop-chop")
      this.heliLFO = this.ctx.createOscillator();
      this.heliLFO.type = 'square';
      this.heliLFO.frequency.setValueAtTime(6, now); // 6 Hz idle -> 16 Hz flight

      this.heliLFOGain = this.ctx.createGain();
      this.heliLFOGain.gain.setValueAtTime(0.35, now);

      // 4. Low-Pass Resonant Rotor Filter
      this.heliRotorFilter = this.ctx.createBiquadFilter();
      this.heliRotorFilter.type = 'lowpass';
      this.heliRotorFilter.Q.setValueAtTime(3.0, now);
      this.heliRotorFilter.frequency.setValueAtTime(160, now);

      // 5. Master Helicopter Gain
      this.heliGain = this.ctx.createGain();
      this.heliGain.gain.setValueAtTime(0.01, now);
      this.heliGain.gain.linearRampToValueAtTime(0.26, now + 1.2);

      // Wire up modulation
      this.heliLFO.connect(this.heliLFOGain.gain);
      this.heliRotorOsc.connect(this.heliRotorFilter);
      this.heliRotorFilter.connect(this.heliGain);

      // Turbine whine
      const turbineGain = this.ctx.createGain();
      turbineGain.gain.setValueAtTime(0.08, now);
      this.heliTurbineOsc.connect(turbineGain);
      turbineGain.connect(this.heliGain);

      this.heliGain.connect(this.sfxGain);

      this.heliTurbineOsc.start(now);
      this.heliRotorOsc.start(now);
      this.heliLFO.start(now);

      this.heliPlaying = true;
    } catch (e) {
      this.heliPlaying = false;
    }
  }

  updateHelicopterEngine(rotorRpm = 1.0, speedKmh = 0, isAscending = false) {
    if (!this.heliPlaying || !this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const rpm = Math.max(0.05, Math.min(1.0, rotorRpm));
      const speedNorm = Math.min(1.0, speedKmh / 160.0);

      // LFO blade slap frequency: 8 Hz idle to 18 Hz full speed
      const targetLfoFreq = 8 + rpm * 8 + (isAscending ? 2 : 0);
      this.heliLFO?.frequency.setTargetAtTime(targetLfoFreq, now, 0.08);

      // Turbine pitch: 420 Hz -> 780 Hz
      const targetTurbine = 420 + rpm * 280 + speedNorm * 80;
      this.heliTurbineOsc?.frequency.setTargetAtTime(targetTurbine, now, 0.08);

      // Rotor low filter: 140 Hz -> 260 Hz
      const targetFilter = 140 + rpm * 90 + (isAscending ? 30 : 0);
      this.heliRotorFilter?.frequency.setTargetAtTime(targetFilter, now, 0.08);

      // Gain volume based on RPM
      const targetGain = 0.12 + rpm * 0.16 + (isAscending ? 0.04 : 0);
      this.heliGain?.gain.setTargetAtTime(targetGain, now, 0.08);
    } catch (_) {}
  }

  stopHelicopterEngine() {
    if (!this.heliPlaying || !this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      this.heliGain?.gain.linearRampToValueAtTime(0.001, now + 1.4);
      this.heliTurbineOsc?.frequency.exponentialRampToValueAtTime(80, now + 1.4);

      setTimeout(() => {
        try {
          this.heliTurbineOsc?.stop();
          this.heliRotorOsc?.stop();
          this.heliLFO?.stop();
          this.heliTurbineOsc?.disconnect();
          this.heliRotorOsc?.disconnect();
          this.heliLFO?.disconnect();
        } catch (_) {}
        this.heliPlaying = false;
      }, 1500);
    } catch (_) {
      this.heliPlaying = false;
    }
  }

  /**
   * Heavy rapid-fire helicopter mounted minigun
   */
  playHelicopterMinigun() {
    if (!this.initialized || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      if (now - this.lastMinigunFireTime < 0.065) return;
      this.lastMinigunFireTime = now;

      // Heavy concussive crack
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.07);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, now);
      filter.Q.setValueAtTime(1.8, now);

      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.08);
    } catch (_) {}
  }

  /**
   * Helicopter landing skids touchdown thud
   */
  playHelicopterLandingThud() {
    if (!this.initialized || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(75, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.22);

      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.26);
    } catch (_) {}
  }

  /**
   * Procedural Vehicle Collision Impact SFX (light bump, medium collision, heavy crash)
   * @param {'light'|'medium'|'strong'} severity
   */
  playVehicleCollision(severity = 'medium') {
    if (!this.initialized || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      const isStrong = severity === 'strong';
      const isLight = severity === 'light';

      // 1. Low crunch / body impact thud
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(isStrong ? 120 : (isLight ? 70 : 95), now);
      bassOsc.frequency.exponentialRampToValueAtTime(25, now + (isStrong ? 0.35 : (isLight ? 0.12 : 0.22)));

      const baseVol = isStrong ? 0.65 : (isLight ? 0.22 : 0.45);
      bassGain.gain.setValueAtTime(baseVol, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + (isStrong ? 0.38 : (isLight ? 0.15 : 0.25)));

      bassOsc.connect(bassGain);
      bassGain.connect(this.sfxGain);
      bassOsc.start(now);
      bassOsc.stop(now + (isStrong ? 0.4 : 0.28));

      // 2. High metallic crumple / crunch noise
      if (!isLight) {
        const crunchOsc = this.ctx.createOscillator();
        const crunchGain = this.ctx.createGain();
        crunchOsc.type = 'sawtooth';
        crunchOsc.frequency.setValueAtTime(isStrong ? 380 : 260, now);
        crunchOsc.frequency.exponentialRampToValueAtTime(45, now + (isStrong ? 0.28 : 0.16));

        crunchGain.gain.setValueAtTime(isStrong ? 0.4 : 0.2, now);
        crunchGain.gain.exponentialRampToValueAtTime(0.001, now + (isStrong ? 0.3 : 0.18));

        crunchOsc.connect(crunchGain);
        crunchGain.connect(this.sfxGain);
        crunchOsc.start(now);
        crunchOsc.stop(now + (isStrong ? 0.32 : 0.2));
      }
    } catch (_) {}
  }

  /**
   * Procedural Metallic ricochet / ping for vehicle armor & minigun metal hits
   */
  playMetalPing() {
    if (!this.initialized || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      const freq = 1400 + Math.random() * 500;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + 0.14);

      gain.gain.setValueAtTime(0.38, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch (_) {}
  }

  /**
   * Wood splinter / destructible prop smash sound
   */
  playPropDestruction() {
    if (!this.initialized || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.18);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch (_) {}
  }

  /**
   * Resonant Indian Brass Temple Bell (Mandir Ghanta) SFX
   */
  playTempleBell() {
    if (!this.initialized || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;

      // 1. Primary bell strike tone
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(1180, now);
      osc1.frequency.exponentialRampToValueAtTime(1175, now + 1.8);
      gain1.gain.setValueAtTime(0.48, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc1.connect(gain1);
      gain1.connect(this.sfxGain);
      osc1.start(now);
      osc1.stop(now + 1.85);

      // 2. High metallic chime overtone
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(2360, now);
      osc2.frequency.exponentialRampToValueAtTime(2350, now + 1.2);
      gain2.gain.setValueAtTime(0.28, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc2.connect(gain2);
      gain2.connect(this.sfxGain);
      osc2.start(now);
      osc2.stop(now + 1.25);

      // 3. Low warm brass resonance bowl
      const osc3 = this.ctx.createOscillator();
      const gain3 = this.ctx.createGain();
      osc3.type = 'triangle';
      osc3.frequency.setValueAtTime(590, now);
      osc3.frequency.exponentialRampToValueAtTime(586, now + 2.0);
      gain3.gain.setValueAtTime(0.32, now);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
      osc3.connect(gain3);
      gain3.connect(this.sfxGain);
      osc3.start(now);
      osc3.stop(now + 2.05);
    } catch (_) {}
  }

  /**
   * Dedicated Temple Ambient Audio Zone (Smooth fade-in / fade-out)
   */
  enterTempleAudioZone(audioPath = '/audio/temple.mp3') {
    if (this.inTempleZone) return;
    this.inTempleZone = true;

    // Gently lower background music to make room for sacred temple atmosphere
    if (this.musicGain && this.ctx && !this.isMusicMuted) {
      this.musicGain.gain.linearRampToValueAtTime(0.18, this.ctx.currentTime + 1.5);
    }

    if (!this.templeAudio) {
      this.templeAudio = new Audio(audioPath);
      this.templeAudio.loop = true;
      this.templeAudio.volume = 0;
      this.templeAudio.addEventListener('error', () => {
        // Safe graceful notification if user has not yet dropped their audio file
        console.log('[JAAT-6 TEMPLE AUDIO] Note: Custom temple audio file can be placed at: public/audio/temple.mp3');
      });
    }

    try {
      this.templeAudio.play().then(() => {
        // Smoothly fade in over 1.5 seconds
        let vol = 0;
        const fadeInterval = setInterval(() => {
          if (!this.inTempleZone) {
            clearInterval(fadeInterval);
            return;
          }
          vol = Math.min(0.65, vol + 0.05);
          if (this.templeAudio) this.templeAudio.volume = vol;
          if (vol >= 0.65) clearInterval(fadeInterval);
        }, 100);
      }).catch(() => {});
    } catch (_) {}
  }

  exitTempleAudioZone() {
    if (!this.inTempleZone) return;
    this.inTempleZone = false;

    // Smoothly restore main background music
    if (this.musicGain && this.ctx && !this.isMusicMuted) {
      this.musicGain.gain.linearRampToValueAtTime(this.musicVolume, this.ctx.currentTime + 1.5);
    }

    // Fade out temple audio
    if (this.templeAudio && !this.templeAudio.paused) {
      let vol = this.templeAudio.volume;
      const fadeInterval = setInterval(() => {
        vol = Math.max(0, vol - 0.07);
        if (this.templeAudio) this.templeAudio.volume = vol;
        if (vol <= 0) {
          clearInterval(fadeInterval);
          if (this.templeAudio) this.templeAudio.pause();
        }
      }, 100);
    }
  }

  /**
   * Dedicated Club Hodal Nights Ambient Music Zone (Smooth fade-in / fade-out)
   */
  enterClubAudioZone(audioPath = '/audio/club.mp3') {
    if (this.inClubZone) return;
    this.inClubZone = true;

    // Duck default background music
    if (this.musicGain && this.ctx && !this.isMusicMuted) {
      this.musicGain.gain.linearRampToValueAtTime(this.musicVolume * 0.15, this.ctx.currentTime + 1.2);
    }

    try {
      if (!this.clubAudio) {
        this.clubAudio = new Audio(audioPath);
        this.clubAudio.loop = true;
        this.clubAudio.volume = 0;
        this.clubAudio.addEventListener('error', () => {
          console.log('[JAAT-6 CLUB AUDIO] Note: Custom club music file can be placed at: public/audio/club.mp3');
        });
      }

      this.clubAudio.currentTime = 0;
      this.clubAudio.play().then(() => {
        let vol = 0;
        const targetVol = 0.85;
        const fadeInInterval = setInterval(() => {
          if (!this.inClubZone) {
            clearInterval(fadeInInterval);
            return;
          }
          vol = Math.min(targetVol, vol + 0.08);
          if (this.clubAudio) this.clubAudio.volume = vol;
          if (vol >= targetVol) clearInterval(fadeInInterval);
        }, 100);
      }).catch(() => {});
    } catch (_) {}
  }

  exitClubAudioZone() {
    if (!this.inClubZone) return;
    this.inClubZone = false;

    // Restore background music
    if (this.musicGain && this.ctx && !this.isMusicMuted) {
      this.musicGain.gain.linearRampToValueAtTime(this.musicVolume, this.ctx.currentTime + 1.5);
    }

    // Fade out club audio
    if (this.clubAudio && !this.clubAudio.paused) {
      let vol = this.clubAudio.volume;
      const fadeInterval = setInterval(() => {
        vol = Math.max(0, vol - 0.08);
        if (this.clubAudio) this.clubAudio.volume = vol;
        if (vol <= 0) {
          clearInterval(fadeInterval);
          if (this.clubAudio) this.clubAudio.pause();
        }
      }, 100);
    }
  }

  // =========================================================================
  // CENTRALIZED PRIORITY-BASED MUSIC SYSTEM
  // =========================================================================

  /**
   * Emits real-time audio state to UI / Debug Overlay listeners
   */
  emitDebugState() {
    if (typeof this.onAudioStateChange === 'function') {
      this.onAudioStateChange(this.getAudioDebugState());
    }
  }

  /**
   * Returns accurate live diagnostics for the Audio Debug Panel
   */
  getAudioDebugState() {
    const activeEl = this.activePriorityTrack ? this.priorityAudio : this.bgmAudio;
    const isActuallyPlaying = Boolean(activeEl && !activeEl.paused && !activeEl.ended && activeEl.readyState >= 2);
    const effectiveStatus = (this.isMusicMuted || this.isMuted)
      ? 'MUTED'
      : (isActuallyPlaying ? 'PLAYING' : this.musicStatus);

    return {
      trackName: this.currentTrackDisplayName || 'NONE',
      trackId: this.activePriorityTrack ? this.activePriorityTrack.id : (this.bgmPlaying ? 'WORLD_BGM' : 'NONE'),
      priority: this.activePriorityTrack ? this.activePriorityTrack.priority : 0,
      source: this.currentMusicSource || activeEl?.currentSrc || 'NONE',
      status: effectiveStatus,
      volumePct: Math.round((this.isMusicMuted || this.isMuted) ? 0 : this.masterVolume * this.musicVolume * 100),
      ctxState: this.ctx ? this.ctx.state : 'uninitialized',
      error: this.lastAudioError || '',
      activeRequests: { ...this.activeRequests }
    };
  }

  /**
   * Registers a music track request in its priority context slot and reconciles active playback.
   * Priority Order: MISSION (100) > ACTIVITY (60) > HELICOPTER (40) > BULLET (30) > DEFAULT (0)
   */
  playPriorityTrack(trackId, force = false) {
    const track = this.tracks[trackId];
    if (!track) {
      this.lastAudioError = `Unknown track ID: ${trackId}`;
      this.emitDebugState();
      return false;
    }

    const slot = track.contextKey || 'ACTIVITY';
    this.activeRequests[slot] = trackId;

    return this.reconcileMusic(force);
  }

  /**
   * Clears a music track request from its priority context slot and restores the next highest active track or BGM.
   */
  stopPriorityTrack(trackId) {
    const track = this.tracks[trackId];
    if (!track) return;

    const slot = track.contextKey || 'ACTIVITY';
    if (this.activeRequests[slot] === trackId) {
      this.activeRequests[slot] = null;
    } else {
      // Fallback: search all slots just in case
      Object.keys(this.activeRequests).forEach((k) => {
        if (this.activeRequests[k] === trackId) this.activeRequests[k] = null;
      });
    }

    this.reconcileMusic();
  }

  /**
   * Clears all mission-level music (on complete, fail, cancel, abandon, or switch)
   */
  clearMissionMusic() {
    if (this.activeRequests.MISSION) {
      this.activeRequests.MISSION = null;
      this.reconcileMusic();
    }
  }

  /**
   * Clears all vehicle-level music when entering a non-music vehicle or returning on foot
   */
  clearVehicleMusic() {
    let changed = false;
    if (this.activeRequests.HELICOPTER) {
      this.activeRequests.HELICOPTER = null;
      changed = true;
    }
    if (this.activeRequests.BULLET) {
      this.activeRequests.BULLET = null;
      changed = true;
    }
    if (changed) this.reconcileMusic();
  }

  /**
   * Evaluates all active requests by priority and smoothly transitions to the single winner.
   * Guarantees zero simultaneous tracks and zero unwanted restarts.
   */
  reconcileMusic(force = false) {
    const candidateIds = [
      this.activeRequests.MISSION,
      this.activeRequests.ACTIVITY,
      this.activeRequests.HELICOPTER,
      this.activeRequests.BULLET
    ].filter(Boolean);

    let winner = null;
    for (const id of candidateIds) {
      const t = this.tracks[id];
      if (t && (!winner || t.priority > winner.priority)) {
        winner = t;
      }
    }

    // Case 1: Higher/equal priority track won
    if (winner) {
      // Already active and actively playing -> do NOT restart or duplicate
      if (
        !force &&
        this.activePriorityTrack &&
        this.activePriorityTrack.id === winner.id &&
        this.priorityAudio &&
        !this.priorityAudio.paused
      ) {
        return true;
      }

      this.activePriorityTrack = winner;
      this.playlistIndex = 0;
      this.pendingBlockedTrackId = null;

      // Ensure ambient BGM is stopped cleanly so only one track plays
      this.duckWorldBgm();
      this.startTrackPlayback(winner);
      return true;
    }

    // Case 2: No active priority requests -> fade out priorityAudio and restore World BGM
    this.pendingBlockedTrackId = null;
    if (this.activePriorityTrack || (this.priorityAudio && !this.priorityAudio.paused)) {
      this.fadeOutPriorityAndRestoreBgm();
    } else {
      this.restoreWorldBgm();
    }
    return false;
  }

  fadeOutPriorityAndRestoreBgm() {
    if (this.priorityFadeInterval) {
      clearInterval(this.priorityFadeInterval);
      this.priorityFadeInterval = null;
    }

    const audio = this.priorityAudio;
    this.activePriorityTrack = null;

    if (audio && !audio.paused) {
      this.musicStatus = 'FADING_OUT';
      this.emitDebugState();
      let curVol = audio.volume;
      this.priorityFadeInterval = setInterval(() => {
        curVol = Math.max(0, curVol - 0.14);
        try { audio.volume = curVol; } catch (_) {}
        if (curVol <= 0.01) {
          clearInterval(this.priorityFadeInterval);
          this.priorityFadeInterval = null;
          try {
            audio.pause();
            audio.currentTime = 0;
          } catch (_) {}
          this.currentTrackDisplayName = 'NONE';
          this.currentMusicSource = '';
          this.restoreWorldBgm();
        }
      }, 45);
    } else {
      this.currentTrackDisplayName = 'NONE';
      this.currentMusicSource = '';
      this.restoreWorldBgm();
    }
  }

  startTrackPlayback(track) {
    this.init();
    this.resume();

    if (this.priorityFadeInterval) {
      clearInterval(this.priorityFadeInterval);
      this.priorityFadeInterval = null;
    }

    if (!this.priorityAudio) {
      this.priorityAudio = new Audio();
      this.priorityAudio.id = 'jaat6-priority-track';
      this.priorityAudio.preload = 'auto';

      this.priorityAudio.addEventListener('playing', () => {
        if (this.activePriorityTrack) {
          this.lastAudioError = '';
          this.musicStatus = (this.isMusicMuted || this.isMuted) ? 'MUTED' : 'PLAYING';
          this.currentMusicSource = this.priorityAudio.currentSrc || this.currentMusicSource;
          this.emitDebugState();
        }
      });

      this.priorityAudio.addEventListener('pause', () => {
        if (this.activePriorityTrack && this.musicStatus === 'PLAYING') {
          this.musicStatus = 'PAUSED';
          this.emitDebugState();
        }
      });

      // Handle playlist sequential progression cleanly
      this.priorityAudio.addEventListener('ended', () => {
        if (this.activePriorityTrack && this.activePriorityTrack.isPlaylist) {
          this.playlistIndex = (this.playlistIndex + 1) % this.activePriorityTrack.playlist.length;
          const nextItem = this.activePriorityTrack.playlist[this.playlistIndex];
          this.currentTrackDisplayName = `${nextItem.name} (${this.playlistIndex + 1}/${this.activePriorityTrack.playlist.length})`;
          console.log(`[AudioManager] Playlist advancing to: ${this.currentTrackDisplayName}`);
          this.loadAudioSource(this.priorityAudio, nextItem.sources);
          this.priorityAudio.play().catch((err) => {
            this.lastAudioError = err?.message || 'Playlist advance failed';
            this.musicStatus = 'ERROR';
            this.emitDebugState();
          });
        }
      });
    }

    // Pause first to ensure clean swap before loading new track
    if (!this.priorityAudio.paused) {
      try {
        this.priorityAudio.pause();
        this.priorityAudio.currentTime = 0;
      } catch (_) {}
    }

    const activeItem = track.isPlaylist ? track.playlist[this.playlistIndex] : null;
    const sources = activeItem ? activeItem.sources : track.sources;
    this.currentTrackDisplayName = activeItem
      ? `${activeItem.name} (${this.playlistIndex + 1}/${track.playlist.length})`
      : track.title;
    this.musicStatus = 'LOADING';
    this.lastAudioError = '';

    this.loadAudioSource(this.priorityAudio, sources);
    this.priorityAudio.loop = !track.isPlaylist;
    this.priorityAudio.volume = 0;

    const targetVol = (this.isMusicMuted || this.isMuted)
      ? 0
      : Math.max(0, Math.min(1, this.masterVolume * this.musicVolume * (track.volume || 0.85)));

    this.emitDebugState();

    this.priorityAudio.play().then(() => {
      this.pendingBlockedTrackId = null;
      this.bgmUserTriggered = true;
      this.lastAudioError = '';
      this.musicStatus = (this.isMusicMuted || this.isMuted) ? 'MUTED' : 'PLAYING';
      this.currentMusicSource = this.priorityAudio.currentSrc || sources[0];
      this.emitDebugState();

      let curVol = 0;
      this.priorityFadeInterval = setInterval(() => {
        if (!this.activePriorityTrack || this.activePriorityTrack.id !== track.id) {
          clearInterval(this.priorityFadeInterval);
          this.priorityFadeInterval = null;
          return;
        }
        curVol = Math.min(targetVol, curVol + 0.12);
        if (this.priorityAudio) {
          const liveTarget = (this.isMusicMuted || this.isMuted)
            ? 0
            : Math.max(0, Math.min(1, this.masterVolume * this.musicVolume * (track.volume || 0.85)));
          this.priorityAudio.volume = Math.min(liveTarget, curVol);
        }
        if (curVol >= targetVol) {
          clearInterval(this.priorityFadeInterval);
          this.priorityFadeInterval = null;
        }
      }, 50);
    }).catch((err) => {
      const isAutoplay = err?.name === 'NotAllowedError';
      this.musicStatus = isAutoplay ? 'AUTOPLAY_BLOCKED' : 'ERROR';
      this.lastAudioError = err?.message || 'Playback rejected by browser';
      if (isAutoplay) {
        this.pendingBlockedTrackId = track.id;
        this.onAutoplayBlocked?.(this.lastAudioError);
      }
      console.warn(`[AudioManager] Playback rejected for ${track.id}:`, this.lastAudioError);
      this.emitDebugState();
    });
  }

  loadAudioSource(audioEl, sources) {
    if (!Array.isArray(sources) || sources.length === 0) return;
    let idx = 0;
    const trySource = (i) => {
      this.currentMusicSource = sources[i];
      audioEl.src = sources[i];
      audioEl.load();
    };

    audioEl.onerror = () => {
      const errCode = audioEl.error?.code;
      idx++;
      if (idx < sources.length) {
        console.warn(`[AudioManager] Source failed (code ${errCode}), trying fallback: ${sources[idx]}`);
        trySource(idx);
        audioEl.play().catch(() => {});
      } else {
        this.lastAudioError = `Failed to load/decode audio: ${sources.join(', ')} (MediaError code ${errCode || '?'})`;
        this.musicStatus = 'ERROR';
        console.error('[AudioManager]', this.lastAudioError);
        this.emitDebugState();
      }
    };

    trySource(0);
  }

  duckWorldBgm() {
    if (this.bgmFadeInterval) {
      clearInterval(this.bgmFadeInterval);
      this.bgmFadeInterval = null;
    }
    if (this.bgmAudio && !this.bgmAudio.paused) {
      let vol = this.bgmAudio.volume;
      this.bgmFadeInterval = setInterval(() => {
        vol = Math.max(0, vol - 0.16);
        try { this.bgmAudio.volume = vol; } catch (_) {}
        if (vol <= 0.01) {
          clearInterval(this.bgmFadeInterval);
          this.bgmFadeInterval = null;
          try { this.bgmAudio.pause(); } catch (_) {}
          this.bgmPlaying = false;
        }
      }, 35);
    }
  }

  restoreWorldBgm() {
    if (this.activePriorityTrack) return;
    if (this.isMusicMuted || this.isMuted) {
      this.musicStatus = 'MUTED';
      this.emitDebugState();
      return;
    }
    if (this.bgmAudio && this.bgmUserTriggered) {
      if (this.bgmFadeInterval) {
        clearInterval(this.bgmFadeInterval);
        this.bgmFadeInterval = null;
      }
      const targetVol = Math.max(0, Math.min(1, this.masterVolume * this.musicVolume));
      this.bgmAudio.volume = 0;
      this.bgmAudio.play().then(() => {
        this.bgmPlaying = true;
        this.musicStatus = 'PLAYING';
        this.currentTrackDisplayName = 'OPEN WORLD BGM';
        this.currentMusicSource = this.bgmAudio.currentSrc || this.bgmPath;
        this.lastAudioError = '';
        this.emitDebugState();

        let curVol = 0;
        this.bgmFadeInterval = setInterval(() => {
          if (this.activePriorityTrack) {
            clearInterval(this.bgmFadeInterval);
            this.bgmFadeInterval = null;
            return;
          }
          curVol = Math.min(targetVol, curVol + 0.10);
          if (this.bgmAudio) this.bgmAudio.volume = (this.isMusicMuted || this.isMuted) ? 0 : curVol;
          if (curVol >= targetVol) {
            clearInterval(this.bgmFadeInterval);
            this.bgmFadeInterval = null;
          }
        }, 50);
      }).catch((err) => {
        const isAutoplay = err?.name === 'NotAllowedError';
        this.musicStatus = isAutoplay ? 'AUTOPLAY_BLOCKED' : 'ERROR';
        this.lastAudioError = err?.message || 'Could not resume BGM';
        this.emitDebugState();
      });
    } else {
      this.musicStatus = 'IDLE';
      this.emitDebugState();
    }
  }

  updatePriorityVolume() {
    if (!this.priorityAudio || !this.activePriorityTrack) {
      this.emitDebugState();
      return;
    }
    const targetVol = (this.isMusicMuted || this.isMuted)
      ? 0
      : (this.masterVolume * this.musicVolume * (this.activePriorityTrack.volume || 0.85));
    try {
      this.priorityAudio.volume = Math.max(0, Math.min(1, targetVol));
    } catch (_) {}
    this.emitDebugState();
  }

  /**
   * Settings Audio Test Helper: verifies both Web Audio API synth chime AND HTML5 music output
   */
  async playTestMusicSample() {
    this.init();
    this.resume();
    this.bgmUserTriggered = true;

    // 1. Audible verification chime via Web Audio SFX bus
    this.playConfirm();

    // 2. Test actual music playback (priority track if active, else World BGM)
    try {
      if (this.activePriorityTrack && this.priorityAudio) {
        this.updatePriorityVolume();
        await this.priorityAudio.play();
      } else {
        if (!this.bgmAudio) this.initBgmElement();
        this.updateBgmVolume();
        if (this.bgmAudio.paused) {
          await this.bgmAudio.play();
          this.bgmPlaying = true;
        }
      }
      this.lastAudioError = '';
      this.musicStatus = (this.isMusicMuted || this.isMuted) ? 'MUTED' : 'PLAYING';
      this.emitDebugState();
      return { ok: true, state: this.getAudioDebugState() };
    } catch (err) {
      this.lastAudioError = err?.message || 'Test playback failed';
      this.musicStatus = err?.name === 'NotAllowedError' ? 'AUTOPLAY_BLOCKED' : 'ERROR';
      this.emitDebugState();
      return { ok: false, error: this.lastAudioError, state: this.getAudioDebugState() };
    }
  }

  // Convenience helper triggers
  startBulletMusic() { return this.playPriorityTrack('BULLET_MONICA'); }
  stopBulletMusic() { return this.stopPriorityTrack('BULLET_MONICA'); }

  startHelicopterMusic() { return this.playPriorityTrack('HELI_OROCHI'); }
  stopHelicopterMusic() { return this.stopPriorityTrack('HELI_OROCHI'); }

  startSchoolMusic() { return this.playPriorityTrack('SCHOOL_PLAYLIST'); }
  stopSchoolMusic() { return this.stopPriorityTrack('SCHOOL_PLAYLIST'); }

  startBoatRaceMusic() { return this.playPriorityTrack('BOAT_DHURANDHAR'); }
  stopBoatRaceMusic() { return this.stopPriorityTrack('BOAT_DHURANDHAR'); }

  startLastLineMusic() { return this.playPriorityTrack('LAST_LINE_HUM_PYAR'); }
  stopLastLineMusic() { return this.stopPriorityTrack('LAST_LINE_HUM_PYAR'); }

  enterPoolAudioZone() { return this.playPriorityTrack('POOL_NAAL'); }
  exitPoolAudioZone() { return this.stopPriorityTrack('POOL_NAAL'); }

  enterCasinoAudioZone() { return this.playPriorityTrack('CASINO_ANTHEM'); }
  exitCasinoAudioZone() { return this.stopPriorityTrack('CASINO_ANTHEM'); }

  // --- CASA TOPKA CASINO PROCEDURAL SOUND SYNTHESIS ---

  /**
   * Crisp ceramic poker chip betting sound
   */
  playChipBet() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2400 + Math.random() * 400, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.04);

      gain.gain.setValueAtTime(this.sfxVolume * 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.05);
    } catch (_) {}
  }

  /**
   * Stacking / collecting casino chips sound
   */
  playChipsCollect() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      [0, 0.04, 0.08].forEach((delay) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1800 + Math.random() * 600, now + delay);
        osc.frequency.exponentialRampToValueAtTime(800, now + delay + 0.035);

        gain.gain.setValueAtTime(this.sfxVolume * 0.4, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.04);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now + delay);
        osc.stop(now + delay + 0.04);
      });
    } catch (_) {}
  }

  /**
   * Card deal / slide from shoe
   */
  playCardDeal() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * 0.08;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3200, now);
      filter.Q.value = 2.5;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.sfxVolume * 0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      noise.start(now);
    } catch (_) {}
  }

  /**
   * Card flip sound
   */
  playCardFlip() {
    this.playCardDeal();
    setTimeout(() => this.playChipBet(), 25);
  }

  /**
   * Roulette wheel spinning and ivory ball rattling on brass frets
   */
  playRouletteSpin() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      // Ball clicks
      for (let i = 0; i < 18; i++) {
        const timeOffset = Math.pow(i / 18, 1.4) * 2.4;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(3400 + Math.random() * 600, now + timeOffset);
        osc.frequency.exponentialRampToValueAtTime(1600, now + timeOffset + 0.02);

        gain.gain.setValueAtTime(this.sfxVolume * 0.35, now + timeOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.025);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now + timeOffset);
        osc.stop(now + timeOffset + 0.025);
      }
    } catch (_) {}
  }

  /**
   * Roulette win celebratory chimes
   */
  playRouletteWin() {
    if (!this.ctx || this.isMuted) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(this.sfxVolume * 0.5, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.4);
      });
      setTimeout(() => this.playChipsCollect(), 350);
    } catch (_) {}
  }

  /**
   * Slot machine reel spinning mechanical clicks
   */
  playSlotSpin() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      for (let i = 0; i < 12; i++) {
        const t = now + i * 0.08;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400 + i * 25, t);
        osc.frequency.exponentialRampToValueAtTime(200, t + 0.03);

        gain.gain.setValueAtTime(this.sfxVolume * 0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + 0.035);
      }
    } catch (_) {}
  }

  /**
   * Slot machine JACKPOT fanfare
   */
  playSlotJackpot() {
    if (!this.ctx || this.isMuted) return;
    try {
      const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760]; // A major arpeggio
      const now = this.ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);

        gain.gain.setValueAtTime(this.sfxVolume * 0.55, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.6);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.6);
      });
      setTimeout(() => this.playChipsCollect(), 450);
    } catch (_) {}
  }
}

