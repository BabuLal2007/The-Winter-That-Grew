# Regression Test & Production Build Results

**Verification Date:** 2026-12-18  
**Served Build (Subpath Check):** `d:\The winter that grew\dist` (`http://127.0.0.1:4174/The-Winter-That-Grew/`)  
**GitHub Pages Target:** `https://babulal2007.github.io/The-Winter-That-Grew/`

## Automated Project & Build Tests (Latest Run)
- **`tests/verify_project.ps1`:** **PASS**
  - Test 1 (Original `images/` preservation): **PASS** (`194` unmodified PNGs)
  - Test 2 (Runtime manifest paths & array types): **PASS** (`962` asset references, `79` animations, `0` string-frames, `0` broken paths)
  - Test 3 (`index.html` script tags, favicon, CSS & relative path check): **PASS** (`10` scripts, `favicon`, and `styles/game.css` verified with relative paths)
- **`tools/build.ps1`:** **SUCCEEDED** (`921` runtime assets bundled into `dist/`, `612.4 MB` total, `.nojekyll` included)

## Subpath Production Build Verification (`http://127.0.0.1:4174/The-Winter-That-Grew/`, `77a7c45d`)
- **Console Errors:** `0`
- **Failed HTTP Requests (`>= 400`):** `0`
- **Document & Subpath Redirect (`/The-Winter-That-Grew` -> `/The-Winter-That-Grew/`):** **PASS** (HTTP `200`)
- **Favicon (`assets/extracted/seeds/seed_of_life/frame_000.png`), CSS & JS:** **PASS** (HTTP `200`)
- **Main Menu, Prologue, Controls, Mute (`#hud-btn-mute`), Pause/Resume (`Escape`), Settings, Main Menu Return & Restart (`NEW JOURNEY`):** **PASS** (all terrain/background/portraits rendered cleanly on restart in `final_step_26.png`; initial Prologue pass hit 5 transient `ERR_CONNECTION_REFUSED` while restarting the test server before `tools/serve_dist.ps1` `try/catch` hardening)

## Audio UI & Initial Chapter Audio Network QA (`9275e8ca`, stopped before Ch2)
- **Settings 5-Channel Volume Sliders & Mute Checkbox (`step_6_shot_1_step_settings_5vol.png`):** **PASS** (all 5 sliders + checkboxes cleanly styled without clipping)
- **HUD `#hud-btn-mute` & `KeyN` Toggle (`step_12_shot_1_mute_icon_muted.png`):** **PASS** (`is-muted` visual state + `Audio Muted`/`Audio Unmuted` toasts)
- **Prologue & Chapter 1 (Frosthaven `100% Restored`):** **PASS** (`0` HTTP `>= 400` failures; `200 OK` on music, ambience, foley, SFX, and all 7 Frosthaven voice `.wav`s; Ch2–Ending live audio QA was canceled upon starting GitHub deployment)

## Prior Full-Game Playthrough Regression QA (`ad8613ba` & `3c821152`)
- **Console Errors & HTTP 404s:** `0` across both sessions
- **Full Chapter Progression (`Prologue -> Ch1 -> Ch2 -> Ch3 -> Ch4 -> Ch5 -> Ending -> Credits`):** **PASS** (`5/5` Ancient Seeds, `6` Memory Crystals, `8` Journal entries, Credits modal verified)
- **Silverstream River Channel Blend & Overhead Crystal Non-Prompt (`3c821152`):** **PASS**
