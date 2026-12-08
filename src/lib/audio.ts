import { CONFIG } from "../config";

type Snap = { started: boolean; muted: boolean };

const AC: typeof AudioContext | undefined =
  typeof window !== "undefined"
    ? window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    : undefined;

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** A slow, dreamy C – Am – F – G music-box loop */
const CHORDS = [
  { bass: 36, notes: [60, 64, 67, 71, 74] },
  { bass: 33, notes: [57, 60, 64, 67, 71] },
  { bass: 41, notes: [57, 60, 64, 65, 69] },
  { bass: 43, notes: [59, 62, 64, 67, 71] },
];
const MELODY: (number | null)[][] = [
  [79, null, 76, null, 74, null, 76, null],
  [72, null, 76, null, 79, null, 76, null],
  [77, null, 76, null, 72, null, 69, null],
  [74, null, 71, null, 67, 71, 74, null],
];
const ARP = [0, 2, 1, 3, 2, 4, 3, 2];
const EIGHTH = 0.42;

/** Happy Birthday (in C) — [midi, beats] */
const HB: [number, number][] = [
  [67, 0.75], [67, 0.25], [69, 1], [67, 1], [72, 1], [71, 2],
  [67, 0.75], [67, 0.25], [69, 1], [67, 1], [74, 1], [72, 2],
  [67, 0.75], [67, 0.25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 1],
  [77, 0.75], [77, 0.25], [76, 1], [72, 1], [74, 1], [72, 2],
];

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private sfx!: GainNode;
  private noiseBuf: AudioBuffer | null = null;
  private nextTime = 0;
  private step = 0;
  private bar = 0;
  private el: HTMLAudioElement | null = null;
  private snap: Snap = { started: false, muted: false };
  private subs = new Set<() => void>();

  subscribe = (cb: () => void) => {
    this.subs.add(cb);
    return () => {
      this.subs.delete(cb);
    };
  };
  getSnapshot = () => this.snap;
  private emit(patch: Partial<Snap>) {
    this.snap = { ...this.snap, ...patch };
    this.subs.forEach((f) => f());
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (!AC) return null;
    const ctx = new AC();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);

    // soft reverb
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.6);
    const imp = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = imp.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    conv.buffer = imp;
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    conv.connect(wet);
    wet.connect(this.master);

    this.music = ctx.createGain();
    this.music.gain.value = 1;
    this.music.connect(this.master);
    const mSend = ctx.createGain();
    mSend.gain.value = 0.7;
    this.music.connect(mSend);
    mSend.connect(conv);

    this.sfx = ctx.createGain();
    this.sfx.gain.value = 1;
    this.sfx.connect(this.master);
    const sSend = ctx.createGain();
    sSend.gain.value = 0.35;
    this.sfx.connect(sSend);
    sSend.connect(conv);

    return ctx;
  }

  /** Must be called from a user gesture */
  start() {
    const ctx = this.ensure();
    if (!ctx) return;
    ctx.resume().catch(() => {});
    if (this.snap.started) return;
    this.emit({ started: true });
    const t = ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(0, t);
    this.master.gain.linearRampToValueAtTime(this.snap.muted ? 0 : 1, t + 2.5);

    if (CONFIG.musicUrl) {
      const el = new Audio(CONFIG.musicUrl);
      el.loop = true;
      el.volume = 0.6;
      el.muted = this.snap.muted;
      el.play().catch(() => {});
      this.el = el;
    } else {
      this.nextTime = t + 0.25;
      window.setInterval(this.tick, 110);
    }
  }

  setMuted(m: boolean) {
    this.emit({ muted: m });
    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(m ? 0 : 1, t, 0.12);
    }
    if (this.el) this.el.muted = m;
  }
  toggle() {
    this.setMuted(!this.snap.muted);
  }

  private tick = () => {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.nextTime < ctx.currentTime - 0.15) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.5) {
      this.schedule(this.nextTime);
      this.nextTime += EIGHTH;
    }
  };

  private schedule(t: number) {
    const chord = CHORDS[this.bar % 4];
    const s = this.step;
    if (s === 0) {
      this.pad(mtof(chord.notes[0]), t, EIGHTH * 8);
      this.pad(mtof(chord.notes[2]), t, EIGHTH * 8);
      this.pad(mtof(chord.notes[4]), t, EIGHTH * 8);
      this.bell(mtof(chord.bass), t, 0.1, 3, this.music, true);
    }
    this.bell(mtof(chord.notes[ARP[s]]), t, 0.04, 2.2, this.music);
    const m = MELODY[this.bar % 4][s];
    if (m) this.bell(mtof(m), t, 0.075, 2.6, this.music);
    this.step++;
    if (this.step === 8) {
      this.step = 0;
      this.bar++;
    }
  }

  private pad(f: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.014, t + 1.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.6);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.music);
    o.start(t);
    o.stop(t + dur + 1.8);
  }

  private bell(f: number, t: number, vol: number, dur: number, bus: AudioNode, soft = false) {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    out.connect(bus);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(vol, t + (soft ? 0.03 : 0.007));
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const a = ctx.createOscillator();
    a.type = "sine";
    a.frequency.value = f;
    a.connect(out);
    a.start(t);
    a.stop(t + dur + 0.1);
    if (!soft) {
      const b = ctx.createOscillator();
      b.type = "sine";
      b.frequency.value = f * 4.01;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(vol * 0.35, t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      b.connect(bg);
      bg.connect(out);
      b.start(t);
      b.stop(t + 0.35);
    }
  }

  private getNoise() {
    const ctx = this.ctx!;
    if (!this.noiseBuf) {
      const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = b;
    }
    return this.noiseBuf;
  }

  private noise(t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, vol: number, q = 1) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise();
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfx);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  private ready() {
    return this.ctx && this.snap.started ? this.ctx : null;
  }

  /* ---------- sound effects ---------- */
  twang(power = 1) {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(240 + power * 60, t);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + 0.55);
    this.noise(t + 0.01, 0.4, "bandpass", 2600, 500, 0.12 + power * 0.06, 1.2);
  }

  thud() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.45, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + 0.3);
    this.noise(t, 0.12, "lowpass", 900, 200, 0.18);
    this.bell(mtof(88 + Math.floor(Math.random() * 3)), t + 0.03, 0.05, 1.2, this.sfx);
  }

  pop() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.noise(t, 0.3, "highpass", 1500, 4000, 0.22);
    [72, 76, 79, 84, 88, 91].forEach((n, i) => this.bell(mtof(n), t + 0.05 + i * 0.07, 0.1, 2.4, this.sfx));
    this.duck(3);
  }

  glow() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [60, 67, 72, 76, 79].forEach((n, i) => this.bell(mtof(n), t + i * 0.12, 0.07, 4, this.sfx, true));
  }

  click() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.bell(mtof(96), t, 0.06, 0.6, this.sfx);
  }

  unlock() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.noise(t, 0.08, "highpass", 3000, 6000, 0.2);
    [84, 88, 91, 96].forEach((n, i) => this.bell(mtof(n), t + 0.1 + i * 0.09, 0.08, 2, this.sfx));
  }

  whoosh() {
    const ctx = this.ready();
    if (!ctx) return;
    this.noise(ctx.currentTime, 0.5, "bandpass", 400, 2400, 0.12, 0.8);
  }

  snuff() {
    const ctx = this.ready();
    if (!ctx) return;
    this.noise(ctx.currentTime, 0.22, "bandpass", 1400, 600, 0.1, 1.5);
  }

  cut() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.noise(t, 0.22, "bandpass", 4200, 900, 0.2, 1.4);
    this.noise(t + 0.12, 0.12, "lowpass", 700, 180, 0.2);
  }

  birthday() {
    const ctx = this.ready();
    if (!ctx || CONFIG.musicUrl) return;
    this.duck(14);
    const beat = 0.52;
    let t = ctx.currentTime + 0.4;
    for (const [m, b] of HB) {
      this.bell(mtof(m), t, 0.15, 1.8, this.sfx);
      this.bell(mtof(m - 12), t, 0.05, 1.8, this.sfx, true);
      t += b * beat;
    }
  }

  duck(seconds: number) {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    const t = ctx.currentTime;
    this.music.gain.cancelScheduledValues(t);
    this.music.gain.setTargetAtTime(0.22, t, 0.25);
    this.music.gain.setTargetAtTime(1, t + seconds, 0.9);
  }
}

export const audio = new AudioEngine();
