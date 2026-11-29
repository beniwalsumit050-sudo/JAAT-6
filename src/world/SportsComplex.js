import * as THREE from 'three';

/**
 * SportsComplex builds the dedicated recreational facilities in Western Hodal:
 * 1. Football Ground (X: -220, Z: 80):
 *    - Pitch markings, 3D goalposts with netting, physics-driven soccer ball with kick impulses,
 *      goal detection, and scorekeeper.
 * 2. Cricket Ground (X: -320, Z: 80):
 *    - Oval boundary rope, 22-yard pitch, 3-stump wickets & bails, batsman crease,
 *      interactive batting with timing detection (Single, Four, Sixer!).
 * 3. Golf Putting Green (X: -270, Z: 150):
 *    - Putting green, sand bunker, tee box, hole cup with red flag pin, putter swing minigame.
 */
export class SportsComplex {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.colliders = [];

    // Football Field Center
    this.footballCenter = new THREE.Vector3(-220, 0.1, 80);
    // Cricket Pitch Center
    this.cricketCenter = new THREE.Vector3(-320, 0.1, 80);
    // Golf Green Center
    this.golfCenter = new THREE.Vector3(-270, 0.1, 150);

    // Ball physics states
    this.initFootballGround();
    this.initCricketGround();
    this.initGolfGreen();

    this.scene.add(this.group);
  }

  // ==========================================
  // 1. FOOTBALL GROUND
  // ==========================================
  initFootballGround() {
    const fx = this.footballCenter.x;
    const fz = this.footballCenter.z;
    const width = 64;  // X span
    const length = 94; // Z span

    // Lush green pitch turf
    const turfMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    const turf = new THREE.Mesh(new THREE.PlaneGeometry(width + 8, length + 8), turfMat);
    turf.rotation.x = -Math.PI / 2;
    turf.position.set(fx, 0.04, fz);
    turf.receiveShadow = true;
    this.group.add(turf);

    // White chalk lines
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const addLine = (px, pz, sx, sz) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(px, 0.05, pz);
      this.group.add(line);
    };

    // Boundary perimeter lines
    addLine(fx, fz - length / 2, width, 0.25); // Top
    addLine(fx, fz + length / 2, width, 0.25); // Bottom
    addLine(fx - width / 2, fz, 0.25, length); // Left
    addLine(fx + width / 2, fz, 0.25, length); // Right
    addLine(fx, fz, width, 0.25);              // Halfway Line

    // Center circle
    const circleGeo = new THREE.RingGeometry(8.8, 9.0, 32);
    circleGeo.rotateX(-Math.PI / 2);
    const circle = new THREE.Mesh(circleGeo, lineMat);
    circle.position.set(fx, 0.052, fz);
    this.group.add(circle);

    // Center spot
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16), lineMat);
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(fx, 0.053, fz);
    this.group.add(spot);

    // Goalposts (North and South ends)
    this.goalNorthZ = fz - length / 2;
    this.goalSouthZ = fz + length / 2;
    this.goalWidth = 8.0;
    this.goalHeight = 2.8;

    this.createGoalpost(fx, this.goalNorthZ, true);
    this.createGoalpost(fx, this.goalSouthZ, false);

    // Football Soccer Ball
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    this.soccerBall = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), ballMat);
    this.soccerBall.position.set(fx, 0.35, fz);
    this.soccerBall.castShadow = true;
    this.group.add(this.soccerBall);

    // Soccer Ball Kinematics
    this.ballVel = new THREE.Vector3(0, 0, 0);
    this.footballScore = { home: 0, away: 0 };
    this.goalCooldown = 0;
  }

  createGoalpost(gx, gz, isNorth) {
    const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.6, roughness: 0.2 });
    const netMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.65 });

    const postGroup = new THREE.Group();

    // Crossbar
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, this.goalWidth, 8), postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, this.goalHeight, 0);
    postGroup.add(crossbar);

    // Uprights
    [-this.goalWidth / 2, this.goalWidth / 2].forEach(px => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, this.goalHeight, 8), postMat);
      post.position.set(px, this.goalHeight / 2, 0);
      postGroup.add(post);
    });

    // Netting box
    const netDepth = isNorth ? -2.2 : 2.2;
    const net = new THREE.Mesh(new THREE.BoxGeometry(this.goalWidth, this.goalHeight, Math.abs(netDepth)), netMat);
    net.position.set(0, this.goalHeight / 2, netDepth / 2);
    postGroup.add(net);

    postGroup.position.set(gx, 0, gz);
    this.group.add(postGroup);
  }

  // ==========================================
  // 2. CRICKET GROUND
  // ==========================================
  initCricketGround() {
    const cx = this.cricketCenter.x;
    const cz = this.cricketCenter.z;

    // Lush circular outfield
    const outfieldMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 });
    const outfield = new THREE.Mesh(new THREE.CircleGeometry(52, 48), outfieldMat);
    outfield.rotation.x = -Math.PI / 2;
    outfield.position.set(cx, 0.035, cz);
    outfield.receiveShadow = true;
    this.group.add(outfield);

    // Boundary Rope
    const ropeGeo = new THREE.RingGeometry(48.5, 49.2, 48);
    ropeGeo.rotateX(-Math.PI / 2);
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.8 });
    const rope = new THREE.Mesh(ropeGeo, ropeMat);
    rope.position.set(cx, 0.05, cz);
    this.group.add(rope);

    // 22-yard turf pitch in center (Clay / dry soil texture)
    const pitchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.95 }); // Golden brown clay
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 20.1), pitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(cx, 0.045, cz);
    this.group.add(pitch);

    // Batting and Bowling creases (White chalk)
    const chalkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-8.5, 8.5].forEach(pz => {
      const crease = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.16), chalkMat);
      crease.rotation.x = -Math.PI / 2;
      crease.position.set(cx, 0.05, cz + pz);
      this.group.add(crease);
    });

    // Stumps (Wickets) at both ends
    this.createWickets(cx, cz - 9.2); // Bowling end
    this.createWickets(cx, cz + 9.2); // Batsman striker end

    // Interactive Cricket Ball
    const redBallMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4 });
    this.cricketBall = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), redBallMat);
    this.cricketBall.position.set(cx, 0.18, cz + 8.2);
    this.group.add(this.cricketBall);

    // Batting Interaction Spot (Sumit stands here)
    this.batsmanSpot = new THREE.Vector3(cx + 0.6, 0.1, cz + 8.8);

    this.cricketScore = { runs: 0, sixes: 0, fours: 0, balls: 0 };
    this.cricketBallState = 'READY'; // 'READY' | 'BOWLED' | 'HIT'
    this.cricketBallVel = new THREE.Vector3();
  }

  createWickets(wx, wz) {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    const wicketGroup = new THREE.Group();

    // 3 Stumps
    [-0.18, 0, 0.18].forEach(ox => {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 8), woodMat);
      stump.position.set(ox, 0.375, 0);
      wicketGroup.add(stump);
    });

    // 2 Bails
    const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6), woodMat);
    bail.rotation.z = Math.PI / 2;
    bail.position.set(0, 0.76, 0);
    wicketGroup.add(bail);

    wicketGroup.position.set(wx, 0.05, wz);
    this.group.add(wicketGroup);
  }

  // ==========================================
  // 3. GOLF GREEN
  // ==========================================
  initGolfGreen() {
    const gx = this.golfCenter.x;
    const gz = this.golfCenter.z;

    // Manicured circular putting green
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
    const green = new THREE.Mesh(new THREE.CircleGeometry(24, 32), greenMat);
    green.rotation.x = -Math.PI / 2;
    green.position.set(gx, 0.04, gz);
    green.receiveShadow = true;
    this.group.add(green);

    // Sand Bunker trap
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.95 });
    const bunker = new THREE.Mesh(new THREE.CircleGeometry(6.5, 24), sandMat);
    bunker.rotation.x = -Math.PI / 2;
    bunker.position.set(gx + 14, 0.045, gz - 6);
    this.group.add(bunker);

    // Tee Box
    const teeMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
    const teeBox = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.08, 4.0), teeMat);
    teeBox.position.set(gx - 14, 0.04, gz + 10);
    this.group.add(teeBox);

    // Hole Cup & Pin with Red Triangular Flag
    this.golfHolePos = new THREE.Vector3(gx + 4.5, 0.05, gz - 5.0);
    const cupMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
    const cup = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), cupMat);
    cup.rotation.x = -Math.PI / 2;
    cup.position.copy(this.golfHolePos);
    this.group.add(cup);

    // Flag Pin Pole
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 8), poleMat);
    pole.position.set(this.golfHolePos.x, 1.2, this.golfHolePos.z);
    this.group.add(pole);

    // Red triangular flag
    const flagMat = new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide });
    const flagGeo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      0, 0, 0,
      0.65, -0.25, 0,
      0, -0.5, 0
    ]);
    flagGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    this.golfFlag = new THREE.Mesh(flagGeo, flagMat);
    this.golfFlag.position.set(this.golfHolePos.x, 2.35, this.golfHolePos.z);
    this.group.add(this.golfFlag);

    // Golf Ball
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    this.golfBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), whiteMat);
    this.golfBallTeePos = new THREE.Vector3(gx - 13.5, 0.12, gz + 9.5);
    this.golfBall.position.copy(this.golfBallTeePos);
    this.group.add(this.golfBall);

    this.golfBallVel = new THREE.Vector3();
    this.golfStrokes = 0;
  }

  // ==========================================
  // FRAME UPDATE & PHYSICS SIMULATION
  // ==========================================
  update(delta, player, audioManager = null, hud = null) {
    if (this.goalCooldown > 0) this.goalCooldown -= delta;

    // 1. Football Soccer Ball Physics
    this.updateFootballPhysics(delta, player, audioManager, hud);

    // 2. Cricket Ball Flight Physics
    this.updateCricketPhysics(delta, audioManager, hud);

    // 3. Golf Ball Putting Physics
    this.updateGolfPhysics(delta, audioManager, hud);

    // 4. Proximity interaction prompts
    if (player && player.position) {
      const distToCricket = player.position.distanceTo(this.batsmanSpot);
      if (distToCricket < 3.0) {
        hud?.setInteractionPrompt(true, 'BAT CRICKET SHOT (E / TAP / SWING)');
      }

      const distToGolf = player.position.distanceTo(this.golfBall.position);
      if (distToGolf < 2.5) {
        hud?.setInteractionPrompt(true, 'PUTT GOLF BALL (E / TAP)');
      }
    }
  }

  updateFootballPhysics(delta, player, audioManager, hud) {
    if (!this.soccerBall) return;

    // Apply Velocity
    this.soccerBall.position.addScaledVector(this.ballVel, delta);

    // Rolling Friction
    this.ballVel.x *= Math.max(0, 1 - delta * 1.8);
    this.ballVel.z *= Math.max(0, 1 - delta * 1.8);

    // Vertical Gravity & Bounce
    if (this.soccerBall.position.y > 0.35) {
      this.ballVel.y -= 9.8 * delta;
      if (this.soccerBall.position.y <= 0.35) {
        this.soccerBall.position.y = 0.35;
        this.ballVel.y = -this.ballVel.y * 0.55; // Ground bounce
        if (Math.abs(this.ballVel.y) < 0.2) this.ballVel.y = 0;
      }
    }

    // Player Kick Contact
    if (player && player.position) {
      const pPos = player.position;
      const bPos = this.soccerBall.position;
      const dist = Math.hypot(pPos.x - bPos.x, pPos.z - bPos.z);

      if (dist < 1.1) {
        // Compute kick impulse
        const kickDir = new THREE.Vector3().subVectors(bPos, pPos);
        kickDir.y = 0;
        kickDir.normalize();

        const speed = player.velocity ? player.velocity.length() : 4.0;
        const kickPower = Math.max(8.0, speed * 2.2);

        this.ballVel.x = kickDir.x * kickPower;
        this.ballVel.z = kickDir.z * kickPower;
        this.ballVel.y = 2.4; // slight loft
        audioManager?.playPunch?.();
      }
    }

    // Goal Detection (North Goal: Z <= goalNorthZ, South Goal: Z >= goalSouthZ)
    if (this.goalCooldown <= 0) {
      const bx = this.soccerBall.position.x;
      const bz = this.soccerBall.position.z;
      const fx = this.footballCenter.x;

      if (Math.abs(bx - fx) <= this.goalWidth / 2) {
        if (bz <= this.goalNorthZ && bz >= this.goalNorthZ - 2.5) {
          // GOAL NORTH!
          this.footballScore.home++;
          this.triggerGoal(hud, audioManager, 'NORTH GOAL! HOME SCORES! ⚽');
        } else if (bz >= this.goalSouthZ && bz <= this.goalSouthZ + 2.5) {
          // GOAL SOUTH!
          this.footballScore.away++;
          this.triggerGoal(hud, audioManager, 'SOUTH GOAL! AWAY SCORES! ⚽');
        }
      }
    }
  }

  triggerGoal(hud, audioManager, msg) {
    this.goalCooldown = 4.0;
    this.ballVel.set(0, 0, 0);
    audioManager?.playConfirm?.();
    hud?.showNotification(`⚽ GOOOOOAL!! ${msg} [${this.footballScore.home} - ${this.footballScore.away}]`, 'success');

    // Reset ball to center spot after celebration
    setTimeout(() => {
      this.soccerBall.position.set(this.footballCenter.x, 0.35, this.footballCenter.z);
      this.ballVel.set(0, 0, 0);
    }, 2000);
  }

  updateCricketPhysics(delta, audioManager, hud) {
    if (this.cricketBallState === 'HIT') {
      this.cricketBall.position.addScaledVector(this.cricketBallVel, delta);
      this.cricketBallVel.y -= 14.0 * delta; // Gravity

      if (this.cricketBall.position.y <= 0.18) {
        this.cricketBall.position.y = 0.18;
        this.cricketBallVel.y = -this.cricketBallVel.y * 0.45;
        this.cricketBallVel.x *= 0.85;
        this.cricketBallVel.z *= 0.85;

        if (this.cricketBallVel.length() < 0.2) {
          this.cricketBallState = 'READY';
          // Check boundary distance from pitch center
          const distFromPitch = Math.hypot(
            this.cricketBall.position.x - this.cricketCenter.x,
            this.cricketBall.position.z - this.cricketCenter.z
          );

          if (distFromPitch >= 48.0) {
            this.cricketScore.fours++;
            this.cricketScore.runs += 4;
            hud?.showNotification('🏏 FOUR! CRACKING BOUNDARY SHOT TO THE FENCE!', 'success');
          } else {
            const singleRuns = Math.min(2, Math.floor(distFromPitch / 15) + 1);
            this.cricketScore.runs += singleRuns;
            hud?.showNotification(`🏏 GOOD RUNNING: +${singleRuns} RUNS! Total: ${this.cricketScore.runs}`, 'info');
          }
        }
      }
    }
  }

  playCricketShot(audioManager = null, hud = null) {
    this.cricketScore.balls++;
    audioManager?.playPunch?.(); // Bat willow striking leather ball

    // Random timing shot logic
    const shotRoll = Math.random();
    this.cricketBallState = 'HIT';

    if (shotRoll > 0.65) {
      // MASSIVE SIXER OVER LONG-ON!
      this.cricketScore.sixes++;
      this.cricketScore.runs += 6;
      this.cricketBallVel.set((Math.random() - 0.5) * 16.0, 18.0, -32.0);
      hud?.showNotification('🏏💥 THAT IS HUGE! MAXIMUM SIXER OUT OF THE GROUND! +6 RUNS', 'success');
      audioManager?.playConfirm?.();
    } else if (shotRoll > 0.3) {
      // DRIVEN FOUR ALONG THE CARPET
      this.cricketBallVel.set((Math.random() - 0.5) * 22.0, 3.2, -26.0);
      hud?.showNotification('🏏 GLORIOUS COVER DRIVE FOR FOUR! +4 RUNS', 'info');
    } else {
      // PUSHED FOR A QUICK SINGLE
      this.cricketBallVel.set((Math.random() - 0.5) * 10.0, 1.5, -12.0);
      hud?.showNotification('🏏 PUSHED INTO THE GAP FOR A SINGLE! +1 RUN', 'info');
    }
  }

  updateGolfPhysics(delta, audioManager, hud) {
    if (this.golfBallVel.lengthSq() > 0.001) {
      this.golfBall.position.addScaledVector(this.golfBallVel, delta);
      // Gentle putting green rolling friction
      this.golfBallVel.multiplyScalar(Math.max(0, 1 - delta * 1.5));

      // Hole in detection
      const distToHole = Math.hypot(
        this.golfBall.position.x - this.golfHolePos.x,
        this.golfBall.position.z - this.golfHolePos.z
      );

      if (distToHole < 0.35) {
        this.golfBallVel.set(0, 0, 0);
        this.golfBall.position.copy(this.golfHolePos);
        audioManager?.playConfirm?.();
        hud?.showNotification(`⛳ HOLE IN CUP! Sunk in ${this.golfStrokes} Strokes! ₹1,500 Prize!`, 'success');
        this.golfStrokes = 0;
      }
    }
  }

  puttGolfBall(audioManager = null, hud = null) {
    this.golfStrokes++;
    audioManager?.playPunch?.();

    // Aim toward hole with slight variance
    const dir = new THREE.Vector3().subVectors(this.golfHolePos, this.golfBall.position);
    dir.y = 0;
    const dist = dir.length();
    dir.normalize();

    // Power impulse
    const impulse = Math.min(12.0, dist * 0.95 + (Math.random() - 0.5) * 1.2);
    this.golfBallVel.copy(dir).multiplyScalar(impulse);
    hud?.showNotification(`⛳ Stroke #${this.golfStrokes}: Ball putted toward pin!`, 'info');
  }

  getColliders() {
    return this.colliders;
  }
}
