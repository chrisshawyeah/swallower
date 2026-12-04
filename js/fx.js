// The flat layer over the board: "+1" pops where things fall in, cheer words for a run of gulps,
// confetti for a win, arrows at the screen's edge pointing to goal things out of sight, the hole's
// "Size N" tag, rings that ride with the hole, a sting's seconds flying to the clock, and the faint
// ring and dot under the finger.

const FONT = '900 {s}px "Nunito", ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", sans-serif';
const font = s => FONT.replace('{s}', Math.round(s));
// New numbers one frame may start, however many things fall in that frame.
const POP_BURST = 6;
// A loss (a prickle ball's seconds): red, so it reads over the purple ball it starts on.
const BAD = '#ff4f6a';

export class Fx {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.pops = [];
    this.words = [];
    this.confetti = [];
    this.arrows = [];
    this.rings = [];
    this.hole = null; // the hole on the screen ({ x, y, r }), set each frame by js/main.js
    this.tag = null;
    this.finger = null;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    // The canvas's own size, as js/render.js reads it, so the two layers agree.
    this.w = this.canvas.clientWidth || window.innerWidth; this.h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
  }

  // A number rising from where a thing went in; goal things in gold. Numbers that come close
  // together in time and place add up into one ("+6"), rather than piling into "+1+1+1".
  // `kind` is 'gold', 'plain' or 'bad' (a loss, in red). With `to` ({ x, y, life }) it flies
  // there instead, over `life` seconds (a sting's seconds, off to the clock), and lands with a ring.
  pop(x, y, text, kind = 'plain', to = null) {
    if (to) { this.pops.push({ x, y, x0: x, y0: y, text, n: 0, kind, t: 0, life: to.life, to }); return; }
    const n = /^\+(\d+)$/.exec(text)?.[1];
    const last = this.pops[this.pops.length - 1];
    // Past a few new numbers in one frame (a sweep through thousands of crumbs), the rest add in.
    const burst = (this.made = (this.made || 0) + 1) > POP_BURST;
    if (n && last && last.n && last.t < 0.35 && (burst || Math.hypot(last.x0 - x, last.y0 - y) < 90)) {
      last.n += Number(n); last.text = `+${last.n}`; last.t = Math.min(last.t, 0.12);
      if (kind === 'gold') last.kind = 'gold';
      return;
    }
    if (this.pops.length > 40) this.pops.shift();
    this.pops.push({ x: x + (Math.random() - 0.5) * 24, y, x0: x, y0: y, text, n: n ? Number(n) : 0, kind, t: 0, life: 0.8 });
  }

  // A ring that grows from (x, y) and fades: a puff where something big went in, a burst at a size up.
  // `onHole` keeps it on the hole as the hole moves (and in step with its size on the screen).
  ring(x, y, color, r0, r1, life = 0.4, width = 6, onHole = false) {
    // One ring of a colour a frame: a frame that swallows many big things puffs once.
    if ((this.ringsNow ||= []).includes(color)) return;
    this.ringsNow.push(color);
    if (this.rings.length > 12) this.rings.shift();
    this.rings.push({ x, y, color, r0, r1, life, t: 0, width, at: onHole && this.hole?.r > 0 ? this.hole.r : 0 });
  }

  // A big word in the middle (a run of gulps, a size up, a prickle ball). It takes the place of a
  // word still showing; one already floating away finishes.
  word(text, color = '#ffffff', size = 44, life = 1.1) {
    this.words = this.words.filter(w => w.t > w.life * 0.7);
    this.words.push({ text, color, size, t: 0, life });
  }

  party() {
    const colors = ['#ff4b5c', '#ffd23f', '#36c46f', '#3f7cff', '#ff6fb3', '#9a5cf5', '#ff9a2e', '#1fc6bd'];
    for (let k = 0; k < 150; k++) {
      this.confetti.push({
        x: this.w / 2 + (Math.random() - 0.5) * 80, y: this.h * 0.4,
        vx: (Math.random() - 0.5) * 900, vy: -300 - Math.random() * 750,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
        w: 8 + Math.random() * 8, h: 4 + Math.random() * 5, color: colors[k % colors.length], life: 2.2 + Math.random(),
      });
    }
  }

  // A new level starts with none of the last one's pops, words, rings or confetti.
  clear() { this.pops = []; this.words = []; this.rings = []; this.confetti = []; }

  // A picture from its address, made once.
  image(src) {
    this.images ||= new Map();
    if (!this.images.has(src)) { const im = new Image(); im.src = src; this.images.set(src, im); }
    return this.images.get(src);
  }

  // Where the size tag (tw pixels wide, 26 high) is drawn: under the hole, but kept on the screen,
  // as the hole can sit at the board's front edge or a side, with its own spot near or off the edge.
  tagAt(x, y, tw) {
    const m = 6;
    return [Math.max(tw / 2 + m, Math.min(this.w - tw / 2 - m, x)), Math.max(13 + m, Math.min(this.h - 13 - m, y))];
  }

  draw(dt) {
    this.made = 0; if (this.ringsNow) this.ringsNow.length = 0;
    const g = this.g, d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // The finger's ring and dot.
    if (this.finger) {
      const f = this.finger;
      g.globalAlpha = 0.45;
      g.lineWidth = 3; g.strokeStyle = '#ffffff';
      g.beginPath(); g.arc(f.ax, f.ay, f.reach, 0, 7); g.stroke();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(f.x, f.y, 16, 0, 7); g.fill();
      g.globalAlpha = 1;
    }
    // The hole's size tag.
    if (this.tag) {
      const { x, y, text, hot } = this.tag;
      g.font = font(15);
      const tw = g.measureText(text).width + 22;
      const [tx, ty] = this.tagAt(x, y, tw);
      g.fillStyle = hot ? '#ffd23f' : 'rgba(42,26,61,0.82)';
      roundRect(g, tx - tw / 2, ty - 13, tw, 26, 13); g.fill();
      g.fillStyle = hot ? '#2a1a3d' : '#ffffff';
      g.fillText(text, tx, ty + 1);
    }
    // Rings.
    for (const r of this.rings) {
      r.t += dt;
      const k = Math.min(1, r.t / r.life), e = 1 - (1 - k) ** 3;
      const h = r.at && this.hole, s = h ? h.r / r.at : 1, rad = (r.r0 + (r.r1 - r.r0) * e) * s;
      g.globalAlpha = 1 - k;
      g.strokeStyle = r.color; g.lineWidth = r.width * (1 - k * 0.6);
      g.beginPath(); g.ellipse(h ? h.x : r.x, h ? h.y : r.y, rad, rad * 0.8, 0, 0, 7); g.stroke();
    }
    g.globalAlpha = 1;
    this.rings = this.rings.filter(r => r.t < r.life);
    // Badges over goal things still too big for the hole: the size that takes them.
    for (const b of this.badges || []) {
      g.font = font(14);
      const tw = g.measureText(b.text).width + 18;
      g.fillStyle = '#ffd23f'; g.strokeStyle = '#2a1a3d'; g.lineWidth = 3;
      roundRect(g, b.x - tw / 2, b.y - 12, tw, 24, 12); g.fill(); g.stroke();
      g.fillStyle = '#2a1a3d'; g.fillText(b.text, b.x, b.y + 1);
    }
    // Arrows to goal things out of sight, on the screen's edge.
    // Each is a bubble with the goal thing's picture and a point toward it.
    for (const a of this.arrows) {
      g.save();
      g.translate(a.x, a.y);
      g.rotate(a.angle);
      g.fillStyle = '#ffffff'; g.strokeStyle = '#2a1a3d'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(30, 0); g.lineTo(12, -11); g.lineTo(12, 11); g.closePath(); g.fill(); g.stroke();
      g.restore();
      g.fillStyle = '#ffffff'; g.strokeStyle = '#2a1a3d'; g.lineWidth = 3;
      g.beginPath(); g.arc(a.x, a.y, 19, 0, 7); g.fill(); g.stroke();
      const img = a.icon && this.image(a.icon);
      if (img && img.complete) g.drawImage(img, a.x - 16, a.y - 16, 32, 32);
    }
    // Pops.
    for (const p of this.pops) {
      p.t += dt;
      const k = p.t / p.life;
      if (p.to) {
        // Flying: a hop up out of the hole, then on to where it goes, a little smaller as it lands.
        const e = Math.min(1, k) ** 2 * (3 - 2 * Math.min(1, k)), x = p.x0 + (p.to.x - p.x0) * e;
        const y = p.y0 + (p.to.y - p.y0) * e - Math.sin(Math.PI * Math.min(1, k)) * 36;
        g.globalAlpha = 1; g.font = font(30 * (k < 0.15 ? 0.6 + (k / 0.15) * 0.5 : 1.1 - k * 0.35));
        g.lineWidth = 6; g.strokeStyle = '#2a1a3d'; g.strokeText(p.text, x, y);
        g.fillStyle = BAD; g.fillText(p.text, x, y);
        if (k >= 1) this.ring(p.to.x, p.to.y, BAD, 12, 36, 0.35, 5);
        continue;
      }
      const y = p.y - 70 * Math.sqrt(k);
      const s = (p.kind === 'gold' ? 26 : 21) * Math.min(1.6, 1 + (p.n > 1 ? Math.log2(p.n) * 0.12 : 0)) * (k < 0.15 ? 0.6 + (k / 0.15) * 0.5 : 1.1 - (k - 0.15) * 0.15);
      g.globalAlpha = k > 0.6 ? Math.max(0, 1 - (k - 0.6) / 0.4) : 1;
      g.font = font(s);
      g.lineWidth = 5; g.strokeStyle = '#2a1a3d';
      g.strokeText(p.text, p.x, y);
      g.fillStyle = p.kind === 'gold' ? '#ffd23f' : p.kind === 'bad' ? BAD : '#ffffff';
      g.fillText(p.text, p.x, y);
    }
    g.globalAlpha = 1;
    this.pops = this.pops.filter(p => p.t < p.life);
    // Words: they bounce in, hold, and float away.
    for (const w of this.words) {
      w.t += dt;
      const k = w.t / w.life;
      const s = w.size * (k < 0.18 ? 0.4 + Math.sin((k / 0.18) * Math.PI * 0.75) * 0.8 : 1);
      g.globalAlpha = k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.3) : 1;
      g.font = font(s);
      const y = this.h * 0.3 - (k > 0.7 ? (k - 0.7) * 80 : 0);
      g.lineWidth = Math.max(4, s * 0.16); g.strokeStyle = '#2a1a3d';
      g.strokeText(w.text, this.w / 2, y);
      g.fillStyle = w.color;
      g.fillText(w.text, this.w / 2, y);
    }
    g.globalAlpha = 1;
    this.words = this.words.filter(w => w.t < w.life);
    // Confetti.
    for (const c of this.confetti) {
      c.life -= dt;
      c.vy += 1400 * dt; c.vx *= 1 - 1.2 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt;
      g.save(); g.translate(c.x, c.y); g.rotate(c.r);
      g.globalAlpha = Math.max(0, Math.min(1, c.life * 2));
      g.fillStyle = c.color; g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * Math.abs(Math.cos(c.r * 1.7)));
      g.restore();
    }
    g.globalAlpha = 1;
    this.confetti = this.confetti.filter(c => c.life > 0 && c.y < this.h + 40);
  }
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
  g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
  g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
  g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r);
  g.closePath();
}
