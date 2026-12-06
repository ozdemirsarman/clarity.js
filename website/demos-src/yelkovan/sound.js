// All sound is synthesized live; no samples or external tracks.
export class FlightAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.beat = 0;
    this.next = 0;
  }
  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      this.ctx = new C();
      this.out = this.ctx.createGain();
      this.out.gain.value = this.enabled ? 0.27 : 0;
      this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  mute() {
    this.enabled = !this.enabled;
    if (this.ctx) this.out.gain.setTargetAtTime(this.enabled ? 0.27 : 0, this.ctx.currentTime, 0.025);
    return this.enabled;
  }
  tone(freq, end, length, type, vol, delay = 0) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.enabled) return;
    const t = c.currentTime + delay,
      o = c.createOscillator(),
      v = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(end, t + length);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, length * 0.25));
    v.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(v);
    v.connect(this.out);
    o.start(t);
    o.stop(t + length + 0.02);
  }
  event(key) {
    if (key === 'shot') this.tone(680, 280, 0.065, 'triangle', 0.16);
    if (key === 'kill' || key === 'burst') {
      this.tone(120, 28, key === 'burst' ? 0.42 : 0.14, 'sawtooth', 0.18);
      this.tone(225, 60, 0.09, 'triangle', 0.17);
    }
    if (key === 'gust') {
      this.tone(120, 720, 0.32, 'sine', 0.35);
      this.tone(240, 1170, 0.28, 'triangle', 0.2, 0.05);
    }
    if (key === 'hurt' || key === 'lost') this.tone(170, 42, 0.3, 'sawtooth', 0.25);
    if (key === 'repair' || key === 'stage' || key === 'clear' || key === 'won') {
      [329.63, 440, 554.37, 659.25].forEach((f, i) => this.tone(f, f, 0.24, 'sine', 0.27, i * 0.085));
    }
    if (key === 'boss') {
      this.tone(205, 120, 0.42, 'triangle', 0.3);
      this.tone(205, 120, 0.42, 'triangle', 0.3, 0.55);
    }
  }
  music(g) {
    if (!this.ctx || g.mode !== 'play' || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (now < this.next) return;
    const beat = this.beat++ % 16;
    const offsets = [0, 7, 12, 3, 10, 5],
      scale = [0, 7, 12, 10, 3, 7, 14, 10, 0, 5, 12, 8, 3, 7, 10, 5];
    const root = 110 * 2 ** (offsets[g.stage] / 12),
      n = scale[beat] + (g.phase === 'boss' ? 3 : 0);
    this.tone(root * 2 ** (n / 12), root * 2 ** (n / 12), beat % 4 === 0 ? 0.23 : 0.14, 'triangle', 0.115);
    if (beat % 4 === 0) this.tone(root / 2, root / 2, 0.36, 'sine', 0.24);
    if (beat % 4 === 2) this.tone(89, 39, 0.1, 'sine', 0.2);
    this.next = now + (g.phase === 'boss' ? 0.15 : 0.2);
  }
  close() {
    if (this.ctx) this.ctx.close().catch(() => {});
  }
}
