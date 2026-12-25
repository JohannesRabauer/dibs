// Draws the state of a run. Keeps only what is pure show: smooth poses, splashes, sparks, camera.
import { M, P, BOX, CYL, RING, WOOD, STEEL, CLOTH, HAZARD, HALO, HOLO, TILE, LEATHER, engine } from './gl.js';
import * as R from './rules.js';
import * as F from './figures.js';

const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const BLUE = '#2f8dff', RED = '#ff3b4e', GOLD = '#ffb726', BLOOD = ['#e3122c', '#ff2f45', '#b80d24'];
export const MARKS = ['#ff4d5e', '#2f8dff'];
const SHOT = { 4: '#4a5166', 6: '#ffc21f', 7: '#25e6ff' }, DARK = '#2b3452', PALE = '#f7fafd', STEELC = '#c3cfde', FLAG = '#ff4d3d';
const label = (n) => n >= 1e5 ? `${Math.round(n / 1000)}k` : String(n);

export function scene(canvas) {
  const E = engine(canvas); if (!E) return null;
  let bits = [], spots = [], pops = [], rings = [], puffs = [], zaps = [], cam = null, poses = {}, shake = 0, now = 0, prev = null;
  const self = { E, blood: true, calm: false, still: false,
    reset() { bits = []; spots = []; pops = []; rings = []; puffs = []; zaps = []; cam = null; poses = {}; shake = 0; prev = null; },
    /** Remember positions before a step, so pictures between two steps are smooth. */
    before(s) { prev = { d: s.d, x: s.players.map((p) => p.x), y: s.players.map((p) => p.y) }; },
    react(s, e) {
      const p = s.players[e.p ?? 0], x = e.tx ?? e.x ?? 0, d = e.d ?? s.d;
      const splash = (x, y, d, n, pow = 1) => { if (!self.blood) { burst(x, y, d, n >> 1, ['#ffffff', '#ffe07a'], pow); return; } burst(x, y, d, n, BLOOD, pow, 1); spots.push({ x: x + rnd(-0.3, 0.3), d: d + rnd(0, 0.8), r: rnd(0.3, 0.5) * (0.8 + pow * 0.3), t: now, parts: Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + rnd(-0.3, 0.3), l = rnd(0.45, 1.15); return [Math.cos(a) * l, Math.sin(a) * l, rnd(0.05, 0.17), i % 3 ? 0 : 1]; }) }); if (spots.length > 40) spots.shift(); };
      if (e.k === 'beat') { splash(x, 1.1, d, 16, 1.1); pops.push({ s: `+${e.n}`, x: x + (x >= p.x ? 0.6 : -0.6), y: 1.7, d, t: now, c: '#7dffb0', z: 0.5 }); shake = Math.max(shake, 0.12); }
      if (e.k === 'hurt') { splash(p.x, 1.1, s.d, 14); pops.push({ s: `-${e.n}`, x: p.x, y: 2.5, d: s.d, t: now, c: '#ff5a68', z: 0.75, own: 1 }); shake = 0.35; }
      if (e.k === 'shoot') { const sd = -0.6; if (e.age === 4) puff(p.x + sd, 1.25, s.d + 1.2, 0.3); if (e.age === 4) burst(p.x + sd, 1.3, s.d + 0.9, 4, ['#ffb020', '#fff3b0'], 0.5); }
      if (e.k === 'ping') burst(x, 1.2, d - 0.3, 4, e.wall ? ['#c98d4f', '#ffffff'] : self.blood ? [BLOOD[1], '#ffe07a'] : ['#ffffff', '#ffe07a'], 0.6);
      if (e.k === 'strike' && R.GUNS[p.age]) for (let i = 0; i < (p.age === 4 ? 1 : 3); i++) zaps.push({ x: p.x + (p.age === 6 ? 0.6 : -0.6), to: s.boss.x + rnd(-0.4, 0.4), y: 2 + rnd(-0.3, 0.5), t: now + i * 0.06, age: p.age });
      if (e.k === 'strike') { const b = s.boss, big = b.beast ? 1.9 : 2; splash(b.x + rnd(-0.6, 0.6), big + rnd(-0.5, 0.8), s.d + 5.2, 12, 1.2); pops.push({ s: String(e.n), x: b.x + rnd(-1.2, 1.2), y: 2.3 + rnd(0, 0.6), d: s.d + 4.4, t: now, c: s.players.length > 1 ? ['#ffb3bc', '#a9d2ff'][e.p] : '#ffe07a', z: 0.85 }); shake = Math.max(shake, 0.18); }
      if (e.k === 'smash' && e.w) { burst(x, 0.8, d, 26, ['#a5672f', '#c98d4f', '#ffffff', FLAG], 1.3); for (let i = 0; i < 4; i++) puff(x + rnd(-1, 1), 0.5, d, 0.5); }
      if (e.k === 'smash' && e.zone) { shake = 0.4; const [a, b] = zoneRange(e.zone, s.W)[0]; for (const [q, w] of zoneRange(e.zone, s.W)) for (let i = 0; i < 8; i++) burst(rnd(q, w), 0.1, s.d + rnd(-0.8, 2), 2, ['#ffffff', '#dfe8f2'], 0.9); void a; void b; }
      if (e.k === 'evolve') { rings.push({ x: p.x, t: now, c: GOLD, own: p.i, big: 1 }); burst(p.x, 1, s.d, 26, [GOLD, '#ffffff', '#5fd8ff'], 1.4); }
      if (e.k === 'devolve') rings.push({ x: p.x, t: now, c: '#8a8fa5', own: p.i });
      if (e.k === 'gate') { rings.push({ x: p.x, t: now, c: e.good ? BLUE : RED, own: p.i }); if (e.n) pops.push({ s: `${e.op}${e.n}`, x: p.x, y: 2.9, d: s.d, t: now, c: e.good ? '#8fd0ff' : '#ff5a68', z: 0.7, own: 1 }); }
      if (e.k === 'block') { rings.push({ x: p.x, t: now, c: '#ffffff', own: p.i }); burst(p.x, 1.2, s.d, 10, ['#ffffff', '#9fd4ff'], 1); }
      if (e.k === 'coin') { burst(x, 0.9, d, 4, [GOLD, '#fff3b0'], 0.55); puffs.push({ x, y: 0.75, d, t: now, r: 0.55, c: '#ffe28a', life: 0.25 }); }
      if (e.k === 'bump') burst(x, 1.1, s.d, 6, ['#ffffff'], 0.6);
      if (e.k === 'won') { for (let i = 0; i < 5; i++) burst(rnd(-3, 3), rnd(1, 3), s.d + rnd(0, 4), 16, [GOLD, BLUE, '#ff6fae', '#7dffb0'], 1.8); splash(s.boss.x, 2, s.d + 5, 30, 2); shake = 0.5; }
    },
    draw, menu,
  };
  function burst(x, y, d, n, colors, pow = 1, stick = 0) { if (self.calm) n = Math.ceil(n / 3); for (let i = 0; i < n && bits.length < 260; i++) bits.push({ x, y, d, vx: rnd(-3, 3) * pow, vy: rnd(1.5, 6) * pow, vd: rnd(-1, 5) * pow, r: rnd(0.035, 0.1) * (stick ? 1.15 : 1), c: colors[i % colors.length], t: 0, life: rnd(0.5, 1.1), stick }); }
  const puff = (x, y, d, r = 0.22, c = '#ffffff') => { if (puffs.length < 40) puffs.push({ x, y, d, t: now, r, c, life: 0.45 }); };
  /** A star with five points, flat on the x-y plane of m. */
  const star = (m, r, c, o) => { const K = Math.hypot(m[0], m[1], m[2]), z = [m[0], m[1], m[2]]; void z; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, x = Math.sin(a), y = Math.cos(a); E.tube(P(m, 0, 0, 0), P(m, x * r * 0.45, y * r * 0.45, 0), P(m, x * r, y * r, 0), r * 0.36 * K, r * 0.27 * K, r * 0.03 * K, c, { flat: 0.32, side: [m[0] * y - m[3] * x, m[1] * y - m[4] * x, m[2] * y - m[5] * x], gloss: 0.9, ...o }); } };
  const cone = (m, r, h, c, o) => E.tube(P(m, 0, 0, 0), P(m, 0, h * 0.5, 0), P(m, 0, h, 0), r, r * 0.55, 0.004, c, { gloss: 0.85, pat: 0, ...o });
  const glowOn = (x, y, z, r, c, a = 0.5) => E.put(CYL, M.at(x, y, z), r, 0.004, r, 0.001, c, { alpha: a, pat: HALO });
  const zoneRange = (z, W) => z === 'left' ? [[-W, 0]] : z === 'right' ? [[0, W]] : z === 'mid' ? [[-W * 0.46, W * 0.46]] : [[-W, -W * 0.4], [W * 0.4, W]];
  const smooth = (key, target, dt, rate = 16) => { const c = poses[key]; return poses[key] = c ? F.mix(c, target, Math.min(1, dt * rate)) : target; };

  const blinkOf = (i) => { const k = (now * 0.31 + i * 0.37) % 1; return k < 0.045 ? Math.sin(k / 0.045 * Math.PI) : 0; };

  function draw(s, dt, a = 1) {
    now += dt; const lerp = (p, q) => p + (q - p) * a, D = prev ? lerp(prev.d, s.d) : s.d, px = s.players.map((p, i) => prev ? lerp(prev.x[i], p.x) : p.x), py = s.players.map((p, i) => prev ? lerp(prev.y[i], p.y) : p.y), W = s.W, Z = (d) => D - d, t = s.t, fight = s.phase !== 'run' && s.d >= s.end - 0.01;
    E.time = now; E.fine = E.quality > 0; E.begin();
    const calm = fight ? 0 : clamp((s.end - D - 6) / 30, 0, 1); E.bend = [Math.sin(D * 0.017 + s.level) * 0.0034 * calm, (-0.0016 + Math.sin(D * 0.011 + 2) * 0.0011) * calm];
    floor(s, D, Z);
    for (const o of s.things) { const z = Z(o.d); if (z < -62 || z > 9) continue; thing(s, o, z, t); }
    if (fight || s.end - D < 60) theBoss(s, dt, Z);
    // runners
    s.players.forEach((p, i) => {
      const x = px[i], big = 1 + 0.55 * (p.giant > 0 ? clamp(Math.min(1, p.giant * 2), 0, 1) : 0), pop = p.evo < 0.55 ? 1 + Math.sin(p.evo / 0.55 * Math.PI) * 0.35 : 1;
      let pose = fight ? F.stand(t + i, p.age) : F.run(p.age, D * 1.32 + i * 2); if (fight && Math.abs(p.vx) > 1) pose = F.run(p.age, t * 13, 0.7);
      if (s.phase === 'lost' && p.v <= 0) pose = F.down(s.pt / 0.6, 0); else if (s.phase === 'won') pose = s.players.length < 2 || R.winner(s) === i ? F.cheer(t) : F.stand(t, p.age); else if (p.fall > 0) pose = F.tumble(0.55 - p.fall);
      pose = s.phase === 'lost' || p.fall > 0 ? pose : smooth(`p${i}`, pose, dt, fight ? 12 : 26);
      if (s.phase !== 'won' && s.phase !== 'lost') { if (p.swing < 0.36) pose = F.swing(pose, p.swing / 0.36); if (p.shoot < 0.42 && R.GUNS[p.age]) pose = F.aim(pose, p.shoot / 0.42, p.age); if (p.hurt < 0.45) pose = F.flinch(pose, p.hurt / 0.45, p.vx > 0 ? -1 : 1); }
      const turn = s.phase === 'won' ? Math.PI * ease(clamp(s.pt * 1.5, 0, 1)) : p.evo < 0.55 ? ease(p.evo / 0.55) * TAU : -clamp(p.vx, -7, 7) * 0.075; let m = M.turn(M.at(x, py[i], 0, big * pop), 0, turn, -clamp(p.vx, -7, 7) * 0.022); m = M.scale(m, 1);
      const blink = p.safe > 0 && p.hurt > 0.3 && p.hurt < 1.1 && Math.floor(t * 14) % 2, flash = p.hurt < 0.12 ? 0.8 : p.evo < 0.4 ? (1 - p.evo / 0.4) * 0.8 : 0;
      if (!blink) F.figure(E, m, pose, p.age, F.BODIES[p.char], { flash, face: s.phase === 'won', blink: blinkOf(i) });
      if (!fight && !p.fall && py[i] < 0.05 && s.phase === 'run') { const beat = Math.floor(D * 1.32 / Math.PI + i); if (beat !== p.beat && !self.calm) puff(x + rnd(-0.12, 0.12), 0.06, D - 0.1, 0.13); p.beat = beat; }
      if (p.shield || (p.age === 2 && p.block <= 0)) E.put(BOX, M.at(x, 1.0 * big, 0), 0.75 * big, 1.12 * big, 0.75 * big, 0.75 * big, '#7fc8ff', { alpha: p.shield ? 0.2 : 0.09, gloss: 1 });
      if (p.magnet > 0) for (let k = 0; k < 2; k++) E.put(RING, M.at(x, 0.3 + ((t * 1.4 + k * 0.5) % 1) * 1.5, 0), 0.8, 0.03, 0.8, 0.03, '#ff5aa0', { alpha: 0.6, glow: 1 });
      if (s.players.length > 1) { E.put(RING, M.at(x, 0.05, 0), 0.62, 0.05, 0.62, 0.05, MARKS[i], { glow: 0.8 }); }
      if (s.phase !== 'lost') E.text(label(p.v), x, 2.3 * big * pop + py[i] + (i && Math.abs(px[0] - px[1]) < 1.35 ? 0.5 : 0), 0.1, 0.5 * (p.evo < 0.4 ? 1.25 : 1), s.players.length > 1 ? ['#ffb3bc', '#a9d2ff'][i] : '#ffffff');
    });
    for (const b of s.shots) shot(b.age, b.x + (b.age === 6 ? 0.6 : -0.6) * clamp((b.to - b.d) / 8 - 1, 0, 1), 1.25, Z(b.d));
    s.players.forEach((p, i) => { if (p.shoot < 0.09 && R.GUNS[p.age] && !p.fall) { const x = px[i] + (p.age === 6 ? 0.58 : -0.58), k = 1 - p.shoot / 0.09, c = p.age === 4 ? '#ffb020' : SHOT[p.age], m = M.turn(M.at(x, 1.3 + py[i], -1.05), 0, 0, t * 40); star(m, 0.18 + 0.26 * k, c, { glow: 1 }); E.put(BOX, m, 0.1, 0.1, 0.1, 0.1, '#ffffff', { glow: 1 }); E.put(CYL, M.turn(M.at(x, 1.3 + py[i], -1), 1.571), 0.7, 0.004, 0.7, 0.001, c, { alpha: 0.7 * k, pat: HALO }); } }); for (const o of zaps) { const k = (now - o.t) / 0.14; if (k > 0 && k < 1) shot(o.age, o.x + (o.to - o.x) * k, 1.25 + (o.y - 1.25) * k, -0.8 - 4.4 * k); } zaps = zaps.filter((o) => now - o.t < 0.14);
    effects(dt, Z, px); camera(s, dt, px, fight);
  }
  /** A pistol ball with a trail of smoke, or a bolt of light. */
  function shot(age, x, y, z) { const c = SHOT[age]; if (age === 4) { E.put(BOX, M.at(x, y, z), 0.14, 0.14, 0.14, 0.14, c, { gloss: 0.9 }); E.tube([x, y, z + 0.1], [x, y, z + 0.6], [x, y, z + 1.3], 0.08, 0.06, 0.01, '#ffffff', { alpha: 0.45, glow: 0.6 }); } else { E.tube([x, y, z - 0.45], [x, y, z], [x, y, z + 0.6], 0.03, 0.075, 0.03, '#ffffff', { glow: 1 }); E.tube([x, y, z - 0.6], [x, y, z], [x, y, z + 1.0], 0.05, 0.17, 0.03, c, { glow: 1, alpha: 0.55 }); glowOn(x, 0.03, z, 0.45, c, 0.6); } }
  function floor(s, D, Z) {
    for (const f of s.floor) { if (f.b < D - 10 || f.a > D + 66) continue; const x = (f.x0 + f.x1) / 2, w = (f.x1 - f.x0) / 2; let a = f.a; while (a < f.b - 0.01) { const e = Math.min(f.b, (Math.floor(a / 5 + 0.001) + 1) * 5), m = Z((a + e) / 2); if (a < D + 66 && e > D - 10) { const odd = Math.floor(a / 5 + 0.001) & 1, l = (e - a) / 2 - 0.012; E.put(BOX, M.at(x, -0.2, m), w, 0.2, l, 0.05, odd ? '#e9eff6' : '#fcfdff', { gloss: 0.25, pat: TILE }); E.put(BOX + 1, M.at(x, -0.5, m), w * 0.86, 0.14, l, 0.06, '#8fb4d6', { gloss: 0.1 }); for (const q of [f.x0, f.x1]) E.put(BOX + 1, M.at(q, -0.02, m), 0.06, 0.09, l, 0.05, odd ? PALE : '#4a9cf0', { gloss: 0.6 }); } a = e; } }
    const z = Z(s.end); if (z > -62) {
      for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) E.put(BOX + 1, M.at(-s.W + (i + 0.5) * s.W / 5, 0.004, z + 2.2 + j * s.W / 5), s.W / 10, 0.006, s.W / 10, 0.001, (i + j) & 1 ? DARK : '#ffffff');
      const q = z - 11, W = s.W + 0.22; { for (const sd of [-1, 1]) { E.tube([sd * W, 0, q], [sd * W, 2, q], [sd * W, 3.7, q], 0.2, 0.15, 0.13, PALE, { gloss: 0.6 }); E.put(CYL, M.at(sd * W, 0.12, q), 0.32, 0.12, 0.32, 0.06, FLAG, { gloss: 0.6 }); for (const y of [1.1, 2.4]) E.put(RING, M.at(sd * W, y, q), 0.18, 0.035, 0.18, 0.035, GOLD, { gloss: 0.95 }); E.tube([sd * W, 3.7, q], [sd * (W + 0.02), 4.6, q], [sd * W, 5.0, q], 0.1, 0.06, 0.02, GOLD, { gloss: 0.95 }); } E.tube([-W, 3.7, q], [0, 5.0, q], [W, 3.7, q], 0.16, 0.2, 0.16, FLAG, { curve: 1, gloss: 0.6 }); for (let i = 0; i < 9; i++) { const k = (i + 1) / 10, x = (k * 2 - 1) * W, y = 3.7 + 2.6 * k * (1 - k); E.tube([x, y - 0.1, q], [x, y - 0.35, q], [x + Math.sin(now * 3 + i) * 0.05, y - 0.62, q], 0.22, 0.13, 0.005, i & 1 ? GOLD : BLUE, { flat: 0.12, side: [1, 0, 0], pat: CLOTH, cap: 0.1 }); } star(M.at(0, 4.42, q + 0.25), 0.5, GOLD, { glow: 0.2 }); }
    }
  }
  const T3 = (m, a, b, c, r0, r1, r2, col, o) => E.tube(P(m, ...a), P(m, ...b), P(m, ...c), r0, r1, r2, col, o);
  function thing(s, o, z, t) {
    const x = R.at(s, o), far = z < (E.quality > 0 ? -15 : -7); E.low = far;
    if (o.k === 'coin') { if (!o.gone) { const w = t * 3 + o.d * 0.35, y = 0.66 + Math.sin(t * 3 + o.d) * 0.06, face = M.turn(M.at(x, y, z), 0, w), m = M.turn(face, 1.571); E.put(CYL, m, 0.27, 0.045, 0.27, 0.03, '#ffc02e', { gloss: 0.95, glow: 0.22 }); if (!far) { E.put(RING, m, 0.255, 0.05, 0.255, 0.042, '#ff9f14', { gloss: 0.95, glow: 0.12 }); if (z > -11) for (const q of [-1, 1]) star(M.move(face, 0, 0, q * 0.042), 0.17, '#fff0a0', { glow: 0.3 }); glowOn(x, 0.02, z, 0.34, '#d79a2a', 0.35); } } }
    else if (o.k === 'gate') gate(o, x, z, t);
    else if (o.k === 'foe') foe(s, o, x, z, t, far);
    else if (o.k === 'wall') { if (!o.gone) { // planks bolted to steel posts, a warning beam on top
      for (const [y, q] of [[0.22, 0.012], [0.55, -0.015], [0.88, 0.01]]) E.put(BOX, M.turn(M.at(x, y, z), 0, 0, q), o.w - 0.06, 0.155, 0.1, 0.035, y === 0.55 ? '#b9773f' : '#a5672f', { pat: WOOD, gloss: 0.2 }); E.put(BOX, M.at(x, 1.17, z), o.w, 0.12, 0.17, 0.05, FLAG, { gloss: 0.6, pat: HAZARD });
      for (const q of [-1, 0, 1]) { const px = x + q * (o.w - 0.16); E.put(BOX, M.at(px, 0.62, z), 0.1, 0.62, 0.17, 0.04, DARK, { gloss: 0.6 }); E.tube([px, 0.05, z - 0.55], [px, 0.45, z - 0.3], [px, 0.9, z - 0.1], 0.06, 0.05, 0.05, DARK, { gloss: 0.6 }); if (!far) for (const y of [0.22, 0.55, 0.88]) E.put(BOX, M.at(px, y, z + 0.17), 0.035, 0.035, 0.025, 0.025, STEELC, { gloss: 0.9 }); if (q) E.put(BOX, M.at(px, 1.36, z), 0.09, 0.09, 0.09, 0.09, '#ffb020', { glow: 0.5 + 0.45 * Math.sin(t * 7 + q) }); } } }
    else if (o.k === 'post') { const m = M.turn(M.at(x, 0, z), 0, t * 2.4), n = far ? 6 : 15; // turning totem with rings of thorns
      E.put(CYL, M.move(m, 0, 0.07, 0), 0.52, 0.07, 0.52, 0.04, DARK, { gloss: 0.5 }); E.put(RING, M.move(m, 0, 0.14, 0), 0.4, 0.04, 0.4, 0.04, GOLD, { gloss: 0.95 }); T3(m, [0, 0.1, 0], [0, 0.8, 0], [0, 1.5, 0], 0.29, 0.23, 0.2, FLAG, { gloss: 0.55, cap: 0.4 }); for (const y of [0.38, 0.8, 1.2]) E.put(CYL, M.move(m, 0, y, 0), 0.285 - y * 0.04, 0.075, 0.285 - y * 0.04, 0.03, PALE, { gloss: 0.5 });
      for (let i = 0; i < n; i++) { const a = (i % 5) / 5 * TAU + (i / 5 | 0) * 0.6, y = 0.38 + (i / 5 | 0) * 0.41; cone(M.turn(M.move(M.turn(m, 0, a), 0, y, -0.22), -1.45), 0.075, 0.34, STEELC); } E.put(BOX, M.move(m, 0, 1.68, 0), 0.2, 0.2, 0.2, 0.2, STEELC, { gloss: 0.95 }); cone(M.move(m, 0, 1.82, 0), 0.07, 0.3, STEELC); }
    else if (o.k === 'saw') { if (o.m) { const a = o.m.amp + 0.35; E.put(BOX, M.at(o.x, 0.006, z), a, 0.02, 0.17, 0.01, '#9aa9bf', { gloss: 0.8 }); E.put(BOX, M.at(o.x, 0.012, z), a - 0.06, 0.02, 0.06, 0.005, '#141a2c'); for (const q of [-1, 1]) E.put(CYL, M.at(o.x + q * a, 0.04, z), 0.2, 0.05, 0.2, 0.03, FLAG, { gloss: 0.6 }); }
      const n = far ? 8 : 16, m = M.turn(M.at(x, 0.4, z), 1.571, 0, t * 9); E.put(CYL, m, 0.52, 0.03, 0.52, 0.012, STEELC, { gloss: 0.95, pat: STEEL }); for (const [r2, c] of [[0.36, '#8d9bb2'], [0.2, FLAG]]) E.put(CYL, m, r2, r2 < 0.3 ? 0.075 : 0.042, r2, 0.02, c, { gloss: 0.8 }); if (!far) { E.put(CYL, m, 0.07, 0.1, 0.07, 0.03, GOLD, { gloss: 0.95 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; E.put(CYL, M.move(m, Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28), 0.035, 0.05, 0.035, 0.01, DARK); } }
      for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), d = Math.sin(a); T3(m, [c * 0.46, 0, d * 0.46], [c * 0.6 - d * 0.03, 0, d * 0.6 + c * 0.03], [c * 0.69 - d * 0.13, 0, d * 0.69 + c * 0.13], 0.1, 0.06, 0.003, '#e6edf6', { flat: 0.24, side: [-d * m[0] + c * m[6], -d * m[1] + c * m[7], -d * m[2] + c * m[8]], gloss: 0.95 }); } }
    else if (o.k === 'bar') { E.put(CYL, M.at(x, 0.1, z), 0.46, 0.1, 0.46, 0.05, DARK, { gloss: 0.6 }); E.tube([x, 0.1, z], [x, 0.4, z], [x, 0.7, z], 0.32, 0.22, 0.24, PALE, { gloss: 0.6 }); const m = M.turn(M.at(x, 0.62, z), 0, t * o.sp + o.ph); E.put(CYL, M.turn(m, 0, 0, 1.571), 0.165, o.len, 0.165, 0.05, FLAG, { gloss: 0.6, pat: HAZARD }); for (const q of [-1, 1]) { const e = M.move(m, q * o.len, 0, 0); E.put(BOX, e, 0.23, 0.23, 0.23, 0.23, STEELC, { gloss: 0.95 }); if (!far) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cone(M.turn(M.move(e, 0, Math.cos(a) * 0.17, Math.sin(a) * 0.17), a), 0.06, 0.2, STEELC); } } E.put(CYL, m, 0.29, 0.21, 0.29, 0.08, DARK, { gloss: 0.7 }); E.put(BOX, M.move(m, 0, 0.27, 0), 0.15, 0.15, 0.15, 0.15, '#ffb020', { glow: 0.55 + 0.45 * Math.sin(t * 8) }); }
    else if (o.k === 'hammer') { const dx = x - o.x, y = 4.9 - Math.sqrt(Math.max(1, 17.6 - dx * dx)), a = Math.atan2(dx, 4.9 - y), m = M.turn(M.at(x, y, z), 0, 0, a), n = far ? 4 : 9, W = s.W + 0.3; // spiked ball on a chain, hanging from a portal
      for (const q of [-1, 1]) { E.tube([q * W, 0, z], [q * W, 2.6, z], [q * W, 5.0, z], 0.14, 0.11, 0.11, DARK, { gloss: 0.6 }); E.put(CYL, M.at(q * W, 0.1, z), 0.26, 0.1, 0.26, 0.05, FLAG, { gloss: 0.6 }); E.tube([q * W, 4.2, z], [q * (W - 0.35), 4.75, z], [q * (W - 0.9), 5.0, z], 0.06, 0.06, 0.06, FLAG, { gloss: 0.6 }); } E.put(BOX, M.at(0, 5.0, z), W + 0.1, 0.13, 0.13, 0.05, FLAG, { gloss: 0.6, pat: HAZARD }); E.put(CYL, M.turn(M.at(o.x, 4.86, z), 1.571), 0.2, 0.17, 0.2, 0.05, STEELC, { gloss: 0.9 });
      for (let i = 0; i < n; i++) E.put(RING, M.scale(M.turn(M.move(m, 0, 0.62 + (i + 0.5) * (3.55 / n), 0), 1.571, 0, i & 1 ? 1.571 : 0), 0.75, 1, far ? 1.9 : 1.35), 0.13, 0.036, 0.17, 0.036, '#8d9bb2', { gloss: 0.9 });
      E.put(BOX, m, 0.47, 0.47, 0.47, 0.47, '#5b6883', { gloss: 0.92, pat: STEEL }); E.put(RING, m, 0.475, 0.05, 0.475, 0.05, FLAG, { gloss: 0.6 }); E.put(CYL, M.move(m, 0, 0.5, 0), 0.13, 0.09, 0.13, 0.03, GOLD, { gloss: 0.95 }); for (const [u, v] of far ? [[0, 1.57], [1.57, 1.57], [-1.57, 1.57], [0, 3.14]] : [[0, 1.57], [0.8, 1.2], [-0.8, 1.2], [1.57, 1.57], [-1.57, 1.57], [0.8, 2.1], [-0.8, 2.1], [0, 2.4], [0, 3.14], [0, 0.8], [3.14, 1.57]]) cone(M.move(M.turn(M.turn(m, 0, u), v), 0, 0.42, 0), 0.095, 0.27, STEELC); }
    else if (o.k === 'ball') { const m = M.turn(M.at(x, o.r + 0.03, z), -(o.d / o.r)); E.put(BOX, m, o.r, o.r, o.r, o.r, '#8a8f9f', { pat: LEATHER, gloss: 0.1 }); for (let i = 0; i < (far ? 5 : 14); i++) { const a = i * 2.4, u = Math.acos(1 - (i + 0.5) / 7), q = M.move(M.turn(M.turn(m, 0, a), u), 0, o.r * 0.93, 0); if (i % 2) E.put(BOX, M.scale(q, 1, 0.45, 1), 0.17, 0.17, 0.17, 0.17, '#a2a8b8', { pat: LEATHER }); else cone(q, 0.1, 0.24, '#e8ecf4', { gloss: 0.5 }); } if (!far && o.go && Math.random() < 0.25) puff(x + rnd(-0.4, 0.4), 0.1, o.d, 0.3); if (!far && o.go) glowOn(x, 0.03, z + 1.2, 0.7, RED, 0.35 + 0.2 * Math.sin(t * 12)); }
    else if (o.k === 'spikes') { const k = R.spiky(s, o), up = clamp(k * 3 + 0.4, 0, 1), warn = k < 0.15 && k > -0.35 && Math.cos(t * o.sp + o.ph) * o.sp > 0; E.put(BOX, M.at(x, 0.012, z), o.w, 0.03, 0.62, 0.02, warn && Math.sin(t * 30) > 0 ? '#ff7a5c' : DARK, { gloss: 0.5 }); if (!far) E.put(BOX, M.at(x, 0.02, z), o.w - 0.07, 0.03, 0.55, 0.02, '#5d6b8a', { gloss: 0.8, pat: STEEL }); for (let i = 0; i < 6; i++) { const u = x + (i % 3 - 1) * o.w * 0.6, v = z + ((i / 3 | 0) - 0.5) * 0.56; E.put(CYL + 1, M.at(u, 0.05, v), 0.13, 0.012, 0.13, 0.005, '#141a2c'); if (up > 0.02) cone(M.at(u, 0.05 - (1 - up) * 0.75, v), 0.115, 0.75, STEELC); } }
    E.low = false;
  }
  function gate(o, x, z, t) {
    if (o.gone && o.used === undefined) return; const k = o.used === undefined ? 0 : (t - o.used) * 6; if (k > 1) return;
    const good = o.op !== '-' && o.op !== '÷', gift = 'shield magnet giant'.includes(o.op), c = gift ? GOLD : good ? BLUE : RED, w = o.w - 0.09, h = 1.2, a = 1 - k, near = z > -22;
    if (!o.gone) { // curved frame with light strips
      for (const q of [-1, 1]) { const g = x + q * w; E.tube([g, 0, z], [g, 1.1, z], [g, 2.15, z], 0.115, 0.08, 0.085, PALE, { gloss: 0.7 }); E.put(CYL, M.at(g, 0.09, z), 0.2, 0.09, 0.2, 0.05, c, { gloss: 0.7 }); if (near) { E.tube([g, 0.35, z + 0.075], [g, 1.1, z + 0.062], [g, 1.95, z + 0.07], 0.026, 0.026, 0.026, c, { glow: 1 }); E.put(RING, M.at(g, 0.24, z), 0.125, 0.025, 0.125, 0.025, GOLD, { gloss: 0.95 }); E.put(BOX, M.at(g, 2.3, z), 0.13, 0.13, 0.13, 0.13, c, { gloss: 0.8, glow: 0.4 }); } }
      E.tube([x - w, 2.2, z], [x, 3.0, z], [x + w, 2.2, z], 0.085, 0.13, 0.085, c, { curve: 1, gloss: 0.7, glow: 0.25 }); if (near) { E.tube([x - w * 0.9, 2.33, z + 0.07], [x, 2.98, z + 0.11], [x + w * 0.9, 2.33, z + 0.07], 0.018, 0.03, 0.018, '#ffffff', { curve: 1, glow: 0.8 }); glowOn(x, 0.025, z + 0.3, w * 1.15, c, 0.55); }
      if (gift) star(M.turn(M.at(x, 2.78, z + 0.12), 0, Math.sin(t * 2) * 0.5), 0.34, '#fff0a0', { glow: 0.35 });
    }
    E.put(BOX, M.at(x, h, z, 1 + k * 0.4), w - 0.06, h - 0.06, 0.02, 0.02, c, { alpha: 0.62 * a, glow: good ? 1 : 0, pat: HOLO });
    if (!o.gone) { const s = gift ? o.op[0].toUpperCase() : `${o.op}${o.n}`; E.text(s, x, h * 1.08, z + 0.14, gift ? 1.15 + Math.sin(t * 4) * 0.05 : Math.min(0.95, w * 1.95 / (s.length * 0.72)), '#ffffff'); }
  }
  function foe(s, o, x, z, t, far) {
    const age = R.ageOf(o.v0 ?? o.v), body = F.BODIES[`foe${o.id % 3}`], size = (1 + Math.min(0.2, age * 0.025)) * (o.big ? 1.5 : 1) * (z > 2 && !o.gone ? clamp((3.6 - z) / 1.6, 0, 1) : 1); if (size < 0.02) return;
    if (o.gone) { const k = (t - o.fell) / 0.62, u = Math.min(1, k), sl = u * (2 - u) * (o.big ? 6.5 : 4); F.figure(E, M.turn(M.at(clamp(x + (o.dir ?? 1) * sl * 0.2, -s.W + 0.5, s.W - 0.5), Math.sin(u * Math.PI) * 0.7, z - sl, size), 0, Math.PI + (o.id % 7 - 3) * 0.35), F.down(k, o.id), age, body, { rival: 1, far: far || k > 3, boss: o.big && k < 0.3 }); return; }
    const p = nearest(s, x), can = R.beats(p, o); let pose = o.m ? F.run(age, t * 9 + o.id, 0.7) : F.stand(t + o.id, age); if (o.swing !== undefined && t - o.swing < 0.4) pose = F.swing(pose, (t - o.swing) / 0.4);
    F.figure(E, M.turn(M.at(x, 0, z, size), 0, Math.PI + (o.m ? Math.cos(t * o.m.sp + o.m.ph) * Math.sign(o.m.sp) * 0.6 : 0)), pose, age, body, { rival: 1, far, blink: blinkOf(o.id * 0.23), boss: o.big, flash: t - (o.hit ?? -1) < 0.08 ? 0.35 : 0 }); glowOn(x, 0.02, z, 0.62 * size, can ? '#1fd07a' : '#ff3048', 0.5); if (z < 0.6) E.text(label(o.v) + (can ? '' : '!'), x, 2.35 * size + (o.big ? 0.35 : 0), z, o.big ? 0.8 : 0.56, can ? '#8dffb8' : '#ff6a76');
  }
  const nearest = (s, x) => s.players.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
  function theBoss(s, dt, Z) {
    const b = s.boss, z = Z(s.end) - 5.6, t = s.t, k = b.state === 'wait' ? 0 : b.state === 'enter' ? ease(clamp(1 - b.st / 1.7, 0, 1)) : 1, y = (1 - k) * 7 * 0, dead = b.state === 'dead' ? 2.6 - b.st + s.pt : 0, flash = b.hurt !== undefined && t - b.hurt < 0.1 ? 0.35 : 0;
    const rise = b.state === 'windup' ? clamp((b.wind - b.st) / b.wind * 1.5, 0, 1) : 0, hit = b.state === 'smash' ? clamp(1 - b.st / 0.32, 0, 1) : 0, dizzy = b.state === 'open';
    const lead = b.zone === 'left' ? -1 : b.zone === 'right' ? 1 : 0; b.sx = (b.sx ?? 0) + ((b.state === 'windup' || b.state === 'smash' ? lead * s.W * 0.42 : 0) - (b.sx ?? 0)) * Math.min(1, dt * 6); b.x = b.sx;
    if (b.beast) F[b.beast === 2 ? 'rex' : 'mammoth'](E, M.turn(M.at(b.sx, y + (dizzy ? Math.sin(t * 9) * 0.03 : 0), z - rise * 0.6 + hit * 1.6, 1.75), 0, Math.PI, dizzy ? Math.sin(t * 6) * 0.05 : 0), { rear: b.state === 'dead' ? 0 : rise * (1 - hit), step: b.state === 'enter' ? t * 8 : t * 1.5, dead: ease(clamp(s.phase === 'won' ? s.pt * 1.6 : 0, 0, 1)), flash });
    else {
      let pose = F.stand(t * 0.8, b.age); if (b.state === 'windup') { pose = F.swing(pose, 0.35 * rise); if (!lead) { pose[6] = pose[9]; pose[7] = pose[10]; pose[8] = pose[11]; } } else if (b.state === 'smash') { pose = F.swing(pose, 0.35 + 0.3 * hit); if (!lead) { pose[6] = pose[9]; pose[8] = pose[11]; } pose[1] += 0.5 * hit; } else if (dizzy) { pose = F.stand(t * 2, b.age); pose[1] += 0.55; pose[3] = Math.sin(t * 7) * 0.12; pose[5] = Math.sin(t * 7) * 0.4; pose[6] = pose[9] = 0.1; }
      if (s.phase === 'won') pose = F.down(s.pt / 0.8, 0); else pose = smooth('boss', pose, dt, b.state === 'smash' ? 40 : 14);
      F.figure(E, M.turn(M.at(b.sx, y, z + hit * 0.8 - (s.phase === 'won' ? Math.min(1.5, s.pt * 2) : 0), 2.35), 0, Math.PI), pose, b.age, F.BODIES[`foe${s.level % 3}`], { rival: 1, face: 1, flash, boss: 1, blink: blinkOf(2) }); void dead;
    }
    if (dizzy) for (let i = 0; i < 4; i++) { const a = t * 5 + i * TAU / 4; star(M.turn(M.at(b.sx + Math.cos(a) * 1.0, 4.75, z + 0.5 + Math.sin(a) * 0.6), 0, a * 1.5), 0.24, GOLD, { glow: 0.5 }); }
    if (dizzy) glowOn(b.sx, 0.04, z, 2.4, '#1fd07a', 0.6);
    if (s.phase !== 'won') E.text(label(Math.round(b.hp)), b.sx, b.beast ? 6.15 : 5.75, z + 0.8, 1.05, dizzy ? '#8dffb8' : '#ff6a76');
    if (b.state === 'windup') { const pulse = 0.28 + 0.14 * Math.sin(t * 16), full = 1 - clamp(b.st / b.wind, 0, 1); for (const [q, w] of zoneRange(b.zone, s.W)) { E.put(BOX, M.at((q + w) / 2, 0.03, -1.1), (w - q) / 2 - 0.05, 0.02, 3.1, 0.01, RED, { alpha: pulse, glow: 1 }); E.put(BOX, M.at((q + w) / 2, 0.05, -1.1 - 3.1 * (1 - full)), (w - q) / 2 - 0.05, 0.02, 3.1 * full + 0.01, 0.01, RED, { alpha: 0.4, glow: 1 }); if (w - q > 1) E.text('!', (q + w) / 2, 0.9, -2.8, 1.1, '#ff3b4e'); } }
  }
  function effects(dt, Z, px) {
    for (const b of bits) { b.t += dt; b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.d += b.vd * dt; if (b.y < b.r) { b.y = b.r; b.vy *= -0.25; b.vx *= 0.6; b.vd *= 0.6; } const k = 1 - b.t / b.life; if (k > 0) { E.low = E.quality < 1; E.put(BOX, M.at(b.x, b.y, Z(b.d)), b.r * (0.4 + k * 0.6), b.r * (0.4 + k * 0.6), b.r * (0.4 + k * 0.6), b.r, b.c, { gloss: 0.6, glow: 0.35 }); E.low = false; } } bits = bits.filter((b) => b.t < b.life);
    for (const o of spots) { const z = Z(o.d), g = Math.min(1, (now - o.t) * 7 + 0.2); if (z > 9) continue; const lite = { gloss: 0.55 }; E.put(CYL, M.at(o.x, 0.004, z), o.r * g, 0.018, o.r * 0.82 * g, 0.016, BLOOD[0], lite); E.put(CYL + 1, M.at(o.x + o.r * 0.45 * g, 0.004, z + o.r * 0.3 * g), o.r * 0.6 * g, 0.017, o.r * 0.55 * g, 0.015, BLOOD[0], lite); E.low = true; for (const [x, y, r, line] of o.parts) { const u = o.x + x * g * o.r * 1.7, v = z + y * g * o.r * 1.7; if (line) E.tube([o.x, 0.012, z], [(o.x + u) / 2, 0.012, (z + v) / 2], [u, 0.012, v], o.r * 0.4 * g, 0.05 * g, r * 0.6 * g, BLOOD[0], { flat: 0.12, side: [y, 0, -x], ...lite }); else E.put(CYL + 1, M.at(u, 0.004, v), r * g, 0.014, r * g, 0.012, BLOOD[0], lite); } E.low = false; } spots = spots.filter((o) => Z(o.d) < 9);
    for (const o of puffs) { const k = (now - o.t) / o.life, z = Z(o.d); if (k < 1 && z < 6) { const r = o.r * (0.5 + k * 0.9); E.low = o.r < 0.2; E.put(BOX, M.at(o.x, o.y + k * 0.35 * o.r * 2 + r * 0.5, z), r, r, r, r, o.c, { alpha: 0.42 * (1 - k), glow: 0.5 }); E.low = false; } } puffs = puffs.filter((o) => now - o.t < o.life);
    for (const o of rings) if (o.big) { const k = (now - o.t) / 0.7, x = px[o.own] ?? o.x; if (k < 1) { E.put(CYL, M.at(x, 2.6, 0), 0.75 * (1 - k * k), 2.6, 0.75 * (1 - k * k), 0.02, '#ffe9a0', { alpha: 0.34 * (1 - k), glow: 1 }); glowOn(x, 0.03, 0, 1.9, GOLD, 0.8 * (1 - k)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + k * 5; star(M.at(x + Math.cos(a) * (0.7 + k * 0.7), 0.2 + k * 2.6 + (i % 3) * 0.3, Math.sin(a) * (0.7 + k * 0.7)), 0.15 * (1 - k * 0.7), GOLD, { glow: 0.7 }); } } }
    for (const o of rings) { const k = (now - o.t) / 0.5; if (k < 1) E.put(RING, M.at(px[o.own] ?? o.x, 0.15 + k * 1.6, 0), 0.6 + k * 1.1, 0.07 * (1 - k) + 0.01, 0.6 + k * 1.1, 0.07 * (1 - k) + 0.01, o.c, { glow: 1, alpha: 0.9 * (1 - k) }); } rings = rings.filter((o) => now - o.t < 0.7);
    for (const o of pops) { const k = (now - o.t) / 0.9; if (k < 1) E.text(o.s, o.x, o.y + k * 1.3, o.own ? 0.2 : Math.min(-0.3, Z(o.d)), o.z * (k < 0.15 ? 0.6 + k * 4 : 1.2 - k * 0.2), o.c, 1 - Math.max(0, k - 0.6) * 2.5); } pops = pops.filter((o) => now - o.t < 0.9);
  }
  function camera(s, dt, px, fight) {
    const asp = canvas.width / canvas.height, half = asp < 0.8 ? 0.4 : 0.52, fov = 2 * Math.atan(Math.max(0.42, half * (s.W / 2.9) / asp)), mid = px.reduce((q, x) => q + x, 0) / px.length, f = px.length > 1 ? 0.25 : 0.5, wide = asp < 0.8;
    const want = fight ? [mid * 0.3, wide ? 4.6 : 4.4, wide ? 7.6 : 8.6, mid * 0.2, wide ? 1.5 : 2.5, -4.5] : [mid * f, wide ? 5.1 : 4.5, wide ? 7.0 : 6.6, mid * f * 1.1, wide ? 0.2 : 0.7, -6]; cam = cam ? cam.map((v, i) => v + (want[i] - v) * Math.min(1, dt * (fight ? 3 : 7))) : want;
    shake = Math.max(0, shake - dt * 1.3); const q = self.calm ? 0 : shake * shake * 0.9; E.render([cam[0] + rnd(-q, q), cam[1] + rnd(-q, q), cam[2]], [cam[3], cam[4], cam[5]], fov);
  }
  /** Backdrop of the menu: one figure turning, or running on an endless white track. */
  function menu(dt, { char, age = 0, show = 0 }) {
    now += dt; E.time = now; E.fine = E.quality > 0; E.begin(); E.bend = [Math.sin(now * 0.2) * 0.002, -0.0014]; const D = now * (show ? 0 : 7), asp = canvas.width / canvas.height;
    for (let i = -3; i < 14; i++) { const z = 10 - i * 5 - (D % 10); E.put(BOX, M.at(0, -0.2, z), 2.9, 0.2, 2.488, 0.05, i & 1 ? '#e9eff6' : '#fcfdff', { pat: TILE, gloss: 0.25 }); for (const q of [-2.9, 2.9]) E.put(BOX, M.at(q, -0.02, z), 0.06, 0.09, 2.488, 0.05, i & 1 ? PALE : '#4a9cf0', { gloss: 0.6 }); }
    const pose = smooth('menu', show ? F.stand(now, age) : F.run(age, D * 1.32), dt, 16); F.figure(E, M.turn(M.at(0, 0, 0), 0, show ? Math.PI + Math.sin(now * 0.8) * 0.6 : Math.PI * 0.86 + Math.sin(now * 0.5) * 0.2), pose, age, F.BODIES[char], { face: 1, blink: blinkOf(0) });
    const wide = asp > 1, off = wide ? 1.25 : 0, fov = 2 * Math.atan(wide ? 0.36 : Math.max(0.5, 0.25 / asp)); E.render([off + 0.6, 1.9, 4.6], [off, wide ? 1.0 : show ? 0.55 : 0.62, 0], fov); bits = []; spots = [];
  }
  return self;
}
