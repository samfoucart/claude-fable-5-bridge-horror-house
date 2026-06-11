// Fully procedural sound design — Web Audio API, no audio files.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.droneGain = null;
    this.started = false;
  }

  init() {
    if (this.started) return;
    this.started = true;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(this.ctx.destination);
    this.startDrone();
  }

  now() { return this.ctx.currentTime; }

  noiseBuffer(seconds = 1) {
    const len = this.ctx.sampleRate * seconds;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // ---------- ambient bed ----------
  startDrone() {
    const t = this.now();
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0, t);
    this.droneGain.gain.linearRampToValueAtTime(0.12, t + 4);
    this.droneGain.connect(this.master);

    for (const [freq, type] of [[55, 'sine'], [55.7, 'triangle'], [110.4, 'sine']]) {
      const o = this.ctx.createOscillator();
      o.type = type; o.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = freq > 100 ? 0.12 : 0.4;
      o.connect(g); g.connect(this.droneGain);
      o.start();
    }
    // airy noise layer
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(3); src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 220;
    const g = this.ctx.createGain(); g.gain.value = 0.25;
    src.connect(f); f.connect(g); g.connect(this.droneGain);
    src.start();

    // slow breathing LFO on the whole bed
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoG = this.ctx.createGain(); lfoG.gain.value = 0.045;
    lfo.connect(lfoG); lfoG.connect(this.droneGain.gain);
    lfo.start();
  }

  swellDrone() { // chase mode — the house gets louder
    const t = this.now();
    this.droneGain.gain.cancelScheduledValues(t);
    this.droneGain.gain.linearRampToValueAtTime(0.3, t + 2.5);
  }

  // ---------- one-shots ----------
  creak() {
    const t = this.now();
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(150 + Math.random() * 80, t);
    o.frequency.exponentialRampToValueAtTime(40 + Math.random() * 30, t + 1.1);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 300; f.Q.value = 6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    o.connect(f); f.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + 1.3);
  }

  whisper() {
    const t = this.now();
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(2);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = 9;
    f.frequency.setValueAtTime(900, t);
    // syllable-like sweeps
    for (let i = 0; i < 6; i++)
      f.frequency.linearRampToValueAtTime(700 + Math.random() * 2200, t + 0.25 * (i + 1));
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    for (let i = 0; i < 6; i++) {
      g.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.05, t + 0.25 * i + 0.12);
      g.gain.linearRampToValueAtTime(0.012, t + 0.25 * i + 0.24);
    }
    g.gain.linearRampToValueAtTime(0, t + 1.7);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + 1.8);
  }

  slam() {
    const t = this.now();
    // body thump
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(80, t);
    o.frequency.exponentialRampToValueAtTime(28, t + 0.3);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.9, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(og); og.connect(this.master);
    o.start(t); o.stop(t + 0.55);
    // wood crack
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.4);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  }

  sting(loud = 1) {
    const t = this.now();
    // dissonant cluster
    for (const freq of [592, 622, 666, 1244]) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = freq * (0.98 + Math.random() * 0.04);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16 * loud, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 1);
    }
    // shriek noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(1);
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 1500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.4 * loud, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
    // low boom underneath
    const b = this.ctx.createOscillator();
    b.frequency.setValueAtTime(60, t);
    b.frequency.exponentialRampToValueAtTime(25, t + 0.8);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.8 * loud, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    b.connect(bg); bg.connect(this.master);
    b.start(t); b.stop(t + 1);
  }

  heartbeat() {
    const t = this.now();
    for (const [off, vol] of [[0, 0.55], [0.18, 0.4]]) {
      const o = this.ctx.createOscillator();
      o.frequency.setValueAtTime(52, t + off);
      o.frequency.exponentialRampToValueAtTime(30, t + off + 0.12);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.16);
      o.connect(g); g.connect(this.master);
      o.start(t + off); o.stop(t + off + 0.2);
    }
  }

  footstep(running = false) {
    if (!this.started) return;
    const t = this.now();
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.12);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = running ? 380 : 280;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(running ? 0.22 : 0.13, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  }

  chime() { // key pickup
    const t = this.now();
    for (const [freq, off] of [[660, 0], [880, 0.12]]) {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.6);
      o.connect(g); g.connect(this.master);
      o.start(t + off); o.stop(t + off + 0.7);
    }
  }

  click() {
    if (!this.started) return;
    const t = this.now();
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.03);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    src.connect(g); g.connect(this.master);
    src.start(t);
  }

  creakDoorOpen() {
    const t = this.now();
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(90, t);
    o.frequency.linearRampToValueAtTime(240, t + 1.6);
    o.frequency.linearRampToValueAtTime(140, t + 2.4);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.3);
    g.gain.linearRampToValueAtTime(0.001, t + 2.6);
    o.connect(f); f.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + 2.7);
  }
}
