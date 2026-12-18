# The Winter That Grew — World of Elaria

A 2D hand-painted fantasy narrative adventure built on a custom HTML5 Canvas engine with adaptive Web Audio orchestral music, character voice acting, surface-synchronized foley, and mobile touch support.

**Play Live on GitHub Pages:** https://babulal2007.github.io/The-Winter-That-Grew/

## Chapters

- **Prologue:** The Last Green Light
- **Chapter 1:** The Silent Village — Frosthaven
- **Chapter 2:** The Frozen River — Silverstream Valley
- **Chapter 3:** The Forest That Forgot — Whispering Woods
- **Chapter 4:** Beneath the White Silence — The Hollow Below
- **Chapter 5:** The Heartwood — Heartwood Sanctuary
- **Ending:** New Spring

## Controls

- **Move / Run:** `WASD` or `Arrow Keys` (+ `Shift` to sprint)
- **Jump:** `Space`
- **Interact / Advance Dialogue:** `E` (`Space` / `Enter` / `Click` for dialogue)
- **Abilities:** `1` / `Q` (Bloom Pulse), `2` (Memory Echo), `3` (Root Connection), `4` (Pip Scan)
- **Mute Audio / Pause / Map / Bag / Journal:** `N`, `Esc`, `M`, `I`, `J`
- **Touch Controls:** Virtual joystick and radial action buttons supported on mobile viewports

## Local Verification & Production Build

```powershell
# Verify asset manifest integrity and relative paths
pwsh ./tests/verify_project.ps1

# Assemble production bundle into dist/
pwsh ./tools/build.ps1

# Serve production bundle locally (Windows)
./start_game.bat
```
