# Bridge Horror House

A first-person browser horror game. You wake in the foyer of an abandoned house.
The front door is locked. Find the 3 keys hidden in the dark rooms and get out —
but the house gets angrier with every key you take.

Headphones strongly recommended. Contains darkness, loud sounds and jump scares.

## How to run

The game is plain HTML/JS (Three.js from a CDN) — no install or build step.
It just needs a local web server because browsers block ES modules from `file://`.

From this folder, run **one** of these:

```powershell
# if you have Node.js
npx serve .

# or, if you have Python
python -m http.server 8000
```

Then open the printed URL in your browser (e.g. http://localhost:3000 or http://localhost:8000).

## How to play

| Input | Action |
|---|---|
| WASD / arrows | Move |
| Mouse | Look |
| Shift | Sprint (limited stamina) |
| F | Flashlight on/off (battery drains — find batteries) |
| Esc | Pause |

- Collect **3 keys** (golden glow) to unlock the front door in the foyer.
- After the 2nd key, something walks the halls. Staring straight at it banishes it.
- After the 3rd key, it hunts you. Run for the front door.
- If it touches you, the run is over.

## Project layout

- `SYSTEM_PROMPT.md` — the master design document ("system prompt") for the game
- `index.html` — page, UI overlays, HUD, vignette/film-grain post effects
- `js/main.js` — game loop and state machine
- `js/map.js` — tile-based house layout, walls, props, lights, dust
- `js/textures.js` — all textures, drawn procedurally (no asset files)
- `js/player.js` — first-person controller, flashlight, battery, stamina
- `js/ghost.js` — the Entity: glimpse / stalk / chase AI
- `js/scares.js` — scripted one-shot jump scares and escalation
- `js/audio.js` — fully procedural sound design (Web Audio API)
