// Áudio 100% procedural (WebAudio). Nenhum arquivo, sample ou música externa.

export class GameAudio {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
    this.mode = null;
    this.ambientNodes = null;
    this.lastStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
    } catch {
      return null;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 0.85 : 0;
    this.master.connect(ctx.destination);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.7;
    this.sfxBus.connect(this.master);

    this.ambBus = ctx.createGain();
    this.ambBus.gain.value = 1;
    this.ambBus.connect(this.master);

    const len = Math.floor(ctx.sampleRate * 1.2);
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBufReady = true;

    if (this.mode) this._startAmbient(this.mode);
    return ctx;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.85 : 0, this.ctx.currentTime, 0.04);
    }
  }

  unlock() {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  // ------------------------------------------------------------------ helpers
  _tone({ freq = 440, to = null, dur = 0.15, type = 'sine', gain = 0.1, delay = 0, attack = 0.008, bus = null }) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(bus || this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  _noise({ dur = 0.15, gain = 0.1, delay = 0, filter = 'bandpass', freq = 1200, to = null, q = 0.9, attack = 0.006, bus = null }) {
    if (!this.ctx || !this.enabled || !this.noiseBuf) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = filter;
    flt.frequency.setValueAtTime(freq, t0);
    if (to) flt.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt).connect(g).connect(bus || this.sfxBus);
    src.start(t0, Math.random() * 0.4);
    src.stop(t0 + dur + 0.05);
  }

  // --------------------------------------------------------------------- UI
  ui() {
    this._tone({ freq: 720, to: 560, dur: 0.06, type: 'sine', gain: 0.055 });
  }
  click() {
    this._tone({ freq: 260, to: 150, dur: 0.07, type: 'triangle', gain: 0.09 });
  }
  back() {
    this._tone({ freq: 220, to: 140, dur: 0.09, type: 'triangle', gain: 0.075 });
  }
  deny() {
    this._tone({ freq: 150, to: 120, dur: 0.13, type: 'square', gain: 0.035 });
    this._tone({ freq: 140, to: 110, dur: 0.13, type: 'square', gain: 0.035, delay: 0.08 });
  }
  buy() {
    this._tone({ freq: 1180, dur: 0.09, type: 'triangle', gain: 0.09 });
    this._tone({ freq: 1560, dur: 0.14, type: 'triangle', gain: 0.075, delay: 0.07 });
    this._noise({ dur: 0.08, gain: 0.025, freq: 4200, filter: 'highpass', delay: 0.02 });
  }
  unlock() {
    [392, 523, 659, 880].forEach((f, i) => this._tone({ freq: f, dur: 0.24, type: 'triangle', gain: 0.075, delay: i * 0.085 }));
  }

  // ---------------------------------------------------------------- Gameplay
  pickup() {
    this._tone({ freq: 520, dur: 0.1, type: 'sine', gain: 0.085 });
    this._tone({ freq: 780, dur: 0.14, type: 'sine', gain: 0.08, delay: 0.07 });
  }
  disguise() {
    this._noise({ dur: 0.24, gain: 0.07, freq: 700, to: 2600, q: 0.7 });
    this._tone({ freq: 330, to: 494, dur: 0.18, type: 'triangle', gain: 0.06, delay: 0.08 });
  }
  swing() {
    this._noise({ dur: 0.13, gain: 0.075, freq: 1800, to: 500, q: 1.4 });
  }
  neutralize() {
    this._tone({ freq: 150, to: 48, dur: 0.24, type: 'sine', gain: 0.28 });
    this._noise({ dur: 0.17, gain: 0.11, freq: 380, to: 140, filter: 'lowpass', q: 0.5 });
    this._tone({ freq: 1900, to: 900, dur: 0.06, type: 'triangle', gain: 0.05 });
  }
  targetDown() {
    this.neutralize();
    this._tone({ freq: 220, dur: 0.32, type: 'triangle', gain: 0.075, delay: 0.14 });
    this._tone({ freq: 277, dur: 0.36, type: 'triangle', gain: 0.07, delay: 0.23 });
    this._tone({ freq: 330, dur: 0.5, type: 'triangle', gain: 0.075, delay: 0.32 });
  }
  suspicious(level = 1) {
    const base = level > 1 ? 1320 : 1040;
    this._tone({ freq: base, dur: 0.08, type: 'triangle', gain: 0.055 });
    this._tone({ freq: base * 1.18, dur: 0.08, type: 'triangle', gain: 0.04, delay: 0.09 });
  }
  alert() {
    for (let i = 0; i < 3; i++) {
      this._tone({ freq: 880, to: 660, dur: 0.22, type: 'sawtooth', gain: 0.075, delay: i * 0.25 });
      this._tone({ freq: 440, to: 330, dur: 0.22, type: 'square', gain: 0.04, delay: i * 0.25 });
    }
  }
  fail() {
    this._tone({ freq: 220, to: 78, dur: 0.6, type: 'sawtooth', gain: 0.085 });
    this._tone({ freq: 110, to: 44, dur: 0.7, type: 'sine', gain: 0.22 });
    this._noise({ dur: 0.5, gain: 0.06, freq: 400, to: 100, filter: 'lowpass' });
  }
  success() {
    [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => {
      this._tone({ freq: f, dur: 0.42, type: 'triangle', gain: 0.07, delay: i * 0.095 });
    });
    this._tone({ freq: 130.8, dur: 0.9, type: 'sine', gain: 0.12, delay: 0.05 });
    this._noise({ dur: 0.5, gain: 0.022, freq: 5200, filter: 'highpass', delay: 0.35 });
  }
  extractReady() {
    this._tone({ freq: 523, dur: 0.14, type: 'sine', gain: 0.07 });
    this._tone({ freq: 784, dur: 0.24, type: 'sine', gain: 0.075, delay: 0.12 });
  }
  toss() {
    this._noise({ dur: 0.18, gain: 0.06, freq: 500, to: 2100, q: 1.1 });
  }
  lurePop() {
    this._tone({ freq: 190, to: 70, dur: 0.16, type: 'sine', gain: 0.14 });
    this._noise({ dur: 0.32, gain: 0.085, freq: 2600, to: 900, q: 1.2 });
    for (let i = 0; i < 3; i++) {
      this._tone({ freq: 1320 - i * 110, dur: 0.07, type: 'triangle', gain: 0.05, delay: 0.12 + i * 0.15 });
    }
  }
  step(running = false) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (now - this.lastStep < (running ? 0.24 : 0.34)) return;
    this.lastStep = now;
    this._noise({ dur: running ? 0.07 : 0.055, gain: running ? 0.032 : 0.02, freq: running ? 260 : 190, filter: 'lowpass', q: 0.7 });
  }

  // ----------------------------------------------------------------- Ambient
  setAmbient(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    if (!this.ctx) return;
    this._stopAmbient();
    if (mode) this._startAmbient(mode);
  }

  _stopAmbient() {
    if (!this.ambientNodes) return;
    const { nodes, gain } = this.ambientNodes;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0, t, 0.25);
    } catch {}
    setTimeout(() => {
      nodes.forEach((n) => {
        try { n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      try { gain.disconnect(); } catch {}
    }, 1100);
    this.ambientNodes = null;
  }

  _startAmbient(mode) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mode === 'hub' ? 320 : 260;
    filter.Q.value = 0.8;
    filter.connect(gain).connect(this.ambBus);

    const nodes = [];
    const freqs = mode === 'hub' ? [55, 82.5, 110.3] : [48.8, 73.2, 97.8];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.09 : i === 1 ? 0.14 : 0.07;
      osc.connect(g).connect(filter);
      osc.start();
      nodes.push(osc);
    });

    // LFO lento para respiração atmosférica
    const lfo = ctx.createOscillator();
    lfo.frequency.value = mode === 'hub' ? 0.11 : 0.2;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.25;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    nodes.push(lfo);

    const target = mode === 'hub' ? 0.24 : 0.16;
    gain.gain.setTargetAtTime(target, ctx.currentTime, 1.2);
    this.ambientNodes = { nodes, gain };
  }
}
