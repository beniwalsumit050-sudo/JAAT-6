import * as THREE from 'three';

/**
 * GPSManager: Centralized Tactical Open-World Navigation & 3D Waypoint Arrow
 * --------------------------------------------------------------------------
 * Guides the player to mission destinations, contact points, and active objectives:
 * - 3D Directional Compass Arrow floating above player/vehicle pointing to target
 * - Modern HUD GPS banner with dynamic distance (meters/km) and rotating 2D compass arrow
 * - Minimap & Full World Map route path lines and pulsating objective waypoint
 * - Automatic transition from entrance navigation to objective guidance upon start
 * - Dynamic destination switching and cleanup on complete/cancel
 */
export class GPSManager {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // Active destination state
    this.target = null;         // THREE.Vector3 | null
    this.label = '';
    this.sub = '';
    this.type = 'NONE';         // 'MISSION_START' | 'OBJECTIVE' | 'WAYPOINT'
    this.color = '#facc15';
    this.activeMissionId = null;
    this.distance = 0;
    this.isNearby = false;
    this.time = 0;

    // 3D Direction Arrow Mesh
    this.arrowGroup = new THREE.Group();
    this.arrowMesh = null;
    this.beaconMesh = null;
    this.init3DArrow();

    // DOM GPS Widget
    this.hudElement = null;
    this.arrowIconEl = null;
    this.distEl = null;
    this.labelEl = null;
    this.subEl = null;
    this.initHUDWidget();
  }

  /**
   * Create the stylish glowing 3D navigational arrow and destination ground beacon
   */
  init3DArrow() {
    // 1. Directional Arrow (Chevron / Pointer shape)
    const arrowGeom = new THREE.ConeGeometry(0.55, 1.6, 6);
    // Rotate cone geometry so it points forward along +Z axis
    arrowGeom.rotateX(Math.PI / 2);

    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      metalness: 0.3,
      roughness: 0.2
    });

    this.arrowMesh = new THREE.Mesh(arrowGeom, arrowMat);
    this.arrowMesh.castShadow = false;
    this.arrowMesh.receiveShadow = false;
    this.arrowGroup.add(this.arrowMesh);

    // Add trailing tail fins for tactical look
    const finGeom = new THREE.BoxGeometry(0.85, 0.15, 0.5);
    const finMesh = new THREE.Mesh(finGeom, arrowMat);
    finMesh.position.z = -0.55;
    this.arrowMesh.add(finMesh);

    // 2. Destination Ground Waypoint Ring & Vertical Light Column
    this.destinationBeaconGroup = new THREE.Group();
    this.destinationBeaconGroup.visible = false;

    // Ground Ring
    const ringGeom = new THREE.RingGeometry(2.4, 2.9, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });
    this.beaconRing = new THREE.Mesh(ringGeom, ringMat);
    this.beaconRing.rotation.x = -Math.PI / 2;
    this.beaconRing.position.y = 0.15;
    this.destinationBeaconGroup.add(this.beaconRing);

    // Glowing Vertical Column
    const colGeom = new THREE.CylinderGeometry(2.2, 2.2, 6.0, 16, 1, true);
    const colMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide
    });
    this.beaconColumn = new THREE.Mesh(colGeom, colMat);
    this.beaconColumn.position.y = 3.0;
    this.destinationBeaconGroup.add(this.beaconColumn);

    this.arrowGroup.visible = false;
    this.scene.add(this.arrowGroup);
    this.scene.add(this.destinationBeaconGroup);
  }

  /**
   * Initialize on-screen HUD widget
   */
  initHUDWidget() {
    let el = document.getElementById('gps-hud-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'gps-hud-banner';
      el.className = 'gps-hud-banner gps-hidden';
      el.innerHTML = `
        <div class="gps-icon-box">
          <div class="gps-compass-arrow" id="gps-compass-arrow">▲</div>
        </div>
        <div class="gps-info-box">
          <div class="gps-label-row">
            <span class="gps-dest-label" id="gps-dest-label">MISSION OBJECTIVE</span>
            <span class="gps-dist-tag" id="gps-dist-tag">0 M</span>
          </div>
          <div class="gps-sub-text" id="gps-sub-text">FOLLOW ARROW TO DESTINATION</div>
        </div>
      `;
      document.body.appendChild(el);
    }

    this.hudElement = el;
    this.arrowIconEl = document.getElementById('gps-compass-arrow');
    this.distEl = document.getElementById('gps-dist-tag');
    this.labelEl = document.getElementById('gps-dest-label');
    this.subEl = document.getElementById('gps-sub-text');
  }

  /**
   * Set active GPS navigation destination
   * @param {THREE.Vector3|{x,y,z}} pos Target coordinates
   * @param {string} label Title / Objective summary
   * @param {string} sub Guidance instruction
   * @param {string} type 'MISSION_START' | 'OBJECTIVE' | 'WAYPOINT'
   * @param {string} missionId Optional associated mission ID
   */
  setDestination(pos, label = 'DESTINATION', sub = 'FOLLOW ARROW', type = 'OBJECTIVE', missionId = null) {
    if (!pos) {
      this.clearDestination();
      return;
    }

    this.target = new THREE.Vector3(pos.x, pos.y ?? 0.2, pos.z);
    this.label = label;
    this.sub = sub;
    this.type = type;
    this.activeMissionId = missionId;

    // Color code: Gold for mission start, Cyan for active in-mission objective
    this.color = type === 'MISSION_START' ? '#facc15' : '#38bdf8';
    const hexCol = type === 'MISSION_START' ? 0xfacc15 : 0x38bdf8;
    const emissiveCol = type === 'MISSION_START' ? 0xd97706 : 0x0284c7;

    if (this.arrowMesh) {
      this.arrowMesh.material.color.setHex(hexCol);
      this.arrowMesh.material.emissive.setHex(emissiveCol);
    }
    if (this.beaconRing) {
      this.beaconRing.material.color.setHex(hexCol);
    }
    if (this.beaconColumn) {
      this.beaconColumn.material.color.setHex(hexCol);
    }

    if (this.destinationBeaconGroup) {
      this.destinationBeaconGroup.position.set(this.target.x, 0, this.target.z);
      this.destinationBeaconGroup.visible = true;
    }

    this.arrowGroup.visible = true;
    if (this.hudElement) {
      this.hudElement.classList.remove('gps-hidden');
      if (this.labelEl) this.labelEl.textContent = this.label;
      if (this.subEl) this.subEl.textContent = this.sub;
    }
  }

  /**
   * Automatically sets GPS target based on mission state (entrance vs active objective)
   */
  setMissionDestination(mission) {
    if (!mission) {
      this.clearDestination();
      return;
    }

    if (mission.status === 'ACTIVE') {
      const currObj = typeof mission.getCurrentObjective === 'function' ? mission.getCurrentObjective() : null;
      let targetPos = null;

      // Extract coordinates from objective or mission specifics
      if (mission.id === 'the_casino_mission') {
        if (currObj?.id === 'reach_casino' || currObj?.id === 'meet_elena') {
          targetPos = mission.startLocation;
        } else if (currObj?.id === 'play_games' || currObj?.id === 'score_win') {
          targetPos = new THREE.Vector3(-145, 0.2, 125);
        } else if (currObj?.id === 'visit_vip_lounge') {
          targetPos = mission.vipLoungeLocation;
        }
      } else if (mission.id === 'the_last_line') {
        targetPos = mission.consolePos || mission.startLocation;
      } else if (mission.id === 'boat_race') {
        targetPos = mission.startLocation;
      } else if (mission.id === 'school_takeover') {
        targetPos = mission.startLocation;
      } else if (mission.id === 'rickky_boss') {
        targetPos = mission.boss ? mission.boss.position : mission.startLocation;
      } else if (mission.id === 'buffalo_rescue') {
        targetPos = mission.targetLocation || mission.corralLocation || mission.startLocation;
      } else if (mission.id === 'racing_championship') {
        targetPos = mission.startLocation;
      }

      if (!targetPos && mission.startPos) {
        targetPos = mission.startPos;
      }

      const objText = currObj ? currObj.text : mission.title;
      this.setDestination(targetPos, `🎯 ${mission.title}`, objText, 'OBJECTIVE', mission.id);
    } else {
      // Mission is pending / selected: guide player to entrance contact point
      const startPos = mission.startPos || mission.startLocation;
      const contactInfo = mission.contactName ? `Talk to ${mission.contactName}` : 'Go to Mission Entrance';
      this.setDestination(startPos, `📍 ${mission.title}`, contactInfo, 'MISSION_START', mission.id);
    }
  }

  /**
   * Clear GPS destination and hide arrows
   */
  clearDestination() {
    this.target = null;
    this.label = '';
    this.sub = '';
    this.type = 'NONE';
    this.activeMissionId = null;
    this.distance = 0;
    this.isNearby = false;

    if (this.arrowGroup) this.arrowGroup.visible = false;
    if (this.destinationBeaconGroup) this.destinationBeaconGroup.visible = false;
    if (this.hudElement) this.hudElement.classList.add('gps-hidden');
  }

  /**
   * Main per-frame update loop
   * @param {number} delta Delta time in seconds
   * @param {THREE.Vector3} playerPos Current active player or vehicle position
   * @param {ThirdPersonCamera} cameraController Camera controller for screen projection
   */
  update(delta, playerPos, cameraController = null) {
    if (!this.target || !playerPos) {
      if (this.arrowGroup && this.arrowGroup.visible) this.arrowGroup.visible = false;
      if (this.hudElement && !this.hudElement.classList.contains('gps-hidden')) {
        this.hudElement.classList.add('gps-hidden');
      }
      return;
    }

    this.time += delta;

    // 1. Calculate distance (ignoring high altitude differences for ground distance)
    const dx = this.target.x - playerPos.x;
    const dz = this.target.z - playerPos.z;
    this.distance = Math.hypot(dx, dz);
    this.isNearby = this.distance <= 14.0;

    // 2. Position 3D arrow hovering above character/vehicle
    const arrowHeight = playerPos.y + (this.isNearby ? 1.8 : 2.6);
    this.arrowGroup.position.set(
      playerPos.x,
      arrowHeight + Math.sin(this.time * 3.5) * 0.12,
      playerPos.z
    );

    // 3. Orient 3D Arrow towards destination
    const targetAngle = Math.atan2(dx, dz);
    if (this.arrowMesh) {
      // Lerp rotation for smooth response
      const diff = targetAngle - this.arrowMesh.rotation.y;
      const normalizedDiff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.arrowMesh.rotation.y += normalizedDiff * Math.min(1, delta * 12.0);

      // Tilt arrow down slightly when close to target to point at the ground contact
      const pitch = this.isNearby ? 0.35 : 0.08;
      this.arrowMesh.rotation.x = pitch;
    }

    this.arrowGroup.visible = true;

    // 4. Animate ground destination beacon
    if (this.destinationBeaconGroup && this.destinationBeaconGroup.visible) {
      if (this.beaconRing) {
        this.beaconRing.rotation.z += delta * 1.5;
        const pulse = 1.0 + Math.sin(this.time * 4.0) * 0.15;
        this.beaconRing.scale.set(pulse, pulse, pulse);
      }
      if (this.beaconColumn) {
        this.beaconColumn.rotation.y -= delta * 0.8;
      }
    }

    // 5. Update HUD Screen Widget
    if (this.hudElement) {
      // Distance formatting
      let distText = '';
      if (this.distance >= 1000) {
        distText = `${(this.distance / 1000).toFixed(1)} KM`;
      } else {
        distText = `${Math.round(this.distance)} M`;
      }

      if (this.distEl) this.distEl.textContent = distText;

      // Calculate relative angle to camera view heading
      if (this.arrowIconEl) {
        const cam = this.camera;
        if (cam) {
          const camDir = new THREE.Vector3();
          cam.getWorldDirection(camDir);
          const camAngle = Math.atan2(camDir.x, camDir.z);
          // Screen relative angle in degrees
          const relativeAngle = (targetAngle - camAngle) * (180 / Math.PI);
          this.arrowIconEl.style.transform = `rotate(${relativeAngle}deg)`;
        }
      }

      if (this.isNearby && this.subEl) {
        this.subEl.textContent = '📍 DESTINATION REACHED — APPROACH TARGET';
      }
    }
  }

  /**
   * Draw tactical GPS route on 2D Minimap Canvas
   */
  drawMinimapRoute(ctx, centerPos, centerRot, scale) {
    if (!this.target || !centerPos || !ctx) return;

    ctx.save();
    // Glowing GPS route line
    ctx.strokeStyle = this.type === 'MISSION_START' ? '#facc15' : '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -this.time * 20; // Animated moving dashed line

    ctx.beginPath();
    ctx.moveTo(centerPos.x * scale, centerPos.z * scale);
    ctx.lineTo(this.target.x * scale, this.target.z * scale);
    ctx.stroke();

    // Destination waypoint icon on radar
    const tx = this.target.x * scale;
    const tz = this.target.z * scale;
    const pulse = 5.5 + Math.sin(this.time * 5.0) * 1.5;

    ctx.setLineDash([]);
    ctx.fillStyle = this.type === 'MISSION_START' ? '#facc15' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(tx, tz, pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Draw GPS route and waypoint on Fullscreen World Map
   */
  drawWorldMapRoute(ctx, playerPos, worldToMapCoords) {
    if (!this.target || !playerPos || !ctx || typeof worldToMapCoords !== 'function') return;

    const p = worldToMapCoords(playerPos.x, playerPos.z);
    const d = worldToMapCoords(this.target.x, this.target.z);

    ctx.save();
    ctx.strokeStyle = this.type === 'MISSION_START' ? '#facc15' : '#38bdf8';
    ctx.lineWidth = 3.0;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -this.time * 25;

    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(d.x, d.y);
    ctx.stroke();

    // Pulse target ring
    ctx.setLineDash([]);
    ctx.fillStyle = this.type === 'MISSION_START' ? '#facc15' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }
}
