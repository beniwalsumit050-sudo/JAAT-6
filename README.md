# JAAT-6: Hodal Open World 🇮🇳

An open-world 3D browser action game inspired by classic GTA aesthetics, set in a fictionalized representation of **Hodal, Haryana, India**.

Built with **Three.js + Vite + Modern ES6 JavaScript**, optimized for 60 FPS performance on laptops with Intel Core i5 and NVIDIA GeForce MX330 graphics.

---

## 🎯 Milestone 4: Open-World Mission System

### 1. Reusable Mission Architecture
- **`MissionManager` Foundation**: Extensible framework supporting mission registration, status lifecycle (`IDLE`, `ACTIVE`, `COMPLETED`, `FAILED`), objective tracking, and progress metrics.
- **Persistent Player Wallet & Progression**: Saves player cash (`₹`), XP, and completed mission history in browser `localStorage`.
- **Dynamic 3D Mission Markers**: Golden beacon with glowing cylinder, ground rings, spinning 'M' octahedron, and village contact NPC **Bhumik** stationed at Hodal Chowk.

### 2. First Mission: "THE GREAT ESCAPE" (Buffalo Rescue)
- **Story**: Rival syndicate guards have captured prized Haryana Murrah buffaloes and chained them in the southern wheat fields (`x: -118, z: 68`).
- **5-Stage Objective Pipeline**:
  1. Travel to the marked southern wheat farmlands (~135m from Chowk).
  2. Infiltrate the guarded corral enclosure.
  3. Approach each of the 3 restrained Murrah buffaloes and press **`E`** (or tap **RELEASE** on mobile) to break their iron chains.
  4. Evade the 3 patrolling lathi-wielding guards with vision-cone perception and chase AI.
  5. Escape the area on foot or speed away in the **BMW M-Sport** or **Royal Bullet 350** to the designated **Safe Zone** at Hodal Chowk.
- **Completion Rewards**:
  - **`+ ₹ 5,000 CASH`** awarded to player wallet.
  - **`+ 250 XP`** added to progression.
  - Cinematic GTA-style **MISSION PASSED** outcome banner.
  - Replayable at any time from Hodal Chowk.

### 3. Procedural Entities & AI
- **Haryana Murrah Buffalo (`Buffalo.js`)**:
  - Jet-black procedural hide (`#18191c`), barrel chest, hump, and distinctive sweeping curved buffalo horns (`#27272a`).
  - Chained state with heavy wooden stake and linked iron chains.
  - Unchaining liberation animation: head lifts high, chains drop, and buffalo enters autonomous 4-legged walking, tail-swishing, and wheat-grazing AI.
- **Farmland Security Guards (`Guard.js`)**:
  - Khaki-olive uniform, brass buttons, boots, guard beret, and traditional bamboo **lathi** (staff).
  - Waypoint patrol navigation along corral perimeter.
  - Dual perception: 18m forward vision cone (100° FOV) + sound/proximity detection (expanding to 26m when hearing revving sports car or motorcycle engines).
  - Dynamic alert states: `PATROL` -> `SUSPICIOUS` (yellow `?`) -> `CHASE` (red `!`).
  - Sprinting pursuit at 6.2 m/s; catching player triggers **MISSION FAILED** with instant retry option.

### 4. Mission HUD & Minimap Integration
- **Header Wallet Display**: Real-time player cash readout (`₹ 5,000`).
- **Active Mission Card**: Displays mission title, current objective text with pulsing bullet, progress bar, and red flashing alert banner when guards give chase.
- **Minimap Radar Blips**:
  - Yellow `M` marker at Hodal Chowk for mission start.
  - Yellow diamond marker at the farmland corral.
  - Green dots for chained / liberated buffaloes.
  - Red / Orange dots for guards (with pulsing alert halos during pursuit).
  - Emerald green pulsing circle with `S` icon for the Safe Zone.

---

## 🏎️ BMW System 2.0 & 3.0: Visual & Driving Experience Overhaul

### 1. Exterior Design & Premium Sculpting
- **Metallic Tanzanite Sapphire Blue**: High-metalness (`0.88`), low-roughness (`0.16`) paint reflecting the sky, sunset, and environment.
- **Iconic Twin-Kidney Grille**: Dual distinct pods with chrome surround rings and 7 vertical 3D black slats each, accented with the BMW hood roundel emblem.
- **Bi-LED Headlights & Angel Eye Halos**: Dual hexagonal/circular daytime LED rings per side + high-beam projectors + **real forward road spotlights** (`H` key toggle).
- **Dynamic 3D L-Shaped OLED Taillights**: Vivid red light ribbons with **active brake lights** that flare brightly upon deceleration (`isBraking`) and white LED reverse lamps.
- **Sculpted Aerodynamics**: M-Sport front bumper with chin splitter, side brake cooling fangs, rocker side skirts with aero winglets, rear ducktail spoiler, and quad chrome exhausts nested in a dark rear diffuser.
- **Detailed Double-Spoke Alloy Wheels**: 5-pair M alloy spokes with center hub roundel, cross-drilled steel brake discs, and vivid Estoril M-Sport Blue brake calipers.
- **Transparent Glass & Greenhouse**: Crystal clear raked windshield, rear window, side windows, quarter windows with Hofmeister Kink, and M twin-stalk wing mirrors.

### 2. Anatomical Driver Seating & Cockpit Interior
- **No More Floating Above Roof**: The character model sits completely inside the hollow cabin, naturally positioned on the driver's sport bucket seat with head behind the transparent windshield at eye-level.
- **Driver Posture**: Reclined sport driving posture with thighs raised forward into the footwell and arms extended to grip the steering wheel at 9 and 3 o'clock.
- **Interior Dashboard & Rotating Steering Wheel**:
  - Contoured two-tier dashboard with driver binnacle instrument cluster and angled center touchscreen display.
  - Center console with electronic shifter knob, iDrive rotary dial, and sport bucket seats with M blue bolster piping.
  - **Animated Steering Wheel**: The 3-spoke M-Sport steering wheel visibly rotates in real-time with driver steering input!

### 3. Dual Camera Modes: Chase & First-Person Cockpit (`V` Key)
- **Enhanced Third-Person Chase Camera**:
  - Distance: 7.6m, height: 2.35m, look height: 1.05m.
  - Keeps the entire BMW clearly centered and visible in the viewport.
  - Smooth follow without sudden snapping (damping: `12.0`).
  - **Inertial Response**: Pull-back/drop under acceleration, push-in/rise under hard braking, and lateral cornering swing in sharp turns.
  - Speed-adaptive FOV (60° to 74° at 180 km/h).
- **First-Person Cockpit Camera**:
  - Places the camera directly at the driver's eye level inside the cabin.
  - View through the windshield over the dashboard, glowing screens, hood power domes, and spinning steering wheel.
  - Mouse look lets the driver pan around the cockpit to check mirrors and blind spots.

### 4. Digital Instrument Cluster HUD
- **Speedometer**: Prominent digital speed readout in **KM/H** (`0 - 180 KM/H`).
- **PRND Transmission Strip**: Visual `[P]  [R]  [N]  [D]` selector with dynamic active highlighting.
- **Gear Indicator**: Dedicated M-Sport styled gear badge (`P`, `R`, `N`, `D1` through `D6`).
- **Tachometer / Speed Arc**: Dynamic gradient progress bar tracking engine acceleration.
- **Status & Camera Badges**: Shows active transmission mode (`DRIVE`, `REVERSE`, `PARKED`) and camera mode (`🎥 CHASE` / `🎥 COCKPIT`).
- **Web Audio API 6-Cylinder Synthesis**:
  - Multi-oscillator synthesis (sawtooth cylinder pulses, smooth triangle body, and deep sub-bass rumble).
  - Resonant low-pass filter with aggressive exhaust opening on throttle.
  - Authentic gear-shift RPM rev climb and drops across all 6 gears.
  - Procedural brake squeal sound upon hard braking at speed.

### 6. Chase Camera System
- **Speed-Adaptive Follow**:
  - Base distance: 8.8m, height: 2.85m, tuned for sports car perspective.
  - Dynamic speed-sensitive FOV expansion from 60° up to 74° at 180 km/h.
  - Automatic heading alignment behind car trajectory with manual mouse orbit support.

---

## 🎮 Milestone 2: Playable Motorcycle Driving System

### 1. Motorcycle Interaction & Mounting
- **Royal Bullet 350**: Procedurally modeled starter motorcycle parked at the Hodal Chowk spawn point.
- **Proximity Prompt**: When approaching within 2.8 meters on foot, a floating pill prompt appears: `[E] RIDE ROYAL BULLET`.
- **Mount / Dismount (`E` key / Mobile Button)**:
  - Pressing `E` seamlessly mounts the player onto the motorcycle seat.
  - Pressing `E` again dismounts and places the player safely on the sidewalk beside the bike.
  - Kickstand automatically swings up when mounted, and lowers with realistic parked tilt when dismounted.
- **Natural Riding Posture**:
  - Arms stretch forward to grip the chrome handlebars.
  - Legs bend at the knees with boots resting on the footpegs.
  - Torso leans forward with dynamic inertial response.

### 2. Vehicle Physics & Driving Kinematics
- **Throttle & Acceleration**: Progressive acceleration reaching highway speeds of up to **95 km/h**.
- **Progressive Braking & Reverse**: Pressing `S` brakes to a complete stop, then smoothly transitions into reverse (up to 21 km/h).
- **Steering & Dynamic Banking**:
  - Front fork assembly (handlebars, grips, headlight, and front wheel) steers with directional input.
  - High-speed cornering causes the bike and rider to dynamically lean into turns (up to 30° roll banking).
- **Dual Wheel Spin**: Front and rear spoked wheels rotate around their spin axis relative to ground velocity.
- **Collision & Elevation Tracking**:
  - Analytical collision detection with building colliders (rebounds safely upon impacts).
  - Traverses the eastern riverbank slope down to the water and dock.

### 3. Procedural Audio Engine
- **Single-Cylinder 4-Stroke Engine Rumble**:
  - Web Audio API dual oscillator generating an authentic low-RPM thumping idle (~44 Hz).
  - Frequency and exhaust muffler filter open dynamically as speed increases up to ~155 Hz.
  - Throttle boost increases gain and harmonics during acceleration.
  - Smooth shutdown fade when dismounting.

### 4. Dynamic Chase Camera
- **Vehicle Mode**: Automatically positions behind the motorcycle with speed-adaptive lag and dynamic FOV expansion (60° to 68°) at top speed.
- **Auto-Heading Alignment**: Smoothly realigns behind the bike when accelerating forward.
- **Seamless Recovery**: Restores normal character camera upon dismounting.

### 5. In-Game HUD & Speedometer
- **Digital Speedometer**: Displays real-time speed in **KM/H** (`0 - 95 KM/H`) with dynamic gradient progress bar.
- **Vehicle Status**: Displays `DRIVE`, `REVERSE`, or `PARKED`.
- **Controls Switcher**: HUD automatically swaps on-foot controls with driving controls.
- **Minimap Radar**: Minimap centers on the active vehicle when riding, and displays a red motorcycle icon when parked on foot.

---

## ⌨️ Controls

### On-Foot Controls
| Key | Action |
|---|---|
| **W, A, S, D** / **Arrows** | Walk / Run |
| **Shift** | Sprint |
| **Space** | Jump |
| **E** | Drive BMW / Ride Bullet (when in range) |
| **V** | Cycle Camera View |
| **Mouse Drag / Click** | Look Around |

### Vehicle Driving Controls (BMW & Motorcycle)
| Key | Action |
|---|---|
| **W** / **Arrow Up** | Throttle / Accelerate |
| **S** / **Arrow Down** | Brake / Reverse |
| **A / D** / **Left / Right** | Steer (front wheels pivot / bike leans) |
| **Space** | Emergency Handbrake / Drift |
| **E** | Exit / Dismount Vehicle |
| **Mouse Drag** | Free Look Orbit |

### Mobile Controls
- **Virtual Joystick**: Analog steering and acceleration/reverse.
- **Action Buttons**: `DRIVE` / `RIDE` / `EXIT` for interaction, `BRAKE` and `HANDBRAKE` when driving.

---

## 🚀 Running the Game Locally

```bash
# Start Development Server
npm run dev
```
Open your browser and navigate to:
**`http://localhost:5173`**

---

## 🔄 Automated Git & Netlify Deployment Workflow

JAAT-6 includes an automated, debounced Git sync service that monitors file changes and safely pushes to GitHub:

```bash
# 1. Start the auto-sync watcher
start_git_sync.bat    # Or: npm run sync:watch

# 2. Check live status and recent commits
status_git_sync.bat

# 3. Stop or pause the watcher
stop_git_sync.bat

# 4. Trigger an immediate one-shot commit and push
sync_now.bat          # Or: npm run sync
```

- **GitHub Repository**: [beniwalsumit050-sudo/JAAT-6](https://github.com/beniwalsumit050-sudo/JAAT-6) (Branch: `main`)
- **Live Netlify URL**: [jaat-6-open-world.netlify.app](https://jaat-6-open-world.netlify.app)


