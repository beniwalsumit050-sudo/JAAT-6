import * as THREE from 'three';

/**
 * Engine manages the Three.js WebGL renderer, scene graph,
 * primary perspective camera, viewport resizing, quality scaling, and the game loop.
 *
 * Optimized for balanced performance on laptops (e.g. Intel i5 + NVIDIA MX330).
 */
export class Engine {
  constructor(canvas) {
    this.canvas = canvas;

    // 1. Scene setup
    this.scene = new THREE.Scene();

    // Golden hour atmospheric fog matching Haryana sunset plains (gentle distance haze)
    this.scene.fog = new THREE.FogExp2(0xf59e0b, 0.0011); // Warm sunset golden atmospheric haze

    // 2. Camera setup with extended draw distance for 2400m open world & helicopter flight
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.2, 3200);
    this.camera.position.set(0, 15, 30);

    // 3. Renderer setup (antialias disabled for Low graphics preset)
    const savedPreset = typeof localStorage !== 'undefined' ? (localStorage.getItem('jaat6_graphics_preset') || 'low') : 'low';
    const useAntialias = savedPreset !== 'low';
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: useAntialias,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true
    });

    // Mobile & Laptop optimization: Default desktop DPR cap to 1.0 for MX330
    this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
      ('ontouchstart' in window && Math.max(window.innerWidth, window.innerHeight) <= 1024);

    this.dprCap = 1.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.dprCap));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    // Color management & shadows
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this._shadowFrameCounter = 0;

    // 4. Timing & statistics
    this.clock = new THREE.Clock();
    this.fpsCounter = document.getElementById('fps-counter');
    this.frameCount = 0;
    this.lastFpsUpdate = performance.now();
    this.currentFps = 60;

    // Expose lightweight WebGL & render diagnostics
    if (typeof window !== 'undefined') {
      window.__JAAT6_DIAG = {
        getGPUInfo: () => this.getGPUInfo(),
        getRenderStats: () => ({
          calls: this.renderer.info.render.calls,
          triangles: this.renderer.info.render.triangles,
          points: this.renderer.info.render.points,
          geometries: this.renderer.info.memory.geometries,
          textures: this.renderer.info.memory.textures,
          fps: this.currentFps,
          pixelRatio: this.renderer.getPixelRatio(),
          shadows: this.renderer.shadowMap.enabled
        }),
        setShadows: (enabled) => {
          this.renderer.shadowMap.enabled = Boolean(enabled);
          this.renderer.shadowMap.needsUpdate = true;
        },
        setDPR: (cap) => {
          this.dprCap = Math.max(0.5, Math.min(2.0, Number(cap) || 1.0));
          this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.dprCap));
          this.onWindowResize();
        }
      };
    }

    // Callbacks to execute every frame
    this.updateCallbacks = [];

    // Bind event listeners (Window Resize & Mobile Orientation Change)
    window.addEventListener('resize', this.onWindowResize.bind(this));
    window.addEventListener('orientationchange', () => {
      setTimeout(() => this.onWindowResize(), 160);
    });
  }

  /**
   * Set graphics quality preset
   */
  setGraphicsQuality(preset) {
    if (preset === 'high') {
      this.dprCap = this.isMobile ? 1.25 : 1.4;
      this.renderer.shadowMap.enabled = true;
    } else if (preset === 'low' || preset === 'mobile') {
      this.dprCap = 1.0;
      this.renderer.shadowMap.enabled = false;
    } else {
      // Balanced (Recommended for MX330 & Mobile)
      this.dprCap = 1.0;
      this.renderer.shadowMap.enabled = !this.isMobile;
    }
    this.onWindowResize();
  }

  /**
   * Handle responsive viewport resizing
   */
  getGPUInfo() {
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      vendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : 'unavailable',
      renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unavailable',
      webglVersion: gl.getParameter(gl.VERSION),
      maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      drawingBufferWidth: gl.drawingBufferWidth,
      drawingBufferHeight: gl.drawingBufferHeight,
      devicePixelRatio: window.devicePixelRatio,
      rendererPixelRatio: this.renderer.getPixelRatio()
    };
  }

  onWindowResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.dprCap));
  }

  /**
   * Register a system update callback
   */
  addUpdateCallback(callback) {
    this.updateCallbacks.push(callback);
  }

  /**
   * Start main animation loop
   */
  start() {
    const loop = (timestamp) => {
      requestAnimationFrame(loop);

      // Clamp delta time to avoid large physics steps when tab is inactive
      let delta = this.clock.getDelta();
      if (delta > 0.1) delta = 0.1;

      // Update registered subsystems
      for (let i = 0; i < this.updateCallbacks.length; i++) {
        this.updateCallbacks[i](delta, timestamp);
      }

      // Render 3D scene
      this.renderer.render(this.scene, this.camera);

      // Update FPS display
      this.updateFPS(timestamp);
    };

    requestAnimationFrame(loop);
  }

  /**
   * Calculate and display real-time FPS
   */
  updateFPS(timestamp) {
    this.frameCount++;
    if (timestamp - this.lastFpsUpdate >= 500) {
      this.currentFps = Math.round((this.frameCount * 1000) / (timestamp - this.lastFpsUpdate));
      if (this.fpsCounter) {
        this.fpsCounter.textContent = `${this.currentFps} FPS`;
      }
      this.frameCount = 0;
      this.lastFpsUpdate = timestamp;
    }
  }
}
