# NEXUS – The Living Planet · Environment 1: Lake Rescue

A browser science-exploration game for Saudi Arabia's **Play to Learn** competition.
Players worldwide (boys and girls) become field scientists on a floating planet and learn ecology,
chemistry, biology, physics and engineering **through the game's mechanics** – scanning,
sampling, microscopy, chemical tests, building solutions and watching a live simulation respond.
There are no quiz screens.

## How to run
Open `index.html` in Chrome, Edge, Safari or Firefox (desktop, tablet or phone).
Works offline (fonts fall back to system fonts). To publish, upload the folder to any static host
such as GitHub Pages. `NEXUS_Living_Planet.html` is the same game in a single file.

## Controls
Move the explorer with **W A S D** or the **arrow keys** (hold **Shift** to run). Press **E** (or Enter) to scan, sample or open whatever is next to you; **1** = scanner, **2** = sampling, **Space** = pause. Drag to turn the camera, scroll or pinch to zoom, or tap places directly. On touch screens a joystick and an action button appear.

## Gameplay loop
1. **Notice** – the lake is green, fish die at dawn.
2. **Investigate** – 📡 scanner readings (oxygen, temperature, chlorophyll, turbidity, sonar fish count) and 🧪 samples from 6 places.
3. **Analyse** – 🔬 microscope (focus + 40×/100×/400×; identify cyanobacteria, diatoms, Daphnia, mayfly larvae, decomposer bacteria, sediment, oil droplets) and ⚗️ colour-matching test kit (nitrate, phosphate, toxins, pH, DO titration, soil N/P, moisture).
4. **Experiment** – 🛠️ 11 solutions + a fertiliser policy slider. Some unlock only with evidence (e.g. the pipe filter needs proof of point-source pollution).
5. **Observe** – 📈 field station and monitoring buoy charts with day/night shading, intervention markers and a before/after table.
6. **Compete** – score out of 1000 and leaderboards.

## Simulation (js/sim.js)
An hourly model with linked variables: water temperature, dissolved oxygen (with temperature-dependent
saturation), nitrate, phosphate, algae (chlorophyll), detritus, submerged plants, turbidity, toxins, fish,
biodiversity (species presence), soil fertility, crop yield and energy (grid vs solar).
- Nutrients from farm runoff (non-point) and the town drain (point source) → algae growth (Monod limitation, temperature, light).
- Dead algae → detritus → bacterial decomposition (BOD) consumes oxygen.
- Photosynthesis by day, respiration always → **night-time oxygen sag** and dawn fish kills.
- Erosion → turbidity → less light on the lake bottom → submerged plants decline.
- Toxins from the drain → fish mortality. Heat → lower oxygen saturation, thermal stress.
- Solutions act on causes (wetland buffer, precision farming, shoreline plants, filter, treatment) or symptoms (aerator, skimmer).
Treating only symptoms keeps the lake alive but never restores it; fixing the root causes does.

## Daily and weekly play
- **Daily phenomenon** – a new scenario every day (heatwave, storm runoff, cloudy week, mystery fish kill, green soup, shamal dust storm), with a first-clear reward and a day streak.
- **Weekly mystery championship** – one seeded scenario per ISO week. Every player gets the same lake and weather (equal starting conditions).
- Persistent profile (localStorage): XP and ranks, 12 discoveries, 14 achievements, species catalogue, best scores, saved missions.
- Planet map with environments that unlock by level (Heat City, Desert Oasis, Coral Reef – next updates).

## Scoring (rewards reasoning, not time)
| Part | Max | Earned by |
|---|---|---|
| Ecosystem recovery | 400 | average health over the final 72 simulated hours |
| Scientific discovery | 300 | evidence-based discoveries (25 each) |
| Innovation | 150 | number of root causes tackled, nature-based solutions, solar-powered equipment |
| Resource efficiency | 150 | credits spent and grid energy used (lower is better) |

## Leaderboard backend integration
`js/store.js` contains a `LeaderboardService` with two adapters:
- **LocalAdapter** (default): scores saved on the device – suitable for a classroom computer.
- **RemoteAdapter**: set in `index.html`
  ```html
  <script>window.NEXUS_CONFIG={leaderboardEndpoint:'https://your-api.example.com/nexus'};</script>
  ```
  The game then calls:
  - `POST {endpoint}/scores` with JSON
    `{board, pid, name, avatar, country, school, team, score, parts:{recovery,discovery,innovation,efficiency,total}, day, restored, date}`
  - `GET {endpoint}/scores?board=<board>` → JSON array of the same objects.
  Boards: `rescue`, `daily-YYYY-MM-DD`, `week-YYYY-Www`. Country, school and team rankings are computed from these entries. Players choose only an explorer, a name and a country to start; school and team are optional (Edit profile).
  Any small server works (Firebase Cloud Functions + Firestore, Supabase Edge Function + Postgres, Node/Express).
  On the server, re-check scores before ranking them: the score is computed in the player's browser, so it can be edited.

## Files
`index.html` · `css/style.css` · `js/sim.js` (simulation) · `js/world.js` (three.js 3D world) · `js/lab.js` (microscope + test kit)
· `js/charts.js` · `js/audio.js` (procedural sound) · `js/store.js` (profile, achievements, leaderboard) · `js/game.js` (controller/UI) · `js/three.min.js` (three.js r128, MIT).
