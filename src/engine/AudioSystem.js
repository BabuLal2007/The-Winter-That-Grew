window.WTG = window.WTG || {};

window.WTG.AudioSystem = class AudioSystem {
  constructor(manifest) {
    this.manifest = manifest || {};
    this.ctx = null;
    this.compressor = null;
    this.masterGain = null;
    this.musicGain = null;
    this.musicDuckGain = null;
    this.ambGain = null;
    this.ambDuckGain = null;
    this.sfxGain = null;
    this.voiceGain = null;

    this.buffers = new Map();
    this.pendingLoads = new Map();
    this.failedLoads = new Set();

    this.currentMusicKey = null;
    this.currentMusicNode = null;
    this.currentMusicFadeGain = null;

    this.currentAmbKey = null;
    this.currentAmbNode = null;
    this.currentAmbFadeGain = null;

    this.currentVoiceId = null;
    this.currentVoiceNode = null;
    this.currentVoiceFadeGain = null;
    this.duckTimer = null;

    this.lastStepVariant = { snow: -1, stone: -1, wood: -1, grass: -1 };
    this.sfxCooldowns = new Map();
    this.isPaused = false;
    this.unlocked = false;

    this.settings = {
      master: 0.75,
      music: 0.68,
      voice: 0.90,
      sfx: 0.85,
      amb: 0.60,
      muted: false
    };

    this._installUnlockListeners();
  }

  setManifest(manifest) {
    this.manifest = manifest || this.manifest;
  }

  _installUnlockListeners() {
    const resumeHandler = () => {
      this.unlock();
    };
    window.addEventListener("pointerdown", resumeHandler, { passive: true });
    window.addEventListener("keydown", resumeHandler, { passive: true });
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().then(() => {
          this.unlocked = true;
          this._retryPendingLoops();
        }).catch(() => {});
      } else {
        this.unlocked = true;
      }
      return this.ctx;
    }

    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-9, this.ctx.currentTime);
    this.compressor.knee.setValueAtTime(12, this.ctx.currentTime);
    this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
    this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.musicDuckGain = this.ctx.createGain();
    this.ambGain = this.ctx.createGain();
    this.ambDuckGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.voiceGain = this.ctx.createGain();

    this.musicDuckGain.connect(this.musicGain);
    this.musicGain.connect(this.masterGain);

    this.ambDuckGain.connect(this.ambGain);
    this.ambGain.connect(this.masterGain);

    this.sfxGain.connect(this.masterGain);
    this.voiceGain.connect(this.masterGain);

    this.masterGain.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);

    this.applySettings(this.settings);
    this.unlocked = this.ctx.state === "running";
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().then(() => {
        this.unlocked = true;
        this._retryPendingLoops();
      }).catch(() => {});
    } else {
      this.unlocked = true;
      this._retryPendingLoops();
    }
  }

  _retryPendingLoops() {
    if (this.currentMusicKey && !this.currentMusicNode) {
      const k = this.currentMusicKey;
      this.currentMusicKey = null;
      this.setMusic(k, 1.5);
    }
    if (this.currentAmbKey && !this.currentAmbNode) {
      const k = this.currentAmbKey;
      this.currentAmbKey = null;
      this.setAmbience(k, 1.4);
    }
  }

  applySettings(settings) {
    this.settings = { ...this.settings, ...settings };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const masterEff = this.settings.muted ? 0 : this.settings.master;
    const pauseMul = this.isPaused ? 0.45 : 1.0;
    this.masterGain.gain.setTargetAtTime(masterEff, now, 0.05);
    this.musicGain.gain.setTargetAtTime(this.settings.music * pauseMul, now, 0.08);
    this.ambGain.gain.setTargetAtTime(this.settings.amb * pauseMul, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfx, now, 0.04);
    this.voiceGain.gain.setTargetAtTime(this.settings.voice, now, 0.04);
  }

  setPaused(paused) {
    this.isPaused = !!paused;
    this.applySettings(this.settings);
  }

  async loadBuffer(path) {
    if (!path) return null;
    if (this.buffers.has(path)) return this.buffers.get(path);
    if (this.failedLoads.has(path)) return null;
    if (this.pendingLoads.has(path)) return this.pendingLoads.get(path);

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const p = fetch(path)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((ab) => ctx.decodeAudioData(ab))
      .then((buf) => {
        this.buffers.set(path, buf);
        this.pendingLoads.delete(path);
        return buf;
      })
      .catch((err) => {
        this.failedLoads.add(path);
        this.pendingLoads.delete(path);
        console.warn("[AudioSystem] Failed to load/decode:", path, err);
        return null;
      });

    this.pendingLoads.set(path, p);
    return p;
  }

  async preloadPaths(paths) {
    const unique = Array.from(new Set((paths || []).filter(Boolean)));
    const batch = 6;
    let idx = 0;
    const worker = async () => {
      while (idx < unique.length) {
        const p = unique[idx++];
        await this.loadBuffer(p);
      }
    };
    const jobs = [];
    for (let i = 0; i < Math.min(batch, unique.length); i++) jobs.push(worker());
    await Promise.all(jobs);
  }

  collectCoreAudioPaths() {
    const a = this.manifest.audio;
    if (!a) return [];
    const list = [
      a.music?.main_menu,
      a.music?.chapter_transition,
      a.ambience?.winter_wind,
      ...(a.foley?.foot_snow || []),
      a.foley?.jump,
      a.foley?.land,
      a.sfx?.ui_click,
      a.sfx?.bloom_pulse,
      a.sfx?.memory_echo,
      a.sfx?.root_connect,
      a.sfx?.pip_chirp,
      a.sfx?.collect_crystal
    ];
    return list.filter(Boolean);
  }

  collectChapterAudioPaths(chapterDef) {
    const a = this.manifest.audio;
    if (!a || !chapterDef) return [];
    const list = [];
    const musMap = {
      prologue: a.music?.prologue_frosthaven,
      ch1: a.music?.prologue_frosthaven,
      ch2: a.music?.silverstream_valley,
      ch3: a.music?.whispering_woods,
      ch4: a.music?.hollow_below,
      ch5: a.music?.heartwood_sanctuary,
      ending: a.music?.new_spring_ending
    };
    if (musMap[chapterDef.id]) list.push(musMap[chapterDef.id]);
    if (chapterDef.id === "ch2") list.push(a.ambience?.glacial_river);
    else if (chapterDef.id === "ch3") list.push(a.ambience?.whispering_forest);
    else if (chapterDef.id === "ch4") list.push(a.ambience?.hollow_cavern);
    else if (chapterDef.id === "ending") list.push(a.ambience?.spring_forest);
    else list.push(a.ambience?.winter_wind);

    if (chapterDef.id === "ch2") list.push(...(a.foley?.foot_wood || []));
    if (chapterDef.restoredTileKey === "spring_grass" || chapterDef.restoredTileKey === "frost_grass") {
      list.push(...(a.foley?.foot_grass || []), a.ambience?.spring_forest);
    }
    list.push(...(a.foley?.foot_stone || []));
    list.push(a.sfx?.puzzle_solve, a.sfx?.collect_seed, a.sfx?.interact_prop, a.sfx?.pip_repair, a.sfx?.hollow_wave, a.sfx?.auren_hurt);

    const pushVoice = (id) => { if (id && a.voices?.[id]) list.push(a.voices[id]); };
    for (const d of chapterDef.openingDialogue || []) pushVoice(d.voiceId);
    for (const n of chapterDef.npcs || []) {
      for (const d of n.dialogue || []) pushVoice(d.voiceId);
    }
    for (const pr of chapterDef.props || []) {
      for (const d of pr.dialogueAfter || []) pushVoice(d.voiceId);
      if (pr.onSolveCinematic?.voiceId) pushVoice(pr.onSolveCinematic.voiceId);
      if (pr.onCollectCinematic?.voiceId) pushVoice(pr.onCollectCinematic.voiceId);
    }
    return list.filter(Boolean);
  }

  _crossfadeLoop(targetBus, prevNode, prevGainNode, path, fadeSec, onStarted) {
    const ctx = this.ensureContext();
    if (!ctx || !path) return;

    const fadeOutOld = () => {
      if (prevNode && prevGainNode) {
        const now = ctx.currentTime;
        try {
          prevGainNode.gain.cancelScheduledValues(now);
          prevGainNode.gain.setValueAtTime(prevGainNode.gain.value, now);
          prevGainNode.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
          const oldN = prevNode;
          const oldG = prevGainNode;
          setTimeout(() => {
            try { oldN.stop(); oldN.disconnect(); oldG.disconnect(); } catch {}
          }, Math.ceil(fadeSec * 1000) + 80);
        } catch {}
      }
    };

    this.loadBuffer(path).then((buf) => {
      if (!buf || !this.ctx) return;
      if (ctx.state === "suspended") {
        fadeOutOld();
        onStarted(null, null);
        return;
      }
      fadeOutOld();
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      const now = ctx.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(1.0, now + fadeSec);
      src.connect(g);
      g.connect(targetBus);
      src.start(now);
      onStarted(src, g);
    });
  }

  setMusic(trackKey, fadeSec = 2.0) {
    if (!trackKey) return;
    if (this.currentMusicKey === trackKey && this.currentMusicNode) return;
    const path = this.manifest.audio?.music?.[trackKey];
    if (!path) return;
    this.currentMusicKey = trackKey;

    const oldNode = this.currentMusicNode;
    const oldGain = this.currentMusicFadeGain;
    this.currentMusicNode = null;
    this.currentMusicFadeGain = null;

    this._crossfadeLoop(this.musicDuckGain, oldNode, oldGain, path, fadeSec, (node, g) => {
      if (this.currentMusicKey === trackKey) {
        this.currentMusicNode = node;
        this.currentMusicFadeGain = g;
      } else if (node) {
        try { node.stop(); node.disconnect(); g?.disconnect(); } catch {}
      }
    });
  }

  setAmbience(ambKey, fadeSec = 1.8) {
    if (!ambKey) return;
    if (this.currentAmbKey === ambKey && this.currentAmbNode) return;
    const path = this.manifest.audio?.ambience?.[ambKey];
    if (!path) return;
    this.currentAmbKey = ambKey;

    const oldNode = this.currentAmbNode;
    const oldGain = this.currentAmbFadeGain;
    this.currentAmbNode = null;
    this.currentAmbFadeGain = null;

    this._crossfadeLoop(this.ambDuckGain, oldNode, oldGain, path, fadeSec, (node, g) => {
      if (this.currentAmbKey === ambKey) {
        this.currentAmbNode = node;
        this.currentAmbFadeGain = g;
      } else if (node) {
        try { node.stop(); node.disconnect(); g?.disconnect(); } catch {}
      }
    });
  }

  stopAmbience(fadeSec = 0.9) {
    this.currentAmbKey = null;
    if (this.currentAmbNode && this.currentAmbFadeGain && this.ctx) {
      const now = this.ctx.currentTime;
      const n = this.currentAmbNode;
      const g = this.currentAmbFadeGain;
      this.currentAmbNode = null;
      this.currentAmbFadeGain = null;
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      setTimeout(() => { try { n.stop(); n.disconnect(); g.disconnect(); } catch {} }, Math.ceil(fadeSec * 1000) + 60);
    }
  }

  startAmbience(ambKey = "winter_wind") {
    this.ensureContext();
    this.setAmbience(ambKey, 1.5);
  }

  _setDucking(active) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicDuckGain.gain.cancelScheduledValues(now);
    this.ambDuckGain.gain.cancelScheduledValues(now);
    if (active) {
      this.musicDuckGain.gain.setTargetAtTime(0.36, now, 0.14);
      this.ambDuckGain.gain.setTargetAtTime(0.58, now, 0.14);
    } else {
      this.musicDuckGain.gain.setTargetAtTime(1.0, now, 0.45);
      this.ambDuckGain.gain.setTargetAtTime(1.0, now, 0.45);
    }
  }

  stopVoice() {
    this.currentVoiceId = null;
    if (this.duckTimer) { clearTimeout(this.duckTimer); this.duckTimer = null; }
    if (this.currentVoiceNode && this.currentVoiceFadeGain && this.ctx) {
      const now = this.ctx.currentTime;
      const vn = this.currentVoiceNode;
      const vg = this.currentVoiceFadeGain;
      this.currentVoiceNode = null;
      this.currentVoiceFadeGain = null;
      try {
        vg.gain.cancelScheduledValues(now);
        vg.gain.setValueAtTime(vg.gain.value, now);
        vg.gain.linearRampToValueAtTime(0.0001, now + 0.04);
        setTimeout(() => { try { vn.stop(); vn.disconnect(); vg.disconnect(); } catch {} }, 60);
      } catch {}
    }
    this._setDucking(false);
  }

  playVoice(voiceId) {
    this.stopVoice();
    if (!voiceId) return;
    const path = this.manifest.audio?.voices?.[voiceId];
    if (!path) return;

    const ctx = this.ensureContext();
    if (!ctx) return;
    this.currentVoiceId = voiceId;
    this._setDucking(true);

    this.loadBuffer(path).then((buf) => {
      if (!buf || this.currentVoiceId !== voiceId || !this.ctx) {
        if (this.currentVoiceId !== voiceId) return;
        this._setDucking(false);
        return;
      }
      if (this.ctx.state === "suspended") {
        this._setDucking(false);
        return;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const g = this.ctx.createGain();
      const now = this.ctx.currentTime;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(1.0, now + 0.03);
      src.connect(g);
      g.connect(this.voiceGain);
      this.currentVoiceNode = src;
      this.currentVoiceFadeGain = g;

      src.onended = () => {
        if (this.currentVoiceNode === src) {
          this.currentVoiceNode = null;
          this.currentVoiceFadeGain = null;
          this.currentVoiceId = null;
          this._setDucking(false);
        }
        try { src.disconnect(); g.disconnect(); } catch {}
      };
      src.start(now);
    });
  }

  _playSfxPath(path, { volume = 0.85, rate = 1.0, cooldownMs = 45, bus = null } = {}) {
    if (!path) return;
    const nowMs = performance.now();
    const last = this.sfxCooldowns.get(path) || 0;
    if (nowMs - last < cooldownMs) return;
    this.sfxCooldowns.set(path, nowMs);

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.loadBuffer(path).then((buf) => {
      if (!buf || !this.ctx || this.ctx.state === "suspended") return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      g.gain.value = volume;
      src.connect(g);
      g.connect(bus || this.sfxGain);
      src.onended = () => { try { src.disconnect(); g.disconnect(); } catch {} };
      src.start(this.ctx.currentTime);
    });
  }

  playTransitionStinger() {
    this._playSfxPath(this.manifest.audio?.music?.chapter_transition, {
      volume: 0.72, cooldownMs: 800, bus: this.musicGain
    });
  }

  playUiClick() {
    this._playSfxPath(this.manifest.audio?.sfx?.ui_click, { volume: 0.50, cooldownMs: 55 });
  }

  playFootstep(surface = "snow", running = false) {
    if (typeof surface === "boolean") surface = surface ? "grass" : "snow";
    const list = this.manifest.audio?.foley?.[`foot_${surface}`] || this.manifest.audio?.foley?.foot_snow;
    if (!list || !list.length) return;
    const prev = this.lastStepVariant[surface] ?? -1;
    const next = (prev + 1 + Math.floor(Math.random() * Math.max(1, list.length - 1))) % list.length;
    this.lastStepVariant[surface] = next;
    const jitter = 0.95 + Math.random() * 0.10;
    this._playSfxPath(list[next], { volume: running ? 0.54 : 0.38, rate: jitter, cooldownMs: 90 });
  }

  playJump() {
    this._playSfxPath(this.manifest.audio?.foley?.jump, { volume: 0.52, cooldownMs: 140 });
  }

  playLand() {
    this._playSfxPath(this.manifest.audio?.foley?.land, { volume: 0.60, cooldownMs: 120 });
  }

  playBloomPulse() {
    this._playSfxPath(this.manifest.audio?.sfx?.bloom_pulse, { volume: 0.78, cooldownMs: 250 });
  }

  playMemoryEcho() {
    this._playSfxPath(this.manifest.audio?.sfx?.memory_echo, { volume: 0.76, cooldownMs: 250 });
  }

  playRootConnection() {
    this._playSfxPath(this.manifest.audio?.sfx?.root_connect, { volume: 0.80, cooldownMs: 250 });
  }

  playPipChirp() {
    this._playSfxPath(this.manifest.audio?.sfx?.pip_chirp, { volume: 0.70, cooldownMs: 220 });
  }

  playPipRepair() {
    this._playSfxPath(this.manifest.audio?.sfx?.pip_repair, { volume: 0.82, cooldownMs: 400 });
  }

  playCollect() {
    this._playSfxPath(this.manifest.audio?.sfx?.collect_crystal, { volume: 0.72, cooldownMs: 140 });
  }

  playSeedCollect() {
    this._playSfxPath(this.manifest.audio?.sfx?.collect_seed, { volume: 0.88, cooldownMs: 400 });
  }

  playInteract() {
    this._playSfxPath(this.manifest.audio?.sfx?.interact_prop, { volume: 0.68, cooldownMs: 180 });
  }

  playPuzzleSolve() {
    this._playSfxPath(this.manifest.audio?.sfx?.puzzle_solve, { volume: 0.82, cooldownMs: 300 });
  }

  playCorruptionPulse() {
    this._playSfxPath(this.manifest.audio?.sfx?.hollow_wave, { volume: 0.78, cooldownMs: 500 });
  }

  playHurt() {
    this._playSfxPath(this.manifest.audio?.sfx?.auren_hurt, { volume: 0.82, cooldownMs: 300 });
  }

  getDebugState() {
    return {
      contextState: this.ctx ? this.ctx.state : "uninitialized",
      unlocked: this.unlocked,
      muted: this.settings.muted,
      musicKey: this.currentMusicKey,
      ambKey: this.currentAmbKey,
      voiceId: this.currentVoiceId,
      buffersDecoded: this.buffers.size,
      failedAudio: this.failedLoads.size,
      volumes: { ...this.settings }
    };
  }
};
