window.WTG = window.WTG || {};

window.WTG.UIManager = class UIManager {
  constructor(manifest, storyData, audio, saveSystem, gameCallbacks) {
    this.manifest = manifest;
    this.story = storyData;
    this.audio = audio;
    this.saveSystem = saveSystem;
    this.cb = gameCallbacks;

    this.dialogueQueue = [];
    this.dialogueOnDone = null;
    this.currentFullText = "";
    this.typedChars = 0;
    this.typeTimer = 0;
    this.dialogueLockUntil = 0;

    this.cinematicQueue = [];
    this.cinematicOnDone = null;
    this.activeCodexTab = "inventory";
    this.recentToasts = new Map();
    this._lastSeedSig = null;
    this._lastPrompt = undefined;

    this._initStaticIcons();
    this._bindEvents();
  }

  _initStaticIcons() {
    const M = this.manifest;
    const menuOverlay = document.getElementById("main-menu-overlay");
    if (menuOverlay && M.ui.title_art) {
      menuOverlay.style.backgroundImage = `url("${M.ui.title_art}")`;
    }
    const setSrc = (id, src) => {
      const el = document.getElementById(id);
      if (el && src) el.src = src;
    };
    setSrc("hud-seed-emblem", M.ui.icons_and_states[15]); // Heartwood Heart
    setSrc("hud-crystal-icon", M.ui.icons_and_states[11]); // Memory Crystal
    setSrc("hud-img-pause", M.ui.hud_controls[20]);
    setSrc("hud-img-map", M.ui.hud_controls[21]);
    setSrc("hud-img-bag", M.ui.hud_controls[22]);
    setSrc("hud-img-log", M.ui.hud_controls[23]);
    setSrc("icon-ability-bloom", M.ui.hud_controls[5]);
    setSrc("icon-ability-echo", M.ui.hud_controls[6]);
    setSrc("icon-ability-roots", M.ui.hud_controls[7]);
    setSrc("icon-ability-pip", M.ui.hud_controls[8]);
    setSrc("touch-img-interact", M.ui.hud_controls[4]);
    setSrc("touch-img-bloom", M.ui.hud_controls[5]);
    setSrc("touch-img-echo", M.ui.hud_controls[6]);
    setSrc("touch-img-roots", M.ui.hud_controls[7]);
    setSrc("touch-img-pip", M.ui.hud_controls[8]);
    setSrc("dialogue-portrait-border", M.ui.dialogue[0]);
    const joyRing = document.getElementById("touch-joystick-ring");
    if (joyRing && M.ui.hud_controls[0]) {
      joyRing.style.backgroundImage = `url("${M.ui.hud_controls[0]}")`;
    }
  }

  _bindEvents() {
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio.playUiClick();
        document.getElementById(btn.getAttribute("data-close"))?.classList.remove("active");
      });
    });

    document.getElementById("btn-continue")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.cb.onContinue();
    });
    document.getElementById("btn-new-game")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.cb.onNewGame();
    });
    document.getElementById("btn-chapters")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.openChapterSelect();
    });
    document.getElementById("btn-settings")?.addEventListener("click", () => {
      this.audio.playUiClick();
      document.getElementById("settings-overlay")?.classList.add("active");
    });
    document.getElementById("btn-credits")?.addEventListener("click", () => {
      this.audio.playUiClick();
      document.getElementById("credits-overlay")?.classList.add("active");
    });
    ["btn-menu-fullscreen", "btn-pause-fullscreen", "btn-settings-fullscreen"].forEach((id) => {
      document.getElementById(id)?.addEventListener("click", () => {
        this.audio.playUiClick();
        this.cb.onToggleFullscreen?.();
      });
    });

    // HUD buttons
    document.getElementById("hud-btn-mute")?.addEventListener("click", () => {
      this.cb.onToggleMute?.();
      this.audio.playUiClick();
    });
    document.getElementById("hud-btn-pause")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.cb.onTogglePause();
    });
    document.getElementById("hud-btn-inventory")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.openCodex("inventory");
    });
    document.getElementById("hud-btn-journal")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.openCodex("journal");
    });
    document.getElementById("hud-btn-map")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.openCodex("map");
    });

    document.querySelectorAll(".ability-slot").forEach((slot) => {
      slot.addEventListener("click", () => {
        this.cb.onUseAbility(slot.getAttribute("data-ability"));
      });
    });

    // Pause buttons
    document.getElementById("btn-resume")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.cb.onTogglePause();
    });
    document.getElementById("btn-pause-inv")?.addEventListener("click", () => {
      this.audio.playUiClick();
      document.getElementById("pause-overlay")?.classList.remove("active");
      this.openCodex("inventory");
    });
    document.getElementById("btn-pause-map")?.addEventListener("click", () => {
      this.audio.playUiClick();
      document.getElementById("pause-overlay")?.classList.remove("active");
      this.openCodex("map");
    });
    document.getElementById("btn-pause-settings")?.addEventListener("click", () => {
      this.audio.playUiClick();
      document.getElementById("settings-overlay")?.classList.add("active");
    });
    document.getElementById("btn-return-menu")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.cb.onReturnToMenu();
    });

    // Codex tabs
    document.querySelectorAll(".codex-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        this.audio.playUiClick();
        this.activeCodexTab = tab.getAttribute("data-tab");
        this.renderCodex();
      });
    });

    // Dialogue & Cinematics
    document.getElementById("dialogue-overlay")?.addEventListener("click", () => {
      this.advanceDialogue();
    });
    document.getElementById("btn-cinematic-next")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.advanceCinematic();
    });
    document.getElementById("btn-cinematic-skip")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.finishCinematics();
    });

    // Settings inputs
    const bindRange = (id, valId, key) => {
      const inp = document.getElementById(id);
      const valEl = document.getElementById(valId);
      if (!inp) return;
      inp.addEventListener("input", () => {
        const v = Number(inp.value);
        if (valEl) valEl.textContent = `${v}%`;
        this.cb.onUpdateSetting(key, v);
      });
    };
    bindRange("opt-master-vol", "val-master-vol", "masterVol");
    bindRange("opt-music-vol", "val-music-vol", "musicVol");
    bindRange("opt-voice-vol", "val-voice-vol", "voiceVol");
    bindRange("opt-sfx-vol", "val-sfx-vol", "sfxVol");
    bindRange("opt-amb-vol", "val-amb-vol", "ambVol");

    document.getElementById("opt-mute-audio")?.addEventListener("change", (e) => {
      this.cb.onUpdateSetting("muted", e.target.checked);
    });

    document.getElementById("opt-vfx-quality")?.addEventListener("change", (e) => {
      this.cb.onUpdateSetting("vfxQuality", e.target.value);
    });
    document.getElementById("opt-touch-mode")?.addEventListener("change", (e) => {
      this.cb.onUpdateSetting("touchMode", e.target.value);
    });
    document.getElementById("opt-subtitles")?.addEventListener("change", (e) => {
      this.cb.onUpdateSetting("subtitles", e.target.checked);
    });
    document.getElementById("btn-reset-save")?.addEventListener("click", () => {
      this.audio.playUiClick();
      this.cb.onResetSave();
      this.showToast("Saved journey reset.");
    });

    // Prevent Space jump or Enter from re-triggering pointer-clicked or HUD buttons during gameplay
    document.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (e.detail !== 0 || btn.closest("#hud-layer")) btn.blur();
      });
    });
  }

  updateFullscreenUI(isFullscreen, isSupported = true) {
    const label = isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen";
    document.querySelectorAll(".fullscreen-toggle-btn").forEach((btn) => {
      btn.classList.toggle("is-fullscreen", Boolean(isFullscreen));
      btn.classList.toggle("fs-unsupported", !isSupported && !isFullscreen);
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-pressed", String(Boolean(isFullscreen)));
      btn.title = isSupported ? `${label} (F11)` : "Fullscreen unavailable in this browser";
      const lblEl = btn.querySelector(".fs-btn-label");
      if (lblEl) lblEl.textContent = label;
    });
  }

  setLoadingProgress(done, total, statusText) {
    const pct = Math.min(100, Math.round((done / Math.max(1, total)) * 100));
    const fill = document.getElementById("loading-bar-fill");
    const st = document.getElementById("loading-status");
    if (fill) fill.style.width = `${pct}%`;
    if (st) st.textContent = statusText || `Loading ${pct}% (${done}/${total})`;
  }

  hideLoadingShowMenu(saveState) {
    document.getElementById("loading-overlay")?.classList.remove("active");
    this.showMainMenu(saveState);
  }

  showMainMenu(saveState) {
    this.audio.stopVoice();
    document.getElementById("hud-layer")?.classList.add("hidden");
    document.getElementById("pause-overlay")?.classList.remove("active");
    document.getElementById("codex-overlay")?.classList.remove("active");
    document.getElementById("cinematic-overlay")?.classList.remove("active");
    document.getElementById("dialogue-overlay")?.classList.add("hidden");

    const contBtn = document.getElementById("btn-continue");
    const contSub = document.getElementById("continue-sub");
    if (contBtn && contSub) {
      contBtn.disabled = !saveState.hasSave;
      if (saveState.hasSave) {
        const ch = this.story.CHAPTERS.find((c) => c.id === saveState.currentChapterId);
        contSub.textContent = ch ? `${ch.tag}: ${ch.title}` : "Resume Saved Journey";
      } else {
        contSub.textContent = "No Saved Journey";
      }
    }
    document.getElementById("main-menu-overlay")?.classList.add("active");
  }

  enterGameplayUI() {
    document.getElementById("main-menu-overlay")?.classList.remove("active");
    document.getElementById("chapters-overlay")?.classList.remove("active");
    document.getElementById("pause-overlay")?.classList.remove("active");
    document.getElementById("hud-layer")?.classList.remove("hidden");
  }

  applySettingsUI(settings, isTouchDevice) {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal("opt-master-vol", settings.masterVol);
    setVal("opt-music-vol", settings.musicVol ?? 68);
    setVal("opt-voice-vol", settings.voiceVol ?? 90);
    setVal("opt-sfx-vol", settings.sfxVol);
    setVal("opt-amb-vol", settings.ambVol);
    setVal("opt-vfx-quality", settings.vfxQuality);
    setVal("opt-touch-mode", settings.touchMode);
    const muteBox = document.getElementById("opt-mute-audio");
    if (muteBox) muteBox.checked = !!settings.muted;
    const muteBtn = document.getElementById("hud-btn-mute");
    if (muteBtn) muteBtn.classList.toggle("is-muted", !!settings.muted);
    const sub = document.getElementById("opt-subtitles");
    if (sub) sub.checked = !!settings.subtitles;
    const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    setTxt("val-master-vol", `${settings.masterVol}%`);
    setTxt("val-music-vol", `${settings.musicVol ?? 68}%`);
    setTxt("val-voice-vol", `${settings.voiceVol ?? 90}%`);
    setTxt("val-sfx-vol", `${settings.sfxVol}%`);
    setTxt("val-amb-vol", `${settings.ambVol}%`);

    const mc = document.getElementById("mobile-controls");
    const abBar = document.getElementById("hud-ability-bar");
    const isNarrowTouch = window.innerWidth <= 920 && isTouchDevice;
    const show = settings.touchMode === "on" || (settings.touchMode === "auto" && (isTouchDevice || isNarrowTouch));
    if (mc) mc.classList.toggle("hidden", !show);
    if (abBar) abBar.classList.toggle("hidden", show);
  }

  updateHUD(chapterDef, restorationRatio, saveState, activePrompt) {
    const chEl = document.getElementById("hud-chapter-label");
    const objEl = document.getElementById("hud-objective-text");
    const fillEl = document.getElementById("hud-restoration-fill");
    const txtEl = document.getElementById("hud-restoration-text");
    const cryEl = document.getElementById("hud-crystal-count");

    const chTxt = `${chapterDef.tag}: ${chapterDef.title}`;
    if (chEl && chEl.textContent !== chTxt) chEl.textContent = chTxt;
    if (objEl && objEl.textContent !== chapterDef.objective) objEl.textContent = chapterDef.objective;
    const pct = Math.round(restorationRatio * 100);
    const pctW = `${pct}%`;
    if (fillEl && fillEl.style.width !== pctW) fillEl.style.width = pctW;
    const resTxt = `${pct}% Restored`;
    if (txtEl && txtEl.textContent !== resTxt) txtEl.textContent = resTxt;
    const cryTxt = String(saveState.crystals || 0);
    if (cryEl && cryEl.textContent !== cryTxt) cryEl.textContent = cryTxt;

    const seedSig = (saveState.seeds || []).join(",");
    const seedsRow = document.getElementById("hud-seeds-row");
    if (seedsRow && seedSig !== this._lastSeedSig) {
      this._lastSeedSig = seedSig;
      seedsRow.innerHTML = "";
      for (const s of this.story.SEEDS_META) {
        const div = document.createElement("div");
        const owned = saveState.seeds.includes(s.id);
        div.className = `hud-seed-pip ${owned ? "collected" : ""}`;
        div.title = `${s.name} (${owned ? "Recovered" : "Missing"})`;
        const img = document.createElement("img");
        img.src = s.icon;
        img.alt = s.name;
        div.appendChild(img);
        seedsRow.appendChild(div);
      }
    }

    if (activePrompt !== this._lastPrompt) {
      this._lastPrompt = activePrompt;
      const promptEl = document.getElementById("interact-prompt");
      const promptTxt = document.getElementById("prompt-action-text");
      if (promptEl && promptTxt) {
        if (activePrompt) {
          promptEl.classList.remove("hidden");
          promptTxt.textContent = activePrompt;
        } else {
          promptEl.classList.add("hidden");
        }
      }
    }
  }

  openChapterSelect() {
    const grid = document.getElementById("chapter-cards-grid");
    const saveState = this.cb.getSaveState();
    if (!grid) return;
    grid.innerHTML = "";
    for (const ch of this.story.CHAPTERS) {
      const unlocked = saveState.unlockedChapters.includes(ch.id);
      const completed = saveState.completedChapters.includes(ch.id);
      const card = document.createElement("div");
      card.className = `chapter-card ${unlocked ? "" : "locked"}`;
      card.innerHTML = `
        <img src="${ch.cardImage}" alt="${ch.title}" />
        <div class="chapter-card-meta">
          <div class="chapter-card-tag">${ch.tag}${completed ? " • COMPLETED" : unlocked ? "" : " • LOCKED"}</div>
          <div class="chapter-card-name">${ch.title}</div>
          <div class="chapter-card-desc">${ch.summary}</div>
        </div>
      `;
      if (unlocked) {
        card.addEventListener("click", () => {
          this.audio.playUiClick();
          this.cb.onStartChapter(ch.id);
        });
      }
      grid.appendChild(card);
    }
    document.getElementById("chapters-overlay")?.classList.add("active");
  }

  openCodex(tabName = "inventory") {
    this.activeCodexTab = tabName;
    this.renderCodex();
    document.getElementById("codex-overlay")?.classList.add("active");
  }

  renderCodex() {
    document.querySelectorAll(".codex-tab").forEach((t) => {
      t.classList.toggle("active", t.getAttribute("data-tab") === this.activeCodexTab);
    });
    const body = document.getElementById("codex-body");
    const save = this.cb.getSaveState();
    if (!body) return;

    if (this.activeCodexTab === "inventory") {
      let html = `<h3 style="margin-top:0;font-family:var(--font-display)">Five Ancient Seeds (${save.seeds.length}/5)</h3><div class="codex-grid">`;
      for (const s of this.story.SEEDS_META) {
        const owned = save.seeds.includes(s.id);
        html += `
          <div class="codex-item ${owned ? "" : "locked"}">
            <img src="${s.art || s.icon}" alt="${s.name}" />
            <div class="codex-item-name">${s.name}</div>
            <div class="codex-item-desc">${owned ? s.desc : `Found in ${s.chapter}`}</div>
          </div>`;
      }
      html += `</div><h3 style="font-family:var(--font-display)">Story Artifacts &amp; Collectibles</h3><div class="codex-grid">`;
      for (const a of this.story.ARTIFACTS_META) {
        const owned = save.artifacts.includes(a.id);
        html += `
          <div class="codex-item ${owned ? "" : "locked"}">
            <img src="${a.art || a.icon}" alt="${a.name}" />
            <div class="codex-item-name">${a.name}</div>
            <div class="codex-item-desc">${owned ? a.desc : "Not yet discovered"}</div>
          </div>`;
      }
      html += `
        <div class="codex-item">
          <img src="${this.manifest.ui.icons_and_states[11]}" alt="Memory Crystals" />
          <div class="codex-item-name">Memory Crystals: ${save.crystals}</div>
          <div class="codex-item-desc">Crystallized fragments of Elaria's warmth.</div>
        </div></div>`;
      body.innerHTML = html;
    } else if (this.activeCodexTab === "journal") {
      let html = "";
      for (const entry of [...save.journalEntries].reverse()) {
        html += `<div class="journal-entry"><h4>${entry.title}</h4><p>${entry.body}</p></div>`;
      }
      body.innerHTML = html || "<p>No journal entries recorded yet.</p>";
    } else {
      let html = `<div class="chapter-cards-grid">`;
      for (const ch of this.story.CHAPTERS) {
        const unlocked = save.unlockedChapters.includes(ch.id);
        const completed = save.completedChapters.includes(ch.id);
        html += `
          <div class="chapter-card ${unlocked ? "" : "locked"}" data-jump="${ch.id}">
            <img src="${ch.cardImage}" alt="${ch.title}" />
            <div class="chapter-card-meta">
              <div class="chapter-card-tag">${ch.tag}${completed ? " • RESTORED" : unlocked ? " • TRAVEL" : " • LOCKED"}</div>
              <div class="chapter-card-name">${ch.title}</div>
            </div>
          </div>`;
      }
      html += `</div>`;
      body.innerHTML = html;
      body.querySelectorAll("[data-jump]").forEach((el) => {
        const id = el.getAttribute("data-jump");
        if (save.unlockedChapters.includes(id)) {
          el.addEventListener("click", () => {
            this.audio.playUiClick();
            document.getElementById("codex-overlay")?.classList.remove("active");
            this.cb.onStartChapter(id);
          });
        }
      });
    }
  }

  showToast(message) {
    const container = document.getElementById("toast-container");
    if (!container || !message) return;
    const now = performance.now();
    const lastAt = this.recentToasts.get(message);
    if (lastAt !== undefined && now - lastAt < 2500) return;
    this.recentToasts.set(message, now);
    while (container.children.length >= 3) {
      container.firstElementChild?.remove();
    }
    const div = document.createElement("div");
    div.className = "toast-item";
    div.textContent = message;
    container.appendChild(div);
    setTimeout(() => div.remove(), 3000);
  }

  isBlockingOpen() {
    return (
      this.dialogueQueue.length > 0 ||
      this.cinematicQueue.length > 0 ||
      document.getElementById("pause-overlay")?.classList.contains("active") ||
      document.getElementById("codex-overlay")?.classList.contains("active") ||
      document.getElementById("settings-overlay")?.classList.contains("active") ||
      document.getElementById("chapters-overlay")?.classList.contains("active") ||
      document.getElementById("credits-overlay")?.classList.contains("active") ||
      document.getElementById("main-menu-overlay")?.classList.contains("active")
    );
  }

  startDialogue(lines, onDone = null) {
    if (!lines || !lines.length) {
      if (onDone) onDone();
      return;
    }
    this.dialogueQueue = [...lines];
    this.dialogueOnDone = onDone;
    this._showCurrentDialogueLine();
    document.getElementById("dialogue-overlay")?.classList.remove("hidden");
  }

  _showCurrentDialogueLine() {
    const line = this.dialogueQueue[0];
    if (!line) return;
    document.getElementById("dialogue-speaker-name").textContent = line.speaker;
    const portImg = document.getElementById("dialogue-portrait-img");
    if (portImg && line.portrait) portImg.src = line.portrait;
    this.currentFullText = line.text;
    this.typedChars = 0;
    this.typeTimer = 0;
    this.dialogueLockUntil = performance.now() + 180;
    document.getElementById("dialogue-text").textContent = "";
    this.audio.playVoice(line.voiceId);
  }

  updateDialogue(dt) {
    if (!this.dialogueQueue.length) return;
    if (this.typedChars < this.currentFullText.length) {
      this.typeTimer += dt * 45;
      const next = Math.min(this.currentFullText.length, Math.floor(this.typeTimer));
      if (next !== this.typedChars) {
        this.typedChars = next;
        document.getElementById("dialogue-text").textContent = this.currentFullText.slice(0, this.typedChars);
      }
    }
  }

  advanceDialogue() {
    if (!this.dialogueQueue.length) return;
    if (performance.now() < this.dialogueLockUntil) return;
    this.audio.playUiClick();
    if (this.typedChars < this.currentFullText.length) {
      this.typedChars = this.currentFullText.length;
      document.getElementById("dialogue-text").textContent = this.currentFullText;
      this.dialogueLockUntil = performance.now() + 140;
      return;
    }
    this.dialogueQueue.shift();
    if (this.dialogueQueue.length > 0) {
      this._showCurrentDialogueLine();
    } else {
      this.audio.stopVoice();
      document.getElementById("dialogue-overlay")?.classList.add("hidden");
      const done = this.dialogueOnDone;
      this.dialogueOnDone = null;
      if (done) done();
    }
  }

  startCinematics(slides, onDone = null) {
    if (!slides || !slides.length) {
      if (onDone) onDone();
      return;
    }
    this.cinematicQueue = [...slides];
    this.cinematicOnDone = onDone;
    this._renderCinematicSlide();
    document.getElementById("cinematic-overlay")?.classList.add("active");
  }

  _renderCinematicSlide() {
    const s = this.cinematicQueue[0];
    if (!s) return;
    const img = document.getElementById("cinematic-img");
    const tag = document.getElementById("cinematic-chapter-tag");
    const cap = document.getElementById("cinematic-caption");
    if (img) img.src = s.image;
    if (tag) tag.textContent = s.tag || "";
    if (cap) {
      cap.textContent = s.caption || "";
      cap.style.display = this.cb.getSettings().subtitles ? "block" : "none";
    }
    this.audio.playVoice(s.voiceId);
  }

  advanceCinematic() {
    if (!this.cinematicQueue.length) return;
    this.cinematicQueue.shift();
    if (this.cinematicQueue.length > 0) {
      this._renderCinematicSlide();
    } else {
      this.finishCinematics();
    }
  }

  finishCinematics() {
    this.cinematicQueue.length = 0;
    this.audio.stopVoice();
    document.getElementById("cinematic-overlay")?.classList.remove("active");
    const done = this.cinematicOnDone;
    this.cinematicOnDone = null;
    if (done) done();
  }
};
