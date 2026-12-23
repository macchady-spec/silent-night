// Procedural Web Audio: no sound files needed.
export class Sfx {
  init() {
    if (this.ctx) return;
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = C.createGain(); this.master.gain.value = 0.55; this.master.connect(C.destination);
    const len = C.sampleRate * 2, buf = C.createBuffer(1, len, C.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    // continuous wind
    const src = C.createBufferSource(); src.buffer = buf; src.loop = true;
    this.windF = C.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.frequency.value = 400; this.windF.Q.value = 0.6;
    this.windG = C.createGain(); this.windG.gain.value = 0;
    src.connect(this.windF).connect(this.windG).connect(this.master); src.start();
  }
  get t() { return this.ctx ? this.ctx.currentTime : 0; }
  noise(dur, freq, { q = 1, gain = 0.3, type = 'bandpass', when = 0, attack = 0.005, glide } = {}) {
    if (!this.ctx) return;
    const C = this.ctx, s = C.createBufferSource(); s.buffer = this.noiseBuf;
    const f = C.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = C.createGain(), t0 = this.t + when;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (glide) f.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
    s.connect(f).connect(g).connect(this.master); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }
  tone(freq, dur, { type = 'sine', gain = 0.2, when = 0, glide, attack = 0.005 } = {}) {
    if (!this.ctx) return;
    const C = this.ctx, o = C.createOscillator(), g = C.createGain(), t0 = this.t + when;
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  setWind(level) { if (this.windG) { this.windG.gain.setTargetAtTime(level * 0.25, this.t, 0.3); this.windF.frequency.setTargetAtTime(300 + level * 700, this.t, 0.3); } }
  bells() { for (let i = 0; i < 3; i++) { const w = i * 0.07 + Math.random() * 0.03; this.tone(2600 + Math.random() * 900, 0.35, { gain: 0.05, when: w }); this.noise(0.12, 7000, { q: 3, gain: 0.05, when: w }); } }
  pickup() { [880, 1175, 1568].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', gain: 0.12, when: i * 0.06 })); }
  crunch() { for (let i = 0; i < 3; i++) this.noise(0.07, 1500, { type: 'lowpass', gain: 0.35, when: i * 0.06 }); }
  creak() { this.tone(160, 0.45, { type: 'sawtooth', gain: 0.07, glide: 95 }); this.noise(0.4, 300, { q: 8, gain: 0.15 }); }
  bark() { [0, 0.22].forEach(w => { this.tone(520, 0.13, { type: 'sawtooth', gain: 0.2, when: w, glide: 260 }); this.noise(0.12, 900, { gain: 0.3, when: w }); }); }
  hit() { this.noise(0.6, 600, { type: 'lowpass', gain: 0.8, glide: 80 }); this.tone(70, 0.5, { gain: 0.5, glide: 35 }); }
  thunder() { this.noise(2.2, 400, { type: 'lowpass', gain: 0.9, attack: 0.02, glide: 60 }); }
  chains() { for (let i = 0; i < 3; i++) { this.noise(0.08, 3200 + Math.random() * 2000, { q: 12, gain: 0.25, when: i * 0.05 }); } this.tone(1800, 0.3, { gain: 0.04, type: 'triangle' }); }
  rustle() { this.noise(0.35, 2500, { q: 0.7, gain: 0.25 }); }
  freeze() { for (let i = 0; i < 8; i++) this.tone(1200 + i * 220, 0.9, { type: 'sine', gain: 0.05, when: i * 0.04 }); this.noise(1, 6000, { q: 2, gain: 0.08, glide: 12000 }); }
  whoosh() { this.noise(0.8, 300, { q: 0.8, gain: 0.4, glide: 2000 }); }
  good() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', gain: 0.12, when: i * 0.08 })); }
  bad() { [392, 311, 233].forEach((f, i) => this.tone(f, 0.35, { type: 'square', gain: 0.06, when: i * 0.12 })); }
  gasp() { this.noise(0.5, 1200, { q: 2, gain: 0.3, attack: 0.05, glide: 2400 }); }
  // "Silent Night" (Franz Gruber, 1818 — public domain), played on a soft music box.
  music(on) {
    if (!this.ctx) return;
    clearTimeout(this._mt); if (!on) return;
    const N = { C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698 };
    const tune = [['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3],
      ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1],
      ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', .5], ['B4', 1], ['C5', 3], ['E5', 3], ['C5', 1], ['G4', 1], ['E4', 1], ['G4', 1.5], ['F4', .5], ['D4', 1], ['C4', 6]];
    const beat = 0.36; let w = 0;
    for (const [n, b] of tune) { this.tone(N[n], b * beat + 0.8, { type: 'sine', gain: 0.07, when: w, attack: 0.01 }); this.tone(N[n] * 2, 0.6, { type: 'triangle', gain: 0.015, when: w }); w += b * beat; }
    this._mt = setTimeout(() => this.music(true), (w + 2) * 1000);
  }
}
