// Draws the state of a run. Keeps only what is pure show: smooth poses, splashes, sparks, camera.
import { M, BOX, CYL, RING, engine } from './gl.js';
import * as R from './rules.js';
import * as F from './figures.js';

const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);
const BLUE = '#2f8dff', RED = '#ff3b4e', GOLD = '#ffb726', BLOOD = ['#e3122c', '#ff2f45', '#b80d24'];
export const MARKS = ['#ff4d5e', '#2f8dff'];
const label = (n) => n >= 1e5 ? `${Math.round(n / 1000)}k` : String(n);

export function scene(canvas) {
  const E = engine(canvas); if (!E) return null;
  let bits = [], spots = [], pops = [], rings = [], cam = null, poses = {}, shake = 0, now = 0, prev = null;
  const self = { E, blood: true, calm: false, still: false,
    reset() { bits = []; spots = []; pops = []; rings = []; cam = null; poses = {}; shake = 0; prev = null; },
    /** Remember positions before a step, so pictures between two steps are smooth. */
    before(s) { prev = { d: s.d, x: s.players.map((p) => p.x), y: s.players.map((p) => p.y) }; },
    react(s, e) {
      const p = s.players[e.p ?? 0], x = e.tx ?? e.x ?? 0, d = e.d ?? s.d;
      const splash = (x, y, d, n, pow = 1) => { if (!self.blood) { burst(x, y, d, n >> 1, ['#ffffff', '#ffe07a'], pow); return; } burst(x, y, d, n, BLOOD, pow, 1); spots.push({ x: x + rnd(-0.3, 0.3), d: d + rnd(0, 0.8), r: rnd(0.3, 0.5) * (0.8 + pow * 0.3), t: now, parts: Array.from({ length: 6 }, () => [rnd(-1, 1) * 0.75, rnd(-1, 1) * 0.75, rnd(0.1, 0.3)]) }); if (spots.length > 40) spots.shift(); };
      if (e.k === 'beat') { splash(x, 1.1, d, 16, 1.1); pops.push({ s: `+${e.n}`, x, y: 2.2, d, t: now, c: '#7dffb0', z: 0.5 }); shake = Math.max(shake, 0.12); }
      if (e.k === 'hurt') { splash(p.x, 1.1, s.d, 14); pops.push({ s: `-${e.n}`, x: p.x, y: 2.5, d: s.d, t: now, c: '#ff5a68', z: 0.75, own: 1 }); shake = 0.35; }
      if (e.k === 'strike') { const b = s.boss, big = b.beast ? 1.9 : 2; splash(b.x + rnd(-0.6, 0.6), big + rnd(-0.5, 0.8), s.d + 5.2, 12, 1.2); pops.push({ s: String(e.n), x: b.x + rnd(-1.2, 1.2), y: 2.3 + rnd(0, 0.6), d: s.d + 4.4, t: now, c: s.players.length > 1 ? ['#ffb3bc', '#a9d2ff'][e.p] : '#ffe07a', z: 0.85 }); shake = Math.max(shake, 0.18); }
      if (e.k === 'smash' && e.w) burst(x, 0.8, d, 22, ['#ff5a45', '#ffffff', '#ffd23f'], 1.3);
      if (e.k === 'smash' && e.zone) { shake = 0.4; const [a, b] = zoneRange(e.zone, s.W)[0]; for (const [q, w] of zoneRange(e.zone, s.W)) for (let i = 0; i < 8; i++) burst(rnd(q, w), 0.1, s.d + rnd(-0.8, 2), 2, ['#ffffff', '#dfe8f2'], 0.9); void a; void b; }
      if (e.k === 'evolve') { rings.push({ x: p.x, t: now, c: GOLD, own: p.i }); burst(p.x, 1, s.d, 26, [GOLD, '#ffffff', '#5fd8ff'], 1.4); }
      if (e.k === 'devolve') rings.push({ x: p.x, t: now, c: '#8a8fa5', own: p.i });
      if (e.k === 'gate') { rings.push({ x: p.x, t: now, c: e.good ? BLUE : RED, own: p.i }); if (e.n) pops.push({ s: `${e.op}${e.n}`, x: p.x, y: 2.9, d: s.d, t: now, c: e.good ? '#8fd0ff' : '#ff5a68', z: 0.7, own: 1 }); }
      if (e.k === 'block') { rings.push({ x: p.x, t: now, c: '#ffffff', own: p.i }); burst(p.x, 1.2, s.d, 10, ['#ffffff', '#9fd4ff'], 1); }
      if (e.k === 'coin') burst(x, 0.9, d, 3, [GOLD], 0.5);
      if (e.k === 'bump') burst(x, 1.1, s.d, 6, ['#ffffff'], 0.6);
      if (e.k === 'won') { for (let i = 0; i < 5; i++) burst(rnd(-3, 3), rnd(1, 3), s.d + rnd(0, 4), 16, [GOLD, BLUE, '#ff6fae', '#7dffb0'], 1.8); splash(s.boss.x, 2, s.d + 5, 30, 2); shake = 0.5; }
    },
    draw, menu,
  };
  function burst(x, y, d, n, colors, pow = 1, stick = 0) { if (self.calm) n = Math.ceil(n / 3); for (let i = 0; i < n && bits.length < 260; i++) bits.push({ x, y, d, vx: rnd(-3, 3) * pow, vy: rnd(1.5, 6) * pow, vd: rnd(-1, 5) * pow, r: rnd(0.035, 0.1) * (stick ? 1.15 : 1), c: colors[i % colors.length], t: 0, life: rnd(0.5, 1.1), stick }); }
  const zoneRange = (z, W) => z === 'left' ? [[-W, 0]] : z === 'right' ? [[0, W]] : z === 'mid' ? [[-W * 0.46, W * 0.46]] : [[-W, -W * 0.4], [W * 0.4, W]];
  const smooth = (key, target, dt, rate = 16) => { const c = poses[key]; return poses[key] = c ? F.mix(c, target, Math.min(1, dt * rate)) : target; };

  function draw(s, dt, a = 1) {
    now += dt; const lerp = (p, q) => p + (q - p) * a, D = prev ? lerp(prev.d, s.d) : s.d, px = s.players.map((p, i) => prev ? lerp(prev.x[i], p.x) : p.x), py = s.players.map((p, i) => prev ? lerp(prev.y[i], p.y) : p.y), W = s.W, Z = (d) => D - d, t = s.t, fight = s.phase !== 'run' && s.d >= s.end - 0.01;
    E.begin();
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
      if (s.phase !== 'won' && s.phase !== 'lost') { if (p.swing < 0.36) pose = F.swing(pose, p.swing / 0.36); if (p.hurt < 0.45) pose = F.flinch(pose, p.hurt / 0.45, p.vx > 0 ? -1 : 1); }
      const turn = s.phase === 'won' ? Math.PI * ease(clamp(s.pt * 1.5, 0, 1)) : p.evo < 0.55 ? ease(p.evo / 0.55) * TAU : -clamp(p.vx, -7, 7) * 0.075; let m = M.turn(M.at(x, py[i], 0, big * pop), 0, turn, -clamp(p.vx, -7, 7) * 0.022); m = M.scale(m, 1);
      const blink = p.safe > 0 && p.hurt > 0.3 && p.hurt < 1.1 && Math.floor(t * 14) % 2, flash = p.hurt < 0.12 ? 0.8 : p.evo < 0.4 ? (1 - p.evo / 0.4) * 0.8 : 0;
      if (!blink) F.figure(E, m, pose, p.age, F.BODIES[p.char], { flash, face: s.phase === 'won' });
      if (p.shield || (p.age === 2 && p.block <= 0)) E.put(BOX, M.at(x, 1.0 * big, 0), 0.75 * big, 1.12 * big, 0.75 * big, 0.75 * big, '#7fc8ff', { alpha: p.shield ? 0.2 : 0.09, gloss: 1 });
      if (p.magnet > 0) for (let k = 0; k < 2; k++) E.put(RING, M.at(x, 0.3 + ((t * 1.4 + k * 0.5) % 1) * 1.5, 0), 0.8, 0.03, 0.8, 0.03, '#ff5aa0', { alpha: 0.6, glow: 1 });
      if (s.players.length > 1) { E.put(RING, M.at(x, 0.05, 0), 0.62, 0.05, 0.62, 0.05, MARKS[i], { glow: 0.8 }); }
      if (s.phase !== 'lost') E.text(label(p.v), x, 2.3 * big * pop + py[i] + (i && Math.abs(px[0] - px[1]) < 1.35 ? 0.5 : 0), 0.1, 0.5 * (p.evo < 0.4 ? 1.25 : 1), s.players.length > 1 ? ['#ffb3bc', '#a9d2ff'][i] : '#ffffff');
    });
    effects(dt, Z, px); camera(s, dt, px, fight);
  }
  function floor(s, D, Z) {
    for (const f of s.floor) { if (f.b < D - 10 || f.a > D + 66) continue; const x = (f.x0 + f.x1) / 2, w = (f.x1 - f.x0) / 2; let a = f.a; while (a < f.b - 0.01) { const e = Math.min(f.b, (Math.floor(a / 5 + 0.001) + 1) * 5), m = Z((a + e) / 2); if (a < D + 66 && e > D - 10) { const odd = Math.floor(a / 5 + 0.001) & 1; E.put(BOX, M.at(x, -0.25, m), w, 0.25, (e - a) / 2 - 0.012, 0.07, odd ? '#eaf0f6' : '#fdfeff', { gloss: 0.1 }); } a = e; } }
    const z = Z(s.end); if (z > -62) { for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) E.put(BOX, M.at(-s.W + (i + 0.5) * s.W / 5, 0.004, z + 2.2 + j * s.W / 5), s.W / 10, 0.006, s.W / 10, 0.001, (i + j) & 1 ? '#2a3350' : '#ffffff'); }
  }
  function thing(s, o, z, t) {
    const x = R.at(s, o), far = z < -15; E.low = far;
    if (o.k === 'coin') { if (!o.gone) { const m = M.turn(M.at(x, 0.62 + Math.sin(t * 3 + o.d) * 0.05, z), 1.571, 0, t * 3 + o.d); E.put(CYL, m, 0.27, 0.055, 0.27, 0.04, '#ffc02e', { gloss: 1, glow: 0.25 }); if (!far) E.put(RING, m, 0.21, 0.07, 0.21, 0.03, '#ff9d14', { gloss: 1 }); } }
    else if (o.k === 'gate') gate(o, x, z, t);
    else if (o.k === 'foe') foe(s, o, x, z, t, far);
    else if (o.k === 'wall') { if (!o.gone) { for (const y of [0.32, 0.86]) E.put(BOX, M.at(x, y, z), o.w, 0.25, 0.2, 0.09, y > 0.5 ? '#ffffff' : '#ff5a45', { gloss: 0.5 }); for (const q of [-1, 1]) E.put(CYL, M.at(x + q * (o.w - 0.14), 0.62, z), 0.13, 0.64, 0.24, 0.05, '#2a3350', { gloss: 0.5 }); } }
    else if (o.k === 'post') { const m = M.turn(M.at(x, 0, z), 0, t * 3); E.put(CYL, M.move(m, 0, 0.08, 0), 0.5, 0.08, 0.5, 0.04, '#2a3350'); E.put(CYL, M.move(m, 0, 0.8, 0), 0.24, 0.75, 0.24, 0.1, '#ff5a45', { gloss: 0.5 }); for (let i = 0; i < 9; i++) { const a = i * 2.1; E.put(CYL, M.turn(M.move(M.turn(m, 0, a), 0, 0.35 + (i % 3) * 0.42, -0.24), -1.571), 0, 0.12, 0.09, 0.14, 0.09, 0.01, '#ffffff', { taper: 0.05, gloss: 0.6 }); } }
    else if (o.k === 'saw') { if (o.m) E.put(BOX, M.at(o.x, 0.003, z), o.m.amp + 0.2, 0.012, 0.07, 0.005, '#2a3350'); const m = M.turn(M.at(x, 0.42, z), 1.571, 0, t * 9); E.put(CYL, m, 0.56, 0.05, 0.56, 0.02, '#d5dfea', { gloss: 1 }); E.put(CYL, m, 0.2, 0.09, 0.2, 0.03, '#ff5a45', { gloss: 0.5 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; E.put(BOX, M.turn(M.move(m, Math.cos(a) * 0.57, 0, Math.sin(a) * 0.57), 0, -a + 0.5), 0.12, 0.04, 0.12, 0.01, '#b9c6d6', { gloss: 1 }); } }
    else if (o.k === 'bar') { E.put(CYL, M.at(x, 0.35, z), 0.3, 0.35, 0.3, 0.08, '#2a3350'); const m = M.turn(M.at(x, 0.62, z), 0, t * o.sp + o.ph); for (let i = 0; i < 8; i++) E.put(CYL, M.turn(M.move(m, (i - 3.5) * o.len / 4, 0, 0), 0, 0, 1.571), 0.17, o.len / 8, 0.17, 0.03, i & 1 ? '#ffffff' : '#ff5a45', { gloss: 0.5 }); E.put(BOX, m, 0.26, 0.26, 0.26, 0.24, '#2a3350', { gloss: 0.7 }); }
    else if (o.k === 'hammer') { const dx = x - o.x, y = 4.9 - Math.sqrt(Math.max(1, 17.6 - dx * dx)), a = Math.atan2(dx, 4.9 - y), m = M.turn(M.at(x, y, z), 0, 0, a); E.put(CYL, M.move(m, 0, 2.1, 0), 0.05, 2.1, 0.05, 0.03, '#2a3350'); E.put(CYL, M.at(o.x, 4.9, z), 0.16, 0.12, 0.3, 0.06, '#2a3350'); E.put(BOX, M.at(o.x, 5.0, z), 1.6, 0.07, 0.1, 0.05, '#2a3350'); E.put(BOX, m, 0.5, 0.5, 0.5, 0.48, '#ff5a45', { gloss: 0.7 }); E.put(RING, m, 0.55, 0.07, 0.55, 0.07, '#ffffff', { gloss: 0.6 }); }
    E.low = false;
  }
  function gate(o, x, z, t) {
    if (o.gone && o.used === undefined) return; const k = o.used === undefined ? 0 : (t - o.used) * 3; if (k > 1) return;
    const good = o.op !== '-' && o.op !== '÷', gift = 'shield magnet giant'.includes(o.op), c = gift ? GOLD : good ? BLUE : RED, w = o.w - 0.06, h = 1.25, a = 1 - k;
    if (!o.gone) { for (const q of [-1, 1]) { E.put(CYL, M.at(x + q * w, h, z), 0.075, h, 0.075, 0.05, '#ffffff', { gloss: 0.6 }); E.put(CYL, M.at(x + q * w, 0.1, z), 0.16, 0.1, 0.16, 0.05, c, { gloss: 0.6 }); } E.put(BOX, M.at(x, h * 2, z), w + 0.08, 0.09, 0.1, 0.08, c, { gloss: 0.6, glow: 0.3 }); }
    E.put(BOX, M.at(x, h, z, 1 + k * 0.4), w - 0.05, h - 0.06, 0.03, 0.03, c, { alpha: 0.42 * a, glow: 0.7 });
    if (!o.gone) { const s = gift ? o.op[0].toUpperCase() : `${o.op}${o.n}`; E.text(s, x, h * 1.12, z + 0.12, gift ? 1.15 : Math.min(0.95, w * 1.95 / (s.length * 0.72)), '#ffffff'); }
  }
  function foe(s, o, x, z, t, far) {
    const age = R.ageOf(o.v), body = F.BODIES[`foe${o.id % 3}`], size = (1 + Math.min(0.2, age * 0.025)) * (z > 2 && !o.gone ? clamp((3.6 - z) / 1.6, 0, 1) : 1); if (size < 0.02) return;
    if (o.gone) { const k = (t - o.fell) / 0.62, sl = Math.min(1, k) * 1.6; F.figure(E, M.turn(M.at(x + (o.dir ?? 1) * sl * 0.45, 0, z - sl, size), 0, Math.PI + (o.id % 7 - 3) * 0.35), F.down(k, o.id), age, body, { rival: 1, far: far || k > 3 }); return; }
    const p = nearest(s, x), can = R.beats(p, o); let pose = o.m ? F.run(age, t * 9 + o.id, 0.7) : F.stand(t + o.id, age); if (o.swing !== undefined && t - o.swing < 0.4) pose = F.swing(pose, (t - o.swing) / 0.4);
    F.figure(E, M.turn(M.at(x, 0, z, size), 0, Math.PI + (o.m ? Math.cos(t * o.m.sp + o.m.ph) * Math.sign(o.m.sp) * 0.6 : 0)), pose, age, body, { rival: 1, far }); if (z < 0.6) E.text(label(o.v) + (can ? '' : '!'), x, 2.35 * size, z, 0.56, can ? '#8dffb8' : '#ff6a76');
  }
  const nearest = (s, x) => s.players.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
  function theBoss(s, dt, Z) {
    const b = s.boss, z = Z(s.end) - 5.6, t = s.t, k = b.state === 'wait' ? 0 : b.state === 'enter' ? ease(clamp(1 - b.st / 1.7, 0, 1)) : 1, y = (1 - k) * 7 * 0, dead = b.state === 'dead' ? 2.6 - b.st + s.pt : 0, flash = b.hurt !== undefined && t - b.hurt < 0.1 ? 0.35 : 0;
    const rise = b.state === 'windup' ? clamp((b.wind - b.st) / b.wind * 1.5, 0, 1) : 0, hit = b.state === 'smash' ? clamp(1 - b.st / 0.32, 0, 1) : 0, dizzy = b.state === 'open';
    const lead = b.zone === 'left' ? -1 : b.zone === 'right' ? 1 : 0; b.sx = (b.sx ?? 0) + ((b.state === 'windup' || b.state === 'smash' ? lead * s.W * 0.42 : 0) - (b.sx ?? 0)) * Math.min(1, dt * 6); b.x = b.sx;
    if (b.beast) F.mammoth(E, M.turn(M.at(b.sx, y + (dizzy ? Math.sin(t * 9) * 0.03 : 0), z - rise * 0.6 + hit * 1.6, 1.75), 0, Math.PI, dizzy ? Math.sin(t * 6) * 0.05 : 0), { rear: b.state === 'dead' ? 0 : rise * (1 - hit), step: b.state === 'enter' ? t * 8 : t * 1.5, dead: ease(clamp(s.phase === 'won' ? s.pt * 1.6 : 0, 0, 1)), flash });
    else {
      let pose = F.stand(t * 0.8, b.age); if (b.state === 'windup') { pose = F.swing(pose, 0.35 * rise); if (!lead) { pose[6] = pose[9]; pose[7] = pose[10]; pose[8] = pose[11]; } } else if (b.state === 'smash') { pose = F.swing(pose, 0.35 + 0.3 * hit); if (!lead) { pose[6] = pose[9]; pose[8] = pose[11]; } pose[1] += 0.5 * hit; } else if (dizzy) { pose = F.stand(t * 2, b.age); pose[1] += 0.55; pose[3] = Math.sin(t * 7) * 0.12; pose[5] = Math.sin(t * 7) * 0.4; pose[6] = pose[9] = 0.1; }
      if (s.phase === 'won') pose = F.down(s.pt / 0.8, 0); else pose = smooth('boss', pose, dt, b.state === 'smash' ? 40 : 14);
      F.figure(E, M.turn(M.at(b.sx, y, z + hit * 0.8 - (s.phase === 'won' ? Math.min(1.5, s.pt * 2) : 0), 2.35), 0, Math.PI), pose, b.age, F.BODIES.foe1, { rival: 1, face: 1, flash }); void dead;
    }
    if (dizzy) for (let i = 0; i < 4; i++) { const a = t * 5 + i * TAU / 4; E.put(BOX, M.at(b.sx + Math.cos(a) * 0.9, 4.7, z + 0.5 + Math.sin(a) * 0.5), 0.12, 0.12, 0.12, 0.1, GOLD, { glow: 0.8 }); }
    if (s.phase !== 'won') E.text(label(Math.round(b.hp)), b.sx, b.beast ? 5.1 : 5.25, z + 0.8, 1.05, dizzy ? '#8dffb8' : '#ff6a76');
    if (b.state === 'windup') { const pulse = 0.28 + 0.14 * Math.sin(t * 16), full = 1 - clamp(b.st / b.wind, 0, 1); for (const [q, w] of zoneRange(b.zone, s.W)) { E.put(BOX, M.at((q + w) / 2, 0.03, -1.1), (w - q) / 2 - 0.05, 0.02, 3.1, 0.01, RED, { alpha: pulse, glow: 1 }); E.put(BOX, M.at((q + w) / 2, 0.05, -1.1 - 3.1 * (1 - full)), (w - q) / 2 - 0.05, 0.02, 3.1 * full + 0.01, 0.01, RED, { alpha: 0.4, glow: 1 }); if (w - q > 1) E.text('!', (q + w) / 2, 0.9, -2.8, 1.1, '#ff3b4e'); } }
  }
  function effects(dt, Z, px) {
    for (const b of bits) { b.t += dt; b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.d += b.vd * dt; if (b.y < b.r) { b.y = b.r; b.vy *= -0.25; b.vx *= 0.6; b.vd *= 0.6; } const k = 1 - b.t / b.life; if (k > 0) { E.low = true; E.put(BOX, M.at(b.x, b.y, Z(b.d)), b.r * (0.4 + k * 0.6), b.r * (0.4 + k * 0.6), b.r * (0.4 + k * 0.6), b.r, b.c, { gloss: 0.6, glow: 0.35 }); E.low = false; } } bits = bits.filter((b) => b.t < b.life);
    for (const o of spots) { const z = Z(o.d), g = Math.min(1, (now - o.t) * 7 + 0.2); if (z > 9) continue; E.put(CYL, M.at(o.x, 0.008, z), o.r * g, 0.014, o.r * 0.85 * g, 0.012, BLOOD[0], { gloss: 0.9 }); for (const [x, y, r] of o.parts) E.put(CYL + 1, M.at(o.x + x * g, 0.008, z + y * g), r * g, 0.012, r * g, 0.01, BLOOD[0], { gloss: 0.9 }); } spots = spots.filter((o) => Z(o.d) < 9);
    for (const o of rings) { const k = (now - o.t) / 0.5; if (k < 1) E.put(RING, M.at(px[o.own] ?? o.x, 0.15 + k * 1.6, 0), 0.6 + k * 1.1, 0.07 * (1 - k) + 0.01, 0.6 + k * 1.1, 0.07 * (1 - k) + 0.01, o.c, { glow: 1, alpha: 0.9 * (1 - k) }); } rings = rings.filter((o) => now - o.t < 0.5);
    for (const o of pops) { const k = (now - o.t) / 0.9; if (k < 1) E.text(o.s, o.x, o.y + k * 1.3, o.own ? 0.2 : Math.min(-0.3, Z(o.d)), o.z * (k < 0.15 ? 0.6 + k * 4 : 1.2 - k * 0.2), o.c, 1 - Math.max(0, k - 0.6) * 2.5); } pops = pops.filter((o) => now - o.t < 0.9);
  }
  function camera(s, dt, px, fight) {
    const asp = canvas.width / canvas.height, half = asp < 0.8 ? 0.4 : 0.52, fov = 2 * Math.atan(Math.max(0.42, half * (s.W / 2.9) / asp)), mid = px.reduce((q, x) => q + x, 0) / px.length, f = px.length > 1 ? 0.25 : 0.5, wide = asp < 0.8;
    const want = fight ? [mid * 0.3, wide ? 4.6 : 4.4, wide ? 7.6 : 8.6, mid * 0.2, wide ? 1.5 : 2.5, -4.5] : [mid * f, wide ? 5.1 : 4.5, wide ? 7.0 : 6.6, mid * f * 1.1, wide ? 0.2 : 0.7, -6]; cam = cam ? cam.map((v, i) => v + (want[i] - v) * Math.min(1, dt * (fight ? 3 : 7))) : want;
    shake = Math.max(0, shake - dt * 1.3); const q = self.calm ? 0 : shake * shake * 0.9; E.render([cam[0] + rnd(-q, q), cam[1] + rnd(-q, q), cam[2]], [cam[3], cam[4], cam[5]], fov);
  }
  /** Backdrop of the menu: one figure turning, or running on an endless white track. */
  function menu(dt, { char, age = 0, show = 0 }) {
    now += dt; E.begin(); E.bend = [Math.sin(now * 0.2) * 0.002, -0.0014]; const D = now * (show ? 0 : 7), asp = canvas.width / canvas.height;
    for (let i = -3; i < 14; i++) { const z = 10 - i * 5 - (D % 10); E.put(BOX, M.at(0, -0.25, z), 2.9, 0.25, 2.488, 0.07, i & 1 ? '#eaf0f6' : '#fdfeff'); }
    const pose = smooth('menu', show ? F.stand(now, age) : F.run(age, D * 1.32), dt, 16); F.figure(E, M.turn(M.at(0, 0, 0), 0, show ? Math.PI + Math.sin(now * 0.8) * 0.6 : Math.PI * 0.86 + Math.sin(now * 0.5) * 0.2), pose, age, F.BODIES[char], { face: 1 });
    const wide = asp > 1, off = wide ? 1.25 : 0, fov = 2 * Math.atan(wide ? 0.36 : Math.max(0.5, 0.25 / asp)); E.render([off + 0.6, 1.9, 4.6], [off, wide ? 1.0 : show ? 0.55 : 0.62, 0], fov); bits = []; spots = [];
  }
  return self;
}
