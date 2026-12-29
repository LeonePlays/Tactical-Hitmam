// Controles touch + teclado/mouse para desktop. Joystick virtual, câmera por arraste e botões grandes.

export class MissionControls {
  constructor({ root, onAction, onCamera }) {
    this.root = root;
    this.onAction = onAction;
    this.onCamera = onCamera;
    this.enabled = false;
    this.abort = new AbortController();
    const sig = this.abort.signal;

    this.keys = new Set();
    this.joyX = 0;
    this.joyY = 0;
    this.joyId = null;
    this.runPointers = new Set();
    this.camId = null;
    this.camLast = { x: 0, y: 0 };

    this.joyBase = root.querySelector('#joystick');
    this.joyKnob = root.querySelector('#joystick-knob');
    this.camZone = root.querySelector('#camera-zone');

    // ------------------------------------------------------------ teclado
    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(code);
      if (code === 'KeyC') this.onAction('crouch');
      else if (code === 'KeyE') this.onAction('interact');
      else if (code === 'KeyF') this.onAction('attack');
      else if (code === 'KeyG') this.onAction('disguise');
      else if (code === 'KeyR') this.onAction('distract');
      else if (code === 'KeyX') this.onAction('extract');
    }, { signal: sig });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    }, { signal: sig });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.runPointers.clear();
      this.resetJoystick();
      this.camId = null;
    }, { signal: sig });

    // ------------------------------------------------------------ joystick
    const joyBase = this.joyBase;
    if (joyBase) {
      joyBase.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        this.joyId = e.pointerId;
        try { joyBase.setPointerCapture(e.pointerId); } catch {}
        joyBase.classList.add('grabbing');
        this.updateJoystick(e);
      }, { signal: sig });

      joyBase.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.joyId) return;
        e.preventDefault();
        this.updateJoystick(e);
      }, { signal: sig });

      const endJoy = (e) => {
        if (e.pointerId !== this.joyId) return;
        this.joyId = null;
        this.resetJoystick();
      };
      joyBase.addEventListener('pointerup', endJoy, { signal: sig });
      joyBase.addEventListener('pointercancel', endJoy, { signal: sig });
      joyBase.addEventListener('lostpointercapture', endJoy, { signal: sig });
    }

    // ------------------------------------------------------------ câmera (arrastar)
    if (this.camZone) {
      this.camZone.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        if (this.camId !== null) return;
        e.preventDefault();
        this.camId = e.pointerId;
        this.camLast.x = e.clientX;
        this.camLast.y = e.clientY;
        try { this.camZone.setPointerCapture(e.pointerId); } catch {}
        this.camZone.classList.add('dragging');
      }, { signal: sig });

      this.camZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.camId) return;
        const dx = e.clientX - this.camLast.x;
        const dy = e.clientY - this.camLast.y;
        this.camLast.x = e.clientX;
        this.camLast.y = e.clientY;
        this.onCamera(dx, dy);
      }, { signal: sig });

      const endCam = (e) => {
        if (e.pointerId !== this.camId) return;
        this.camId = null;
        this.camZone.classList.remove('dragging');
      };
      this.camZone.addEventListener('pointerup', endCam, { signal: sig });
      this.camZone.addEventListener('pointercancel', endCam, { signal: sig });
      this.camZone.addEventListener('lostpointercapture', endCam, { signal: sig });
    }

    // ------------------------------------------------------------ botões de ação
    this.buttons = Array.from(root.querySelectorAll('[data-action]'));
    for (const btn of this.buttons) {
      const action = btn.dataset.action;
      btn.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        try { btn.setPointerCapture(e.pointerId); } catch {}
        if (action === 'run') {
          this.runPointers.add(e.pointerId);
          btn.classList.add('held');
        } else {
          btn.classList.add('pressed');
          this.onAction(action);
        }
      }, { signal: sig });
      const end = (e) => {
        if (action === 'run') {
          this.runPointers.delete(e.pointerId);
          if (this.runPointers.size === 0) btn.classList.remove('held');
        } else {
          btn.classList.remove('pressed');
        }
      };
      btn.addEventListener('pointerup', end, { signal: sig });
      btn.addEventListener('pointercancel', end, { signal: sig });
      btn.addEventListener('lostpointercapture', end, { signal: sig });
      btn.addEventListener('contextmenu', (e) => e.preventDefault(), { signal: sig });
    }
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (!this.enabled) {
      this.keys.clear();
      this.runPointers.clear();
      this.runHeldButtonClear?.();
      for (const btn of this.buttons) btn.classList.remove('held', 'pressed');
      this.resetJoystick();
      this.camId = null;
      if (this.camZone) this.camZone.classList.remove('dragging');
    }
  }

  updateJoystick(e) {
    if (!this.joyBase) return;
    const rect = this.joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const max = rect.width * 0.32;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    this.joyX = dx / max;
    this.joyY = -dy / max;
    if (this.joyKnob) this.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  resetJoystick() {
    this.joyX = 0;
    this.joyY = 0;
    this.joyId = null;
    if (this.joyKnob) this.joyKnob.style.transform = 'translate(0px, 0px)';
    if (this.joyBase) this.joyBase.classList.remove('grabbing');
  }

  isRunHeld() {
    if (!this.enabled) return false;
    return this.runPointers.size > 0 || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  /** Movimento combinando joystick + WASD/setas. x = direita, y = frente. */
  getMove() {
    if (!this.enabled) return { x: 0, y: 0 };
    let x = this.joyX;
    let y = this.joyY;
    const k = this.keys;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  dispose() {
    this.abort.abort();
    this.enabled = false;
  }
}
