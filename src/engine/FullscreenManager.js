window.WTG = window.WTG || {};

window.WTG.FullscreenManager = class FullscreenManager {
  constructor({ targetSelector = "#game-root", onChange = null, onError = null, onInfo = null } = {}) {
    this.targetSelector = targetSelector;
    this.onChange = onChange;
    this.onError = onError;
    this.onInfo = onInfo;
    this._pending = false;
    this._lastChangeAt = 0;
    this._lastExitAt = 0;
    this._mediaQuery = window.matchMedia ? window.matchMedia("(display-mode: fullscreen)") : null;

    this._onFsChange = () => {
      this._pending = false;
      this._lastChangeAt = performance.now();
      if (!this.getFullscreenElement()) {
        this._lastExitAt = this._lastChangeAt;
      }
      this._notifyChange();
    };

    this._onFsError = () => {
      this._pending = false;
      if (this.onError) {
        this.onError("Fullscreen mode could not be activated. Try pressing F11.");
      }
      this._notifyChange();
    };

    this._onMediaChange = () => {
      this._notifyChange();
    };

    this._onKeyDown = (e) => {
      if (e.key === "F11" && this.getFullscreenElement()) {
        e.preventDefault();
        this.exit();
      }
    };

    for (const evt of ["fullscreenchange", "webkitfullscreenchange", "mozfullscreenchange", "MSFullscreenChange"]) {
      document.addEventListener(evt, this._onFsChange);
    }
    for (const evt of ["fullscreenerror", "webkitfullscreenerror", "mozfullscreenerror", "MSFullscreenError"]) {
      document.addEventListener(evt, this._onFsError);
    }
    if (this._mediaQuery) {
      if (this._mediaQuery.addEventListener) {
        this._mediaQuery.addEventListener("change", this._onMediaChange);
      } else if (this._mediaQuery.addListener) {
        this._mediaQuery.addListener(this._onMediaChange);
      }
    }
    window.addEventListener("keydown", this._onKeyDown);
  }

  getTargetElement() {
    return document.querySelector(this.targetSelector) || document.documentElement;
  }

  getFullscreenElement() {
    return (
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement ||
      null
    );
  }

  isBrowserFullscreen() {
    if (this._mediaQuery && this._mediaQuery.matches) return true;
    const sw = window.screen?.width || 0;
    const sh = window.screen?.height || 0;
    return sw > 0 && sh > 0 && window.innerWidth === sw && window.innerHeight === sh && !this.getFullscreenElement();
  }

  isFullscreen() {
    return Boolean(this.getFullscreenElement() || this.isBrowserFullscreen());
  }

  isSupported() {
    const el = this.getTargetElement();
    const enabled =
      document.fullscreenEnabled ??
      document.webkitFullscreenEnabled ??
      document.mozFullScreenEnabled ??
      document.msFullscreenEnabled;
    const hasMethod = Boolean(
      el &&
        (el.requestFullscreen ||
          el.webkitRequestFullscreen ||
          el.mozRequestFullScreen ||
          el.msRequestFullscreen)
    );
    return hasMethod && (enabled === undefined || Boolean(enabled));
  }

  justExitedFullscreen(windowMs = 180) {
    return performance.now() - this._lastExitAt < windowMs;
  }

  _notifyChange() {
    if (this.onChange) {
      this.onChange(this.isFullscreen(), this.getFullscreenElement() !== null);
    }
  }

  async enter() {
    if (this._pending) return false;
    if (this.getFullscreenElement()) return true;

    if (!this.isSupported()) {
      if (this.onError) {
        this.onError("Fullscreen is unavailable in this browser. Try pressing F11.");
      }
      return false;
    }

    const el = this.getTargetElement();
    const req =
      el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.mozRequestFullScreen ||
      el.msRequestFullscreen;

    if (!req) {
      if (this.onError) {
        this.onError("Fullscreen is not supported in this browser.");
      }
      return false;
    }

    this._pending = true;
    try {
      const result = req.call(el, { navigationUI: "hide" });
      if (result && typeof result.then === "function") {
        await result;
      }
      this._pending = false;
      this._notifyChange();
      return true;
    } catch {
      // Retry once without options in case browser rejects navigationUI parameter
      try {
        const retry = req.call(el);
        if (retry && typeof retry.then === "function") {
          await retry;
        }
        this._pending = false;
        this._notifyChange();
        return true;
      } catch {
        this._pending = false;
        if (this.onError) {
          this.onError("Fullscreen was blocked by browser permissions. Click again or press F11.");
        }
        this._notifyChange();
        return false;
      }
    }
  }

  async exit() {
    if (this._pending) return false;

    const fsEl = this.getFullscreenElement();
    if (!fsEl) {
      if (this.isBrowserFullscreen() && this.onInfo) {
        this.onInfo("Press F11 to exit browser fullscreen.");
      }
      return false;
    }

    const exitFn =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.mozCancelFullScreen ||
      document.msExitFullscreen;

    if (!exitFn) return false;

    this._pending = true;
    try {
      const result = exitFn.call(document);
      if (result && typeof result.then === "function") {
        await result;
      }
      this._pending = false;
      this._notifyChange();
      return true;
    } catch {
      this._pending = false;
      if (this.onError) {
        this.onError("Could not exit fullscreen cleanly. Press Esc or F11.");
      }
      this._notifyChange();
      return false;
    }
  }

  async toggle() {
    if (this.getFullscreenElement()) {
      return this.exit();
    }
    if (this.isBrowserFullscreen()) {
      if (this.onInfo) {
        this.onInfo("Press F11 to exit browser fullscreen.");
      }
      return false;
    }
    return this.enter();
  }

  destroy() {
    for (const evt of ["fullscreenchange", "webkitfullscreenchange", "mozfullscreenchange", "MSFullscreenChange"]) {
      document.removeEventListener(evt, this._onFsChange);
    }
    for (const evt of ["fullscreenerror", "webkitfullscreenerror", "mozfullscreenerror", "MSFullscreenError"]) {
      document.removeEventListener(evt, this._onFsError);
    }
    if (this._mediaQuery) {
      if (this._mediaQuery.removeEventListener) {
        this._mediaQuery.removeEventListener("change", this._onMediaChange);
      } else if (this._mediaQuery.removeListener) {
        this._mediaQuery.removeListener(this._onMediaChange);
      }
    }
    window.removeEventListener("keydown", this._onKeyDown);
  }
};
