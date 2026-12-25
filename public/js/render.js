// Draws a state of the rules. Holds only what the eye needs: positions of figures, scraps, floating numbers.
import * as R from './rules.js';
import { put, PAL, INK, PAPER } from './art.js';
import { WEAPONS, FOES } from './content.js';

const F = 30, TAU = Math.PI * 2, FONT = 'Rockwell, "Rockwell Nova", "Roboto Slab", "Noto Serif", Cambria, Georgia, serif';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const rand = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
// Places in a crowd, from the middle outwards.
const SPOT = Array.from({ length: 260 }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + 0.4) / 260); return { a: Math.cos(a), b: Math.sin(a), r }; });

export class Stage {
  constructor(canvas, { calm = () => false, num = String, words = (k) => k } = {}) {
    this.el = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.calm = calm; this.num = num; this.words = words;
    this.time = 0; this.scroll = 0; this.fx = []; this.crowd = [[], []]; this.gang = []; this.count = [0, 0]; this.gangN = 0; this.shake = 0; this.pile = []; this.dx = 0; this.dy = -6.4; this.town = []; this.quality = 1; this.slowT = 0; this.sit = []; this.menu = false; this.resize();
  }
  resize() {
    const W = innerWidth, H = innerHeight; this.W = W; this.H = H;
    const dpr = Math.min(devicePixelRatio || 1, this.quality < 1 ? 1.25 : 2) * (this.quality < 0.6 ? 0.75 : 1); this.dpr = dpr; put.dpr = dpr;
    this.el.width = Math.round(W * dpr); this.el.height = Math.round(H * dpr);
    this.tall = H > W * 1.05; this.low = !this.tall && H < 520;
    this.lane = this.tall ? Math.min(W * 0.27, H * 0.17) : Math.min(W * 0.125, H * (this.low ? 0.24 : 0.2));
    this.cx = W / 2; const top = this.tall ? Math.max(H * 0.2, 178) : H * 0.15; this.y0 = H * (this.tall ? 0.7 : 0.665); const k = F / (F + R.VIEW); this.hz = (top - this.y0 * k) / (1 - k); this.top = top;
  }
  s(y) { return F / (F + Math.max(-12, y)); }
  X(x, y) { return this.cx + x * this.lane * this.s(y); }
  Y(y) { return this.hz + (this.y0 - this.hz) * this.s(y); }

  // ---------- what just happened ----------
  reset() { this.fx = []; this.sit = []; this.crowd = [[], []]; this.gang = []; this.pile = []; this.count = [0, 0]; this.gangN = 0; }
  bump(v) { if (!this.calm()) this.shake = Math.max(this.shake, v); }
  pop(text, x, y, { size = 0.34, col = PAPER, life = 1, up = 3, z = 0 } = {}) { this.fx.push({ k: 'text', text, x, y, size, col, life, t: 0, up, z }); }
  burst(x, y, cols, n = 10, pow = 1) { if (this.fx.length > 260) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (0.5 + Math.random()) * pow; this.fx.push({ k: 'bit', x, y, z: 0.35, vx: Math.cos(a) * v * 1.7, vy: Math.sin(a) * v * 3, vz: 1.6 + Math.random() * 2.4 * pow, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, col: cols[i % cols.length], w: 0.06 + Math.random() * 0.08, t: 0, life: 0.7 + Math.random() * 0.4 }); } }
  /** Something flies in an arc from one place to another. */
  fly(kind, a, b, from, to, size = 0.6, dur = 0.55, done = null, delay = 0) { this.fx.push({ k: 'fly', kind, a, b, x: from[0], y: from[1], x2: to[0], y2: to[1], size, t: -delay, life: dur, done }); }
  toPile(kind, a, n = 1) { for (let i = 0; i < n; i++) this.pile.push({ kind, a, id: Math.random() }); if (this.pile.length > 16) this.pile.splice(0, this.pile.length - 16); }
  events(s, ev) {
    for (const e of ev) {
      const c = s.crews[e.c ?? 0];
      if (e.t === 'street' || e.t === 'stretch') { this.pile = []; this.sit = []; if (e.t === 'street') { for (const w of s.cart.weapons) this.toPile('weapon', w.id); } }
      if (e.t === 'hit') { if (this.fx.length < 220) this.fx.push({ k: 'spark', x: e.x, y: e.y - 0.4, z: 0.25 + Math.random() * 0.25, t: 0, life: 0.13, r: Math.random() * TAU }); }
      if (e.t === 'open') {
        const junk = e.type === 'junk'; this.burst(e.x, e.y, junk ? ['#8a5a3c', '#7d8250', '#c9b06a'] : ['#d99b5b', '#b87a42', '#f0b93a', PAPER], junk ? 8 : 16, junk ? 0.8 : 1.2);
        if (e.type === 'people' || e.type === 'special') { const k = Math.min(9, e.n); for (let i = 0; i < k; i++) this.fly('crew', i, 1, [e.x + (rand(i + e.id) - 0.5) * 0.7, e.y], [c.x, c.y], 0.52, 0.4 + rand(i) * 0.2, null, i * 0.02); this.pop('+' + this.num(e.n), e.x, e.y, { size: e.clean ? 0.52 : 0.42, col: '#ffe08a', z: 0.7 }); }
        if (e.type === 'special') this.fly('hero', e.what, 0, [e.x, e.y], [c.x, c.y], 0.8, 0.5); if (e.type === 'weapon') { this.fly('weapon', e.what, 0, [e.x, e.y], [c.x, c.y], 0.8, 0.45); }
        if (junk) { this.fly('junk', e.what, 0, [e.x, e.y], [c.x, c.y], 0.6, 0.45); this.pop(this.words('yuck'), e.x, e.y, { col: '#e6d08a', z: 0.7 }); }
        this.bump(e.clean ? 7 : 3);
      }
      if (e.t === 'took') { const to = () => [this.dx, this.dy + 0.5]; if (e.kind === 'foe') { this.fly('foe', e.what, 1, [e.x, -3.5], to(), 0.42, 0.35, () => this.toPile('foe', e.what)); } else { this.grab = 0.9; if (e.type === 'people') { const n = Math.min(5, e.n); for (let i = 0; i < n; i++) this.fly('front', i, 1, [e.x + (i - 2) * 0.1, -3.2], to(), 0.5, 0.4, null, i * 0.05); this.pop('+' + this.num(e.n), clamp(e.x, -1, 1), -2.2, { col: '#c9e0a0', size: 0.36, z: 0.6 }); } else this.fly(e.type === 'special' ? 'heroFront' : e.type, e.what, 1, [e.x, -3.2], to(), 0.72, 0.45, () => this.toPile(e.type === 'special' ? 'heroFront' : e.type, e.what)); } }
      if (e.t === 'drop') this.fly('weapon', e.id, 0, [e.x, c.y], [this.dx, this.dy], 0.6, 0.6, () => this.toPile('weapon', e.id));
      if (e.t === 'ko') { this.burst(e.x, e.y, { gnome: ['#c8324f', '#4a7fb0', PAPER], chair: ['#4f9a94', INK], toaster: ['#a9adb8', '#e0a052'], wardrobe: ['#a9683f', '#c07f50', PAPER], raccoon: ['#8b8b95', INK] }[e.what] || [PAPER], e.big ? 22 : e.what === 'toaster' ? 9 : 5, e.big ? 1.7 : 0.8); if (e.what === 'toaster') this.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: 0.25, r: 0.7 }); if (e.big) this.bump(8); }
      if (e.t === 'hurt') { const n = Math.min(8, Math.ceil(Math.sqrt(e.n))); for (let i = 0; i < n; i++) if (this.sit.length < 60) this.sit.push({ x: e.x + (Math.random() - 0.5) * 0.6, y: c.y - 0.3 - Math.random(), i: Math.floor(Math.random() * 8), t: 0, z: 0.5, vz: 2.4, vx: (Math.random() - 0.5) * 1.6 }); const q = this.lossPop?.[e.c]; if (q && q.t < 0.35) { q.n += e.n; q.text = '−' + this.num(q.n); q.x = c.x; } else { this.pop('−' + this.num(e.n), c.x, c.y + 1.2, { col: '#ff9c8f', size: 0.4, z: 0.5 }); (this.lossPop ||= {})[e.c] = Object.assign(this.fx.at(-1), { n: e.n }); } this.bump(4 + Math.min(8, e.n / Math.max(1, c.n) * 20)); }
      if (e.t === 'dibs') { this.fx.push({ k: 'shout', c: e.c, t: 0, life: 0.75 }); const n = Math.min(22, 5 + e.n); for (let i = 0; i < n; i++) this.fly(['shot', 'shot', 'junk', 'prop'][0], ['spud', 'cork', 'tennis', 'toast'][i % 4], 0, [c.x + (rand(i) - 0.5) * 0.7, c.y + 0.6], [e.x + (rand(i + 9) - 0.5) * 0.5, Math.min(40, e.y)], 0.95, 0.16 + rand(i + 5) * 0.09); this.bump(6); }
      if (e.t === 'fell') { const n = Math.min(4, Math.ceil(Math.sqrt(e.n))); for (let i = 0; i < n; i++) if (this.sit.length < 60) this.sit.push({ x: e.x + (Math.random() - 0.5) * 0.8, y: e.y + (Math.random() - 0.5) * 2, i: Math.floor(Math.random() * 3), his: true, t: 0, z: 0.4, vz: 2, vx: (Math.random() - 0.5) * 2 }); }
      if (e.t === 'win') { this.burst(e.x, e.y, ['#f0b93a', '#c8324f', '#4f9a94', PAPER, '#d99b5b'], 60, 2.4); this.pile.forEach((p, i) => this.fly(p.kind, p.a, 1, [e.x, e.y], [c.x, c.y], 0.6, 0.7, null, 0.2 + i * 0.05)); this.pile = []; const n = Math.min(40, Math.ceil(e.n / 2)); for (let i = 0; i < n; i++) this.fly('crew', i, 1, [e.x + (rand(i) - 0.5) * 1.2, e.y + rand(i + 3) * 2], [c.x + (rand(i + 7) - 0.5) * 0.6, c.y], 0.5, 0.7, null, 0.3 + i * 0.035); this.bump(16); }
      if (e.t === 'blast') { this.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: 0.35, r: 1.4 }); this.burst(e.x, e.y, ['#f0b93a', '#c8324f', '#4f9a94', '#eb93a0'], 18, 1.6); }
      if (e.t === 'flat') { this.burst(e.x, e.y, ['#d99b5b', PAPER], 5, 1.3); } if (e.t === 'stop') { this.pop(this.words('stopped'), e.x, e.y, { size: 0.5, col: '#ffe08a', z: 1.5 }); this.bump(9); }
      if (e.t === 'jam') this.pop(this.words('jammed'), e.x, e.y, { size: 0.42, col: '#c9e0a0', z: 1.6 }); if (e.t === 'granny' || e.t === 'umbrella') { this.fx.push({ k: 'shield', c: e.c, t: 0, life: 0.5 }); this.pop(this.words(e.t), c.x, c.y + 2, { col: '#ffe08a', z: 0.6 }); }
      if (e.t === 'land') { if (e.w === 'spray') for (const l of [-1, 0, 1]) { if (l !== e.gap) this.burst(l, 0, ['#8fc9e0', '#bfe0ee'], 9, 1); } else if (e.w !== 'pea') this.burst(e.x, 0, ['#e0a052', PAPER, '#c99a5b'], e.w === 'cork' ? 2 : 8, 0.9); }
      if (e.t === 'sucked') { this.fly('front', Math.floor(Math.random() * 8), 1, [c.x, c.y], [this.dx, this.dy], 0.45, 0.4); } if (e.t === 'smash') { this.burst(e.x, e.y, ['#f0b93a', PAPER, '#c8324f'], 14, 1.2); this.bump(7); }
      if (e.t === 'gust') this.gust = { dir: e.dir, t: 0 }; if (e.t === 'dog') this.pop(this.words('woof'), e.x ?? c.x, e.y ?? c.y + 1.5, { col: '#f3cf9a', z: 0.8 }); if (e.t === 'hic') this.pop(this.words('hic'), e.x ?? c.x, e.y ?? c.y + 1.5, { col: '#f3b5c0', z: 0.8 });
      if (e.t === 'double') this.pop(this.words('double'), c.x, c.y + 5, { size: 0.5, col: '#ffe08a', life: 1.2 }); if (e.t === 'shoved') this.burst(e.x, e.y, [PAPER], 3, 0.5);
      if (e.t === 'stolen') this.fly('weapon', e.id, 0, [this.dx, this.dy], [0, 0], 0.7, 0.8);
    }
  }

  // ---------- one picture ----------
  draw(s, dt, extra = {}) {
    const g = this.g, st = s.street, pal = PAL[st.id] || PAL.garden; this.s_ = s; this.pal = pal; this.time += dt; const t = this.time;
    const run = s.phase === 'street' ? st.speed : s.phase === 'fight' ? 3.5 : s.phase === 'parade' ? 4.5 : s.phase === 'versus' ? 0 : 0.6; this.scroll += run * dt; this.running = run > 1;
    this.shake = Math.max(0, this.shake - dt * 34); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ground(g, pal, st);
    if (this.shake > 0.2) g.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    this.move(s, dt); this.marks(g, s);
    const list = [];
    this.townOn(list, pal);
    for (const th of s.things) list.push({ y: th.y, th });
    s.crews.forEach((c, i) => { if (c.n > 0 || this.crowd[i].length) list.push({ y: c.y, crew: i }); });
    for (const p of this.sit) list.push({ y: p.y, sit: p });
    if (s.mode !== 'duel') list.push({ y: this.dy, dealer: 1 });
    if (st.tram && st.tram.y < 58) for (let i = 2; i >= 0; i--) list.push({ y: st.tram.y + i * 4.8, tram: st.tram.lane });
    for (const b of st.block || []) for (let y = b.at - st.dist; y < b.at + b.len - st.dist; y += 3.4) if (y > -8 && y < R.VIEW) list.push({ y, bar: b.lane });
    for (const h of s.haz) if (h.y != null && h.kind !== 'mark') list.push({ y: h.y, haz: h });
    list.sort((a, b) => b.y - a.y);
    for (const o of list) {
      if (o.y < -11) continue;
      if (o.house) this.houseAt(g, o); else if (o.th) this.thing(g, s, o.th); else if (o.crew != null) this.crewAt(g, s, o.crew); else if (o.dealer) this.dealerAt(g, s); else if (o.sit) { const p = o.sit; put(g, p.his ? 'helperSit' : 'sit', p.i, 0, this.X(p.x, p.y), this.Y(p.y) - p.z * this.lane * this.s(p.y), this.lane * this.s(p.y) * 0.5, { alpha: clamp((2.6 - p.t) * 3, 0, 1) }); } else if (o.tram != null) { if (o.y > -9) put(g, 'tram', 0, 0, this.X(o.tram, o.y), this.Y(o.y), this.lane * this.s(o.y) * 1.02); } else if (o.bar != null) put(g, 'barrier', 0, 0, this.X(o.bar, o.y), this.Y(o.y), this.lane * this.s(o.y) * 0.95); else if (o.haz) this.hazard(g, o.haz);
    }
    this.shots(g, s); this.effects(g, s, dt);
    if (pal.night) this.night(g, s, pal.night);
    this.labels(g, s, extra);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  quad(g, x0, x1, y0, y1, col) { g.fillStyle = col; g.beginPath(); g.moveTo(this.X(x0, y0), this.Y(y0)); g.lineTo(this.X(x1, y0), this.Y(y0)); g.lineTo(this.X(x1, y1), this.Y(y1)); g.lineTo(this.X(x0, y1), this.Y(y1)); g.fill(); }
  ground(g, pal, st) {
    const { W, H, top } = this, L = -9, V = R.VIEW;
    g.fillStyle = pal.sky; g.fillRect(0, 0, W, top + 2); g.fillStyle = pal.sky2; g.beginPath(); g.moveTo(0, top + 2); g.lineTo(0, top * 0.62); for (let i = 0; i <= 8; i++) g.quadraticCurveTo((i + 0.5) * W / 8, top * (0.5 + 0.16 * (i % 2)), (i + 1) * W / 8, top * 0.62); g.lineTo(W, top + 2); g.fill();
    g.fillStyle = '#fff1c9'; g.beginPath(); g.arc(this.cx + this.lane * 1.9, top * 0.42, Math.min(30, top * 0.2), 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = pal.far; g.beginPath(); g.moveTo(0, top + 2); const n = Math.ceil(W / 46); for (let i = 0; i < n; i++) { const x = i * 46, h = top * (0.12 + 0.24 * rand(i + 5)); g.lineTo(x, top - h); if (i % 3 === 0) g.lineTo(x + 23, top - h - 13); g.lineTo(x + 46, top - h); } g.lineTo(W, top + 2); g.fill(); g.lineWidth = 2; g.stroke();
    g.fillStyle = pal.ground; g.fillRect(0, top, W, H - top + 30);
    const step = 4, off = this.scroll % (step * 2);
    for (let y = -10 - off + step * 2; y < V; y += step * 2) { g.fillStyle = pal.ground2; const a = this.Y(Math.max(L, y)), b = this.Y(Math.min(V, y + step)); if (a > b) g.fillRect(0, b, W, a - b); }
    this.quad(g, -2.05, 2.05, L, V, pal.walk); this.quad(g, -1.52, 1.52, L, V, pal.road);
    for (let y = -10 - off + step * 2; y < V; y += step * 2) this.quad(g, -1.52, 1.52, Math.max(L, y), Math.min(V, y + step), pal.road2);
    // paving stones
    g.strokeStyle = 'rgba(43,27,51,.22)'; g.lineWidth = 1.5; g.beginPath(); for (let y = -(this.scroll % 3) - 6; y < V; y += 3) for (const k of [-1, 1]) { g.moveTo(this.X(k * 1.52, y), this.Y(y)); g.lineTo(this.X(k * 2.05, y), this.Y(y)); } g.stroke();
    g.strokeStyle = INK; for (const x of [-2.05, -1.52, 1.52, 2.05]) { g.lineWidth = Math.abs(x) < 2 ? 4 : 2.5; g.beginPath(); g.moveTo(this.X(x, L), this.Y(L)); g.lineTo(this.X(x, V), this.Y(V)); g.stroke(); }
    if (st.id === 'tram') { for (const l of [-1, 0, 1]) for (const k of [-0.24, 0.24]) { g.strokeStyle = 'rgba(43,27,51,.4)'; g.lineWidth = 2.500; g.beginPath(); g.moveTo(this.X(l + k, L), this.Y(L)); g.lineTo(this.X(l + k, V), this.Y(V)); g.stroke(); } }
    for (let y = -8 - (this.scroll % 6); y < V; y += 6) for (const x of [-0.5, 0.5]) this.quad(g, x - 0.022, x + 0.022, Math.max(L, y), Math.min(V, y + 2.6), pal.line);
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, top); g.lineTo(W, top); g.stroke();
  }
  townOn(list, pal) {
    const gap = 9.5, base = Math.floor(this.scroll / gap), cols = Math.ceil((this.W / 2 / this.lane) / 2.1) + 2;
    for (let i = -1; i < 7; i++) { const id = base + i, y = i * gap - (this.scroll % gap) + 3; if (y > R.VIEW + 1) continue; for (const k of [-1, 1]) for (let c = 0; c < cols; c++) { const n = id * 7 + c * 13 + (k > 0 ? 101 : 0), x = k * (3.6 + c * 2.5 + rand(n) * 0.3), yy = y + c * 1.3; if (Math.abs(this.X(x, yy) - this.cx) - this.lane * 1.5 > this.W / 2) continue; if (yy < R.VIEW) list.push({ y: yy, house: 1, x, n }); } }
    const pg = 5.2, pb = Math.floor(this.scroll / pg); for (let i = -1; i < 10; i++) { const y = i * pg - (this.scroll % pg), id = pb + i; if (y > R.VIEW) continue; for (const k of [-1, 1]) { const n = id * 3 + (k > 0 ? 50 : 0), kind = id % 3 === 0 ? 0 : 1 + Math.floor(rand(n) * 6); list.push({ y, house: 2, x: k * (id % 3 === 0 ? 1.92 : 2.28 + rand(n + 1) * 0.3), n, kind }); } }
  }
  houseAt(g, o) { const q = this.lane * this.s(o.y), X = this.X(o.x, o.y), Y = this.Y(o.y); if (X < -q * 2 || X > this.W + q * 2) return; if (o.house === 1) put(g, 'house', Math.floor(rand(o.n) * 6), this.pal.night ? 1 : 0, X, Y, q * 1.12); else put(g, 'prop', o.kind, this.s_.street.id, X, Y, q * (o.kind === 0 ? 0.92 : 0.66)); }

  marks(g, s) {
    const own = s.crews.length > 1 ? null : s.crews[0];
    if (own && own.n > 0 && s.phase !== 'choose') { g.globalAlpha = 0.28; this.quad(g, own.lane - 0.46, own.lane + 0.46, 1.5, R.VIEW, PAPER); g.globalAlpha = 1; }
    // closed lanes and tram warnings lie on the road
    const st = s.street; for (const b of st.block || []) { const y0 = Math.max(-9, b.at - st.dist), y1 = Math.min(R.VIEW, b.at + b.len - st.dist); if (y1 > y0) this.quad(g, b.lane - 0.48, b.lane + 0.48, y0, y1, '#8f7658'); }
    if (st.tram && st.tram.t < 2.6) { g.globalAlpha = 0.55 + 0.25 * Math.sin(this.time * 9); this.quad(g, st.tram.lane - 0.48, st.tram.lane + 0.48, -8, R.VIEW, '#f0b93a'); g.globalAlpha = 1; for (let i = 0; i < 4; i++) { const y = 34 - ((this.time * 14 + i * 9) % 36); this.arrow(g, st.tram.lane, y, 0.3); } }
    // Before a gust, arrows run across the road the way everything is about to move.
    if (st.wind && st.wind.t < 2.2) { const d = st.wind.dir, p = (this.time * 1.1) % 1; g.strokeStyle = PAPER; g.lineCap = 'round'; g.lineJoin = 'round'; for (const y of [8, 14, 21, 30]) for (let i = 0; i < 4; i++) { const x = d * (-1.5 + ((i + p) % 4) * 0.78); if (Math.abs(x) > 1.36) continue; g.beginPath(); g.moveTo(this.X(x - d * 0.12, y + 1.3), this.Y(y + 1.3)); g.lineTo(this.X(x + d * 0.1, y), this.Y(y)); g.lineTo(this.X(x - d * 0.12, y - 1.3), this.Y(y - 1.3)); g.strokeStyle = INK; g.lineWidth = Math.max(6, 20 * this.s(y)); g.stroke(); g.strokeStyle = '#f0b93a'; g.lineWidth = Math.max(3, 11 * this.s(y)); g.stroke(); } }
    for (const h of s.haz) if (h.kind === 'mark') { const p = 0.5 + 0.5 * Math.sin(this.time * 14); g.globalAlpha = 0.45 + 0.2 * p; this.quad(g, h.x - h.half * 0.94, h.x + h.half * 0.94, -1.5, Math.max(4, (s.dealer?.y ?? 20) - 1.5), '#c8324f'); g.globalAlpha = 1; for (let i = 0; i < 3; i++) this.arrow(g, h.x, 14 - ((this.time * 12 + i * 5) % 15), 0.26, PAPER); }
      else if (h.kind === 'spray') { for (const l of [-1, 0, 1]) if (l !== h.gap) { g.globalAlpha = 0.35; this.quad(g, l - 0.48, l + 0.48, Math.max(-2, h.y - 3), h.y + 1, '#5fa9cc'); g.globalAlpha = 1; } } else if (h.kind === 'gust' || h.kind === 'suck') { g.globalAlpha = 0.4; this.quad(g, h.x - 0.48, h.x + 0.48, -1, s.dealer.y - 1, h.kind === 'gust' ? PAPER : '#9a6fa0'); g.globalAlpha = 1; for (let i = 0; i < 5; i++) { const q = (this.time * 1.8 + i / 5) % 1, y = h.kind === 'gust' ? lerp(s.dealer.y - 2, -1, q) : lerp(-1, s.dealer.y - 2, q); put(g, 'shot', 'puff', 0, this.X(h.x + Math.sin(i * 9) * 0.3, y), this.Y(y) - 10, this.lane * this.s(y) * 0.9); } }
  }
  arrow(g, x, y, w, col = INK) { if (y < -4) return; g.strokeStyle = col; g.lineWidth = Math.max(2, 7 * this.s(y)); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(this.X(x - w, y + 1.4), this.Y(y + 1.4)); g.lineTo(this.X(x, y), this.Y(y)); g.lineTo(this.X(x + w, y + 1.4), this.Y(y + 1.4)); g.stroke(); }

  thing(g, s, th) {
    if (th.y > R.VIEW) return; const q = this.lane * this.s(th.y), X = this.X(th.x, th.y), Y = this.Y(th.y), hitK = th.flash > 0 ? 1.07 : 1, f = Math.floor(this.time * 10 + th.id) % 4;
    if (th.kind === 'foe') { const big = th.type === 'wardrobe', size = q * (big ? 0.92 : th.type === 'chair' ? 0.42 : th.type === 'gnome' ? 0.4 : 0.44); if (th.type === 'raccoon') { const tow = s.things.find((o) => o.id === th.id + 1); if (tow) { g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y - q * 0.15); g.lineTo(this.X(tow.x, tow.y), this.Y(tow.y) - q * 0.2); g.stroke(); } put(g, 'foe', 'raccoon', f, X, Y, q * 0.6); return; } g.fillStyle = 'rgba(43,27,51,.2)'; g.beginPath(); g.ellipse(X, Y, size * 0.42, size * 0.11, 0, 0, TAU); g.fill(); put(g, 'foe', th.type, f, X + (th.flash > 0 ? 2 : 0), Y, size * hitK, { turn: th.type === 'chair' && th.to != null && th.y < 27 && th.y > 5 ? Math.sin(this.time * 18) * 0.12 : 0 }); if (big) this.bar(g, X, Y - q * 1.42, q * 0.7, th.hp / th.max); return; }
    g.fillStyle = 'rgba(43,27,51,.22)'; g.beginPath(); g.ellipse(X + q * 0.05, Y, q * 0.47, q * 0.1, 0, 0, TAU); g.fill();
    const wob = th.flash > 0 ? Math.sin(this.time * 60) * 0.03 : 0, hidden = s.street.dark && !th.seen && th.y > 15; if (hidden) { put(g, 'mark', 'cover', 0, X, Y, q * 0.95, { turn: wob }); return; }
    if (th.type === 'junk') put(g, 'junk', th.what, 0, X, Y, q * 0.9 * hitK, { turn: wob + Math.sin(this.time * 3 + th.id) * 0.03 }); else { if (th.type === 'weapon') put(g, 'weapon', th.what, 0, X, Y - q * 0.5, q * 0.82 * hitK, { turn: Math.sin(this.time * 4 + th.id) * 0.06 }); if (th.type === 'special') put(g, 'heroFront', th.what, Math.floor(this.time * 5) % 4, X, Y - q * 0.44, q * 0.92); put(g, 'crate', th.type, 0, X, Y, q * hitK, { turn: wob }); }
  }
  bar(g, x, y, w, v) { g.fillStyle = INK; g.fillRect(x - w / 2 - 2, y - 2, w + 4, 10); g.fillStyle = PAPER; g.fillRect(x - w / 2, y, w, 6); g.fillStyle = '#c8324f'; g.fillRect(x - w / 2, y, w * clamp(v, 0, 1), 6); }
  text(g, str, x, y, px, col = PAPER, line = INK, lw = 0.2, align = 'center') { g.font = `900 ${Math.max(9, px).toFixed(1)}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; if (lw) { g.strokeStyle = line; g.lineWidth = Math.max(3, px * lw); g.lineJoin = 'round'; g.strokeText(str, x, y); } g.fillStyle = col; g.fillText(str, x, y); }

  figures(n) { const cap = Math.round((this.tall || this.low ? 110 : 190) * this.quality); return Math.min(cap, Math.round(n <= 40 ? n : 40 + (n - 40) ** 0.72)); }
  /** Every figure hurries to its own place, so a crowd turns like a crowd. */
  flock(list, n, cx, cy, w, dt, near = false) {
    const k = this.figures(n); while (list.length < k) { const i = list.length; list.push({ x: cx + (Math.random() - 0.5) * 0.3, y: cy - 1, i, in: 0 }); } if (list.length > k) list.length = k;
    const depth = near ? 1.2 : w * 9 + 0.5, sc = Math.sqrt(260 / Math.max(6, k));
    for (const p of list) { const q = SPOT[p.i], r = q.r * sc; const tx = cx + (k === 1 ? 0 : q.a * r * w), ty = cy + (k === 1 ? 0 : q.b * r * depth * 0.5), v = 1 - Math.exp(-dt * (11 - (p.i % 7) * 0.8)); p.x += (tx - p.x) * v; p.y += (ty - p.y) * v; p.in = Math.min(1, p.in + dt * 4); }
  }
  move(s, dt) {
    s.crews.forEach((c, i) => { this.flock(this.crowd[i], c.n, c.x, c.y, R.width(c.n), dt); this.count[i] += (c.n - this.count[i]) * (1 - Math.exp(-dt * 12)); });
    for (const p of this.sit) { p.t += dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= 11 * dt; if (p.z > 0) p.x += p.vx * dt; p.y -= (this.running ? (s.phase === 'street' ? s.street.speed : 3.5) : 0) * dt; } this.sit = this.sit.filter((p) => p.t < 2.6 && p.y > -9);
    if (s.mode === 'duel') return;
    const d = s.dealer; let tx, ty, n;
    if (!d) { tx = 0.35 + Math.sin(this.time * 0.9) * 0.22; ty = -6.4; n = R.preview(s).n; } else if (d.state === 'gone') { tx = d.x; ty = d.y; n = 0; } else { n = d.n; if (s.phase === 'parade') { const q = clamp(s.pt / 1.3, 0, 1), e = q * q * (3 - 2 * q); ty = lerp(-6.4, 24, e); tx = Math.sin(q * Math.PI) * 1.85; } else { tx = d.x; ty = d.y; } }
    if (d) { this.dx = tx; this.dy = ty; } else { this.dx += (tx - this.dx) * Math.min(1, dt * 3); this.dy = lerp(this.dy, ty, Math.min(1, dt * 6)); if (this.dy > 0) this.dy = ty; }
    this.gangN += (n - this.gangN) * (1 - Math.exp(-dt * 10)); this.flock(this.gang, Math.round(n), this.dx + (d ? 0 : 0.55), this.dy + (d ? 0.8 : -0.2), Math.max(0.42, R.width(n) * (d ? 1 : 0.9)), d ? dt : dt * 0.6, !d);
    this.grab = Math.max(0, (this.grab || 0) - dt);
  }
  crewAt(g, s, i) {
    const c = s.crews[i], list = this.crowd[i], two = s.mode === 'duel', away = c.dir !== -1, big = 0.34 + 0.34 / (1 + list.length / 16), run = this.running ? 11 : 3, cheer = s.phase === 'loot' || s.phase === 'choose' && !two;
    const X = this.X(c.x, c.y), Y = this.Y(c.y), q = this.lane * this.s(c.y);
    // the shout charges in a ring on the ground
    const w = Math.max(0.36, R.width(c.n) * 1.1); if (s.phase !== 'choose' && c.n > 0) { g.lineCap = 'butt'; g.lineWidth = 9; g.strokeStyle = INK; g.beginPath(); g.ellipse(X, Y, w * q, w * q * 0.36, 0, 0, TAU); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#8f8296'; g.stroke(); g.strokeStyle = c.dibs >= 1 ? '#f0b93a' : PAPER; g.beginPath(); g.ellipse(X, Y, w * q, w * q * 0.36, 0, -Math.PI / 2, -Math.PI / 2 + TAU * c.dibs); g.stroke(); }
    const order = this['o' + i] ||= []; order.length = 0; for (const p of list) if (p.i) order.push(p); order.sort((a, b) => b.y - a.y);
    const kind = two ? (away ? (i ? 'crewB' : 'crewA') : (i ? 'frontB' : 'frontA')) : cheer ? 'front' : 'crew';
    for (const p of order) { const f = (Math.floor(this.time * run + p.i * 1.7) & 3), hop = cheer ? Math.abs(Math.sin(this.time * 7 + p.i)) * 0.14 : 0, z = this.lane * this.s(p.y); put(g, kind, p.i % 8, this.running || cheer ? f : 1, this.X(p.x, p.y), this.Y(p.y) - hop * z, z * big * (0.5 + 0.5 * p.in)); }
    const h = list[0]; if (h && c.n > 0) { const z = this.lane * this.s(c.y - 0.6), hero = s.starter || 'cork', x = this.X(h.x, 0), y = this.Y(c.y - 0.6 * (list.length > 6 ? Math.min(3, 1 + R.width(c.n) * 2) : 0)); if (!two) put(g, cheer ? 'heroFront' : 'hero', hero, this.running ? Math.floor(this.time * 11) & 3 : 1, x, y - (cheer ? Math.abs(Math.sin(this.time * 8)) * 12 : 0), z * 0.86); else put(g, kind, 0, 1, x, y, z * 0.8);
      c.weapons.forEach((wp, k) => { const n = c.weapons.length, off = n === 1 ? 0.3 : (k - (n - 1) / 2) * 0.62 + (n === 3 && k === 1 ? 0 : 0), rec = Math.max(0, 1 - (1 / WEAPONS[wp.id].rate - wp.cool) * 9), sz = z * (0.5 + Math.min(6, wp.lv) * 0.035); put(g, 'weapon', wp.id, 0, this.X(h.x + off * Math.max(0.75, R.width(c.n) * 1.25), 0), this.Y(c.y + (away ? 0.3 : -0.3)) + rec * 5, sz, { flip: off < 0 ? -1 : 1 }); });
      if (two) put(g, 'mark', i ? 'p2' : 'p1', 0, x, y - z * 1.05, z * 1.1); }
  }
  dealerAt(g, s) {
    const d = s.dealer, x = this.dx, y = this.dy, q = this.lane * this.s(y), X = this.X(x, y), Y = this.Y(y), f = this.running || !d ? Math.floor(this.time * 9) & 3 : 1; if (d?.state === 'gone') { put(g, 'dealer', 3, 1, X, Y, q * 0.75); return; }
    const order = this.og ||= []; order.length = 0; for (const p of this.gang) order.push(p); order.sort((a, b) => b.y - a.y);
    const his = (list) => { for (const p of list) { const z = this.lane * this.s(p.y); put(g, d?.ghost && p.i % 5 ? 'front' : 'helper', d?.ghost ? p.i % 8 : p.i % 3, (Math.floor(this.time * 9 + p.i * 1.3) & 3), this.X(p.x, p.y), this.Y(p.y), z * (d ? (this.gang.length > 40 ? 0.42 : 0.52) : 0.36)); } };
    his(order.filter((p) => p.y >= y));
    const size = q * (d ? 0.95 : 0.6), side = x > 0.2 ? -1 : 1, cx = X + side * size * 0.95, shake = d && d.flash > 0 ? 3 : 0;
    this.pile.forEach((p, i) => { const row = i < 5 ? 0 : i < 9 ? 1 : i < 13 ? 2 : 3, n = [5, 4, 4, 3][row], c = i - [0, 5, 9, 13][row]; put(g, p.kind, p.a, 1, cx + ((c - (n - 1) / 2) * 0.24 + (row % 2) * 0.05) * size, Y - size * (0.36 + row * 0.24), size * (p.kind === 'heroFront' ? 0.5 : 0.42), { turn: (rand(p.id * 99) - 0.5) * 0.7 }); });
    put(g, 'cart', 0, 0, cx, Y + Math.sin(this.time * 14) * 1.5, size * 0.98);
    if (d?.weapons) d.weapons.forEach((w, k) => put(g, 'weapon', w.id, 0, X + (k - (d.weapons.length - 1) / 2) * size * 0.62, Y - size * 1.72, size * (d.att?.id === w.id ? 0.62 : 0.44), { turn: d.att?.id === w.id ? Math.sin(this.time * 24) * 0.14 : 0, alpha: 1 }));
    put(g, 'dealer', d ? (d.state === 'dizzy' ? 3 : d.state === 'windup' ? 2 : 1) : this.grab > 0 ? 1 : 0, f, X + shake, Y, size * 0.8);
    his(order.filter((p) => p.y < y));
  }
  hazard(g, h) {
    const q = this.lane * this.s(h.y), X = this.X(h.x, h.y), Y = this.Y(h.y); if (h.y < -6) return;
    if (h.kind === 'spray') { for (const l of [-1, 0, 1]) if (l !== h.gap) for (let i = 0; i < 7; i++) put(g, 'shot', 'drop', 0, this.X(l + (i - 3) * 0.14, h.y), Y - q * (0.2 + 0.18 * Math.abs(Math.sin(this.time * 9 + i * 2))), q * 1.2); return; }
    if (h.t != null) return;
    const lift = h.lob ? Math.sin(clamp(1 - h.y / h.lob, 0, 1) * Math.PI) * 1.4 : h.kind === 'tennis' ? Math.abs(Math.sin(h.y * 0.8)) * 0.4 : 0.22; g.fillStyle = 'rgba(43,27,51,.25)'; g.beginPath(); g.ellipse(X, Y, q * 0.18, q * 0.05, 0, 0, TAU); g.fill();
    put(g, 'shot', h.kind === 'throw' ? 'spud' : h.kind, 0, X, Y - q * lift, q * ({ toast: 2.1, party: 2.4, tennis: 1.7, spud: 1.7, throw: 2.6, cork: 1.5, pea: 0.85 }[h.kind] || 1.2), { turn: this.time * 9 });
    if (h.kind === 'throw') for (let i = 0; i < 6; i++) put(g, 'shot', ['spud', 'tennis', 'cork'][i % 3], 0, X + (rand(i) - 0.5) * q * 0.7, Y - q * (0.1 + rand(i + 4) * 0.5), q * 1.3, { turn: this.time * 7 + i });
  }
  shots(g, s) {
    for (const q of s.shots) { if (q.y > R.VIEW || q.y < -3) continue; const z = this.lane * this.s(q.y), size = { cork: 0.62, toast: 0.95, tennis: 0.85, vac: 0.72, party: 1.5, umbrella: 0.7 }[q.w] || 0.7; put(g, 'shot', q.w, 0, this.X(q.x, q.y), this.Y(q.y) - z * 0.26, z * size, { turn: q.w === 'cork' || q.w === 'umbrella' ? 0 : this.time * 12 + q.x * 9 }); }
    if (s.phase === 'choose' || s.phase === 'loot' || s.phase === 'parade') return;
    s.crews.forEach((c) => { if (c.n <= 0) return; const dir = c.dir || 1; for (const w of c.weapons) { if (w.id === 'spray') { const range = 12.5 * (c.weapons.some((x) => x.id === 'blow') ? 2 : 1); for (let i = 0; i < 24 * this.quality; i++) { const p = (this.time * 1.9 + rand(i)) % 1, x = c.x * (1 - p) + ((i % 3) - 1 + (rand(i + 7) - 0.5) * 0.7) * p, y = c.y + dir * p * range, z = this.lane * this.s(y); put(g, 'shot', 'drop', 0, this.X(x, y), this.Y(y) - z * (0.3 + Math.sin(p * Math.PI) * 0.85), z * 0.8); } } if (w.id === 'blow') for (let i = 0; i < 9; i++) { const p = (this.time * 1.5 + i / 9) % 1, y = c.y + dir * (1 + p * 21), z = this.lane * this.s(y); put(g, 'shot', 'puff', 0, this.X(c.x + Math.sin(i * 5 + this.time * 4) * 0.3, y), this.Y(y) - z * 0.25, z * (0.8 + p * 0.7), { alpha: 1 - p * 0.6 }); } } });
  }
  effects(g, s, dt) {
    for (const p of this.fx) {
      p.t += dt; if (p.t < 0) continue; const k = clamp(p.t / p.life, 0, 1);
      if (p.k === 'bit') { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 8 * dt; if (p.z < 0) { p.z = 0; p.vx *= 0.6; p.vy *= 0.6; } p.r += p.vr * dt; const q = this.lane * this.s(p.y), w = p.w * q; g.save(); g.translate(this.X(p.x, p.y), this.Y(p.y) - p.z * q); g.rotate(p.r); g.fillStyle = INK; g.fillRect(-w - 1.5, -w * 0.6 - 1.5, w * 2 + 3, w * 1.2 + 3); g.fillStyle = p.col; g.fillRect(-w, -w * 0.6, w * 2, w * 1.2); g.restore(); }
      if (p.k === 'spark') { const q = this.lane * this.s(p.y), X = this.X(p.x, p.y), Y = this.Y(p.y) - p.z * q; g.strokeStyle = PAPER; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 4; i++) { const a = p.r + i * TAU / 4; g.moveTo(X + Math.cos(a) * q * 0.05, Y + Math.sin(a) * q * 0.05); g.lineTo(X + Math.cos(a) * q * (0.08 + 0.1 * k), Y + Math.sin(a) * q * (0.08 + 0.1 * k)); } g.stroke(); }
      if (p.k === 'fly') { const e = 1 - (1 - k) ** 2, x = lerp(p.x, p.x2, e), y = lerp(p.y, p.y2, e), q = this.lane * this.s(y); put(g, p.kind, p.a, p.b, this.X(x, y), this.Y(y) - Math.sin(k * Math.PI) * q * (p.kind === 'shot' ? 0.5 : 0.9), q * p.size, { turn: p.kind === 'shot' ? this.time * 12 : Math.sin(k * 6) * 0.35 }); if (k >= 1) p.done?.(); }
      if (p.k === 'ring') { g.strokeStyle = PAPER; g.lineWidth = 9 * (1 - k) + 1; const q = this.lane * this.s(p.y); g.beginPath(); g.ellipse(this.X(p.x, p.y), this.Y(p.y), q * p.r * (0.4 + k), q * p.r * (0.4 + k) * 0.5, 0, 0, TAU); g.stroke(); }
      if (p.k === 'shield') { const c = s.crews[p.c], q = this.lane * this.s(c.y); g.strokeStyle = '#ffe08a'; g.lineWidth = 8 * (1 - k) + 2; g.beginPath(); g.ellipse(this.X(c.x, c.y), this.Y(c.y) - q * 0.3, q * (0.7 + k * 0.4), q * (0.6 + k * 0.3), 0, Math.PI, TAU); g.stroke(); }
    }
    if (this.gust) { this.gust.t += dt; const p = this.gust.t / 0.9; if (p > 1) this.gust = null; else for (let i = 0; i < 16; i++) { const x = (rand(i) * 1.4 - 0.7 + (p - 0.5) * 1.4) * this.gust.dir * this.W / 2 + this.cx, y = this.top + rand(i + 40) * (this.y0 - this.top); put(g, 'shot', 'puff', 0, x, y, 70 + rand(i + 9) * 60, { flip: this.gust.dir }); } }
    this.fx = this.fx.filter((p) => p.t < p.life);
  }
  night(g, s, k) { const c = s.crews[0], X = this.X(c.x, 6), Y = this.Y(6), r = this.lane * 3.4, q = g.createRadialGradient(X, Y, r * 0.3, X, Y, r * 1.5), a = k === 1 ? 0.62 : 0.16; q.addColorStop(0, 'rgba(26,22,60,0)'); q.addColorStop(0.55, `rgba(26,22,60,${a * 0.45})`); q.addColorStop(1, `rgba(26,22,60,${a})`); g.fillStyle = q; g.fillRect(-20, 0, this.W + 40, this.H + 20); }

  /** Numbers and signs, always on top. */
  labels(g, s, extra) {
    const me = s.crews[0], power = R.dibsPower(me), first = s.crews.length === 1 && me.dibs >= 1 ? R.dibsTarget(s, me) : null;
    for (const th of [...s.things].sort((a, b) => b.y - a.y)) {
      if (th.kind !== 'crate' || th.y > R.VIEW || th.y < -5) continue; const q = this.lane * this.s(th.y), X = this.X(th.x, th.y), Y = this.Y(th.y);
      if (s.street.dark && !th.seen && th.y > 15) continue;
      const ny = Y - q * (th.type === 'junk' ? 0.42 : 0.32), str = this.num(Math.ceil(th.hp)), px = Math.min(q * 0.36, q * 1.02 / Math.max(2, str.length) * 1.05); const kick = th.flash > 0 ? 1.12 : 1;
      if (th.type === 'junk') { this.text(g, str, X, ny, px * kick, PAPER, INK, 0.3); } else this.text(g, str, X, ny, px * kick, INK, PAPER, 0);
      if (th.type === 'people') this.text(g, '+' + this.num(th.n * (th.tag ? 1 : 1)), X, Y - q * 0.98, q * 0.31, '#ffe08a');
      if (th.type === 'weapon' && s.mode !== 'duel') { const own = me.weapons.find((w) => w.id === th.what); if (own) this.text(g, '▲', X + q * 0.42, Y - q * 1.12, q * 0.3, '#c9e0a0'); else if (me.weapons.some((w) => WEAPONS[th.what].beats === w.id)) this.text(g, '!', X + q * 0.44, Y - q * 1.12, q * 0.4, '#ff9c8f'); else if (me.weapons.some((w) => WEAPONS[w.id].beats === th.what)) this.text(g, '✓', X + q * 0.44, Y - q * 1.12, q * 0.32, '#c9e0a0'); }
      if (th.type === 'special') put(g, 'mark', 'star', 0, X + q * 0.4, Y - q * 1.2, q * 0.95, { turn: Math.sin(this.time * 4) * 0.2 });
      if (th.tag) put(g, 'mark', 'tag', 0, X - q * 0.22, Y - q * 0.64, q * 0.9);
      if (th === first && th.type !== 'junk' && th.hp <= power) { const p = 1 + Math.sin(this.time * 12) * 0.03, w = q * 0.53 * p, h = q * 0.78 * p, y = Y - q * 0.42; g.lineCap = 'round'; for (const [lw, col] of [[8, INK], [4.5, '#f0b93a']]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (const a of [-1, 1]) for (const b of [-1, 1]) { g.moveTo(X + a * w, y + b * h * 0.62); g.lineTo(X + a * w, y + b * h); g.lineTo(X + a * w * 0.62, y + b * h); } g.stroke(); } put(g, 'mark', 'horn', 0, X + w, y - h, q * 0.85); }
    }
    s.crews.forEach((c, i) => { if (c.n > 0 && s.phase !== 'choose') { const q = this.lane * this.s(c.y), x = this.X(c.x, c.y), w = R.width(c.n), low = this.Y(c.y) + q * (0.26 + w * 0.32); this.text(g, this.num(Math.round(this.count[i])), x, Math.min(low, this.H - 16), clamp(q * 0.34, 20, 46), s.mode === 'duel' ? (i ? '#a9d8f0' : '#ffb3bd') : '#ffe08a'); } });
    if (s.mode !== 'duel') { const d = s.dealer; if (d && d.state !== 'gone' && s.phase !== 'loot' && s.phase !== 'choose') { const q = this.lane * this.s(this.dy); this.text(g, this.num(Math.max(0, Math.round(d.n))), this.X(this.dx, this.dy), this.Y(this.dy) + q * 0.36, clamp(q * 0.42, 18, 44), '#c9e0a0'); const w = q * 1.7; this.bar(g, this.X(this.dx, this.dy), this.Y(this.dy) - q * 2.35, w, d.n / d.max); } }
    if (s.phase === 'parade' && s.dealer) this.parade(g, s);
    for (const p of this.fx) { if (p.t < 0) continue; const k = p.t / p.life;
      if (p.k === 'text') { const y = p.y + p.up * k, q = this.lane * Math.max(0.55, this.s(p.y)), pop = k < 0.15 ? 0.6 + k * 3.2 : 1; g.globalAlpha = clamp((1 - k) * 3, 0, 1); this.text(g, p.text, clamp(this.X(p.x, y), 60, this.W - 60), this.Y(y) - p.z * q, q * p.size * pop, p.col); g.globalAlpha = 1; }
      if (p.k === 'shout') { const c = s.crews[p.c], q = this.lane * this.s(c.y), e = Math.min(1, k * 6), x = this.X(c.x, c.y) + q * 0.1, y = this.Y(c.y) - q * 1.55; g.save(); g.translate(x, y); g.rotate(-0.07); g.scale(e * (1 + 0.1 * Math.sin(k * 20) * (1 - k)), e); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = i % 2 ? 0.82 : 1.05; g.lineTo(Math.cos(a) * q * 0.82 * r, Math.sin(a) * q * 0.4 * r); } g.closePath(); g.stroke(); g.fill(); this.text(g, 'Dibs!', 0, 2, q * 0.42, '#c8324f', INK, 0); g.restore(); } }
  }
  /** One by one, before the fight: this is what he has, and it came from you. */
  parade(g, s) {
    const items = s.dealer.items, per = this.tall ? (items.length > 6 ? 4 : 3) : 6, w = this.tall ? Math.min(112, this.W * (per > 3 ? 0.215 : 0.29)) : clamp(this.lane * 0.78, 70, 150);
    items.forEach((it, i) => {
      const age = s.pt - 1.3 - i * 0.6; if (age < 0) return; const row = Math.floor(i / per), n = Math.min(per, items.length - row * per), e = Math.min(1, age * 5), pop = age < 0.2 ? 0.5 + e * 0.65 : 1.15 - Math.min(0.15, (age - 0.2) * 1.2);
      const x = this.cx + ((i % per) - (n - 1) / 2) * w * 1.1, y = this.Y(this.tall ? 9 : 12) + row * w * 1.24;
      g.save(); g.translate(x, y); g.rotate((rand(i + 3) - 0.5) * 0.12); g.scale(pop, pop); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(-w / 2, -w * 0.56, w, w * 1.12, 12); g.stroke(); g.fill();
      const [kind, a, dy, z] = { people: ['front', 0, 0.2, 0.5], ghost: ['hero', s.starter, 0.2, 0.55], weapon: ['weapon', it.what, 0.2, 0.62], special: ['heroFront', it.what, 0.2, 0.6], junk: ['junk', it.what, 0.18, 0.55], foes: ['foe', it.what, 0.2, 0.6] }[it.type];
      if (it.type === 'people') { put(g, kind, 3, 1, -w * 0.2, w * dy, w * z); put(g, kind, 5, 1, w * 0.2, w * dy, w * z); } put(g, kind === 'hero' ? 'heroFront' : kind, a, 1, 0, w * dy, w * z);
      const label = it.type === 'weapon' ? '✕'.repeat(0) + (it.lv > 1 ? this.words('lvl', { n: it.lv }) : '') : it.n ? this.num(it.n) : ''; if (label) this.text(g, label, 0, -w * 0.4, w * 0.19, INK, PAPER, 0); if (it.jam) this.text(g, '✓', w * 0.36, -w * 0.36, w * 0.24, '#c9e0a0');
      g.fillStyle = it.type === 'ghost' ? '#6b5668' : '#c8324f'; g.fillRect(-w / 2 + 2, w * 0.3, w - 4, w * 0.2); this.text(g, this.words(it.type === 'ghost' ? 'ghosttag' : 'fromyou'), 0, w * 0.41, clamp(w * 0.155, 14, 22), PAPER, INK, 0); g.restore();
    });
  }
}
