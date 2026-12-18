window.WTG = window.WTG || {};

window.WTG.InputManager = class InputManager {
  constructor() {
    this.keys = new Set();
    this.justPressed = new Set();
    this.joyVec = { x: 0, y: 0 };
    this.touchActionQueue = [];
    this.isTouchDevice = window.matchMedia ? window.matchMedia("(pointer: coarse)").matches : (("ontouchstart" in window) && window.innerWidth <= 920);
    this._setupKeyboard();
    this._setupTouchControls();
  }

  _setupKeyboard() {
    this._onKeyDown = (e) => {
      const code = e.code;
      if (!this.keys.has(code)) this.justPressed.add(code);
      this.keys.add(code);
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
        const tag = document.activeElement?.tagName;
        if (!["INPUT", "SELECT", "TEXTAREA", "BUTTON", "A"].includes(tag)) {
          e.preventDefault();
        }
      }
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    this._onBlur = () => {
      this.keys.clear();
      this.joyVec = { x: 0, y: 0 };
    };
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
  }

  _setupTouchControls() {
    const zone = document.getElementById("touch-joystick-zone");
    const knob = document.getElementById("joystick-knob");
    if (zone && knob) {
      let activeId = null;
      const updateJoy = (clientX, clientY) => {
        const rect = zone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = 42;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.joyVec.x = Math.abs(dx) < 6 ? 0 : dx / maxR;
        this.joyVec.y = Math.abs(dy) < 6 ? 0 : dy / maxR;
      };
      const resetJoy = () => {
        activeId = null;
        knob.style.transform = "translate(0px, 0px)";
        this.joyVec = { x: 0, y: 0 };
      };
      zone.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        activeId = e.pointerId;
        zone.setPointerCapture(e.pointerId);
        updateJoy(e.clientX, e.clientY);
      });
      zone.addEventListener("pointermove", (e) => {
        if (activeId === e.pointerId) updateJoy(e.clientX, e.clientY);
      });
      zone.addEventListener("pointerup", resetJoy);
      zone.addEventListener("pointercancel", resetJoy);
    }

    const bindBtn = (id, actionName) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.touchActionQueue.push(actionName);
      });
    };
    bindBtn("touch-btn-interact", "interact");
    bindBtn("touch-btn-jump", "jump");
    bindBtn("touch-btn-bloom", "bloom");
    bindBtn("touch-btn-echo", "echo");
    bindBtn("touch-btn-roots", "roots");
    bindBtn("touch-btn-pip", "pip");
  }

  consumePress(codes) {
    for (const c of codes) {
      if (this.justPressed.has(c)) {
        this.justPressed.delete(c);
        return true;
      }
    }
    return false;
  }

  consumeTouchAction(actionName) {
    const idx = this.touchActionQueue.indexOf(actionName);
    if (idx !== -1) {
      this.touchActionQueue.splice(idx, 1);
      return true;
    }
    return false;
  }

  getMovementVector() {
    let x = 0, y = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y += 1;

    if (Math.abs(this.joyVec.x) > 0.05 || Math.abs(this.joyVec.y) > 0.05) {
      x = this.joyVec.x;
      y = this.joyVec.y;
    }
    const joyLen = Math.hypot(this.joyVec.x, this.joyVec.y);
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    const running = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || joyLen > 0.88;
    return { x, y, running };
  }

  endFrame() {
    this.justPressed.clear();
    this.touchActionQueue.length = 0;
  }
};
