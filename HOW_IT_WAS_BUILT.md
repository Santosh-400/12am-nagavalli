# How `12:00 AM: Nagavalli` Was Built From Scratch

This guide breaks down every piece of **12:00 AM: Nagavalli** — architecture, 3D modeling in code, procedural textures, Web Audio + 3D spatial sound, gameplay state machines, mobile/iOS controls, web deployment, and Windows `.exe` packaging — so you can understand every system and build a game like this manually yourself from an empty folder.

---

## 1. Tech Stack & Why These Tools Were Chosen

Instead of a heavy game engine (like Unity or Unreal) with multi-gigabyte exports, this game uses a lightweight **web-native 3D stack**:

| Layer | Tool / API Used | Why It Was Used |
| --- | --- | --- |
| **Build & Dev Server** | **Vite (`^6.2.0`)** (`package.json`) | Instant hot reload (`pnpm run dev`) and single-command static bundling (`pnpm run build` → `dist/`). |
| **3D Rendering** | **Three.js (`^0.174.0`)** (`package.json`) | Direct control over WebGL scenes, shadows, procedural geometry, and `PositionalAudio` in plain JavaScript. |
| **UI & HUD** | **Vanilla HTML/CSS DOM** (`src/components/`, `src/style.css`) | Zero framework overhead over the 3D `<canvas>`; responsive mobile/desktop HUD via standard CSS media queries. |
| **Audio** | **Web Audio API + Three.js Audio** (`src/audio/`) | Combines `.mp3`/`.wav` sound effects, synthesized engine/footstep audio, and 3D spatial audio (`THREE.PositionalAudio`). |
| **Desktop `.exe` Wrapper** | **Tauri v2 (`@tauri-apps/cli ^2.13.1`)** (`src-tauri/`) | Wraps the Vite `dist/` bundle into a small native Windows `.exe`/`.msi` installer with native fullscreen & exit commands. |
| **Web Hosting** | **GitHub + Vercel** (`public/manifest.webmanifest`) | Hosts static assets (including `.mp4` cutscenes) over HTTPS with PWA Home Screen install support for Android & iOS. |

---

## 2. Project File Structure

```text
TestGame/
├── index.html                        # Entry HTML: <canvas id="game-canvas">, #ui-root, #transition-curtain
├── package.json                      # Dependencies (three, vite, @tauri-apps/cli) & build scripts
├── HOW_IT_WAS_BUILT.md               # This complete developer build guide
├── public/
│   ├── manifest.webmanifest          # PWA settings for Android fullscreen & iPhone "Add to Home Screen"
│   ├── icon-256.png, icon-512.png    # App icons
│   ├── audio/                        # Recorded/generated .mp3 & .wav SFX, ambience, themes, thunder, footsteps
│   ├── textures/                     # Moon texture, extracted haveli photo textures, Nagavalli portraits
│   └── videos/                       # Act cutscenes (.mp4) played via HTML5 <video> overlay
├── src/
│   ├── main.js                       # Boots SceneManager, registers all scenes, reads ?scene= URL shortcuts
│   ├── SceneManager.js               # Render loop, delta timing, transitions, dynamic DPR/resolution & live FPS
│   ├── style.css                     # Responsive desktop, tablet, mobile portrait & landscape styling
│   ├── audio/
│   │   ├── SoundManager.js           # Cached Web Audio buffer loader, shared AudioContext, MusicPlayer
│   │   ├── ProceduralAudio.js        # Math-synthesized engine RPM, footsteps, gate creak, radio static, chimes
│   │   └── GejjeAudio.js             # 3D PositionalAudio for Nagavalli's dance/gejje bells & ringing phone
│   ├── components/
│   │   ├── GameHud.js                # Clock, objective banner, crosshair, interaction prompt, whisper, battery
│   │   ├── MobileControls.js         # Touch detection, driving pedals, virtual thumbstick & look drag zone
│   │   ├── PauseMenu.js              # ESC/P Pause dialog (sensitivity, volume, graphics tier, resolution, FPS)
│   │   ├── TestSandbox.js            # Scene-warp debug helper component
│   │   └── VideoCutscene.js          # Fullscreen 16:9 <video> player with [Skip], unmute pill, and 3s fallback
│   ├── entities/
│   │   └── NagavalliGhost.js         # 15-waypoint patrol across floors, sight/light hunting, Ra Ra & jumpscare
│   ├── scenes/
│   │   ├── MainMenu.js               # Atmospheric title screen, menu music, graphics/resolution, fullscreen/exit
│   │   ├── CarDriveScene.js          # Act 1: 5-gear RHD drive, storm/rain/grass/trees, manual gate unlock
│   │   ├── MansionScene.js           # Acts 2–4: Arrival, Night 1 power cut/call, Night 2 Hunt, Night 3 Ritual
│   │   └── CreditsScene.js           # Animated 3D ember scene + scrolling movie credits & soundtrack
│   └── utils/
│       ├── gameSettings.js           # LocalStorage settings, GPU/CPU tier detector, responsive FOV
│       ├── windowControls.js         # Browser/Tauri fullscreen, exit, and iPhone Safari Fullscreen Guide modal
│       ├── proceduralTextures.js     # Procedural CanvasTextures, rain, lightning, moon, instanced grass, trees
│       ├── createCarModel.js         # Detailed RHD Maruti Swift hatchback with live gauges & wipers
│       ├── createAncestralMansion.js # 3-story courtyard haveli exterior with seamless photo-extracted textures
│       ├── createHaveliInterior.js   # Basement, Ground, 1st & 2nd floor rooms, colliders, stairs & folklore props
│       └── createHorrorGhost.js      # Procedural sari-clad Nagavalli rig with vertex-animated cloth & joints
└── src-tauri/
    ├── tauri.conf.json               # Window dimensions, product metadata, NSIS/MSI bundle settings
    └── src/lib.rs                    # Rust commands: is_fullscreen, toggle_fullscreen, exit_game
```

---

## 3. Core Architecture: `index.html`, `main.js` & `SceneManager.js`

### Step A: Three Fixed Layers (`index.html` + `src/style.css`)
Rather than mixing HTML menus inside Three.js, the app stacks three fixed full-viewport layers inside `<main id="app">`:
1. `<canvas id="game-canvas">` (`z-index: 0`): Where Three.js draws WebGL graphics. Styled with `position: fixed; inset: 0; width: 100%; height: 100%;`.
2. `<div id="ui-root">`: Mounted/cleared dynamically on every scene change for HUD, Pause Menu, Video Cutscenes, Main Menu, and Credits.
3. `<div id="transition-curtain">` (`z-index: 20`): Smooth `#000` opacity fade overlay (`550ms`, or `160ms` under `prefers-reduced-motion`).

### Step B: Scene Contract & Lifecycle (`src/SceneManager.js`)
Every scene implements a clean interface:
- `enter(context, payload)` — sets up Three.js scene, camera, lights, DOM HUD, and event listeners.
- `update(dt, elapsed)` — advances physics, AI, animations, and audio per frame (with `dt` clamped to `0.1s` so tab-switching never teleports players through walls).
- `onResize(width, height)` — updates camera `aspect`, responsive `fov`, and `updateProjectionMatrix()`.
- `exit()` — removes every event listener, disposes Web Audio nodes, and traverses `threeScene` to `.dispose()` all geometries, materials, and textures so memory never leaks between scenes.

`SceneManager` exposes `threeScene` and `camera` from whichever scene is currently active and renders `this.renderer.render(threeScene, camera)` inside `requestAnimationFrame`.

### Step C: Quick Testing via URL Query Params (`src/main.js`)
To avoid replaying the intro drive every time you test a later room, `src/main.js` checks `?scene=` in the URL:
- Default → `'menu'`
- `?scene=carDrive` or `?scene=nearGate` → Act 1 Car Drive (start of road or near gate)
- `?scene=courtyard`, `hall`, `basement`, `firstFloor`, `secondFloor` (+ `&midnight`) → Direct spawn inside the haveli
- `?scene=night2`, `night3`, `danceRoom`, `credits` → Jump straight to Night 2, Night 3, the climax Dance Room, or End Credits

---

## 4. Performance Auto-Tuning & Responsive Camera (`src/utils/gameSettings.js`)

Because players run the game on everything from integrated-GPU laptops to high-DPR phones, `SceneManager` runs `detectHardwareTier(renderer)` once at boot:
1. Reads `WEBGL_debug_renderer_info` (`UNMASKED_RENDERER_WEBGL`), `navigator.hardwareConcurrency`, `navigator.deviceMemory`, and `(pointer: coarse)` touch capability.
2. Classifies hardware into three `QUALITY_PROFILES`:
   - **`low` (`CPU/LOW`)**: `pixelRatioCap: 0.78`, shadows disabled, `1500` grass blades, low anisotropy (`1`), reduced cloth normal updates.
   - **`medium` (`MED`)**: `pixelRatioCap: 1.0`, `PCFShadowMap` (`512`), `3800` grass blades — also chosen as the smart ceiling for mobile GPUs so Retina/AMOLED screens (`DPR 3`) don't overheat.
   - **`high` (`HIGH`)**: `pixelRatioCap: 1.5`, `PCFSoftShadowMap` (`1024`), `7200` grass blades, anisotropy `8`.
3. **Live FPS Meter**: `SceneManager.updateFpsMeter()` samples frames every `350ms` and displays `FPS • ms • TIER` (green/amber/red) during active 3D gameplay (`carDrive` and `mansion`), toggleable with `F3` or inside `PauseMenu`.
4. **Responsive FOV (`computeResponsiveFov`)**: Scales vertical FOV wider on portrait screens (`aspect < 1`) and ultra-wide displays (`aspect > 2.05`) so players aren't boxed in on narrow phones.

---

## 5. Procedural Textures, Weather & Soft Lighting (`src/utils/proceduralTextures.js`)

Instead of shipping hundreds of megabytes of PBR textures, almost all surface textures are drawn onto offscreen HTML5 `<canvas>` elements (`document.createElement('canvas')`) and wrapped into `THREE.CanvasTexture`.

### Multi-Map Canvas Materials (Color + Bump + Roughness)
For surfaces that react realistically to a sweeping flashlight beam (haveli Athangudi floor tiles, timber planks, cracked lime plaster, wainscot panels, basement stone, and country asphalt road):
1. One generator function paints **three aligned canvases** (`map` in `SRGBColorSpace`, grayscale height `bumpMap`, and grayscale `roughnessMap`) so mortar grooves look recessed while worn wood/tile highlights catch specular glare.
2. Textures use `THREE.RepeatWrapping` + `anisotropy` from the active quality profile.

### Photo-Extracted Seamless Textures (`src/utils/createAncestralMansion.js`)
When extracting textures from real photos (roof tiles, stone plinth, cracked plaster walls, wood, moon):
- **Problem**: Simple `RepeatWrapping` creates harsh seams, while `MirroredRepeatWrapping` creates obvious kaleidoscopes on large walls.
- **Solution implemented**:
  1. `createSeamlessCanvasTexture()` draws the image shifted by half a tile (`-size/2`) across all 4 corners, then stamps a radial-gradient alpha-masked copy in the center (`globalCompositeOperation = 'destination-in'`) — eliminating border seams without mirror artifacts.
  2. `createScaledBoxGeometry(w, h, d, tileSize)` rescales every face's UVs in real-world meters so a `12m` wall and a `0.8m` beam keep identical brick/plaster density.

### Atmosphere Systems (`proceduralTextures.js`)
- **Soft Shadows (`configureSoftShadow`)**: Tunes shadow camera frustum bounds, shadow map resolution, `shadow.bias`, and `shadow.normalBias` so shadows look clean without striping ("shadow acne").
- **Textured Moon (`createMoonSystem`)**: Textured sphere using `/textures/moon.jpg` paired with a directional moon key light that tracks player travel distance along the road.
- **Drizzling Rain (`createRainSystem`)**: Slanted falling streak geometry recycled continuously around the player camera (`rain.mesh.visible = false` once stepping indoors).
- **Thunderstorm Lightning (`createLightningSystem`)**: Multi-pulse intensity flashes paired with `SoundManager.playRandomThunder(vol)` picking randomly across `thunder_1.wav`–`thunder_4.wav`.
- **Procedural Wind-Animated Grass (`createProceduralGrassField`)**: A single `THREE.InstancedMesh` rendering thousands of tapered grass blades animated smoothly in vertex space (`onBeforeCompile` shader injection).
- **Varied Procedural Trees (`createProceduralTrees`)**: Multi-tier trunks and layered foliage cones/crowns with height and style variation lining the farmland road and courtyard.

---

## 6. Building Detailed 3D Models Purely in Code

### A. Right-Hand-Drive Maruti Swift Hatchback (`src/utils/createCarModel.js`)
Built hierarchically inside a `THREE.Group`:
- **Chassis & Curved Body**: Uses `THREE.Shape` side-view profiles extruded with beveled edges (`ExtrudeGeometry` via `createCenteredSideExtrusion`) for the rounded clamshell bonnet, front bumper, and sloping hatchback roof.
- **Cockpit (`DRIVER_X = +0.34`, RHD)**:
  - Twin-pod backlit instrument cluster (`createGaugeClusterTexture()`), SmartPlay touchscreen (`createInfotainmentTexture()`), and honeycomb grille (`createHoneycombGrilleTexture()`) drawn dynamically via `<canvas>`.
  - Live animated **RPM** and **Speedometer** needles driven each frame by car velocity and gear shifts, plus a `TubeGeometry` D-cut steering wheel, circular turbine AC vents, manual 5-speed gear shifter, rearview/wing mirrors, and windshield wipers.
- **Animated Lighting & Wheels**: Dual forward headlight `SpotLight`s illuminating the road, glowing tail lamps, brake disc/caliper + 5-twin-spoke alloy rims on all 4 wheels, with front wheels rotating both for steering (`frontSteerPivots`) and rolling (`spinningWheels`).

### B. 3-Story Ancestral Haveli (`createAncestralMansion.js` + `createHaveliInterior.js`)
1. **Exterior**: Raised stone plinth, colonnaded ground verandah, stepped 3-tier Mangalore-tiled roofs, timber railings, recessed windows, and front double entrance doors.
2. **Interior Spatial Layout (4 Vertical Levels)**:
   - **Basement (`y = -4`)**: Stepped stone staircase down from ground floor, damp laterite vault, metal shelves, and the **Main Circuit Breaker**.
   - **Ground Floor (`y = 0`)**: Grand Foyer & Hall, Grand Wooden Staircase to 1st Floor, NE Kitchen/Store nook, and SE **Sacred Pooja Room** sanctuary (unlocked during Night 2–3 climax).
   - **1st Floor (`y = 4`)**: Upper Gallery overlooking the foyer, **West Bedroom** (nightstand with ringing phone, bed under-cot hiding spot), portraits, and cupboard hiding spots.
   - **2nd Floor (`y = 8`)**: Attic whispering corridor leading to **Nagavalli's Locked Shrine Door**, sealed with iron chains, padlock, dried mango-leaf *torana*, hanging **lemon & red chillies**, *kumkum* marks, and Bharatanatyam portraits — plus the hidden **Dance Shrine Room** revealed on Night 3.
3. **Physics Registration**: As every wall, furniture piece, and staircase is built, `createHaveliInterior()` pushes axis-aligned bounding boxes into `colliders`, flat ground planes into `floorZones`, and inclined stair bounds into `ramps`.

### C. Nagavalli Character Rig (`src/utils/createHorrorGhost.js`)
- **Procedural Sari & Face**: `createSariTexture()` paints a deep crimson-and-gold draped sari with geometric diamond borders, stains, and a jagged alpha-cutout hem (`globalCompositeOperation = 'destination-out'`). `createSariFaceTexture()` paints shaded facial features mapped onto the head sphere.
- **Articulated Hierarchy**: `bodyRoot` → `spinePivot` → `headPivot` (with swaying hair curtain strips + back bun) → `leftArm`/`rightArm` (shoulder, elbow, palm, 4 fingers) + `leftLeg`/`rightLeg` (hip, knee, foot, toes).
- **Live Cloth Physics in JS**: Every frame, `update()` displaces vertices on the sari cylinder layers with multi-frequency sine/cosine waves weighted quadratically from waist (`0`) to hem (`1`) and calls `geo.computeVertexNormals()` (throttled on lower GPU tiers via `clothNormalsSkipFrames`).
- **Special Modes**: Supports `float`, `stalk`, `lunge`, `walk`, `run`, `vanish`, `playRaRa()` (iconic raised dance hands), and `playJumpscare()`.

---

## 7. Hybrid Audio Architecture (`src/audio/`)

Audio is split into three cooperating layers so every interaction feels responsive even before large MP3 files finish decoding:

1. **`SoundManager.js` & `MusicPlayer`**:
   - Maintains a **single shared `AudioContext`** (`getSharedAudioContext()`) routed through one master `GainNode` tied to `gameSettings.masterVolume`.
   - When browsers block autoplay on initial page load (common on Safari/Chrome before a tap), `MusicPlayer.onBlocked` surfaces the `.audio-unlock-pill` button until the player taps anywhere.
   - Maps 26 named `SOUND_KEYS` to `/audio/*` files, caching decoded `AudioBuffer`s in memory (`Promise` cache avoids duplicate fetches).
2. **`ProceduralAudio.js` (Real-Time Web Audio Synthesis)**:
   - **`CarEngineAudio`**: Runs dual sawtooth/triangle combustion oscillators + harmonic sub-oscillator + bandpass engine rumble + turbo whistle + filtered wind/rain noise, smoothly shifting pitch across the 5 gears and fading down on engine off.
   - **Procedural One-Shots**: Surface-aware footsteps (`exterior`, `ground`, `basement`, `firstFloor`, `secondFloor` with tuned lowpass/bandpass/click resonance), iron gate creak, radio static burst, GPS arrival chime, power cut hum-drop, chain snap, relic pickup shimmer, and phone buzz.
3. **`GejjeAudio.js` (3D Positional Horror Audio)**:
   - Attaches a `THREE.AudioListener` to the player's `camera` and binds three `THREE.PositionalAudio` emitters (using `'inverse'` distance rolloff, `refDistance` ~`2.5–3.2m`, `maxDistance` ~`34–42m`):
     - `danceMusicAudio` (`/audio/nagavallidancing.mp3`) — plays once after midnight so the player tracks Nagavalli through walls.
     - `positionalAudio` (`/audio/nagavalli_gejje.mp3`) — takes over smoothly via `onEnded` and loops Nagavalli's ankle bells continuously while she patrols.
     - `phoneAudio` (`/audio/phone_ringtone.mp3`) — placed physically on the 1st Floor bedroom nightstand so the player follows the 3D ringing upstairs.

---

## 8. Gameplay, Collision & The 3-Night Story Loop

### Scene Flow State Machine
```text
MainMenu
  └─[Start Game]─▶ VideoCutscene (haveli_intro_cutscene_1080p.mp4)
                     └─▶ CarDriveScene (Act 1: 5-Gear Drive + Gate Unlock)
                           └─▶ MansionScene
                                 ├─ Night 1: Arrival ─▶ Power Cut ─▶ Breaker ─▶ "Mohan..." ─▶ Sachin Call (nagavalli_cutscene2_1080p.mp4)
                                 ├─ Night 2 (cutscene_04_night2_morning.mp4): Deepa Lamp + Collect 3 Relics + Hide from Nagavalli ─▶ Pooja Sanctuary
                                 └─ Night 3 (cutscene_05_night3_evening.mp4): Light 3 Sacred Lamps ─▶ Dance Shrine Climax (cutscene_02_door_open.mp4) ─▶ Karpoora Ritual ─▶ Ending (cutscene_06_ending.mp4)
                                       └─▶ CreditsScene ─▶ MainMenu
```

### Key Mechanics Implemented
- **Realistic 5-Gear Driving & Gate Exit (`CarDriveScene.js`)**:
  - `GEAR_BANDS` defines speed thresholds (`1` through `5`) with distinct acceleration rates and automatic engine-rpm drop during brief `shiftTimer` pauses.
  - Entering `AUTO_SLOW_Z` (`-160`) gently brings the car to a halt at `STOP_Z` (`-186.5`), prompts `[E] Exit Car`, spawns the player outside in first-person with their flashlight, lets them walk up to the iron gate, and triggers `[E] Open Gate` + gate hinge animation before transitioning into `MansionScene`.
- **Player Collision & Multi-Floor Ramps (`MansionScene.js`)**:
  - Resolves player `(x, z)` circle (`PLAYER_RADIUS = 0.38`) against every active AABB in `colliders` whose `y` span overlaps the player's body height — allowing separate wall layouts on Basement, Ground, 1st, and 2nd floors.
  - Checks `ramps` to linearly interpolate `groundY` as you climb/descend staircases between floors (`-4`, `0`, `4`, `8`).
- **Hide-and-Seek Ghost AI (`NagavalliGhost.js`)**:
  - Nagavalli follows a 15-node `PATROL_WAYPOINTS` loop spanning 2nd, 1st, and Ground floors.
  - If you aren't hiding (`!this.isHiding`), she detects you by distance (`flashlightOn` increases detection range substantially!). When alerted, she triggers `playRaRa()`, shouts *"Ra Ra!"*, speeds up to `chaseSpeed`, and if she reaches catch distance, snaps in front of the camera for `startJumpscare()` before resetting the current Night phase.

---

## 9. Cross-Platform Controls, Mobile Rotation & iOS Safari Fullscreen

### Input Abstraction (`MobileControls.js` + `CarDriveScene.js` + `MansionScene.js`)
- **Desktop**: Click canvas to request **Pointer Lock** (`document.pointerLockElement`), with left-click drag fallback when Pointer Lock is declined (`iframe` / preview windows), `WASD` movement, `F` flashlight/Deepa, `E` interact, `P`/`ESC` pause.
- **Mobile Touch (`isMobileTouchDevice()`)**:
  - Guards `onMouseDown`/`onMouseUp`/`onMouseMove` on mobile so synthetic touch-emulated mouse events never jerk the camera.
  - **Driving Mode**: Multi-touch `◀`, `▶`, `BRAKE`, `GAS` pedals + contextual `EXIT CAR` / `OPEN GATE` pill.
  - **On-Foot Mode**: Virtual analog thumbstick (`bottom-left`) + full-screen look drag layer (`.mc-look-zone`) + `LIGHT` / dynamic `USE` buttons + top-right `⏸ Pause`.

### Real Mobile Browser Bugs Fixed During Testing
1. **Z-Index Layering**: `#game-canvas` needed an explicit `z-index: 0` so `#ui-root`, mobile buttons, and Pause Menu never render underneath WebGL.
2. **Portrait ↔ Landscape Rotation Lock (`SceneManager.js`)**: Three.js `renderer.setSize(w, h)` writes inline CSS pixels onto `<canvas>` unless passed `updateStyle = false`. Passing `false`, clearing `canvas.style.width/height = ''`, listening to `orientationchange` + `visualViewport`, calling `handleResize()` after `transitionTo()`, and syncing in `loop()` whenever `canvas.clientWidth` / `clientHeight` changes eliminates half-screen black canvases after phone rotation.
3. **1080×1920 Portrait & Narrow Landscape (`640×360`) HUD**: CSS breakpoints for `@media (max-height: 540px)`, `@media (max-width: 780px) and (orientation: landscape)`, and `@media (max-width: 640px) and (orientation: portrait)` compact the battery bar, reposition `.fps-meter` cleanly beside the clock, center `.audio-unlock-pill`, and avoid pseudo-element overflow (`::before { inset: 0 }`) that caused ghost scrollbars.
4. **iPhone Safari Fullscreen (`windowControls.js` + `manifest.webmanifest`)**: Apple disables `Element.requestFullscreen` inside iPhone browser tabs. `canOfferFullscreen()` keeps the `Fullscreen` button visible on iPhones and opens an **iPhone Fullscreen Mode** guide showing how to **Share → Add to Home Screen** (for true chromeless standalone launch via `manifest.webmanifest`) or hide Safari's toolbar (`aA → Hide Toolbar` / rotate landscape).

---

## 10. Windows `.exe` Packaging (`src-tauri/`)

To turn the Vite web game into a standalone desktop `.exe` / `.msi`:
1. `src-tauri/tauri.conf.json` points `frontendDist` to `../dist` and runs `beforeBuildCommand: "pnpm run build"`.
2. `src-tauri/src/lib.rs` exposes three native Rust commands (`is_fullscreen`, `toggle_fullscreen`, `exit_game`) using `tauri::WebviewWindow` and `tauri::AppHandle`.
3. `src/utils/windowControls.js` checks `Boolean(window.__TAURI_INTERNALS__)` so desktop `.exe` builds call the native Rust commands while browsers use standard DOM APIs seamlessly.

---

## 11. Step-by-Step Guide to Build & Run This Yourself

If you want to recreate or extend this project manually from scratch:

1. **Initialize a clean Vite + Three.js project:**
   ```bash
   pnpm init
   pnpm add three
   pnpm add -D vite
   ```
2. **Create the core shell first:**
   - Write `index.html` (`<canvas id="game-canvas">`, `#ui-root`, `#transition-curtain`).
   - Build `SceneManager.js` with `WebGLRenderer`, `requestAnimationFrame` loop, `transitionTo()`, and `handleResize()`.
3. **Add one tiny scene (`MainMenu` → empty `3D Scene`):**
   - Start `pnpm run dev` and open `http://localhost:5173`.
4. **Build modular generators separately before wiring gameplay:**
   - Put reusable 3D meshes (`createCarModel.js`, `createAncestralMansion.js`, `createHorrorGhost.js`) and texture helpers (`proceduralTextures.js`) in `src/utils/` so you can preview or tweak each object independently.
   - Use URL query shortcuts like `http://localhost:5173/?scene=carDrive` or `?scene=night2` in `src/main.js` so every feature takes 1 second to test.
5. **Layer in audio and cutscenes:**
   - Put `.mp3`/`.wav` assets in `public/audio/` and `.mp4` cutscenes in `public/videos/`, unlock `AudioContext` inside the `Start Game` click handler, and wire `VideoCutscene` fallback timers so missing videos never soft-lock the game.
6. **Verify across viewports & build for production:**
   ```bash
   pnpm run build      # Generates production bundle in dist/
   pnpm run preview    # Previews the built dist/ bundle locally
   pnpm run tauri:build # (Optional) Builds Windows .exe & .msi in src-tauri/target/release/bundle/
   ```
7. **Publish live:**
   - Push to GitHub (`git add -A && git commit -m "..." && git push origin main`) and connect the repository to **Vercel** (Framework Preset: `Vite`, Output Directory: `dist`). Any push to `main` automatically deploys live HTTPS updates for both PC and mobile players.
