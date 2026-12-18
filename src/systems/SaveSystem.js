window.WTG = window.WTG || {};

window.WTG.SaveSystem = class SaveSystem {
  constructor() {
    this.SAVE_KEY = "wtg_save_v1";
    this.SETTINGS_KEY = "wtg_settings_v1";
  }

  defaultSave() {
    return {
      hasSave: false,
      currentChapterId: "prologue",
      unlockedChapters: ["prologue"],
      completedChapters: [],
      seeds: [],
      artifacts: ["mira_map", "wooden_pendant"],
      crystals: 0,
      collectedCrystalIds: [],
      openedChestIds: [],
      journalEntries: [
        {
          id: "prologue_note",
          title: "The Last Green Light",
          body: "Winter came without warning to Elaria. Only Mira's pendant, an ancient map, and a faint green ember remain."
        }
      ]
    };
  }

  loadSave() {
    try {
      const raw = localStorage.getItem(this.SAVE_KEY);
      if (!raw) return this.defaultSave();
      return { ...this.defaultSave(), ...JSON.parse(raw) };
    } catch {
      return this.defaultSave();
    }
  }

  writeSave(state) {
    try {
      state.hasSave = true;
      localStorage.setItem(this.SAVE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("[SaveSystem] Failed to persist save:", e);
    }
  }

  resetSave() {
    try { localStorage.removeItem(this.SAVE_KEY); } catch {}
    return this.defaultSave();
  }

  defaultSettings() {
    return {
      masterVol: 75,
      musicVol: 68,
      voiceVol: 90,
      sfxVol: 85,
      ambVol: 60,
      muted: false,
      vfxQuality: "high",
      touchMode: "auto",
      subtitles: true
    };
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(this.SETTINGS_KEY);
      if (!raw) return this.defaultSettings();
      return { ...this.defaultSettings(), ...JSON.parse(raw) };
    } catch {
      return this.defaultSettings();
    }
  }

  writeSettings(settings) {
    try {
      localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
  }
};
