# Remaining Issues & Final Release Readiness

## Remaining Known Limitations
1. **No Source Audio Files:** The connected `images/` directory contained visual assets only (`0` audio files). Sound effects and winter ambience are synthesized in real time via Web Audio API (`src/engine/AudioSystem.js`) rather than pre-recorded orchestral/foley stems.
2. **Modular Tileset & Interior Packs Preserved (`assets/`):** The 4 top-down/isometric tileset sheets (`WTG_126`–`129`), interior prop sheets (`WTG_177`–`178`), and reference sheets (`23` sheets) are cataloged in `assets/manifests/master_asset_manifest.json`; Chapters 2–5 use panoramic background vistas paired with 1:1 `sideview_ground_tileset` (`WTG_130`) terrain because multi-layer parallax packs were only provided for Frosthaven (`WTG_121`–`125`, `WTG_131`–`136`).
3. **Physical Mobile Device Testing:** Mobile landscape (`844x390`) touch layout and pointer button behavior were verified in automated Chromium viewport testing; physical iOS/Android hardware touch testing has not been performed.
4. **Optional Content Expansion:** Supporting NPCs Maeve and Bran currently use crisp static full-body reference sprites (`maeve_fullbody`, `bran_fullbody`) in-world because their multi-action sprite sheets (`WTG_007`, `WTG_009`) were generated as waist-up busts.

## Final Release Readiness (`FINAL_RELEASE_READINESS`)
- **Status:** **READY FOR PLAYABLE WEB RELEASE**
- **Rationale:** All critical progression, network 404, physics/world-coordinate, camera drift, character-cutoff, portrait-crop, UI stacking, toast-spam, and responsive control defects were resolved and verified end-to-end across all 7 chapters with `0` console errors and `0` failed asset requests.
