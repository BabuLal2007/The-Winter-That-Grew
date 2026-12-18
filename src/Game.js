window.WTG = window.WTG || {};

window.WTG.Game = class Game {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.manifest = window.WTG.ASSET_MANIFEST;
    this.storyData = window.WTG.buildStoryData(this.manifest);
    this.loader = new window.WTG.AssetLoader(this.manifest);
    this.audio = new window.WTG.AudioSystem(this.manifest);
    this.input = new window.WTG.InputManager();
    this.vfx = new window.WTG.VFXSystem(this.manifest, this.loader);
    this.saveSystem = new window.WTG.SaveSystem();

    this.saveState = this.saveSystem.loadSave();
    this.settings = this.saveSystem.loadSettings();

    this.ui = new window.WTG.UIManager(this.manifest, this.storyData, this.audio, this.saveSystem, {
      onContinue: () => this.startChapter(this.saveState.currentChapterId, true),
      onNewGame: () => {
        this.saveState = this.saveSystem.resetSave();
        this.startChapter("prologue", false);
      },
      onStartChapter: (id) => this.startChapter(id, false),
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => this.toggleMute(),
      onToggleFullscreen: () => this.toggleFullscreen(),
      onReturnToMenu: () => this.returnToMenu(),
      onUseAbility: (ab) => this.triggerAbility(ab),
      onUpdateSetting: (k, v) => this.updateSetting(k, v),
      onResetSave: () => {
        this.saveState = this.saveSystem.resetSave();
        this.ui.showMainMenu(this.saveState);
      },
      getSaveState: () => this.saveState,
      getSettings: () => this.settings
    });

    this.mode = "loading";
    this.chapter = null;
    this.chapterState = null;

    // Separated Camera Coordinates (World Space -> Screen Space: screenX = worldX - camX)
    this.camX = 0;
    this.camFocus = null; // { x, timer } for scripted story camera beats
    this.shakeTime = 0;
    this.restorationRatio = 0;
    this._lastStepAnim = "";
    this._lastStepFrame = -1;
    this.hollowPulseTimer = 0;
    this.hollowShockwave = null;
    this.abilityCooldowns = { bloom: 0, echo: 0, roots: 0, pip: 0 };

    this.vH = 720;
    this.vW = 1280;
    this.renderScale = 1;
    this.viewOffsetX = 0;
    this.viewOffsetY = 0;
    this._rafResizeId = 0;
    this._resizeObserver = null;

    this.fullscreen = new window.WTG.FullscreenManager({
      targetSelector: "#game-root",
      onChange: (isFs) => this._onFullscreenChange(isFs),
      onError: (msg) => this.ui.showToast(msg),
      onInfo: (msg) => this.ui.showToast(msg)
    });

    // True Physics Player State in World Coordinates
    this.player = {
      x: 260,
      y: 555,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      grounded: true,
      facing: "down",
      flipX: false,
      landingTimer: 0,
      hurtCooldown: 0,
      anim: new window.WTG.AnimationController(this.manifest, this.loader, "auren_idle_down")
    };

    // Pip Companion in World Coordinates
    this.pip = {
      x: 210,
      y: 445,
      bobPhase: 0,
      targetProp: null,
      scanTimer: 0,
      anim: new window.WTG.AnimationController(this.manifest, this.loader, "pip_hover")
    };

    this.npcAnims = new Map();
    this.creatureAnims = new Map();
    this.propAnims = new Map();

    this.lastTime = performance.now();
    this._bindResize();
    this.ui.updateFullscreenUI(this.fullscreen.isFullscreen(), this.fullscreen.isSupported());
    this._boot();
  }

  _resizeCanvas() {
    const rootEl = document.getElementById("game-root");
    const rect = rootEl ? rootEl.getBoundingClientRect() : null;
    const cssW = Math.max(1, rect && rect.width > 0 ? rect.width : window.innerWidth);
    const cssH = Math.max(1, rect && rect.height > 0 ? rect.height : window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.max(1, Math.round(cssW * dpr));
    this.canvas.height = Math.max(1, Math.round(cssH * dpr));

    const designW = 1280;
    const designH = 720;
    const aspect = cssW / Math.max(1, cssH);
    const designAspect = designW / designH;

    if (aspect >= designAspect) {
      this.vH = designH;
      this.renderScale = this.canvas.height / this.vH;
      const rawVW = this.canvas.width / Math.max(0.0001, this.renderScale);
      const maxWorldW = this.chapterState ? Math.max(designW, this.chapterState.worldWidth) : rawVW;
      this.vW = Math.min(rawVW, maxWorldW);
      this.viewOffsetX = (this.canvas.width - this.vW * this.renderScale) * 0.5;
      this.viewOffsetY = 0;
    } else {
      this.vW = designW;
      this.renderScale = this.canvas.width / this.vW;
      this.vH = designH;
      this.viewOffsetX = 0;
      this.viewOffsetY = (this.canvas.height - this.vH * this.renderScale) * 0.5;
    }

    if (this.chapterState) {
      const maxCam = Math.max(0, this.chapterState.worldWidth - this.vW);
      this.camX = Math.max(0, Math.min(maxCam, this.camX));
    }

    this.ui?.applySettingsUI(this.settings, this.input.isTouchDevice);
  }

  _bindResize() {
    this._onResize = () => this._resizeCanvas();
    window.addEventListener("resize", this._onResize);
    window.addEventListener("orientationchange", this._onResize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", this._onResize);
    }
    const rootEl = document.getElementById("game-root");
    if (rootEl && typeof ResizeObserver !== "undefined") {
      this._resizeObserver = new ResizeObserver(() => this._resizeCanvas());
      this._resizeObserver.observe(rootEl);
    }
    this._resizeCanvas();
  }

  _onFullscreenChange(isFs) {
    const rootEl = document.getElementById("game-root");
    if (rootEl) rootEl.classList.toggle("is-fullscreen-active", Boolean(isFs));
    this.ui.updateFullscreenUI(isFs, this.fullscreen.isSupported());
    this._resizeCanvas();
    if (this._rafResizeId) cancelAnimationFrame(this._rafResizeId);
    this._rafResizeId = requestAnimationFrame(() => {
      this._rafResizeId = 0;
      this._resizeCanvas();
    });
  }

  toggleFullscreen() {
    this.audio.unlock();
    return this.fullscreen.toggle();
  }

  destroy() {
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("orientationchange", this._onResize);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener("resize", this._onResize);
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._rafResizeId) {
      cancelAnimationFrame(this._rafResizeId);
      this._rafResizeId = 0;
    }
    this.fullscreen?.destroy();
    this.input?.destroy();
  }

  _syncAudioSettings() {
    this.audio.applySettings({
      master: (this.settings.masterVol ?? 75) / 100,
      music: (this.settings.musicVol ?? 68) / 100,
      voice: (this.settings.voiceVol ?? 90) / 100,
      sfx: (this.settings.sfxVol ?? 85) / 100,
      amb: (this.settings.ambVol ?? 60) / 100,
      muted: !!this.settings.muted
    });
  }

  async _boot() {
    const corePaths = this.loader.collectCoreAssetPaths();
    await this.loader.preloadList(corePaths, (done, total) => {
      this.ui.setLoadingProgress(done, total, `Loading Elaria Assets (${done}/${total})...`);
    });
    this.ui.applySettingsUI(this.settings, this.input.isTouchDevice);
    this._syncAudioSettings();
    this.audio.preloadPaths(this.audio.collectCoreAudioPaths());
    this.audio.setMusic("main_menu", 2.0);
    this.mode = "menu";
    this.ui.hideLoadingShowMenu(this.saveState);
    requestAnimationFrame((t) => this._loop(t));
  }

  updateSetting(key, value) {
    this.settings[key] = value;
    this.saveSystem.writeSettings(this.settings);
    this.ui.applySettingsUI(this.settings, this.input.isTouchDevice);
    this._syncAudioSettings();
  }

  toggleMute() {
    this.updateSetting("muted", !this.settings.muted);
    this.ui.showToast(this.settings.muted ? "Audio Muted" : "Audio Unmuted");
  }

  togglePause() {
    if (this.mode !== "playing") return;
    const pauseEl = document.getElementById("pause-overlay");
    if (!pauseEl) return;
    const paused = pauseEl.classList.toggle("active");
    this.audio.setPaused(paused);
  }

  returnToMenu() {
    this.mode = "menu";
    this.audio.stopVoice();
    this.audio.setPaused(false);
    this.audio.stopAmbience(1.2);
    this.audio.setMusic("main_menu", 2.0);
    this.ui.showMainMenu(this.saveState);
  }

  _updateAdaptiveSceneAudio() {
    if (!this.chapterState) return;
    const id = this.chapterState.id;
    const r = this.restorationRatio;
    if (id === "prologue" || id === "ch1") {
      this.audio.setMusic("prologue_frosthaven", 2.0);
      this.audio.setAmbience(r >= 0.80 ? "spring_forest" : "winter_wind", 1.8);
    } else if (id === "ch2") {
      this.audio.setMusic("silverstream_valley", 2.0);
      this.audio.setAmbience("glacial_river", 1.8);
    } else if (id === "ch3") {
      this.audio.setMusic("whispering_woods", 2.0);
      this.audio.setAmbience(r >= 0.80 ? "spring_forest" : "whispering_forest", 1.8);
    } else if (id === "ch4") {
      this.audio.setMusic("hollow_below", 2.0);
      this.audio.setAmbience("hollow_cavern", 1.8);
    } else if (id === "ch5") {
      const hollowPurified = this.chapterState.props?.some((p) => p.kind === "puzzle_purify_hollow" && p.solved);
      this.audio.setMusic(hollowPurified ? "new_spring_ending" : "heartwood_sanctuary", 2.2);
      this.audio.setAmbience(hollowPurified ? "spring_forest" : "hollow_cavern", 2.0);
    } else if (id === "ending") {
      this.audio.setMusic("new_spring_ending", 2.2);
      this.audio.setAmbience("spring_forest", 1.8);
    }
  }

  _getSurfaceAtPlayer() {
    if (!this.chapterState) return "snow";
    const gap = this.chapterState.waterGap;
    if (gap && this.player.x >= gap.x0 - 45 && this.player.x <= gap.x1 + 45) return "wood";
    if (this.restorationRatio >= 0.72) return "grass";
    if (this.chapterState.isUnderground || (this.player.y >= 522 && this.player.y <= 578)) {
      return this.chapterState.terrainTileKey === "snow" ? "snow" : "stone";
    }
    return this.chapterState.terrainTileKey === "moss_stone" ? "stone" : "snow";
  }

  async startChapter(chapterId, isContinue = false) {
    if (this.mode === "transitioning") return;
    const fromPlaying = (this.mode === "playing");
    this.mode = "transitioning";
    const def = this.storyData.CHAPTERS.find((c) => c.id === chapterId) || this.storyData.CHAPTERS[0];
    this.audio.unlock();
    this.audio.stopVoice();
    this.audio.setPaused(false);
    if (fromPlaying) this.audio.playTransitionStinger();
    this.ui.setLoadingProgress(0, 1, `Entering ${def.tag}: ${def.title}...`);
    document.getElementById("loading-overlay")?.classList.add("active");
    await Promise.all([
      this.loader.preloadChapter(def),
      this.audio.preloadPaths(this.audio.collectChapterAudioPaths(def))
    ]);
    document.getElementById("loading-overlay")?.classList.remove("active");

    this.chapter = def;
    this.chapterState = JSON.parse(JSON.stringify(def));
    this.saveState.currentChapterId = def.id;
    if (!this.saveState.unlockedChapters.includes(def.id)) {
      this.saveState.unlockedChapters.push(def.id);
    }
    this.saveSystem.writeSave(this.saveState);

    this.player.x = def.spawn.x;
    this.player.y = def.spawn.y;
    this.player.z = 0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.grounded = true;
    this.player.facing = "down";
    this.player.flipX = false;
    this.player.landingTimer = 0;
    this.player.hurtCooldown = 0;
    this.player.anim.play("auren_idle_down", { force: true });

    this.pip.x = (def.id === "prologue") ? 960 : (this.player.x - 56);
    this.pip.y = (def.id === "prologue") ? 492 : (this.player.y - 108);
    this.pip.targetProp = null;
    this.pip.scanTimer = 0;
    this.pip.anim.play((def.id === "prologue") ? "pip_damaged" : "pip_hover", { force: true });

    this.hollowPulseTimer = 0;
    this.hollowShockwave = null;
    this.camFocus = null;

    this.npcAnims.clear();
    for (const npc of this.chapterState.npcs) {
      this.npcAnims.set(npc.id, new window.WTG.AnimationController(this.manifest, this.loader, npc.anim));
      npc.originX = npc.x;
    }
    this.creatureAnims.clear();
    for (const cr of this.chapterState.creatures) {
      this.creatureAnims.set(cr.id, new window.WTG.AnimationController(this.manifest, this.loader, cr.anim));
      cr.originX = cr.x;
      cr.patrolPhase = Math.random() * Math.PI * 2;
    }
    this.propAnims.clear();
    for (const pr of this.chapterState.props) {
      if (pr.anim) {
        this.propAnims.set(pr.id, new window.WTG.AnimationController(this.manifest, this.loader, pr.anim));
      }
      if (pr.kind === "chest" && (this.saveState.openedChestIds || []).includes(pr.id)) {
        pr.opened = true;
      }
      if (pr.kind === "crystal" && this.saveState.collectedCrystalIds.includes(pr.id)) {
        pr.collected = true;
      }
      if (pr.kind === "seed_pickup" && this.saveState.seeds.includes(pr.seedId)) {
        pr.collected = true;
      }
    }

    this._resizeCanvas();
    this.camX = Math.max(0, Math.min(Math.max(0, def.worldWidth - this.vW), this.player.x - this.vW * 0.35));
    this._recomputeRestoration();
    this._updateAdaptiveSceneAudio();
    this.mode = "playing";
    this.ui.enterGameplayUI();
    this.ui.showToast(`${def.tag}: ${def.title}`);

    if (!isContinue && def.openingDialogue && def.openingDialogue.length) {
      this._haltPlayerForStory();
      this.ui.startDialogue(def.openingDialogue);
    }
  }

  _haltPlayerForStory() {
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.landingTimer = 0;
    if (this.player.grounded && !this.player.anim.locked) {
      this.player.flipX = false;
      this.player.anim.play(`auren_idle_${this.player.facing || "down"}`, { force: false });
    }
  }

  _isHardPaused() {
    return (
      document.getElementById("pause-overlay")?.classList.contains("active") ||
      document.getElementById("codex-overlay")?.classList.contains("active") ||
      document.getElementById("settings-overlay")?.classList.contains("active") ||
      document.getElementById("chapters-overlay")?.classList.contains("active") ||
      document.getElementById("credits-overlay")?.classList.contains("active") ||
      document.getElementById("main-menu-overlay")?.classList.contains("active")
    );
  }

  _isNpcVisible(npc) {
    if (npc.visibleWhenPropSolved) {
      const pr = this.chapterState.props.find((p) => p.id === npc.visibleWhenPropSolved);
      return !!(pr && pr.solved);
    }
    return true;
  }

  _isPropUnlocked(pr) {
    if (pr.requiresProp) {
      const req = this.chapterState.props.find((x) => x.id === pr.requiresProp);
      if (req && !req.solved) return false;
    }
    if (pr.requiresProps) {
      const allOk = pr.requiresProps.every((id) => {
        const r = this.chapterState.props.find((x) => x.id === id);
        return r && r.solved;
      });
      if (!allOk) return false;
    }
    return true;
  }

  _recomputeRestoration() {
    if (!this.chapterState) { this.restorationRatio = 0; return; }
    const goals = this.chapterState.props.filter((p) =>
      p.kind.startsWith("puzzle_") || p.kind === "seed_pickup" || p.kind === "ending_finish"
    );
    if (!goals.length) { this.restorationRatio = this.chapterState.isEnding ? 1 : 0; return; }
    const done = goals.filter((p) => p.solved || p.collected).length;
    this.restorationRatio = this.chapterState.isEnding ? 1 : (done / goals.length);
  }

  _nearestInteractive() {
    if (!this.chapterState) return null;
    let best = null;
    let bestDist = 145;

    for (const pr of this.chapterState.props) {
      if (pr.kind === "decor" || pr.kind === "restoration_flora" || pr.kind === "crystal" || pr.collected || pr.solved || pr.opened) continue;
      if (!this._isPropUnlocked(pr)) continue;
      const d = Math.hypot(pr.x - this.player.x, (pr.y - this.player.y) * 1.35);
      if (d < bestDist) {
        bestDist = d;
        best = { type: "prop", target: pr, label: pr.label || (pr.kind === "chest" ? "Open Chest" : "Interact") };
      }
    }

    for (const npc of this.chapterState.npcs) {
      if (!this._isNpcVisible(npc)) continue;
      const d = Math.hypot(npc.x - this.player.x, (npc.y - this.player.y) * 1.35);
      if (d < bestDist) {
        bestDist = d;
        best = { type: "npc", target: npc, label: `Speak with ${npc.name}` };
      }
    }

    if (!best && this.restorationRatio >= 0.99 && !this.chapterState.isEnding && this.player.x >= this.chapterState.exitX - 170) {
      best = { type: "exit", target: null, label: "Proceed to Next Chapter" };
    }
    return best;
  }

  triggerInteract() {
    if (this.mode !== "playing" || this.ui.isBlockingOpen()) return;
    const hit = this._nearestInteractive();
    if (!hit) return;

    if (hit.type === "npc") {
      this.audio.playUiClick();
      this._haltPlayerForStory();
      this.ui.startDialogue(hit.target.dialogue);
      return;
    }

    if (hit.type === "exit") {
      this._completeCurrentChapter();
      return;
    }

    const pr = hit.target;
    if (pr.kind === "chest") {
      pr.opened = true;
      this.player.vx *= 0.2;
      this.player.vy *= 0.2;
      this.player.flipX = (this.player.facing === "left");
      this.player.anim.play("auren_interact_clean", { force: true, lock: true });
      this.audio.playCollect();
      this.vfx.spawnMemoryEcho(pr.x, pr.y - 25);
      this.saveState.crystals += (pr.crystalBonus || 1);
      if (!this.saveState.openedChestIds) this.saveState.openedChestIds = [];
      if (!this.saveState.openedChestIds.includes(pr.id)) this.saveState.openedChestIds.push(pr.id);
      if (pr.artifactBonus && !this.saveState.artifacts.includes(pr.artifactBonus)) {
        this.saveState.artifacts.push(pr.artifactBonus);
        this.ui.showToast("Artifact Found: Frosthaven Gate Key!");
      } else {
        this.ui.showToast(`+${pr.crystalBonus || 1} Memory Crystals!`);
      }
      this.saveSystem.writeSave(this.saveState);
      return;
    }

    if (pr.kind === "seed_pickup") {
      this._collectSeed(pr);
      return;
    }

    this._solveProp(pr, "interact");
  }

  triggerAbility(ability) {
    if (this.mode !== "playing" || this.ui.isBlockingOpen()) return;
    if (this.abilityCooldowns[ability] > 0) return;

    if (ability === "bloom") {
      this.abilityCooldowns.bloom = 0.65;
      this.audio.playBloomPulse();
      if (this.player.grounded) { this.player.vx *= 0.18; this.player.vy *= 0.18; }
      this.player.flipX = (this.player.facing === "left");
      this.player.anim.play("auren_bloom_pulse", { force: true, lock: true });
      this.vfx.spawnBloomPulse(this.player.x, this.player.y);
      this._applyAbilityToNearbyProps("bloom", 220);
    } else if (ability === "echo") {
      this.abilityCooldowns.echo = 0.75;
      this.audio.playMemoryEcho();
      if (this.player.grounded) { this.player.vx *= 0.18; this.player.vy *= 0.18; }
      this.player.flipX = (this.player.facing === "left");
      this.player.anim.play("auren_memory_echo", { force: true, lock: true });
      this.vfx.spawnMemoryEcho(this.player.x, this.player.y);
      this._applyAbilityToNearbyProps("echo", 245);
    } else if (ability === "roots") {
      this.abilityCooldowns.roots = 0.75;
      this.audio.playRootConnection();
      if (this.player.grounded) { this.player.vx *= 0.18; this.player.vy *= 0.18; }
      this.player.flipX = (this.player.facing === "left");
      this.player.anim.play("auren_root_cast", { force: true, lock: true });
      this.vfx.spawnRootConnection(this.player.x, this.player.y);
      this._applyAbilityToNearbyProps("roots", 230);
    } else if (ability === "pip") {
      this.abilityCooldowns.pip = 0.9;
      this.audio.playPipChirp();
      this.pip.anim.play("pip_activate", { lock: true, onComplete: () => this.pip.anim.play("pip_hover", { force: true }) });
      const nextGoal = this.chapterState.props.find((p) =>
        (p.kind.startsWith("puzzle_") || p.kind === "seed_pickup") && !p.solved && !p.collected
      );
      if (nextGoal) {
        this.pip.targetProp = nextGoal;
        this.pip.scanTimer = 3.2;
        this.camFocus = { x: nextGoal.x, timer: 1.1 };
        this.vfx.spawnMemoryEcho(nextGoal.x, nextGoal.y - 40);
        this.ui.showToast(`Pip highlights: ${nextGoal.label || "Mechanism ahead"}`);
      } else {
        this.ui.showToast("Pip: Area restored — continue east!");
      }
    }
  }

  _applyAbilityToNearbyProps(ability, radius) {
    for (const pr of this.chapterState.props) {
      if (pr.solved || pr.collected) continue;
      if (!this._isPropUnlocked(pr)) continue;
      const d = Math.hypot(pr.x - this.player.x, (pr.y - this.player.y) * 1.35);
      if (d > radius) continue;

      if (pr.kind === "seed_pickup") {
        this._collectSeed(pr);
      } else if (
        pr.kind.startsWith("puzzle_") &&
        (pr.requiredAbility === ability || pr.kind === "puzzle_corruption_node" || pr.kind === "puzzle_purify_hollow")
      ) {
        this._solveProp(pr, ability);
      }
    }
  }

  _solveProp(pr, usedMethod) {
    if (pr.solved) return;
    pr.solved = true;
    this.audio.playPuzzleSolve();
    if (usedMethod === "interact") {
      if (this.player.grounded) { this.player.vx *= 0.18; this.player.vy *= 0.18; }
      this.player.flipX = (this.player.facing === "left");
      this.player.anim.play("auren_interact_clean", { force: true, lock: true });
      this.audio.playInteract();
    }
    this.vfx.spawnBloomPulse(pr.x, pr.y);
    this.camFocus = { x: pr.x, timer: 0.9 };

    if (pr.kind === "puzzle_pip_repair") {
      if (!this.saveState.artifacts.includes("pip_core")) this.saveState.artifacts.push("pip_core");
      this.audio.playPipRepair();
      this.pip.anim.play("pip_chirp", { lock: true, onComplete: () => this.pip.anim.play("pip_hover", { force: true }) });
    }

    if (pr.id === "ch3_memory_disc") {
      const soren = this.chapterState.npcs.find((n) => n.id === "soren_ch3");
      if (soren) this.npcAnims.get(soren.id)?.play("soren_cast", { force: true });
      const miraEcho = this.chapterState.npcs.find((n) => n.id === "mira_echo_ch3");
      if (miraEcho) this.vfx.spawnMemoryEcho(miraEcho.x, miraEcho.y - 25);
    }

    if (pr.kind === "puzzle_purify_hollow") {
      this.shakeTime = 0.45;
      const boss = this.chapterState.npcs.find((n) => n.isBoss);
      if (boss && boss.altAnim) {
        boss.purified = true;
        this.npcAnims.get(boss.id)?.play(boss.altAnim, { force: true, lock: true });
      }
    }

    this._recomputeRestoration();
    this._updateAdaptiveSceneAudio();
    this.saveSystem.writeSave(this.saveState);
    if (pr.toast) this.ui.showToast(pr.toast);

    const afterCinematic = () => {
      if (pr.dialogueAfter) {
        this._haltPlayerForStory();
        this.ui.startDialogue(pr.dialogueAfter);
      }
      if (pr.kind === "ending_finish") {
        this._completeCurrentChapter();
      }
    };

    if (pr.onSolveCinematic) {
      this._haltPlayerForStory();
      this.ui.startCinematics([pr.onSolveCinematic], afterCinematic);
    } else {
      afterCinematic();
    }
  }

  _collectSeed(pr) {
    if (pr.collected) return;
    pr.collected = true;
    if (this.player.grounded) { this.player.vx *= 0.18; this.player.vy *= 0.18; }
    this.player.flipX = (this.player.facing === "left");
    this.player.anim.play("auren_pickup", { force: true, lock: true });
    this.audio.playSeedCollect();
    this.vfx.spawnBloomPulse(pr.x, pr.y - 20);
    if (!this.saveState.seeds.includes(pr.seedId)) {
      this.saveState.seeds.push(pr.seedId);
    }
    this._recomputeRestoration();
    this._updateAdaptiveSceneAudio();
    this.saveSystem.writeSave(this.saveState);
    const meta = this.storyData.SEEDS_META.find((s) => s.id === pr.seedId);
    this.ui.showToast(`Ancient Seed Recovered: ${meta ? meta.name : pr.seedId}!`);

    if (pr.onCollectCinematic) {
      this._haltPlayerForStory();
      this.ui.startCinematics([pr.onCollectCinematic], () => {
        this.ui.showToast("Head east to continue the journey!");
      });
    } else {
      this.ui.showToast("Head east to continue the journey!");
    }
  }

  _completeCurrentChapter() {
    if (this.mode !== "playing" || !this.chapterState) return;
    const chId = this.chapterState.id;
    if (!this.saveState.completedChapters.includes(chId)) {
      this.saveState.completedChapters.push(chId);
    }
    if (this.chapterState.journalOnComplete) {
      const exists = this.saveState.journalEntries.some((e) => e.id === this.chapterState.journalOnComplete.id);
      if (!exists) this.saveState.journalEntries.push(this.chapterState.journalOnComplete);
    }

    const idx = this.storyData.CHAPTERS.findIndex((c) => c.id === chId);
    const next = this.storyData.CHAPTERS[idx + 1];
    if (next) {
      if (!this.saveState.unlockedChapters.includes(next.id)) {
        this.saveState.unlockedChapters.push(next.id);
      }
      this.saveSystem.writeSave(this.saveState);
      this.startChapter(next.id, false);
    } else {
      this.saveSystem.writeSave(this.saveState);
      this.returnToMenu();
      document.getElementById("credits-overlay")?.classList.add("active");
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this._handleGlobalKeys();
    if (this.mode === "playing") {
      this._updatePlaying(dt);
      this._renderPlaying();
    }
    this.input.endFrame();
    requestAnimationFrame((t) => this._loop(t));
  }

  _handleGlobalKeys() {
    if (this.ui.cinematicQueue.length > 0) {
      if (this.input.consumePress(["Space", "Enter"])) this.ui.advanceCinematic();
      if (this.input.consumePress(["Escape"])) this.ui.finishCinematics();
      return;
    }
    if (this.ui.dialogueQueue.length > 0) {
      if (this.input.consumePress(["Space", "Enter", "KeyE"])) this.ui.advanceDialogue();
      return;
    }
    if (this.input.consumePress(["Escape"])) {
      if (this.fullscreen?.justExitedFullscreen()) return;
      for (const modalId of ["credits-overlay", "settings-overlay", "chapters-overlay", "codex-overlay"]) {
        const el = document.getElementById(modalId);
        if (el && el.classList.contains("active")) {
          el.classList.remove("active");
          return;
        }
      }
      if (this.mode === "playing") this.togglePause();
      return;
    }
    if (this.input.consumePress(["KeyN"])) {
      this.toggleMute();
      return;
    }
    if (this.mode !== "playing" || this._isHardPaused()) return;

    if (this.input.consumePress(["KeyI"])) { this.ui.openCodex("inventory"); return; }
    if (this.input.consumePress(["KeyJ"])) { this.ui.openCodex("journal"); return; }
    if (this.input.consumePress(["KeyM"])) { this.ui.openCodex("map"); return; }
  }

  _getMaxAllowedEastX() {
    let maxX = this.chapterState.worldWidth - 75;
    for (const pr of this.chapterState.props) {
      if (pr.blocksEastUntilSolved && !pr.solved) {
        maxX = Math.min(maxX, pr.x - 48);
      }
    }
    return maxX;
  }

  _getFloorHeightAt(x, y, prevZ) {
    let floorZ = 0;
    for (const plat of this.chapterState.platforms || []) {
      if (x >= plat.x - plat.w / 2 && x <= plat.x + plat.w / 2 && Math.abs(y - plat.y) <= 46) {
        if (prevZ >= plat.zTop - 16) floorZ = Math.max(floorZ, plat.zTop);
      }
    }
    return floorZ;
  }

  _updatePlaying(dt) {
    this.ui.updateDialogue(dt);
    if (this._isHardPaused()) return;

    for (const k of Object.keys(this.abilityCooldowns)) {
      if (this.abilityCooldowns[k] > 0) this.abilityCooldowns[k] = Math.max(0, this.abilityCooldowns[k] - dt);
    }
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.player.hurtCooldown > 0) this.player.hurtCooldown = Math.max(0, this.player.hurtCooldown - dt);

    if (!this.ui.isBlockingOpen()) {
      const mv = this.input.getMovementVector();
      const targetMax = mv.running ? 345 : 210;
      const isCastingLocked = this.player.anim.locked && this.player.hurtCooldown <= 0.7;
      const targetVx = isCastingLocked ? 0 : (mv.x * targetMax);
      const targetVy = isCastingLocked ? 0 : (mv.y * targetMax * 0.52);

      // Real acceleration & friction (grounded momentum)
      const accel = 1950;
      const decel = 2500;
      const approach = (cur, tgt, rate) => {
        if (Math.abs(tgt - cur) <= rate * dt) return tgt;
        return cur + Math.sign(tgt - cur) * rate * dt;
      };

      this.player.vx = approach(this.player.vx, targetVx, Math.abs(mv.x) > 0.05 ? accel : decel);
      this.player.vy = approach(this.player.vy, targetVy, Math.abs(mv.y) > 0.05 ? accel : decel);

      const prevX = this.player.x;
      const prevY = this.player.y;
      let nextX = prevX + this.player.vx * dt;
      let nextY = prevY + this.player.vy * dt;

      // Enforce solid world boundaries & locked gate/river barriers
      const maxEast = this._getMaxAllowedEastX();
      if (nextX >= maxEast && this.player.vx > 0) {
        nextX = maxEast;
        this.player.vx = 0;
        const gate = this.chapterState.props.find((p) => p.blocksEastUntilSolved && !p.solved && Math.abs(p.x - maxEast) < 90);
        if (gate) this.ui.showToast(gate.blockedToast || "Path blocked — solve the mechanism first!");
      }
      if (nextX <= 75 && this.player.vx < 0) {
        nextX = 75;
        this.player.vx = 0;
      }
      if ((nextY <= 498 && this.player.vy < 0) || (nextY >= 622 && this.player.vy > 0)) {
        this.player.vy = 0;
      }
      nextX = Math.max(75, Math.min(maxEast, nextX));
      nextY = Math.max(498, Math.min(622, nextY));

      // Solid obstacle box collision (buildings/altars)
      for (const col of this.chapterState.colliders || []) {
        if (Math.abs(nextX - col.x) < col.hw && Math.abs(nextY - col.y) < col.hh) {
          if (Math.abs(prevX - col.x) >= col.hw) { nextX = prevX; this.player.vx = 0; }
          else { nextY = prevY; this.player.vy = 0; }
        }
      }
      this.player.x = nextX;
      this.player.y = nextY;

      // Update facing from intended movement even if pressed gently against a barrier
      if (Math.hypot(mv.x, mv.y) > 0.1) {
        if (Math.abs(mv.x) >= Math.abs(mv.y)) this.player.facing = mv.x >= 0 ? "right" : "left";
        else this.player.facing = mv.y < 0 ? "up" : "down";
      }

      // Jump, Gravity & Platform Landing Physics
      const wasGrounded = this.player.grounded;
      if ((this.input.consumePress(["Space"]) || this.input.consumeTouchAction("jump")) && this.player.grounded) {
        this.player.vz = 620;
        this.player.grounded = false;
        this.player.landingTimer = 0;
        this.player.flipX = (this.player.facing === "left");
        this.player.anim.play("auren_jump_rise", { force: true, lock: false });
        this.audio.playJump();
      }

      const prevZ = this.player.z;
      if (!this.player.grounded || this.player.vz > 0) {
        this.player.z += this.player.vz * dt;
        this.player.vz -= 1750 * dt;
      }
      const floorZ = this._getFloorHeightAt(this.player.x, this.player.y, prevZ);
      if (this.player.z <= floorZ) {
        this.player.z = floorZ;
        this.player.vz = 0;
        this.player.grounded = true;
        if (!wasGrounded) {
          this.player.landingTimer = 0.17;
          this.player.flipX = (this.player.facing === "left");
          this.player.anim.play("auren_land", { force: true, lock: false });
          this.audio.playLand();
        }
      } else {
        this.player.grounded = false;
      }
      if (this.player.landingTimer > 0) this.player.landingTimer = Math.max(0, this.player.landingTimer - dt);

      // Animation State Machine strictly driven by velocity, vertical state, and directional assets
      const speedMag = Math.hypot(this.player.vx, this.player.vy);
      if (!this.player.grounded && !this.player.anim.locked) {
        this.player.flipX = (this.player.facing === "left");
        this.player.anim.play(this.player.vz > 40 ? "auren_jump_rise" : "auren_fall");
      } else if (speedMag > 16 && !this.player.anim.locked) {
        this.player.landingTimer = 0;
        this.player.flipX = false; // Directional walk/run artwork already faces true direction
        const fast = Boolean(mv.running && speedMag > 25);
        if (Math.abs(this.player.vx) >= Math.abs(this.player.vy)) {
          const dir = this.player.vx >= 0 ? "right" : "left";
          this.player.facing = dir;
          this.player.anim.play(fast ? `auren_run_${dir}` : `auren_walk_${dir}`);
        } else {
          const dir = this.player.vy < 0 ? "up" : "down";
          this.player.facing = dir;
          this.player.anim.play(fast ? `auren_run_${dir}` : `auren_walk_${dir}`);
        }
      } else if (!this.player.anim.locked) {
        if (this.player.landingTimer > 0) {
          this.player.flipX = (this.player.facing === "left");
          this.player.anim.play("auren_land");
        } else {
          this.player.flipX = false;
          this.player.anim.play(`auren_idle_${this.player.facing || "down"}`);
        }
      } else {
        // Locked one-shot animations (abilities, pickup, interact, hurt) orient cleanly
        const dirLocked = this.player.anim.current;
        if (dirLocked === "auren_bloom_pulse" || dirLocked === "auren_pickup" || dirLocked === "auren_interact_clean" || dirLocked === "auren_memory_echo" || dirLocked === "auren_root_cast" || dirLocked === "auren_root_connection") {
          this.player.flipX = (this.player.facing === "left");
        } else {
          this.player.flipX = false;
        }
      }

      // Actions
      if (this.input.consumePress(["KeyE"]) || this.input.consumeTouchAction("interact")) this.triggerInteract();
      if (this.input.consumePress(["Digit1", "KeyQ"]) || this.input.consumeTouchAction("bloom")) this.triggerAbility("bloom");
      if (this.input.consumePress(["Digit2", "KeyF"]) || this.input.consumeTouchAction("echo")) this.triggerAbility("echo");
      if (this.input.consumePress(["Digit3", "KeyR"]) || this.input.consumeTouchAction("roots")) this.triggerAbility("roots");
      if (this.input.consumePress(["Digit4", "KeyP"]) || this.input.consumeTouchAction("pip")) this.triggerAbility("pip");

      // Collectibles (with Z-height check so elevated platform crystals require jumping!)
      for (const pr of this.chapterState.props) {
        if (pr.kind === "crystal" && !pr.collected) {
          const dz = Math.abs((pr.z || 0) - this.player.z);
          if (Math.hypot(pr.x - this.player.x, pr.y - this.player.y) < 64 && dz < 65) {
            pr.collected = true;
            this.audio.playCollect();
            this.vfx.spawnMemoryEcho(pr.x, pr.y - (pr.z || 0) - 20);
            this.saveState.crystals += 1;
            if (!this.saveState.collectedCrystalIds.includes(pr.id)) {
              this.saveState.collectedCrystalIds.push(pr.id);
            }
            this.saveSystem.writeSave(this.saveState);
            this.ui.showToast("+1 Memory Crystal");
          }
        }
      }

      // Chapter exit transition
      if (this.restorationRatio >= 0.99 && !this.chapterState.isEnding && this.player.x >= this.chapterState.exitX) {
        this._completeCurrentChapter();
        return;
      }
    }

    // Story-driven Pip companion state
    this.pip.bobPhase += dt * 3.0;
    const pipBroken = this.chapterState.id === "prologue" && !this.chapterState.props.find((p) => p.id === "pro_pip_bench")?.solved;
    if (pipBroken) {
      this.pip.x = 960;
      this.pip.y = 492;
      if (!this.pip.anim.locked) this.pip.anim.play("pip_damaged");
    } else {
      let targetPipX = this.player.x - (this.player.facing === "left" ? -64 : 64);
      let targetPipY = this.player.y - this.player.z - 118 + Math.sin(this.pip.bobPhase) * 8;
      if (this.pip.scanTimer > 0 && this.pip.targetProp) {
        this.pip.scanTimer -= dt;
        targetPipX = this.pip.targetProp.x;
        targetPipY = this.pip.targetProp.y - 112 + Math.sin(this.pip.bobPhase * 1.6) * 8;
      }
      const dxPip = targetPipX - this.pip.x;
      const dyPip = targetPipY - this.pip.y;
      this.pip.x += dxPip * Math.min(1, dt * 4.5);
      this.pip.y += dyPip * Math.min(1, dt * 4.5);
      if (!this.pip.anim.locked) {
        if (Math.abs(dxPip) > 16) {
          this.pip.anim.play(dxPip > 0 ? "pip_fly_right" : "pip_fly_left");
        } else {
          this.pip.anim.play("pip_hover");
        }
      }
    }

    // Subtle creature life: stationary breathers stay grounded; flying/hopping creatures roam gently
    for (const cr of this.chapterState.creatures) {
      cr.patrolPhase += dt * 1.2;
      const mobile = cr.anim.includes("hop") || cr.anim.includes("trot") || cr.anim.includes("sprite") || cr.anim.includes("butterfly");
      if (mobile) {
        cr.x = cr.originX + Math.sin(cr.patrolPhase) * 18;
        cr.facingLeft = Math.cos(cr.patrolPhase) < 0;
      } else {
        cr.x = cr.originX;
        cr.facingLeft = false;
      }
    }

    // Hollow Boss/Hazard Logic (Ch4 & Ch5): jumpable corruption shockwaves (paused during dialogue/cinematics)
    if (!this.ui.isBlockingOpen()) {
      const hollow = this.chapterState.npcs.find((n) => (n.isHostileAura || (n.isBoss && !n.purified)));
      if (hollow && this.player.x > hollow.x - 520) {
        if (hollow.anim === "hollow_emerge" && this.player.x > hollow.x - 360) {
          this.npcAnims.get(hollow.id)?.play("hollow_manifest", { force: true });
          hollow.anim = "hollow_manifest";
        }
        this.hollowPulseTimer += dt;
        if (this.hollowPulseTimer >= 4.0) {
          this.hollowPulseTimer = 0;
          this.vfx.spawnCorruptionWave(hollow.x, hollow.y);
          this.audio.playCorruptionPulse();
          this.hollowShockwave = { x: hollow.x, y: hollow.y, r: 24, maxR: 380 };
        }
      }
      if (this.hollowShockwave) {
        this.hollowShockwave.r += 240 * dt;
        const dist = Math.hypot(this.player.x - this.hollowShockwave.x, this.player.y - this.hollowShockwave.y);
        if (Math.abs(dist - this.hollowShockwave.r) < 22 && this.player.z < 28 && this.player.hurtCooldown <= 0) {
          this.player.hurtCooldown = 1.2;
          this.player.vx = Math.sign(this.player.x - this.hollowShockwave.x || -1) * 260;
          this.shakeTime = 0.25;
          this.audio.playHurt();
          this.player.flipX = false;
          this.player.anim.play("auren_hurt_only", { force: true, lock: true });
          this.ui.showToast("Jump [Space] over The Hollow's corruption wave!");
        }
        if (this.hollowShockwave.r >= this.hollowShockwave.maxR) this.hollowShockwave = null;
      }
    }

    // Update Animations & VFX
    if (this.audio.isPaused) this.audio.setPaused(false);
    this.player.anim.update(dt);
    // Synchronize realistic surface footsteps cleanly to actual foot contact frames (1 & 5)
    const pAnimName = this.player.anim.current;
    const pFrame = this.player.anim.frameIndex;
    const isLoco = pAnimName.startsWith("auren_walk_") || pAnimName.startsWith("auren_run_");
    if (this.player.grounded && isLoco && !this.player.anim.locked && Math.hypot(this.player.vx, this.player.vy) > 16) {
      if ((pAnimName !== this._lastStepAnim || pFrame !== this._lastStepFrame) && (pFrame === 1 || pFrame === 5)) {
        this.audio.playFootstep(this._getSurfaceAtPlayer(), pAnimName.startsWith("auren_run_"));
      }
    }
    this._lastStepAnim = pAnimName;
    this._lastStepFrame = pFrame;

    this.pip.anim.update(dt);
    for (const a of this.npcAnims.values()) a.update(dt);
    for (const a of this.creatureAnims.values()) a.update(dt);
    for (const a of this.propAnims.values()) a.update(dt);
    this.vfx.update(dt, this.vW, this.vH, this.restorationRatio, this.settings.vfxQuality);

    // Dead-Zone Gameplay Camera (zero unwanted scrolling or oscillation)
    let desiredCam = this.camX;
    if (this.camFocus && this.camFocus.timer > 0) {
      this.camFocus.timer -= dt;
      desiredCam = this.camFocus.x - this.vW * 0.5;
    } else {
      const leftBound = this.camX + this.vW * 0.36;
      const rightBound = this.camX + this.vW * 0.54;
      if (this.player.x < leftBound) desiredCam = this.player.x - this.vW * 0.36;
      else if (this.player.x > rightBound) desiredCam = this.player.x - this.vW * 0.54;
    }
    desiredCam = Math.max(0, Math.min(Math.max(0, this.chapterState.worldWidth - this.vW), desiredCam));
    this.camX += (desiredCam - this.camX) * (1 - Math.exp(-8 * dt));

    const prompt = this._nearestInteractive();
    this.ui.updateHUD(this.chapterState, this.restorationRatio, this.saveState, prompt ? prompt.label : null);
  }

  _drawParallaxImageTiled(img, ratio, yOffset = 0, drawH = null, alpha = 1) {
    if (!img) return;
    const hUse = drawH || this.vH;
    const scale = hUse / img.height;
    const tileW = img.width * scale;
    const scroll = this.camX * ratio;
    const firstIdx = Math.floor(scroll / tileW) - 1;
    const lastIdx = Math.ceil((scroll + this.vW) / tileW) + 1;
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    for (let idx = firstIdx; idx <= lastIdx; idx++) {
      const dx = idx * tileW - scroll;
      const flip = Math.abs(idx) % 2 === 1;
      this.ctx.save();
      if (flip) {
        this.ctx.translate(dx + tileW, yOffset);
        this.ctx.scale(-1, 1);
        this.ctx.drawImage(img, 0, 0, tileW + 1.5, hUse);
      } else {
        this.ctx.drawImage(img, dx, yOffset, tileW + 1.5, hUse);
      }
      this.ctx.restore();
    }
    this.ctx.restore();
  }

  // 1:1 World-Anchored Cohesive Terrain (Seamless path + ground bands, zero checkerboard)
  _drawWorldTerrain() {
    const ctx = this.ctx;
    const groundTop = 472;
    const tileSize = 128;

    const baseKey = (this.restorationRatio >= 0.72 && this.chapterState.restoredTileKey)
      ? this.chapterState.restoredTileKey
      : (this.chapterState.terrainTileKey || "snow");
    const pathKey = this.chapterState.pathTileKey || "stone_path";
    const baseTiles = this.manifest.tiles?.[baseKey] || [];
    const pathTiles = this.manifest.tiles?.[pathKey] || [];

    const startCol = Math.max(0, Math.floor(this.camX / tileSize) - 1);
    const endCol = Math.ceil((this.camX + this.vW) / tileSize) + 1;

    const drawSeamlessTile = (img, sx, sy, w, h, flip) => {
      if (!img) return;
      ctx.save();
      if (flip) {
        ctx.translate(sx + w, sy);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, w + 2, h + 2);
      } else {
        ctx.drawImage(img, sx, sy, w + 2, h + 2);
      }
      ctx.restore();
    };

    for (let col = startCol; col <= endCol; col++) {
      const wx = col * tileSize;
      const sx = wx - this.camX;
      const flip = Math.abs(col) % 2 === 1;

      // Continuous base ground across both rows (mirrored alternating cols for zero edge seams)
      const bImg = baseTiles.length ? this.loader.get(baseTiles[0]) : null;
      if (bImg) {
        drawSeamlessTile(bImg, sx, groundTop, tileSize, tileSize, flip);
        drawSeamlessTile(bImg, sx, groundTop + tileSize, tileSize, tileSize, !flip);
      } else {
        ctx.fillStyle = this.chapterState.isUnderground ? "#1b1a29" : "#25394d";
        ctx.fillRect(sx, groundTop, tileSize + 2, 260);
      }

      // Continuous central stone/root walking lane (row 0 band) blended cleanly
      const pImg = pathTiles.length ? this.loader.get(pathTiles[0]) : null;
      if (pImg) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        drawSeamlessTile(pImg, sx, groundTop + 26, tileSize, 96, flip);
        ctx.restore();
      }
    }

    // Blended Silverstream river channel overlay (soft curved bank edges instead of sharp tile rectangle cutouts)
    const gap = this.chapterState.waterGap;
    if (gap) {
      const gx0 = gap.x0 - this.camX;
      const gx1 = gap.x1 - this.camX;
      const gw = gx1 - gx0;
      if (gx1 > -40 && gx0 < this.vW + 40) {
        const gateOpened = this.chapterState.props.some((p) => p.id === "ch2_water_gate" && p.solved);
        const flowing = gateOpened || this.restorationRatio >= 0.65;
        ctx.save();
        const bankGrad = ctx.createLinearGradient(gx0, 0, gx1, 0);
        bankGrad.addColorStop(0, "rgba(25, 58, 78, 0)");
        bankGrad.addColorStop(0.16, flowing ? "rgba(24, 96, 132, 0.94)" : "rgba(116, 162, 188, 0.90)");
        bankGrad.addColorStop(0.5, flowing ? "rgba(32, 128, 168, 0.96)" : "rgba(148, 192, 214, 0.94)");
        bankGrad.addColorStop(0.84, flowing ? "rgba(24, 96, 132, 0.94)" : "rgba(116, 162, 188, 0.90)");
        bankGrad.addColorStop(1, "rgba(25, 58, 78, 0)");
        ctx.fillStyle = bankGrad;
        ctx.fillRect(gx0, groundTop, gw, 260);

        const tPhase = performance.now() * 0.0022;
        ctx.strokeStyle = flowing ? "rgba(182, 238, 255, 0.36)" : "rgba(235, 248, 255, 0.42)";
        ctx.lineWidth = 2;
        for (let r = 0; r < 5; r++) {
          const ry = groundTop + 34 + r * 36;
          const rx = gx0 + gw * 0.22 + Math.sin(tPhase + r) * 14;
          const rw = gw * 0.54;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.quadraticCurveTo(rx + rw * 0.5, ry + (flowing ? Math.cos(tPhase + r) * 5 : 2), rx + rw, ry);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Soft feathered blends at top horizon & path edges so zero sharp tile lines remain
    const topFeather = ctx.createLinearGradient(0, groundTop - 22, 0, groundTop + 36);
    topFeather.addColorStop(0, "rgba(19, 30, 46, 0)");
    topFeather.addColorStop(0.55, this.chapterState.isUnderground ? "rgba(18, 16, 30, 0.72)" : "rgba(25, 40, 58, 0.45)");
    topFeather.addColorStop(1, "rgba(19, 30, 46, 0)");
    ctx.fillStyle = topFeather;
    ctx.fillRect(0, groundTop - 22, this.vW, 58);

    const botFeather = ctx.createLinearGradient(0, 578, 0, 720);
    botFeather.addColorStop(0, "rgba(12, 18, 28, 0)");
    botFeather.addColorStop(1, this.chapterState.isUnderground ? "rgba(10, 9, 18, 0.92)" : "rgba(12, 20, 32, 0.86)");
    ctx.fillStyle = botFeather;
    ctx.fillRect(0, 578, this.vW, 142);
  }

  _renderPlaying() {
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;

    ctx.clearRect(0, 0, cw, ch);

    // Paint cohesive Elaria sky-to-earth backdrop across the full backing canvas
    // so any aspect-ratio letterboxing blends naturally with the current chapter.
    const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
    if (this.chapterState.isUnderground) {
      bgGrad.addColorStop(0, "#0b0915");
      bgGrad.addColorStop(0.5, "#151226");
      bgGrad.addColorStop(1, "#090811");
    } else if (this.restorationRatio >= 0.72 || this.chapterState.isEnding) {
      bgGrad.addColorStop(0, "#1c334d");
      bgGrad.addColorStop(0.5, "#182b3e");
      bgGrad.addColorStop(1, "#0b141e");
    } else {
      bgGrad.addColorStop(0, "#111c2c");
      bgGrad.addColorStop(0.5, "#192a40");
      bgGrad.addColorStop(1, "#0b121c");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.beginPath();
    ctx.rect(this.viewOffsetX, this.viewOffsetY, this.vW * this.renderScale, this.vH * this.renderScale);
    ctx.clip();
    ctx.translate(this.viewOffsetX, this.viewOffsetY);
    ctx.scale(this.renderScale, this.renderScale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (this.shakeTime > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);

    // 1. Distant Sky & Horizon Scenery (strictly behind y=490, zero mirrored single-backdrops)
    const bgDef = this.manifest.backgrounds[this.chapterState.backdropKey];
    if (this.chapterState.backdropType === "parallax" && bgDef) {
      this._drawParallaxImageTiled(this.loader.get(bgDef.sky), 0.12, 0, 520);
      this._drawParallaxImageTiled(this.loader.get(bgDef.mid), 0.28, 12, 480, 0.85);
    } else if (typeof bgDef === "string") {
      const img = this.loader.get(bgDef);
      if (img) {
        // Single un-mirrored panoramic vista spanning viewport cleanly without twin-mirroring
        const drawH = 545;
        const sc = Math.max((this.vW * 1.18) / img.width, drawH / img.height);
        const dw = img.width * sc;
        const dh = img.height * sc;
        const maxShift = Math.max(0, dw - this.vW);
        const worldSpan = Math.max(1, this.chapterState.worldWidth - this.vW);
        const bgX = -maxShift * (this.camX / worldSpan);
        ctx.drawImage(img, bgX, Math.min(0, (drawH - dh) * 0.4), dw, dh);
      }
    }

    // Atmospheric distance haze separating backdrop from 1:1 playable terrain
    const haze = ctx.createLinearGradient(0, 320, 0, 495);
    haze.addColorStop(0, "rgba(20, 32, 48, 0)");
    haze.addColorStop(1, this.chapterState.isUnderground ? "rgba(16, 14, 26, 0.68)" : "rgba(205, 224, 240, 0.26)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 320, this.vW, 175);

    // 2. 1:1 World-Space Ground Terrain (Moves 1:1 with camX!)
    this._drawWorldTerrain();

    // 3. Elevated Jumpable Platforms (1:1 World Space)
    for (const plat of this.chapterState.platforms || []) {
      const sx = plat.x - this.camX;
      const img = this.loader.get(plat.image);
      if (img) {
        ctx.drawImage(img, sx - plat.w / 2, plat.y - plat.zTop - 22, plat.w, plat.zTop + 26);
      }
    }

    // 4. Depth-Sorted World Entities (1:1 World Space)
    const drawables = [];

    for (const pr of this.chapterState.props) {
      if (pr.collected) continue;
      drawables.push({
        y: pr.y,
        draw: () => {
          const sx = pr.x - this.camX;
          if (sx < -420 || sx > this.vW + 420) return;
          if (pr.anim && this.propAnims.has(pr.id)) {
            this.propAnims.get(pr.id).draw(ctx, sx, pr.y - (pr.z || 0), pr.scale || 0.25, false, 1);
            return;
          }
          let imgPath = (pr.solved || pr.opened) && pr.restoredImage ? pr.restoredImage : pr.image;
          if (pr.kind === "restoration_flora") {
            const triggerSolved = pr.restoredWhenPropSolved && this.chapterState.props.some((p) => p.id === pr.restoredWhenPropSolved && p.solved);
            if ((triggerSolved || this.restorationRatio >= 0.80) && pr.restoredImage) imgPath = pr.restoredImage;
            else if (this.restorationRatio >= 0.35 && pr.thawingImage) imgPath = pr.thawingImage;
          }
          const img = this.loader.get(imgPath);
          if (!img) return;
          const dw = img.width * (pr.scale || 0.4);
          const dh = img.height * (pr.scale || 0.4);
          if (pr.kind === "decor" && pr.id && (pr.id.includes("cottage") || pr.id.includes("workshop") || pr.id.includes("house") || pr.id.includes("mill") || pr.id.includes("shrine"))) {
            ctx.save();
            ctx.fillStyle = "rgba(18, 28, 42, 0.35)";
            ctx.beginPath();
            ctx.ellipse(sx, pr.y + 6, dw * 0.44, 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.drawImage(img, sx - dw / 2, pr.y - (pr.z || 0) - dh * 0.88, dw, dh);
        }
      });
    }

    for (const npc of this.chapterState.npcs) {
      if (!this._isNpcVisible(npc)) continue;
      drawables.push({
        y: npc.y,
        draw: () => {
          const sx = npc.x - this.camX;
          if (sx < -300 || sx > this.vW + 300) return;
          ctx.save();
          ctx.fillStyle = "rgba(0,0,0,0.32)";
          ctx.beginPath();
          ctx.ellipse(sx, npc.y + 4, 34, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          const isStaticPortraitBody = npc.anim === "maeve_fullbody" || npc.anim === "bran_fullbody";
          const faceLeft = isStaticPortraitBody ? false : (npc.x > this.player.x);
          this.npcAnims.get(npc.id)?.draw(ctx, sx, npc.y, 1, faceLeft, 1, npc.targetHeight || 185);
        }
      });
    }

    for (const cr of this.chapterState.creatures) {
      drawables.push({
        y: cr.y,
        draw: () => {
          const sx = cr.x - this.camX;
          if (sx < -200 || sx > this.vW + 200) return;
          ctx.save();
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          ctx.beginPath();
          ctx.ellipse(sx, cr.y + 3, 22, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          this.creatureAnims.get(cr.id)?.draw(ctx, sx, cr.y, 1, Boolean(cr.facingLeft), 1, cr.targetHeight || 62);
        }
      });
    }

    // Player (Auren)
    drawables.push({
      y: this.player.y,
      draw: () => {
        const sx = this.player.x - this.camX;
        const floorZ = this._getFloorHeightAt(this.player.x, this.player.y, this.player.z);
        const heightAboveFloor = Math.max(0, this.player.z - floorZ);
        const shadowScale = Math.max(0.45, 1 - heightAboveFloor / 220);
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.36)";
        ctx.beginPath();
        ctx.ellipse(sx, this.player.y - floorZ + 4, 32 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        const curAnim = this.player.anim.current;
        let aurenTargetH = 175;
        if (curAnim === "auren_run_left" || curAnim === "auren_run_right") aurenTargetH = 158;
        else if (curAnim === "auren_run_up" || curAnim === "auren_run_down") aurenTargetH = 166;
        else if (curAnim === "auren_jump" || curAnim === "auren_jump_rise" || curAnim === "auren_fall" || curAnim === "auren_land") aurenTargetH = 178;
        else if (curAnim === "auren_bloom_pulse") aurenTargetH = 184;
        else if (curAnim === "auren_root_connection" || curAnim === "auren_root_cast" || curAnim === "auren_memory_echo" || curAnim === "auren_interact_clean") aurenTargetH = 175;
        this.player.anim.draw(ctx, sx, this.player.y - this.player.z, 1, this.player.flipX, 1, aurenTargetH);
      }
    });

    // Pip
    drawables.push({
      y: this.pip.y + 60,
      draw: () => {
        const sx = this.pip.x - this.camX;
        this.pip.anim.draw(ctx, sx, this.pip.y, 1, false, 1, 70);
      }
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // Hollow Corruption Shockwave Ring
    if (this.hollowShockwave) {
      ctx.save();
      ctx.strokeStyle = "#B663E6";
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.85 * (1 - this.hollowShockwave.r / this.hollowShockwave.maxR);
      ctx.beginPath();
      ctx.ellipse(this.hollowShockwave.x - this.camX, this.hollowShockwave.y, this.hollowShockwave.r, this.hollowShockwave.r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. World VFX & Exit Indicator
    this.vfx.drawWorldVFX(ctx, this.camX);

    if (this.restorationRatio >= 0.99 && !this.chapterState.isEnding) {
      const ex = this.chapterState.exitX - this.camX;
      ctx.save();
      ctx.fillStyle = "rgba(163, 206, 73, 0.95)";
      ctx.font = "bold 16px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("NEXT CHAPTER →", Math.min(this.vW - 95, ex), 465);
      ctx.restore();
    }

    // 6. Subtle Foreground Framing & Atmospheric Weather
    if (this.chapterState.backdropType === "parallax" && bgDef && bgDef.foreground) {
      this._drawParallaxImageTiled(this.loader.get(bgDef.foreground), 1.12, 0, this.vH, 0.55);
    }

    if (this.restorationRatio > 0.25) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = `rgba(229, 168, 35, ${this.restorationRatio * 0.12})`;
      ctx.fillRect(0, 0, this.vW, this.vH);
      ctx.restore();
    }

    this.vfx.drawWeather(ctx, this.restorationRatio, this.settings.vfxQuality, this.chapterState.isUnderground);
    ctx.restore();

    // Soft feathered frame edges when letterboxed on taller/narrower aspect ratios
    if (this.viewOffsetY > 2) {
      const featherPx = Math.min(28, Math.max(10, Math.round(this.viewOffsetY * 0.4)));
      const topEdge = ctx.createLinearGradient(0, this.viewOffsetY, 0, this.viewOffsetY + featherPx);
      topEdge.addColorStop(0, "rgba(11, 18, 28, 0.88)");
      topEdge.addColorStop(1, "rgba(11, 18, 28, 0)");
      ctx.fillStyle = topEdge;
      ctx.fillRect(0, this.viewOffsetY, cw, featherPx);

      const botY = this.viewOffsetY + this.vH * this.renderScale;
      const botEdge = ctx.createLinearGradient(0, botY - featherPx, 0, botY);
      botEdge.addColorStop(0, "rgba(11, 18, 28, 0)");
      botEdge.addColorStop(1, "rgba(11, 18, 28, 0.92)");
      ctx.fillStyle = botEdge;
      ctx.fillRect(0, botY - featherPx, cw, featherPx);
    }
  }
};

window.addEventListener("DOMContentLoaded", () => {
  window.WTG_GAME = new window.WTG.Game();
});
