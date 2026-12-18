// Procedural Web Audio SFX engine — zero external files, crisp retro broadcast foley.

const MUTE_KEY = 'bazariya_mute_v1';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.32;
        this.master.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 0.5);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(val) {
    this.muted = !!val;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.32, this.ctx.currentTime, 0.015);
    }
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {}
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _ready() {
    return !this.muted && !!this.ctx && !!this.master && this.ctx.state === 'running';
  }

  _tone(type, f1, f2, dur, gain = 0.25, delay = 0) {
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(25, f2), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise(dur, freq = 1200, gain = 0.2, q = 1.2, delay = 0) {
    if (!this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(freq, t);
    flt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  shoot(heroId) {
    if (!this._ready()) return;
    switch (heroId) {
      case 'toster':
        this._tone('triangle', 520, 190, 0.08, 0.28);
        this._tone('sine', 1320, 980, 0.045, 0.07);
        this._noise(0.04, 2400, 0.14);
        break;
      case 'claude':
        this._noise(0.14, 900, 0.42, 0.7);
        this._tone('sawtooth', 190, 55, 0.16, 0.34);
        break;
      case 'gemini':
        this._noise(0.16, 1500, 0.45, 0.6);
        this._tone('square', 240, 75, 0.14, 0.22);
        break;
      case 'deepseek':
        this._tone('sawtooth', 620, 210, 0.06, 0.18);
        this._noise(0.04, 2800, 0.1);
        break;
      case 'grok':
        this._tone('triangle', 340, 110, 0.11, 0.28);
        this._tone('sine', 880, 440, 0.06, 0.12);
        break;
      case 'gemma':
        this._tone('sine', 420, 680, 0.09, 0.2);
        this._noise(0.07, 1900, 0.15);
        break;
      default:
        this._tone('square', 440, 180, 0.07, 0.18);
        this._noise(0.04, 2000, 0.12);
    }
  }

  hit(crit = false) {
    if (!this._ready()) return;
    if (crit) {
      this._tone('triangle', 980, 1480, 0.07, 0.22);
      this._tone('sine', 1480, 1960, 0.08, 0.12, 0.03);
    } else {
      this._tone('triangle', 260, 140, 0.045, 0.14);
    }
  }

  kill(isBoss = false) {
    if (!this._ready()) return;
    if (isBoss) {
      this._noise(0.45, 500, 0.48, 0.5);
      this._tone('sawtooth', 180, 38, 0.5, 0.4);
      this._tone('triangle', 523, 784, 0.25, 0.28, 0.2);
      this._tone('triangle', 784, 1046, 0.35, 0.3, 0.36);
      return;
    }
    this._noise(0.11, 1050, 0.26, 0.9);
    this._tone('sine', 340, 640, 0.09, 0.2);
  }

  toasterDing() {
    if (!this._ready()) return;
    this._tone('sine', 1568, 1568, 0.32, 0.18);
    this._tone('sine', 2349, 2349, 0.22, 0.09);
  }

  dash() {
    if (!this._ready()) return;
    this._noise(0.12, 1600, 0.24, 0.9);
    this._tone('sine', 260, 560, 0.1, 0.16);
  }

  ability() {
    if (!this._ready()) return;
    this._tone('triangle', 392, 784, 0.14, 0.26);
    this._tone('sine', 587, 1175, 0.18, 0.18, 0.06);
  }

  reloadStart() {
    if (!this._ready()) return;
    this._tone('square', 280, 190, 0.045, 0.1);
  }

  reload() {
    if (!this._ready()) return;
    this._tone('triangle', 310, 460, 0.055, 0.16);
    this._tone('sine', 780, 1040, 0.06, 0.15, 0.12);
  }

  ricochet() {
    if (!this._ready()) return;
    this._tone('sine', 1100 + Math.random() * 400, 620, 0.07, 0.14);
  }

  censor() {
    if (!this._ready()) return;
    this._tone('square', 980, 980, 0.14, 0.12);
  }

  pickup() {
    if (!this._ready()) return;
    this._tone('sine', 660, 880, 0.08, 0.18);
    this._tone('sine', 880, 1320, 0.11, 0.18, 0.06);
  }

  hurt() {
    if (!this._ready()) return;
    this._tone('sawtooth', 160, 58, 0.2, 0.34);
    this._noise(0.14, 600, 0.3, 0.6);
  }

  tramHorn() {
    if (!this._ready()) return;
    this._tone('sawtooth', 260, 250, 0.45, 0.22);
    this._tone('sawtooth', 326, 318, 0.45, 0.18);
    this._tone('triangle', 1480, 1480, 0.12, 0.16, 0.18);
    this._tone('triangle', 1480, 1480, 0.12, 0.14, 0.34);
  }

  bossSpawn() {
    if (!this._ready()) return;
    this._tone('sawtooth', 146, 110, 0.5, 0.28);
    this._tone('sawtooth', 155, 98, 0.55, 0.22, 0.28);
  }

  uiClick() {
    if (!this._ready()) return;
    this._tone('triangle', 600, 400, 0.04, 0.12);
  }

  explosion() {
    if (!this._ready()) return;
    this._noise(0.32, 420, 0.45, 0.55);
    this._tone('sawtooth', 140, 34, 0.3, 0.34);
  }

  doorSlam() {
    if (!this._ready()) return;
    this._noise(0.14, 340, 0.34, 0.8);
    this._tone('square', 120, 58, 0.12, 0.22);
  }

  chest() {
    if (!this._ready()) return;
    this._tone('triangle', 523, 659, 0.1, 0.22);
    this._tone('triangle', 659, 784, 0.12, 0.22, 0.08);
    this._tone('sine', 1046, 1318, 0.2, 0.22, 0.16);
  }

  loreUnlock() {
    if (!this._ready()) return;
    this._tone('sine', 587, 880, 0.12, 0.2);
    this._tone('sine', 880, 1175, 0.22, 0.2, 0.1);
  }

  swap() {
    if (!this._ready()) return;
    this._tone('triangle', 420, 740, 0.05, 0.14);
  }

  blank() {
    if (!this._ready()) return;
    this._noise(0.28, 2200, 0.36, 0.45);
    this._tone('sine', 960, 180, 0.24, 0.25);
  }
}

export const sfx = new SoundEngine();
