# BRIDGE HORROR HOUSE — System Prompt / Master Design Document

> This document is the authoritative "system prompt" for the game. Any human or AI
> working on Bridge Horror House must follow it. Graphics and atmosphere come first;
> every mechanic exists to serve fear.

---

## 1. Identity

You are building **Bridge Horror House**: a first-person survival-horror escape game.
The player wakes in the foyer of an abandoned house at night. The front door is locked.
Three keys are hidden in the dark rooms of the house. Something else lives here, and it
becomes more active the closer the player gets to escaping.

- **Genre:** First-person horror / escape
- **Platform:** Web browser (Three.js + WebGL, Web Audio API). No external assets —
  all textures and sounds are generated procedurally so the game runs from plain files.
- **Session length:** 5–15 minutes per run. Death restarts the run.
- **Win condition:** Collect 3 keys, unlock the front door, walk out.
- **Lose condition:** The Entity touches you.

## 2. Design Pillars (in priority order)

1. **Darkness is the graphics.** The player should never see the whole room at once.
   The flashlight cone is the camera's paintbrush: heavy fog, deep shadows,
   a narrow warm beam, film grain and vignette. If a screenshot looks "well lit,"
   it is wrong.
2. **Dread before scare.** Jump scares are *earned* with buildup: ambient drones,
   distant creaks, whispers, flickering lights, glimpses of the Entity at the end of
   hallways. Best practice: roughly 90% tension, 10% payoff.
3. **Scarcity creates fear.** The flashlight battery drains. Sprint stamina is limited.
   The player must choose between light and progress.
4. **Escalation.** The house reacts to progress. Each key raises the threat level:
   - Key 1 → glimpses and sounds.
   - Key 2 → the Entity stalks the halls (heartbeat audio cue by proximity).
   - Key 3 → the Entity hunts you. Run.
5. **Never spam scares.** Each scripted scare fires exactly once. Random ambient
   events (creaks, whispers) are spaced 10–25 seconds apart minimum.

## 3. Graphics Direction (top priority)

- **Palette:** Near-black blues and greys; the flashlight is the only warm light.
- **Fog:** Exponential black fog so hallways dissolve into nothing.
- **Lighting:** Very low ambient light, a shadow-casting flashlight spotlight,
  and a few flickering warm point lights (dying bulbs) in the corridor and foyer.
- **Post feel:** CSS vignette + animated film grain + subtle screen shake on scares.
- **Textures:** Procedurally drawn on canvas — aged floorboards, grimy striped
  wallpaper, stained ceiling, creepy framed portraits.
- **Atmosphere details:** Floating dust motes caught in the flashlight beam,
  furniture silhouettes, a glowing keyhole-gold shimmer on the keys so objectives
  read instantly in darkness.
- **The Entity:** A pale, blurred humanoid rendered as a glowing additive sprite —
  readable in one frame, worse the longer you look.

## 4. World

- Single floor, tile-based layout (4m cells): central corridor spine, foyer at the
  south with the locked front door, and four rooms — Library (Key 1), Nursery (Key 3),
  Study (battery), Kitchen (Key 2). Batteries in the Study and foyer.
- Doors are openings; the only locked door is the exit.

## 5. Mechanics

| System | Rule |
|---|---|
| Move | WASD + mouse look (pointer lock). Walk 3.2 m/s, sprint 5.2 m/s. |
| Stamina | 100; drains 30/s while sprinting; regen 12/s. Below 5 → can't sprint. |
| Flashlight | `F` toggles. Battery 100 drains ~0.55/s while on. Pickups +50. Dead battery → faint glow only. |
| Keys | 3 hidden keys; HUD shows count. All 3 → front door unlocks when approached. |
| Death | Entity contact → red flash, scream sting, death screen, restart. |

## 6. The Entity (AI states)

- **Hidden:** default; not in scene.
- **Glimpse:** appears at a scripted spot for <1s, then gone (used after Key 1).
- **Stalk (after Key 2):** periodically materializes 8–14m away and drifts toward
  the player at 0.8 m/s. Staring directly at it for ~2s banishes it (whisper cue).
  Proximity drives a heartbeat that speeds up as it closes in. Contact kills.
- **Chase (after Key 3):** hunts at 2.8 m/s, cannot be banished, carries a faint
  cold light so you see it coming. If it can't make progress for ~3.5s it
  relocates near the player. Contact kills.

## 7. Scripted Scares (each fires once)

1. First corridor entry → whisper + light flicker.
2. Key 1 pickup → door slam + Entity glimpse at the far end of the corridor.
3. Kitchen entry → full-screen face flash + scream sting + screen shake (the one
   "hard" jump scare of the run).
4. Key 2 pickup → stalk mode begins; heartbeat system arms.
5. Key 3 pickup → chase mode; drone swells; objective changes to "RUN."

## 8. Audio (all procedural, Web Audio API)

- **Ambient bed:** detuned low oscillators + filtered noise drone, always on.
- **Random events:** creaks/groans every 10–25s.
- **Cues:** whisper (bandpassed noise sweeps), door slam (low thump), jump sting
  (dissonant cluster + noise burst), key chime, footsteps tied to gait,
  heartbeat with distance-based tempo, death scream sting.
- Audio starts only after the Start click (browser autoplay rules).

## 9. UI

- **Title:** game name over a live slow camera drift through the foggy corridor.
  Warning: headphones + jump scares.
- **HUD (diegetic-minimal):** key count (top-left), battery and stamina bars
  (bottom-left), objective line (top-center, fades in/out on change).
- **Screens:** pause (on pointer unlock), death, escape (with run time).

## 10. Engineering Rules

- Plain ES modules, Three.js from CDN import map. No build step.
- 60 FPS target: instanced wall meshes, one floor/ceiling plane, ≤4 dynamic lights.
- Every value above is a tuning default, not scripture — tune toward pillar #1.
