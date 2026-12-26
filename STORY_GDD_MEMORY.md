# 12:00 AM: Nagavalli — Story & Game Design Memory

> Source: `e:\Editing\12_00 AM_ Nagavalli - Story & Game Design Document.pdf`  
> Genre: South Indian / Nagavalli-inspired 3D First-Person Psychological & Folklore Survival Horror (Vite + Vanilla JS + Three.js)  
> Target Playtime: 10–15 minutes across a 3-Night structure  
> Cutscenes: Fullscreen HTML5 `<video>` MP4s (Hindi Charon narration + English subtitles) via `VideoCutscene.js` with 3-second placeholder fallback if `.mp4` is missing.

---

## 1. Characters & Backstory
- **Mohan (Player)**: Burned-out city man who sold his city house to buy an isolated ancestral village mansion surrounded by 1–2 km of empty farmland. Skeptical at first, forced into survival mode.
- **Sachin**: Mohan's grounded, slightly superstitious close friend. Calls Mohan with the village uncle's warning on Night 1; returns with Mahaguru on Nights 2 & 3.
- **Mahaguru**: Calm elderly exorcist wearing *vibhuti* and *rudraksha*. Explains the 3 bound relics, hands Mohan the brass *Deepa* (Oil Lamp), teaches the hide/kill-light survival rules, and prepares the *Shanti* ritual.
- **Nagavalli (Antagonist)**: Classical Bharatanatyam dancer married into the zamindar family 50 years ago, betrayed for her gold, and locked in the 2nd-floor room to die on an *Amavasya* (New Moon) night at `12:00 AM`. Spatial **gejje** (anklet bells) serve as her real-time audio radar; she hunts light & movement.

---

## 2. Full 3-Night Story Arc & Current Status

### Act 0 — Intro Cutscene (`cutscene_01` — DONE)
- Beats: City burnout & `"SOLD"` papers → Broker deal (`"Cheap land, pure peace. Nearest neighbor is 2 km away."`) → Packing car at sunset → Transition to village dirt road.
- Asset wired: `public/videos/haveli_intro_cutscene_1080p.mp4` (`MainMenu.js` → `VideoCutscene.js`).

### Act 1 — Farmland Drive (`CarDriveScene.js` — MOSTLY DONE)
- Village edge → 2 km pitch-black farmland → Rusted gate + 3-story mansion silhouette → Exit car (`E`) → Open rusted gate (`E`) → Walk into courtyard.
- *Optional Polish Remaining*: Mid-drive radio static cutoff & GPS `"You have arrived"` / roadside shadow micro-scare.

### Act 2 — Night 1: Arrival, First Midnight & Panic Call (UPDATED STORY FLOW)
1. **Courtyard & Door** *(Done)*: 15 bats swarm off the roof; `[E] unlock door with broker's key` → `/videos/cutscene_02_door_open.mp4` → spawns inside Ground Floor hall.
2. **Exploration & Chained Door Visuals** *(To update)*:
   - On 2nd Floor Locked Door: add **iron chains**, **dried mango leaves (*torana*)**, **faded red *kumkum***, and **Bharatanatyam dancer portrait** beside it.
3. **11:55 PM Power Cut & 12:00 AM Gejje** *(To wire)*:
   - Lights flicker out at `11:55 PM`; HUD ticks `11:55 PM → 12:00 AM`.
   - Mohan flips the **Basement Breaker Box (`[E]`)** (or checks breaker) then ascends to the 2nd Floor as rhythmic *gejje* echoes down the stairwell.
4. **"Mohan..." Scare → Run Downstairs to Bedroom → Call Sachin Cutscene** *(User Story Flow)*:
   - Approaching the chained 2nd-floor door stops the *gejje* dead → **"Mohan..."** whisper (plus optional yellowed 1970s Diary Page sliding under the door).
   - **Playable Panic Run**: Mohan runs downstairs to the **Bedroom** (1st Floor West Bedroom / bed + nightstand phone) where a prompt shows `[E] Call Sachin`.
   - Interacting triggers **Story / Call Cutscene** (`/videos/cutscene_03_sachin_call.mp4` with placeholder fallback):
     - Mohan tells Sachin everything that just happened.
     - Sachin reveals the full story of the haunted mansion / Nagavalli's betrayal.
     - Sachin instructs Mohan to **collect the ritual items / bound relics around the house before Sachin and Mahaguru arrive for the Pooja preparation** (`"Collect those things before Mahaguru and I reach there for the pooja!"`).

### Act 3 — The Hunt & Collecting Before Mahaguru Arrives (Night 2 Flow)
1. **Preparation / Morning-to-Night Survival** (`/videos/cutscene_04_night2_morning.mp4` if monsoon beat included, seamlessly flowing from Sachin's task):
   - Mahaguru's survival rules conveyed:
     - Rule 1: Spatial *gejje* = Nagavalli's floor & distance.
     - Rule 2: Turn off light (`F`) and **hide inside wooden cupboards or under cots** (`[E]`).
2. **12:00 AM Chain Snap & Roaming Ghost**:
   - Chains snap on 2nd floor; Nagavalli actively patrols 1st & 2nd floors with moving `GejjeAudio` radar + hunt/alert state when light (`F`) is on or player is spotted.
3. **Collect the 3 Bound Relics / Pooja Items Before Arrival**:
   - **Torn *Salangai* (Anklet)** — Ground Floor Store Room / Kitchen nook.
   - **Zamindar's Confession Letter** — Locked desk on 1st Floor (East Study).
   - **Stolen Gold Necklace** — Dusty trunk in Basement.
4. **Chase Climax**: Collecting the 3rd relic triggers Nagavalli's furious shriek & sprint chase; Mohan must reach the **Pooja Room safe zone** on Ground Floor until Sachin & Mahaguru arrive / dawn (`3:00 AM`).

### Act 4 — Night 3: The Amavasya Ritual & Ending (TO BUILD)
1. **Evening Cutscene** (`/videos/cutscene_05_night3_evening.mp4`): New Moon (*Amavasya*). Mahaguru tells Mohan he must place the 3 relics on her 2nd-floor altar and light **Sacred Camphor (*Karpoora*)** before `3:00 AM`.
2. **12:00 AM Front Door Trap**: Entering locks Sachin & Mahaguru outside; entire mansion turns pitch-black and foggy; dark mist seals the 2nd-floor stairs.
3. **Aggressive Patrol & 3 Sacred Brass Lamps**:
   - Nagavalli hunts across all floors.
   - Light **3 Sacred Brass Lamps** (Basement, Ground Floor, 1st Floor) to weaken her rage and clear the dark mist on the 2nd-floor stairs.
4. **2nd-Floor Dance Room & Ritual Ending**:
   - Unlock & enter Nagavalli's Room (large mirror, antique sarees, dance altar).
   - `[E]` Place 3 Relics & Light Sacred Camphor → golden light fills room → `/videos/cutscene_06_ending.mp4` (peaceful farewell *gejje*, front door unlocks onto sunlit veranda with Sachin & Mahaguru) → Ending / Credits screen.

---

## 3. Core Mechanics & House Zones
- **House Layout**:
  - **Basement (`y = -4`)**: Damp laterite vault, breaker box, crates/barrels, Night 2 Trunk (Gold Necklace), Night 3 Sacred Brass Lamp #1.
  - **Ground Floor (`y = 0`)**: Front *Jagali* veranda, Grand Hall, Kitchen/Store nook (Night 2 *Salangai*), Pooja Room safe zone, Night 3 Sacred Brass Lamp #2.
  - **1st Floor (`y = 4`)**: Corridor, West Bedroom (four-poster bed/cot hide spot + cupboard), East Study (locked desk → Confession Letter + cupboard), Night 3 Sacred Brass Lamp #3.
  - **2nd Floor (`y = 8`)**: Whispering attic corridor + Nagavalli's Room (locked/chained Nights 1–2, unlocked & enterable Night 3 with mirror, sarees, and ritual altar).
- **Cutscene Asset Paths** (all work with `VideoCutscene.js` 3s placeholder until `.mp4` is added):
  - `/videos/haveli_intro_cutscene_1080p.mp4` *(present)*
  - `/videos/cutscene_02_door_open.mp4`
  - `/videos/cutscene_03_night1_escape.mp4`
  - `/videos/cutscene_04_night2_morning.mp4`
  - `/videos/cutscene_05_night3_evening.mp4`
  - `/videos/cutscene_06_ending.mp4`
