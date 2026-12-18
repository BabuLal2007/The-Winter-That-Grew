window.WTG = window.WTG || {};

window.WTG.AssetLoader = class AssetLoader {
  constructor(manifest) {
    this.manifest = manifest;
    this.cache = new Map();
    this.pending = new Map();
    this.failed = new Set();
  }

  loadImage(path) {
    if (!path) return Promise.resolve(null);
    if (this.cache.has(path)) return Promise.resolve(this.cache.get(path));
    if (this.pending.has(path)) return this.pending.get(path);

    const promise = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.cache.set(path, img);
        this.pending.delete(path);
        resolve(img);
      };
      img.onerror = () => {
        this.failed.add(path);
        this.pending.delete(path);
        console.warn("[AssetLoader] Failed to load:", path);
        resolve(null);
      };
      img.src = path;
    });
    this.pending.set(path, promise);
    return promise;
  }

  get(path) {
    return this.cache.get(path) || null;
  }

  async preloadList(paths, onProgress) {
    const unique = Array.from(new Set(paths.filter(Boolean)));
    let loaded = 0;
    const total = unique.length || 1;
    const concurrency = 12;
    let cursor = 0;

    const worker = async () => {
      while (cursor < unique.length) {
        const idx = cursor++;
        await this.loadImage(unique[idx]);
        loaded++;
        if (onProgress) onProgress(loaded, total, unique[idx]);
      }
    };

    const workers = [];
    for (let i = 0; i < Math.min(concurrency, unique.length); i++) workers.push(worker());
    await Promise.all(workers);
    if (onProgress && unique.length === 0) onProgress(1, 1, "");
  }

  collectCoreAssetPaths() {
    const m = this.manifest;
    const paths = [
      m.ui.title_art,
      ...Object.values(m.chapter_cards),
      ...m.portraits.auren,
      ...m.portraits.npcs,
      ...m.seeds.showcase,
      m.ui.icons_and_states[0], m.ui.icons_and_states[1], m.ui.icons_and_states[2],
      m.ui.icons_and_states[3], m.ui.icons_and_states[4], m.ui.icons_and_states[11],
      m.ui.icons_and_states[15],
      m.ui.hud_controls[0], m.ui.hud_controls[4], m.ui.hud_controls[5],
      m.ui.hud_controls[6], m.ui.hud_controls[7], m.ui.hud_controls[8],
      m.ui.hud_controls[20], m.ui.hud_controls[21], m.ui.hud_controls[22], m.ui.hud_controls[23],
      m.ui.dialogue[0],
      m.props.story_artifacts[4], m.props.story_artifacts[8],
      m.props.story_artifacts[12], m.props.story_artifacts[13]
    ];

    const coreAnims = [
      "auren_idle", "auren_idle_down", "auren_idle_right", "auren_idle_left", "auren_idle_up",
      "auren_walk_right", "auren_walk_left", "auren_walk_up", "auren_walk_down",
      "auren_run_right", "auren_run_left", "auren_run_up", "auren_run_down",
      "auren_jump", "auren_jump_rise", "auren_fall", "auren_land",
      "auren_bloom_pulse", "auren_pickup", "auren_root_connection", "auren_root_cast",
      "auren_interact_prop", "auren_interact_clean", "auren_channel_seed", "auren_memory_echo", "auren_wave_hurt", "auren_hurt_only",
      "pip_fly_right", "pip_fly_left", "pip_hover", "pip_chirp", "pip_activate", "pip_damaged",
      "vfx_nature_burst", "vfx_memory_burst", "crystal_memory_anim"
    ];
    for (const key of coreAnims) {
      if (m.animations[key]) paths.push(...m.animations[key].frames);
    }
    return paths;
  }

  async preloadChapter(chapterDef) {
    const m = this.manifest;
    const paths = [];
    const pushFrames = (animKey) => {
      const a = animKey && m.animations[animKey];
      if (!a || !a.frames) return;
      if (Array.isArray(a.frames)) paths.push(...a.frames);
      else if (typeof a.frames === "string") paths.push(a.frames);
    };

    if (chapterDef.backdropKey && m.backgrounds[chapterDef.backdropKey]) {
      const bg = m.backgrounds[chapterDef.backdropKey];
      if (typeof bg === "string") paths.push(bg);
      else paths.push(...Object.values(bg));
    }
    if (m.tiles) {
      for (const k of [chapterDef.terrainTileKey, chapterDef.restoredTileKey, chapterDef.pathTileKey]) {
        if (k && m.tiles[k]) paths.push(...m.tiles[k]);
      }
    }
    for (const cin of chapterDef.introCinematics || []) {
      if (cin.image) paths.push(cin.image);
    }
    for (const prop of chapterDef.props || []) {
      if (prop.image) paths.push(prop.image);
      if (prop.thawingImage) paths.push(prop.thawingImage);
      if (prop.restoredImage) paths.push(prop.restoredImage);
      pushFrames(prop.anim);
      if (prop.onSolveCinematic?.image) paths.push(prop.onSolveCinematic.image);
      if (prop.onCollectCinematic?.image) paths.push(prop.onCollectCinematic.image);
    }
    for (const plat of chapterDef.platforms || []) {
      if (plat.image) paths.push(plat.image);
    }
    for (const npc of chapterDef.npcs || []) {
      pushFrames(npc.anim);
      pushFrames(npc.altAnim);
      if (npc.portrait) paths.push(npc.portrait);
    }
    for (const cr of chapterDef.creatures || []) {
      pushFrames(cr.anim);
    }
    for (const v of [
      m.vfx.bloom_elems[1], m.vfx.bloom_elems[2],
      m.vfx.memory_elems[0], m.vfx.memory_elems[2], m.vfx.memory_elems[4],
      m.vfx.root_elems[2], m.vfx.root_elems[3], m.vfx.root_elems[5],
      m.vfx.corruption_elems[0], m.vfx.corruption_elems[1], m.vfx.corruption_elems[6], m.vfx.corruption_elems[7]
    ]) {
      if (v) paths.push(v);
    }
    await this.preloadList(paths);
  }
};
