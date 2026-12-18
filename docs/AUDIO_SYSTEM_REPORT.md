# Audio System & Sound Design Report — *The Winter That Grew*

## Asset Summary (`assets/manifests/audio_asset_manifest.json`)

- **Total Audio Assets:** `74` files (`44.1 kHz`, 16-bit Stereo PCM `.wav`)
- **Total Audio Size / Runtime:** `93.28 MB` (`554.44 s` total audio duration)

| Category | Files | Total Size | Total Duration | Source / Tooling |
|---|---:|---:|---:|---|
| `music` | 8 | 38.46 MB | 228.60 s | Studio C# Physical/Acoustic DSP Renderer |
| `voices` | 31 | 37.58 MB | 223.36 s | Windows OneCore SSML + Studio C# Voice DSP |
| `ambience` | 5 | 13.46 MB | 80.00 s | Studio C# Physical/Acoustic DSP Renderer |
| `sfx` | 12 | 3.11 MB | 18.46 s | Studio C# Physical/Acoustic DSP Renderer |
| `foley` | 18 | 0.68 MB | 4.02 s | Studio C# Physical/Acoustic DSP Renderer |

## Adaptive Audio Engine (`src/engine/AudioSystem.js`)

- **Master Bus & Mix Architecture:** Web Audio API routing through `DynamicsCompressorNode` into `masterGain`, fed by separate `musicGain`, `voiceGain`, `sfxGain`, and `ambGain` buses with persistent volume & mute preferences stored via `src/systems/SaveSystem.js` (`masterVol`, `musicVol`, `voiceVol`, `sfxVol`, `ambVol`, `muted`).
- **Smooth Transitions & Ducking:** 2.0 s crossfades between chapter/menu music tracks (`mus_main_menu`, `mus_prologue_frosthaven`, `mus_silverstream_valley`, `mus_whispering_woods`, `mus_hollow_below`, `mus_heartwood_sanctuary`, `mus_new_spring_ending`), 1.8 s ambience crossfades (`amb_winter_wind`, `amb_glacial_river`, `amb_whispering_forest`, `amb_hollow_cavern`, `amb_spring_forest`), pause attenuation, and automatic background music ducking during dialogue/cinematic voice acting.
- **Synchronized Foley & Cooldown Control:** Walk/run footsteps (`foot_snow_00..03`, `foot_stone_00..03`, `foot_wood_00..03`, `foot_grass_00..03`) triggered on foot-contact animation frames (`frameIndex === 1 || 5`) based on surface material, alongside cooldown-guarded SFX (`sfx_bloom_pulse`, `sfx_memory_echo`, `sfx_root_connect`, `sfx_pip_chirp`, `sfx_pip_repair`, `sfx_collect_crystal`, `sfx_collect_seed`, `sfx_puzzle_solve`, `sfx_interact_prop`, `sfx_hollow_wave`, `sfx_auren_hurt`, `sfx_ui_click`).
- **UI & Autoplay Safety:** Unlocks `AudioContext` on user gesture; includes Settings 5-channel sliders + Mute All Audio checkbox, HUD mute button (`#hud-btn-mute`) + `KeyN` shortcut.

## Verification Scope & Notes

- **Verified:** Direct inspection of synthesized `.wav` stems (`v_pro_open_01.wav`, `v_pro_mira_02.wav`, `v_ch4_hollow_01.wav`, `v_pro_pip_01.wav`, `sfx_bloom_pulse.wav`, `foot_snow_00.wav`, `mus_main_menu.wav`, `amb_winter_wind.wav`), Settings 5-slider & HUD Mute UI visual inspection (`step_6_shot_1_step_settings_5vol.png`, `step_12_shot_1_mute_icon_muted.png`), HTTP `200` loading across initial `.wav` assets and Frosthaven chapter voices (`v_ch1_kaelen_01/02`, `v_ch1_maeve_01/02`, `v_ch1_bran_01/02`, `v_cin_frosthaven`), and zero `[AudioSystem]` errors.
- **Limitation:** Headless browser checks verify HTTP asset delivery, decode readiness, and UI state rather than physical loudspeaker mix listening; live Chapter 2–Ending playthrough QA under `9275e8ca` was canceled mid-Chapter 1 exit when pivoting to the GitHub launch task.
