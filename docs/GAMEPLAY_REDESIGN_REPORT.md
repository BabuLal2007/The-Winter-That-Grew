# Gameplay Redesign, World Coordinates, Camera, Character Placement & Level Composition Report

## 1. World Coordinate & Camera Architecture (`WORLD_COORDINATE_AUDIT` & `CAMERA_AND_MOVEMENT_FIXES`)
- **Coordinate Separation:** World coordinates (`player.x/y/z`, `npc.x/y`, `prop.x/y`), camera offset (`camX`), screen coordinates (`sx = worldX - camX`), and fixed DOM UI coordinates are strictly separated.
- **1:1 Ground Lock:** Walkable terrain (`_drawWorldTerrain` using extracted `sideview_ground_tileset.png` tiles) renders at `1.0 * camX`, eliminating the original `0.80` ground parallax drift that made buildings and feet appear to slide.
- **Dead-Zone Camera:** Camera tracks Auren only outside `[camX + 0.36*vW, camX + 0.54*vW]` with exponential damping (`1 - Math.exp(-8 * dt)`), clamped to `[0, worldWidth - vW]`, with temporary `camFocus` beats on puzzle/Pip scan events.
- **Physics & Animation Coupling:** Horizontal acceleration (`1950 px/s²`), friction (`2500 px/s²`), gravity (`1750 px/s²`), jump impulse (`620 px/s`), platform landing (`_getFloorHeightAt`), and solid building/gate colliders drive `AnimationController` strictly from velocity and grounded state (`idle` when `< 16 px/s`, `walk_*` / `run_*` by speed and axis, `jump` when airborne).

## 2. Character Placement & Story Sequencing (`CHARACTER_PLACEMENT_AUDIT`)
- **Auren:** Primary grounded player (`targetHeight: 175px`, `anchor: bottom`).
- **Pip:** Starts damaged at the Prologue workshop bench (`960, 492`, `pip_damaged`) until `pro_pip_bench` is repaired, then transitions to `pip_chirp` and follows Auren (`pip_hover` / `pip_fly_left` / `pip_fly_right` / `pip_activate`). Removed duplicate Ch 2 Pip clone.
- **Mira:** Appears physically in Prologue (`mira_idle_talk`) and Ending (`mira_story_actions`), and materializes in Ch 3 ONLY after activating `ch3_memory_disc` (`visibleWhenPropSolved`, `mira_memory_projection`).
- **Supporting Cast & Antagonist:** Elder Kaelen (`185px`), full-body Maeve (`182px`), full-body Bran (`185px`), Soren (`210px`, shifts `soren_float` → `soren_cast`), The Hollow (`235–245px`, manifests in Ch 4 & purifies via `hollow_purify` in Ch 5).

## 3. Authored 7-Chapter Level Composition (`LEVEL_COMPOSITION_REPORT` & `FINAL_PLAYTEST_REPORT`)
Every chapter (`Prologue` through `Ending: New Spring`) uses biome-matched terrain tiles (`snow`, `frozen_mud`, `earth`, `moss_stone`, `spring_grass`, `roots_ground`), un-mirrored horizon vistas, restoration-reactive `flora_3state` props, elevated crate/stone jump platforms, physical gate/chasm locks (`blocksEastUntilSolved`), and verified end-to-end playthrough completion (`0` console errors, `0` HTTP 404s).
