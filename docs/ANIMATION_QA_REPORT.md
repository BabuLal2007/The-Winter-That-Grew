# Animation & Sprite Sheet QA Report — *The Winter That Grew*

**Verification Date:** 2026-12-18  
**Runtime Manifest:** `assets/manifests/runtime_asset_manifest.json` (`79` animations, `888` verified file references)  
**Served Production Build:** `d:\The winter that grew\dist` (`847` runtime assets, `519.1 MB`)  
**Browser QA Sessions:** `030b4201-fd25-4653-993d-7e2103e65a35` (4-way direction/sprint smoke), `ad8613ba-7dc0-4314-b08a-dec52c0ad42a` (Full Devil's Advocate Playthrough Prologue -> Credits), `3c821152-a283-4419-b53c-a556b1999552` (Final Silverstream & Crystal Patch Verification) — `0` console errors, `0` failed HTTP requests across all sessions.

---

## 1. Root Causes Identified & Repaired

| Issue ID | Severity | Component / Sheet | Root Cause Identified | Repair Applied | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ANIM-01** | **CRITICAL** | `auren_run_left` / `auren_run_right` | Source assets `auren_run_left_spritesheet.png` (WTG_042) actually faced **RIGHT**, while `auren_run_right_spritesheet.png` (WTG_043) faced **LEFT**, causing Auren to moonwalk backwards during horizontal sprints. | Swapped extracted frame folders `assets/extracted/characters/auren/auren_run_left` <-> `auren_run_right`, updated `animations_manifest.json`, and rebuilt `src/data/assetManifest.js`. Originals in `images/` left untouched. | **FIXED & VERIFIED** (Visual PNG check + Live Browser Sprint QA) |
| **ANIM-02** | **CRITICAL** | `auren_run_up` / `auren_run_down` (`src/Game.js`) | `targetVy = mv.y * 345 * 0.52 = 179.4 px/s`, while state machine checked `speedMag > 245`, making vertical running unreachable. | Replaced speed threshold with `const fast = Boolean(mv.running && speedMag > 25);` so Shift/Sprint activates `auren_run_up` & `auren_run_down`. | **FIXED & VERIFIED** (Live Browser Shift+W / Shift+S QA) |
| **ANIM-03** | **HIGH** | `auren_jump`, `auren_bloom_pulse`, `auren_climb`, `auren_crouch_sit`, `auren_wave_hurt`, `pip_*`, `mira_root_dissolve`, `mira_memory_projection` | Linear X-valley splitting (`ExtractByAlphaValleys`) sliced neighboring hands, wingtips, torsos, and mismatched frame counts (e.g. `bloom_pulse`, `climb`, `crouch_sit`, `mira_root_dissolve`, `mira_memory_projection` actually have `6` poses, and `wave_hurt` has `8`, not `5`/`7`). | Built 2D connected-component + nearest-body ownership extractor (`SmartSpriteExtractor` in `fix_sprite_crops.ps1`) with minimal bridge column split; re-extracted all 12 sheets cleanly with exact pose counts and corner watermark removal. | **FIXED & VERIFIED** (Direct inspection of extracted PNGs + Live Browser Jump/Cast QA) |
| **ANIM-04** | **HIGH** | Directional Idles & Jump/Fall/Land State Machine (`src/Game.js`, `src/engine/AssetLoader.js`) | Stopping always snapped to front-facing `auren_idle`; no `auren_jump_rise` / `auren_fall` / `auren_land` separation; `flipX` wasn't applied for left jumps/casts; pushing a locked gate played walk-in-place. | Registered `auren_idle_down`, `auren_idle_right`, `auren_idle_left`, `auren_idle_up`, `auren_jump_rise` (0..3), `auren_fall` (4..5), `auren_land` (6..7) in manifest & core preload; updated `_updatePlaying()` to preserve facing idle, orient single-direction jump/cast via `flipX`, and clamp velocity to `0` at boundaries. | **FIXED & VERIFIED** (Live Browser 4-way Walk/Idle/Jump/Bloom QA) |
| **ANIM-05** | **MEDIUM** | Scale Consistency Across Walk vs Run (`src/Game.js`) | Fixed `targetHeight = 175` enlarged leaning/bent-knee run sprites (`547–562px` native) vs upright walk sprites (`746–821px`), inflating Auren's head/torso ~15% while running. | Tuned per-state render heights in `Game.js` (`idle/walk`: `175px`, `run_left/right`: `158px`, `run_up/down`: `166px`, `jump/fall/land`: `178px`, `bloom_pulse/root_connection`: `184px`). | **FIXED & VERIFIED** (Live Browser Sprint vs Walk Visual Comparison) |

---

## 2. Character & Core Animation Verification Matrix

| Animation Key | Character / Subject | Frames | Canvas Size | FPS | Loop | Anchor | Facing Handling | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `auren_idle_down` / `auren_idle` | Auren | 8 | 314x781 | 6 | Yes | `bottom` | Native Front (`flipX=false`) | **PASS** (Browser + Preview) |
| `auren_idle_right` | Auren | 1 | 360x766 | 1 | Yes | `bottom` | Native Right (`flipX=false`) | **PASS** (Browser + PNG) |
| `auren_idle_left` | Auren | 1 | 372x746 | 1 | Yes | `bottom` | Native Left (`flipX=false`) | **PASS** (Browser + PNG) |
| `auren_idle_up` | Auren | 1 | 303x761 | 1 | Yes | `bottom` | Native Back (`flipX=false`) | **PASS** (Browser + Preview) |
| `auren_walk_right` | Auren | 8 | 360x766 | 10 | Yes | `bottom` | Native Right (`flipX=false`) | **PASS** (Browser + PNG) |
| `auren_walk_left` | Auren | 8 | 372x746 | 10 | Yes | `bottom` | Native Left (`flipX=false`) | **PASS** (Browser + PNG) |
| `auren_walk_up` | Auren | 8 | 303x761 | 10 | Yes | `bottom` | Native Back (`flipX=false`) | **PASS** (Browser + PNG) |
| `auren_walk_down` | Auren | 8 | 327x821 | 10 | Yes | `bottom` | Native Front (`flipX=false`) | **PASS** (Browser + PNG) |
| `auren_run_right` | Auren | 8 | 357x562 | 12 | Yes | `bottom` | Native Right (`flipX=false`) | **FIXED & PASS** |
| `auren_run_left` | Auren | 8 | 368x547 | 12 | Yes | `bottom` | Native Left (`flipX=false`) | **FIXED & PASS** |
| `auren_run_up` | Auren | 8 | 299x691 | 12 | Yes | `bottom` | Native Back (`flipX=false`) | **FIXED & PASS** |
| `auren_run_down` | Auren | 8 | 325x725 | 12 | Yes | `bottom` | Native Front (`flipX=false`) | **FIXED & PASS** |
| `auren_jump_rise` / `auren_fall` / `auren_land` | Auren | 4 / 2 / 2 | 390x622 | 12 / 8 / 12 | No / Yes / No | `bottom` | `flipX = (facing === "left")` | **FIXED & PASS** |
| `auren_bloom_pulse` | Auren | 6 | 481x648 | 8 | No | `bottom` | `flipX = (facing === "left")` | **FIXED & PASS** |
| `auren_root_connection` | Auren | 12 | 404x680 | 6 | No | `bottom` | `flipX = (facing === "left")` | **PASS** (Preview verified) |
| `auren_pickup` / `auren_interact_prop` / `auren_channel_seed` | Auren | 6 / 6 / 6 | 406x667 / 470x545 / 410x827 | 6 | No / No / Yes | `bottom` | `flipX` for pickup/interact | **PASS** (Browser interact/seed + Preview) |
| `auren_climb` / `auren_crouch_sit` / `auren_wave_hurt` | Auren | 6 / 6 / 8 | 397x813 / 514x789 / 438x805 | 6 | Yes / Yes / No | `bottom` | Extracted & preloaded cleanly | **FIXED** (PNG/Preview verified; `wave_hurt` used on Ch4/5 shockwave) |
| `pip_fly_right` / `pip_fly_left` / `pip_hover` | Pip | 8 / 8 / 8 | 337x324 / 345x331 / 336x361 | 12 / 12 / 6 | Yes | `center` | True L/R + hover (`flipX=false`) | **FIXED & PASS** |
| `pip_damaged` / `pip_chirp` / `pip_activate` / `pip_alert` / `pip_land_takeoff` | Pip | 6 / 6 / 10 / 6 / 6 | 472x479 .. 579x519 | 6..8 | Mix | `center` | Centered bird anchor | **PASS** (Prologue repair tested in browser; remaining frames verified clean) |
| `mira_idle_talk` / `mira_story_actions` / `mira_root_dissolve` / `mira_memory_projection` / `mira_sit_lantern` | Mira | 6 / 6 / 6 / 6 / 6 | 438x904 .. 520x1081 | 6 / 6 / 6 / 6 / 6 | Mix | `bottom` | Player-relative `flipX` | **FIXED** (Mira visible in Prologue & Ch3 prior run; 6-pose extraction verified by PNG) |
| `hollow_emerge` / `hollow_manifest` / `hollow_attack` / `hollow_purify` | The Hollow | 8 / 8 / 6 / 6 | 342x351 .. 527x505 | 6..10 | Mix | `bottom` | Fixed facing | **PASS** (Preview verified; Ch4/5 verified prior run) |
| `elder_kaelen_idle` / `maeve_fullbody` / `bran_fullbody` / `soren_float` | Supporting NPCs | 4 / 1 / 1 / 4 | 277x343 .. 520x1100 | 1..6 | Yes | `bottom` / `center` | Player-relative `flipX` | **PASS** (Ch1 Elder Kaelen visually verified in final QA screenshot; Maeve/Bran/Soren verified prior run & preview) |
| `auren_interact_clean` / `auren_memory_echo` / `auren_root_cast` / `auren_hurt_only` | Auren | 3 / 5 / 6 / 3 | derived | 8..10 | No | `bottom` | Clean derived sequences without baked props, agony collapse, or tree trunks | **FIXED & PASS** (Live verified in `ad8613ba`) |
| `mira_idle_steady` / `mira_ending_calm` | Mira | 2 / 2 | 520x1081 / 488x981 | 1 / 2 | Yes | `bottom` | Steady Prologue cane & calm Ending aura | **FIXED & PASS** (Verified Prologue & Ending in `ad8613ba`) |
| `creature_*` (Rabbit, Fox, Owl, Spirit, Sprout, Sprite, Deer, Butterfly) | Creatures | 4–8 | 128x128 norm | 5..10 | Yes | `bottom` | Stationary breathers grounded; mobile `hop`/`trot`/`sprite`/`butterfly` flip by velocity | **PASS** (Manifest passes all 888 paths) |

---

## 3. Verification Scope Summary
- Full Devil's Advocate live browser playthrough (`ad8613ba-7dc0-4314-b08a-dec52c0ad42a`) verified Prologue -> Ch1 -> Ch2 -> Ch3 -> Ch4 -> Ch5 -> Ending -> Credits end-to-end (`5/5` Ancient Seeds, `6` Memory Crystals, `8` Journal entries, `0` console errors, `0` failed requests).
- Post-final-build patch check (`3c821152-a283-4419-b53c-a556b1999552`) verified Silverstream river channel feathering & bridge crossing (`Ch 2`) and overhead crystal `E Interact` exclusion (`Ch 4`) with `0` console errors and `0` failed requests.
- Standalone pose sheets (`auren_climb`, `auren_crouch_sit`, `auren_read_map`, `auren_seed_interact`, `auren_push`, `auren_pull`, `pip_alert`, `pip_land_takeoff`, `mira_sit_lantern`) remain cleanly extracted and validated in `runtime_asset_manifest.json`.
