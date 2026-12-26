# 12:00 AM: Nagavalli

> *The broker gave you the key and refused to stay past dusk. Whatever waits inside the manor does not sleep past midnight.*

A first-person 3D Indian folklore survival horror game built with **Three.js**, **Vite**, **Web Audio API**, and **Tauri v2** — playable directly in desktop and mobile browsers or as a native Windows desktop application.

[![Play Live](https://img.shields.io/badge/Play%20Live-12am--nagavalli.vercel.app-9e1b24?style=for-the-badge)](https://12am-nagavalli.vercel.app)
[![Three.js](https://img.shields.io/badge/Three.js-0.174.0-000000?style=for-the-badge&logo=threedotjs)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2-24C8DB?style=for-the-badge&logo=tauri&logoColor=white)](https://v2.tauri.app/)

---

## Play Online

- **Live Web Build (PC, Android & iPhone):** https://12am-nagavalli.vercel.app
- **iPhone Fullscreen Tip:** In Safari, tap **Share** → **Add to Home Screen** and launch **Nagavalli** from your Home Screen for edge-to-edge fullscreen without browser bars.

---

## Key Features

- **Multi-Act 3-Night Horror Story**
  - **Act 1 — The Drive Out:** Nighttime thunderstorm drive down a farmland road in a detailed Right-Hand-Drive (RHD) compact hatchback featuring 5-gear acceleration, animated wipers, live RPM/speed gauges, procedural grass, trees, moonlit fog, and manual iron-gate unlocking.
  - **Night 1 — The Curse Awakens:** Courtyard bat encounter, indoor power outage, Basement main breaker restoration, the locked 2nd-floor shrine door (*torana*, iron chains, lemon & red chillies, *kumkum*), and Sachin's urgent phone call.
  - **Night 2 — The Hunt:** Armed only with Mahaguru's Brass *Deepa* oil lamp, gather **3 Bound Relics** across 4 architectural floors while tracking Nagavalli's **3D spatial *gejje* (ankle bells)**, killing your light (`F`), and hiding in cupboards or under cots.
  - **Night 3 — *Amavasya* Climax:** Light **3 Sacred Brass Lamps** to dispel the dark stairwell mist, confront the Dance Shrine, perform the *Karpoora* ritual, and unlock the ending & animated credits.

- **Procedural 3D World & Hybrid Audio Engine**
  - Custom code-built car model, 4-level ancestral haveli (Basement, Ground Hall, 1st Floor Chambers, 2nd Floor Attic/Shrine), and vertex-animated sari ghost rig (`createHorrorGhost.js`).
  - Canvas-generated multi-map textures (`map` + `bumpMap` + `roughnessMap`) plus seamless photo-extracted exterior surfaces.
  - Combines recorded `.mp3`/`.wav` sound effects, Web Audio synthesized car engine/footsteps/ambience (`ProceduralAudio.js`), and `THREE.PositionalAudio` emitters (`GejjeAudio.js`) for locating Nagavalli's bells and the ringing phone in 3D space.

- **Cross-Platform Performance & Controls**
  - Automatic GPU/CPU hardware tier detection (`Low CPU/Battery`, `Medium Laptop/Mobile`, `High GPU`), selectable **Resolution Presets**, and a toggleable live **FPS & Frame-Time Meter** (`F3`).
  - Dedicated multi-touch controls for mobile browsers (driving pedals + analog thumbstick + touch look + contextual `USE`/`LIGHT`/`Pause` actions) alongside full desktop Pointer Lock & mouse-drag support.

---

## Controls

| Action | Desktop (Keyboard / Mouse) | Mobile / Tablet (Touch) |
| --- | --- | --- |
| **Drive / Steer** | `W` / `S` & `A` / `D` | `GAS` / `BRAKE` pedals & `◀` / `▶` |
| **Walk / Move** | `W` `A` `S` `D` | Bottom-left Virtual Joystick |
| **Look Around** | Click viewport (Pointer Lock) or drag mouse | Swipe / drag anywhere on look zone |
| **Interact / Hide / Gate** | `E` | Contextual `USE` / `EXIT CAR` / `OPEN GATE` button |
| **Flashlight / Brass *Deepa*** | `F` | `LIGHT` button |
| **Pause & Settings** | `P` or `ESC` | `⏸ Pause` button (top-right) |
| **Toggle FPS Meter** | `F3` | Pause Menu → *Show Live FPS Meter* |

---

## Tech Stack & Deep Dive

| Layer | Technology | Entry File |
| --- | --- | --- |
| Core Engine & Loop | Three.js `WebGLRenderer`, Custom `SceneManager` | [`src/SceneManager.js`](./src/SceneManager.js) |
| Scenes & Entities | `MainMenu`, `CarDriveScene`, `MansionScene`, `CreditsScene`, `NagavalliGhost` | [`src/scenes/`](./src/scenes) |
| 3D Modeling & Shaders | Procedural Car, Haveli, Interior, Ghost Rig, Instanced Grass, Weather | [`src/utils/`](./src/utils) |
| Audio & Spatial 3D | `SoundManager`, `ProceduralAudio`, `GejjeAudio` | [`src/audio/`](./src/audio) |
| UI, Cutscenes & Touch | `GameHud`, `PauseMenu`, `MobileControls`, `VideoCutscene` | [`src/components/`](./src/components) |
| Desktop Installer | Tauri v2 (`nsis` & `msi`) | [`src-tauri/`](./src-tauri) |

Want to learn how every system was built from scratch? Read the step-by-step developer breakdown in **[HOW_IT_WAS_BUILT.md](./HOW_IT_WAS_BUILT.md)**.

---

## Local Development & Building

### Prerequisites
- [Node.js](https://nodejs.org/) (LTS) & **pnpm** (`npm install -g pnpm`)
- *(Optional, for Windows `.exe`/`.msi` builds)* [Rust](https://rustup.rs/) toolchain & Tauri v2 system prerequisites

### Commands

```bash
# Install dependencies
pnpm install

# Start Vite development server (http://localhost:5173)
pnpm run dev

# Build optimized production bundle to dist/
pnpm run build

# Preview production dist/ bundle locally
pnpm run preview

# Package Windows desktop installer (.exe / .msi) via Tauri v2
pnpm run tauri:build
```

### Quick Scene Jump Shortcuts (Dev / Testing)

Pass `?scene=` in the URL to jump directly to a specific act or floor ([`src/main.js`](./src/main.js)):

- `?scene=carDrive` — Start Act 1 from the beginning of the road
- `?scene=nearGate` — Spawn the car just before the estate gate
- `?scene=courtyard` / `hall` / `basement` / `firstFloor` / `secondFloor` — Spawn directly inside the haveli (append `&midnight` to trigger midnight mode)
- `?scene=night2` / `night3` / `danceRoom` / `credits` — Jump directly to Night 2, Night 3, the Dance Room, or End Credits

---

## Project Layout

```text
├── index.html                  # App shell (#game-canvas, #ui-root, #transition-curtain)
├── package.json                # Dependencies & Vite / Tauri scripts
├── HOW_IT_WAS_BUILT.md         # Scratch-by-scratch engineering & design guide
├── public/
│   ├── manifest.webmanifest    # PWA standalone / fullscreen config
│   ├── audio/                  # SFX, thunder, footsteps, themes, 3D bell & ringtone audio
│   ├── textures/               # Moon, portraits & extracted haveli photo textures
│   └── videos/                 # Story cutscene MP4 files
├── src/
│   ├── main.js                 # Scene registration & ?scene= bootstrapper
│   ├── SceneManager.js         # Render loop, transitions, FPS meter & resize handling
│   ├── style.css               # Desktop + portrait/landscape mobile responsive styles
│   ├── audio/                  # Web Audio buffer cache, synth SFX & 3D PositionalAudio
│   ├── components/             # HUD, Pause Menu, Touch Controls, Video Cutscene player
│   ├── entities/               # NagavalliGhost patrol & chase controller
│   ├── scenes/                 # MainMenu, CarDriveScene, MansionScene, CreditsScene
│   └── utils/                  # Settings/tiers, window controls & procedural 3D generators
└── src-tauri/                  # Tauri v2 Rust backend & Windows installer configuration
```

---

## Credits

- **Creator, Concept, Story & Direction:** Santosh R Sunadholi
- **Engineering & Co-Building:** Antigravity & Gemini
- **Design Documentation:** Google Docs
- **Inspirations & Support:** Dr.Savita, Sanjana, Dr.Sunil, and Family
