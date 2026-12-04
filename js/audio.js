// Every sound is made on the spot with the Web Audio API; there are no sound files.
// The sound button in the top bar sets `on` for both the sounds and the buzz (js/main.js).
// (The shape of this file comes from Blockers' js/audio.js; the sounds are Swallower's own.)

const VOLUME = 0.5;
const GULP_GAP = 0.06; // at most about 16 gulps a second sound, however many things fall in
// (and as many big thumps: a few sounds in any tenth of a second, whatever falls in at once)

export class Sound {
  constructor() {
    this._on = true;
    this.ctx = null;
    this.lastGulp = -Infinity; this.lastBig = -Infinity;
  }

  // Off silences everything at once, notes already playing or scheduled included: the master
  // volume goes to 0 within 5 ms. On brings it back.
  get on() { return this._on; }
  set on(v) {
    this._on = !!v;
    if (!this.master) return;
    const g = this.master.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(this._on ? VOLUME : 0, t + 0.005);
  }

  // Browsers start audio only after a tap; every tap calls this.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this._on ? VOLUME : 0;
      this.master.connect(this.ctx.destination);
    }
    // Not only 'suspended': iOS leaves a context 'interrupted' after a call or the lock screen.
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  // A context not yet running has its clock stopped: notes made then would all sound at once when
  // it starts, so none are made.
  tone(freq, dur, { type = 'sine', vol = 0.3, slide = 0, delay = 0 } = {}) {
    if (!this.on || this.ctx?.state !== 'running') return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    // A finished note lets go of the master: Safari keeps nodes still connected.
    o.onended = () => { o.disconnect(); g.disconnect(); };
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // A thing falls in: a short "bloop" that climbs with a run of gulps; big things thump.
  gulp(combo = 1, big = false) {
    if (this.ctx?.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (now - (big ? this.lastBig : this.lastGulp) < GULP_GAP) return;
    this.lastGulp = now;
    if (big) this.lastBig = now;
    const f = 300 * 2 ** (Math.min(combo, 14) / 14);
    if (big) {
      this.tone(110, 0.22, { type: 'sine', vol: 0.4, slide: 0.5 });
      this.tone(f * 1.5, 0.12, { type: 'triangle', vol: 0.12, slide: 1.6, delay: 0.05 });
    } else {
      this.tone(f, 0.09, { type: 'sine', vol: 0.22, slide: 0.55 });
      this.tone(f * 2, 0.05, { type: 'triangle', vol: 0.05, slide: 1.4, delay: 0.03 });
    }
  }
  sizeUp() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', vol: 0.16, delay: i * 0.05 })); }
  goal() { [880, 1175].forEach((f, i) => this.tone(f, 0.16, { type: 'sine', vol: 0.16, delay: i * 0.08 })); }
  pickup() { [784, 988, 1318, 1568].forEach((f, i) => this.tone(f, 0.1, { type: 'sine', vol: 0.12, delay: i * 0.04 })); }
  ouch() { this.tone(260, 0.3, { type: 'square', vol: 0.08, slide: 0.45 }); this.tone(180, 0.25, { type: 'sawtooth', vol: 0.05, slide: 0.6, delay: 0.05 }); }
  tick(urgent) { this.tone(urgent ? 1046 : 784, 0.05, { type: 'square', vol: 0.05 }); }
  tap() { this.tone(660, 0.05, { type: 'triangle', vol: 0.1 }); }
  star(k) { this.tone([988, 1175, 1568][k] || 1568, 0.14, { type: 'triangle', vol: 0.15, delay: 0.35 + k * 0.28 }); }
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.24, { type: 'triangle', vol: 0.2, delay: i * 0.09 })); }
  lose() { [392, 349, 311, 262].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.17, delay: i * 0.16 })); }
  allClear() {
    [523, 659, 784, 1046, 784, 1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, 0.26, { type: 'triangle', vol: 0.2, delay: i * 0.11 }));
  }
}

// Haptics. Android has navigator.vibrate; iPhone Safari (iOS 18 and later) gives a tick when a
// switch-style checkbox is toggled, so a hidden one is clicked (as Blockers does).
export class Buzz {
  constructor(label) { this.label = label; this.on = true; this.last = 0; }
  tick(gap = 70) {
    if (!this.on) return;
    const now = performance.now();
    if (now - this.last < gap) return;
    // Before the first tap the browser blocks a buzz (and logs an error saying so): only our
    // automated player moves the hole then.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    this.last = now;
    if (navigator.vibrate) navigator.vibrate(8);
    else if (this.label) this.label.click();
  }
}
