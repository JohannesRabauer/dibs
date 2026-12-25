// The whole game without a picture: level building, running, collisions, boss fight. Same seed, same level.
import { hash, random, int, pick, shuffle } from './rng.js';

export const STEP = 1 / 60, R = 0.34;
/** Ages of evolution: value from which each one starts. The ability belongs to the age, not to the player. */
export const AGES = [
  { id: 'stone', from: 0 }, { id: 'egypt', from: 45 }, { id: 'rome', from: 90 }, { id: 'knight', from: 170 },
  { id: 'pirate', from: 310 }, { id: 'steam', from: 560 }, { id: 'modern', from: 1000 }, { id: 'future', from: 1800 },
];
/** Ages with a gun: seconds between shots, share of the own number each shot takes off a rival. */
export const GUNS = { 4: { every: 0.9, part: 0.2 }, 6: { every: 0.24, part: 0.06 }, 7: { every: 0.3, part: 0.07 } }, RANGE = 15;
export const ageOf = (v) => { let a = 0; while (a < 7 && v >= AGES[a + 1].from) a++; return a; };
export const CHARS = [
  { id: 'guy', cost: 0, level: 1 }, { id: 'runa', cost: 250, level: 2, coins: 1.2 }, { id: 'grandpa', cost: 600, level: 4, start: 8 }, { id: 'gorilla', cost: 1200, level: 7, tough: 0.88 },
  { id: 'bones', cost: 2200, level: 10, magnet: 1 }, { id: 'robot', cost: 4000, level: 15, shield: 1 }, { id: 'gold', cost: 8000, level: 25, coins: 1.6 },
];
export const UPGRADES = [{ id: 'start', max: 20 }, { id: 'tough', max: 10 }, { id: 'hit', max: 15 }, { id: 'coins', max: 10 }];
export const price = (id, n) => Math.round((id === 'coins' ? 80 : 60) * 1.32 ** n / 5) * 5;

export const speedOf = (L) => 8.6 + 3.4 * (1 - Math.exp(-L / 14));
/** What a good run is worth at the end of level L. */
export const goalOf = (L) => L <= 8 ? 190 * 1.4 ** (L - 1) : 190 * 1.4 ** 7 * 1.04 ** Math.min(L - 8, 60);
const hard = (L) => 1 - Math.exp(-(L - 1) / 9);
const round = (n) => n < 20 ? Math.max(1, Math.round(n)) : n < 200 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10;

/** Level = floor pieces (with holes between them) plus things standing on them. */
function build(s) {
  const L = s.level, H = hard(L), W = s.W, two = s.mode === 'two', things = [], floor = [], add = (k, d, x, o = {}) => { const t = { id: things.length, k, d, x, ...o }; things.push(t); return t; };
  const pairs = two ? 10 : Math.min(25, 9 + Math.round(L * 0.85)), goal = two ? 420 : goalOf(L), growth = (goal / 20) ** (1 / pairs);
  let d = 16, ref = 20, solid = -12, last = '';
  const slab = (a, b, x0 = -W, x1 = W) => floor.push({ a, b, x0, x1 });
  const coins = (a, x, n, bend = 0) => { for (let i = 0; i < n; i++) add('coin', a + i * 1.3, Math.max(-W + 0.5, Math.min(W - 0.5, x + Math.sin(i * 0.7) * bend))); };
  const slide = (amp, sp) => ({ amp, sp: sp * (random(s) < 0.5 ? -1 : 1), ph: random(s) * 6.28 });
  const gates = (n) => {
    const plus = round(ref * (growth - 1) * (0.85 + random(s) * 0.3)), w = W / 2, side = random(s) < 0.5 ? -1 : 1, r = random(s);
    let a = { op: '+', n: plus }, b;
    if (n === 0) b = { op: '-', n: round(ref * 0.25) };
    else if (r < 0.3) b = { op: '-', n: round(ref * (0.25 + 0.2 * H)) };
    else if (r < 0.5) b = { op: '+', n: round(plus * 0.45) };
    else if (r < 0.72) { const x = growth > 1.6 ? 1.5 : 1.3; b = { op: '×', n: x }; a.n = round(ref * (x - 1) * (random(s) < 0.5 ? 0.7 : 1.3)); }
    else if (r < 0.9) b = { op: pick(s, ['shield', 'magnet', 'giant']) };
    else { a = { op: '-', n: round(ref * 0.12) }; b = { op: '÷', n: 2 }; coins(d + 2, side * w, 6); }
    const m = n > 1 && L > 2 && random(s) < 0.15 + 0.4 * H ? slide(w * 0.55, 0.9 + H * 0.7) : null;
    add('gate', d, side * w, { ...a, w: w - 0.08, m, pair: n }); add('gate', d, -side * w, { ...b, w: w - 0.08, m, pair: n });
    // From level 4 on somebody may guard the better side: come from the edge or be strong.
    if (L > 3 && !m && random(s) < 0.35 * H + 0.1) add('foe', d - 4.5, side * w, { v: round(ref * 1.35) });
    if (a.op === '+') ref += Math.max(a.n, b.op === '×' ? ref * (b.n - 1) : 0) * 0.92; else ref *= 0.9;
  };
  const foes = () => {
    const rows = L < 3 ? 2 : 3, weak = () => round(ref * (0.4 + 0.3 * random(s) + 0.2 * H)), strong = () => round(ref * (1.25 + 0.5 * random(s) + 0.2 * H));
    for (let i = 0; i < rows; i++) {
      const at = d + i * (6.5 + H), xs = shuffle(s, [-0.64, 0, 0.64]).map((x) => x * W), move = L > 1 && random(s) < 0.2 + 0.5 * H;
      add('foe', at, xs[0], { v: weak(), m: move ? slide(0.55 + 0.5 * H, 1.6 + H) : null });
      if (random(s) < 0.45 + 0.4 * H) add('foe', at, xs[1], { v: strong() }); else if (random(s) < 0.5) add('foe', at, xs[1], { v: weak() });
      if (random(s) < 0.6) coins(at - 1.3, xs[2], 3);
      ref += gain(ref * 0.6) * 0.8;
    }
    return rows * (6.5 + H);
  };
  const blocks = () => {
    const rows = 2 + Math.round(H * 1.4), gap = 7.6;
    for (let i = 0; i < rows; i++) {
      const at = d + i * gap, side = random(s) < 0.5 ? -1 : 1, kind = pick(s, L === 1 ? ['wall', 'post'] : L === 2 ? ['wall', 'post', 'saw'] : L === 3 ? ['wall', 'post', 'saw', 'saw', 'bar', 'hammer'] : ['wall', 'post', 'saw', 'saw', 'bar', 'bar', 'hammer', 'spikes', 'spikes', 'ball', 'ball']);
      if (kind === 'wall') { add('wall', at, side * W * 0.48, { w: W * 0.5 }); coins(at - 1.3, -side * W * 0.55, 3); }
      if (kind === 'post') { const xs = shuffle(s, [-0.68, 0, 0.68]); add('post', at, xs[0] * W, { r: 0.42 }); add('post', at, xs[1] * W, { r: 0.42 }); coins(at - 1.3, xs[2] * W, 3); }
      if (kind === 'saw') add('saw', at, 0, { r: 0.62, m: slide(W - 0.7, 1.2 + H * 0.9) });
      if (kind === 'bar') add('bar', at, 0, { r: 0.17, len: W * 0.72, sp: (1.1 + H * 0.7) * side, ph: random(s) * 6.28 });
      if (kind === 'spikes') { const turn = random(s) * 6.28; shuffle(s, [-1, 0, 1]).forEach((l, n) => add('spikes', at, l * W * 0.66, { w: W * 0.32, sp: 2 + H * 0.8, ph: turn + (n ? Math.PI : 0) })); }
      if (kind === 'ball') { d += 5; const l = shuffle(s, [-1, 0, 1]); for (const x of l.slice(0, H > 0.3 ? 2 : 1)) add('ball', at + 5, x * W * 0.66, { r: 0.62, sp: 4 + H * 3 }); }
      if (kind === 'hammer') add('hammer', at, side * W * 0.45, { r: 0.6, m: slide(W * 0.42, 1.9 + H * 0.8) });
    }
    return rows * gap;
  };
  /** A captain stands in the way: hard to miss, worth a lot when you are strong enough. */
  const captain = () => { add('foe', d + 5, (random(s) - 0.5) * W * 0.5, { v: round(ref * (0.8 + 0.25 * random(s) + 0.15 * H)), big: 1, r: 0.72 }); for (const x of [-0.8, 0.8]) coins(d + 2.5, x * W, 4); ref += gain(ref) * 1.5; return 11; };
  const holes = () => {
    const rows = 2 + Math.round(H), len = 4.6 + H * 1.5, gap = 5.6; let at = d, w = W * (1.15 - 0.35 * H), x = 0;
    slab(solid, d);
    for (let i = 0; i < rows; i++) {
      x = Math.max(-W + w / 2, Math.min(W - w / 2, (random(s) < 0.5 ? -1 : 1) * W * (0.25 + random(s) * 0.4)));
      slab(at, at + len, x - w / 2, x + w / 2); coins(at + 0.4, x, 3); slab(at + len, at + len + gap); at += len + gap;
    }
    solid = at; return at - d;
  };
  for (let n = 0; n < pairs; n++) {
    gates(n); d += 11;
    const list = (n === 0 ? ['foes'] : L === 1 ? ['foes', 'blocks'] : ['foes', 'foes', 'blocks', 'holes']).filter((k) => k !== last || L === 1); last = pick(s, list);
    if (L > 1 && n && n % 5 === 0) d += captain();
    d += (last === 'foes' ? foes() : last === 'blocks' ? blocks() : holes()) + 7;
    if (random(s) < 0.4) { coins(d - 5, (random(s) - 0.5) * W, 5, 0.8); d += 3; }
  }
  s.end = d + 8; slab(solid, s.end + 16); s.things = things; s.floor = floor; s.ref = ref;
  const beast = L % 3 ? 0 : L % 6 ? 1 : 2; // every third boss is an animal: mammoth, then dinosaur
  s.boss = { hp: 0, max: 0, state: 'wait', st: 0, zone: null, hits: 0, beast, age: ageOf(ref), x: 0, n: 0 }; s.boss.max = s.boss.hp = round(ref * (HP[0] + HP[1] * H + (two ? 1 : 0)) * (beast ? 1.1 : 1));
}
export const HP = [1.75, 1.2];
const gain = (v) => Math.max(2, Math.round(v * 0.1));

export function newRun({ level = 1, mode = 'one', seed, chars = ['guy'], up = {} } = {}) {
  const s = { mode, level, seed: seed ?? `l${level}`, rng: 0, t: 0, d: 0, W: mode === 'two' ? 3.5 : 2.9, phase: 'run', pt: 0, players: [], coins: 0, beaten: 0, shots: [], events: [] };
  s.rng = hash(`${s.seed}|${mode}`); build(s); s.speed = mode === 'two' ? 9.4 : speedOf(level);
  const list = mode === 'two' ? [chars[0], chars[1] ?? 'runa'] : [chars[0]];
  s.players = list.map((id, i) => {
    const c = CHARS.find((q) => q.id === id) ?? CHARS[0], own = mode === 'one';
    const v = 20 + (own ? 3 * (up.start ?? 0) + (c.start ?? 0) : 0);
    return { i, char: c.id, v, top: v, age: ageOf(v), x: mode === 'two' ? (i ? 1.2 : -1.2) : 0, vx: 0, y: 0, vy: 0, fall: 0, safe: 0, hurt: 9, swing: 9, shoot: 9, load: 0, evo: 9, shield: own && c.shield ? 1 : 0, block: 0, magnet: 0, giant: 0, coins: 0, dealt: 0,
      tough: own ? 0.96 ** (up.tough ?? 0) * (c.tough ?? 1) : 1, hit: own ? 1 + 0.05 * (up.hit ?? 0) : 1, purse: own ? (1 + 0.1 * (up.coins ?? 0)) * (c.coins ?? 1) : 1, pull: own ? c.magnet ?? 0 : 0 };
  });
  return s;
}

const say = (s, k, p, o = {}) => s.events.push({ k, p: p?.i, x: p?.x, ...o });
export function setValue(s, p, v) {
  v = Math.max(0, Math.round(v)); if (s.mode === 'two') v = Math.max(5, v);
  const was = p.age; p.v = v; p.top = Math.max(p.top, v); p.age = ageOf(v);
  if (p.age !== was) { p.evo = 0; say(s, p.age > was ? 'evolve' : 'devolve', p, { age: p.age }); }
  if (v <= 0 && s.phase !== 'lost') { s.phase = 'lost'; s.pt = 0; say(s, 'lost', p); }
}
/** Something hit the runner. Returns false if it was blocked. */
export function hurt(s, p, part, flat, why) {
  if (p.safe > 0) return false;
  p.safe = 1.1;
  if (p.shield) { p.shield = 0; say(s, 'block', p); return false; }
  if (p.age === 2 && p.block <= 0) { p.block = 10; say(s, 'block', p); return false; }
  const loss = Math.max(1, Math.round((p.v * part + flat) * p.tough * (p.age === 3 ? 0.5 : 1)));
  p.hurt = 0; s.stats = (s.stats ?? 0) + 1; say(s, 'hurt', p, { n: loss, why }); setValue(s, p, p.v - loss); return true;
}
export const beats = (p, f) => p.giant > 0 || p.v >= f.v;
/** Where a moving thing is right now. */
export const at = (s, t) => t.m ? t.x + Math.sin(s.t * t.m.sp + t.m.ph) * t.m.amp : t.x;
export const onFloor = (s, d, x) => s.floor.some((f) => d >= f.a - 0.15 && d <= f.b + 0.15 && x >= f.x0 - 0.12 && x <= f.x1 + 0.12);
/** Spikes come up and go down in turns: above 0.15 they sting. */
export const spiky = (s, t) => Math.sin(s.t * t.sp + t.ph);
function touches(s, t, p, x) {
  const dx = p.x - x, dd = s.d - t.d, r = R * (p.giant > 0 ? 1.2 : 1);
  if (t.k === 'wall') { const qx = Math.max(0, Math.abs(dx) - t.w), qd = Math.max(0, Math.abs(dd) - 0.3); return qx * qx + qd * qd < r * r; }
  if (t.k === 'bar') { const a = s.t * t.sp + t.ph, ux = Math.cos(a), ud = Math.sin(a), q = Math.max(-t.len, Math.min(t.len, dx * ux + dd * ud)); return Math.hypot(dx - ux * q, dd - ud * q) < r + t.r; }
  if (t.k === 'spikes') return spiky(s, t) > 0.15 && Math.abs(dx) < t.w + 0.1 && Math.abs(dd) < 0.6 + r * 0.6;
  return Math.hypot(dx, dd) < r + (t.r ?? 0.4);
}
function gate(s, p, g) {
  const v = p.v; say(s, 'gate', p, { op: g.op, n: g.n, good: g.op !== '-' && g.op !== '÷' });
  const other = s.players[1 - p.i], tail = other && v < other.v ? Math.min(1.8, 1 + (other.v / v - 1) * 0.6) : 1; // in a duel, whoever is behind gets more out of a gate
  if (g.op === '+') setValue(s, p, v + g.n * tail); else if (g.op === '-') setValue(s, p, Math.max(3, v - g.n)); else if (g.op === '×') setValue(s, p, v * (1 + (g.n - 1) * tail)); else if (g.op === '÷') setValue(s, p, Math.max(3, v / g.n));
  else if (g.op === 'shield') p.shield = 1; else p[g.op] = g.op === 'giant' ? 6 : 9;
}
/** Middle of the next of three lanes in that direction, seen from x. */
export const lane = (x, dir, W) => { const list = [-0.64, 0, 0.64].map((q) => q * W); return (dir < 0 ? list.findLast((q) => q < x - 0.95) : list.find((q) => q > x + 0.95)) ?? dir * W * 0.64; };
/** input: for each player -1, 0 or 1 (or anything between). */
export function step(s, input) {
  const dt = STEP; s.t += dt; s.pt += dt;
  const running = s.phase === 'run', two = s.players.length > 1;
  if (running) s.d += s.speed * dt * Math.min(1, 0.4 + s.t);
  for (const p of s.players) {
    for (const k of ['safe', 'block', 'magnet', 'giant']) p[k] = Math.max(0, p[k] - dt); p.hurt += dt; p.swing += dt; p.shoot += dt; p.load = Math.max(0, p.load - dt); p.evo += dt;
    if (s.phase === 'lost') continue;
    const want = Math.max(-1, Math.min(1, input[p.i] || 0)) * 6.4;
    p.vx += (want - p.vx) * Math.min(1, dt * (want ? 16 : 20)); p.x += p.vx * dt;
    const edge = s.W - 0.32; if (Math.abs(p.x) > edge) { p.x = Math.sign(p.x) * edge; p.vx = 0; }
    if (p.fall > 0) { // tumbled off: fly back to safe ground
      p.fall -= dt; p.vy -= 26 * dt; p.y += p.vy * dt;
      if (p.fall <= 0) { p.fall = 0; const f = s.floor.find((q) => s.d + 1 >= q.a && s.d + 1 <= q.b); if (f) p.x = Math.max(f.x0 + 0.5, Math.min(f.x1 - 0.5, p.x)); p.y = 2.2; p.vy = 0; p.safe = 1.2; }
    } else {
      const floor = onFloor(s, s.d, p.x) || (p.age === 7 && running);
      if (p.y > 0 || p.vy > 0) { p.vy -= 22 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (p.y === 0) p.vy = 0; }
      else if (!floor && p.safe <= 0) { p.safe = 0; say(s, 'fall', p); const keep = p.shield; hurt(s, p, 0.18, 3, 'hole'); if (keep) p.shield = 0; p.fall = 0.55; p.vy = -2; }
    }
  }
  if (two) { // shoulder to shoulder: the higher value pushes harder
    const [a, b] = s.players, gap = b.x - a.x, min = 0.86; if (Math.abs(gap) < min && !a.fall && !b.fall && s.phase !== 'lost') {
      const dir = gap >= 0 ? 1 : -1, over = min - Math.abs(gap), wa = Math.max(0.3, Math.min(0.7, a.v / (a.v + b.v))), hard2 = Math.abs(a.vx - b.vx) > 4;
      a.x -= dir * over * (1 - wa); b.x += dir * over * wa; if (hard2) { a.vx -= dir * 9 * (1 - wa); b.vx += dir * 9 * wa; if (s.t - (s.bump ?? -1) > 0.4) say(s, 'bump', a, { x: (a.x + b.x) / 2 }); s.bump = s.t; }
      const edge = s.W - 0.32; for (const p of s.players) p.x = Math.max(-edge, Math.min(edge, p.x));
    }
  }
  if (running) { run(s); if (s.d >= s.end) s.shots = []; if (s.phase === 'run' && s.d >= s.end) { s.d = s.end; s.phase = 'boss'; s.pt = 0; s.boss.state = 'enter'; s.boss.st = 1.7; say(s, 'boss'); for (const p of s.players) p.giant = 0; if (two) s.boss.max = s.boss.hp = round((s.players[0].v + s.players[1].v) * 1.9); } }
  else if (s.phase === 'boss') boss(s);
  return s;
}
function fell(s, p, t, x) {
  t.gone = 1; t.fell = s.t; t.x = x; t.m = null; t.dir = Math.sign(x - p.x) || 1; s.beaten++; const n = gain(t.v0 ?? t.v) * (p.age === 0 ? 2 : 1) * (t.big ? 2 : 1); p.coins += p.purse * (t.big ? 5 : 1); say(s, 'beat', p, { n, d: t.d, tx: x, id: t.id }); setValue(s, p, p.v + n);
}
/** Guns fire by themselves at the first rival in line. Every hit makes his number smaller, walls stop the shot. */
function guns(s) {
  for (const p of s.players) {
    const g = GUNS[p.age]; if (!g || p.load > 0 || p.fall) continue;
    if (!s.things.some((t) => t.k === 'foe' && !t.gone && t.d > s.d + 1.5 && t.d < s.d + RANGE && Math.abs(at(s, t) - p.x) < (t.big ? 0.9 : 0.65))) continue;
    p.load = g.every; p.shoot = 0; s.shots.push({ p: p.i, x: p.x, d: s.d + 0.8, to: s.d + RANGE + 3, n: Math.max(1, Math.round(p.v * g.part)), age: p.age }); say(s, 'shoot', p, { age: p.age });
  }
  for (const b of s.shots) {
    b.d += (s.speed + 26) * STEP; if (b.d > b.to) b.gone = 1;
    for (const t of s.things) {
      if (b.gone) break; if (t.gone || (t.k !== 'foe' && t.k !== 'wall') || Math.abs(t.d - b.d) > 0.45) continue; const x = at(s, t); if (Math.abs(x - b.x) > (t.k === 'wall' ? t.w : t.big ? 0.75 : 0.5)) continue;
      b.gone = 1; say(s, 'ping', s.players[b.p], { d: t.d, tx: b.x, wall: t.k === 'wall' }); if (t.k !== 'foe') continue;
      t.v0 ??= t.v; t.v -= b.n; t.hit = s.t; if (t.v <= 0) { t.v = 0; fell(s, s.players[b.p], t, x); }
    }
  }
  s.shots = s.shots.filter((b) => !b.gone);
}
function run(s) {
  guns(s);
  for (const t of s.things) {
    if (t.k === 'ball' && t.d < s.d + 27 && t.d > s.d - 9) { t.d -= t.sp * STEP; t.go = 1; }
    if (t.gone || t.d > s.d + 2.5 || t.d < s.d - 3) continue;
    const x = at(s, t);
    if (t.k === 'coin') {
      for (const p of s.players) { const reach = p.magnet > 0 || p.pull ? 2.6 : p.age === 1 ? 1.7 : 0.75; if (!t.gone && !p.fall && Math.abs(t.d - s.d) < Math.max(0.6, reach * 0.7) && Math.abs(x - p.x) < reach) { t.gone = 1; p.coins += p.purse; say(s, 'coin', p, { d: t.d, tx: x }); } }
    } else if (t.k === 'gate') {
      if (t.d > s.d) continue;
      const inside = s.players.filter((p) => !p.fall && Math.abs(p.x - x) <= t.w + 0.1 && !(p.pairs === t.pair)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      t.gone = 1; if (inside) { inside.pairs = t.pair; t.used = s.t; gate(s, inside, t); } else t.gone = 2;
    } else for (const p of s.players) {
      if (t.gone || p.fall || p.y > 1.2 || !touches(s, t, p, x)) continue;
      if (t.k === 'foe') {
        if (beats(p, t)) { p.swing = 0; fell(s, p, t, x); }
        else if (p.safe <= 0) { t.swing = s.t; hurt(s, p, 0.14 + 0.05 * hard(s.level), 4 + Math.min(t.v, p.v * 3) * 0.1, 'foe'); p.vx = (Math.sign(p.x - x) || 1) * 5; }
      } else if (t.k === 'wall' && (p.age === 5 || p.giant > 0)) { t.gone = 1; t.fell = s.t; p.swing = 0; say(s, 'smash', p, { d: t.d, tx: x, w: t.w }); }
      else if (p.safe <= 0) { hurt(s, p, 0.17 + 0.06 * hard(s.level), 4, t.k); }
    }
  }
}
export const inZone = (zone, x, W) => zone === 'left' ? x < 0.05 : zone === 'right' ? x > -0.05 : zone === 'mid' ? Math.abs(x) < W * 0.46 : Math.abs(x) > W * 0.4;
/** Time to get out of a marked zone. After a few rounds he gets angry and it shrinks for good. */
export const windup = (s) => (1.12 - 0.36 * hard(s.level)) * (s.mode === 'two' ? 0.85 : 0.87 ** Math.max(0, (s.boss.rounds ?? 0) - 4));
function boss(s) {
  const b = s.boss, H = hard(s.level); b.st -= STEP;
  const mark = () => { const list = (s.level < 3 && s.mode === 'one' ? ['left', 'right'] : ['left', 'right', 'mid', 'edge']).filter((z) => z !== b.zone); b.zone = pick(s, list); b.state = 'windup'; b.st = b.wind = windup(s); say(s, 'mark'); };
  if (b.state === 'open') { const each = 1 - b.st; for (const p of s.players) for (let i = 0; i < 2; i++) if (!p.fall && each >= 0.18 + i * 0.4 && (p.struck ?? 0) === i) {
    p.struck = i + 1; if (GUNS[p.age]) p.shoot = 0; else p.swing = 0; const n = Math.max(1, Math.round(p.v * 0.17 * p.hit)); p.dealt += n; b.hp = Math.max(0, b.hp - n); b.hurt = s.t; say(s, 'strike', p, { n });
    if (b.hp <= 0) { b.state = 'dead'; b.st = 2.6; s.phase = 'won'; s.pt = 0; for (const q of s.players) q.coins += Math.round((8 + s.level * 2) * q.purse); say(s, 'won', p); return; }
  } }
  if (b.st > 0) return;
  if (b.state === 'enter') { b.combo = 0; mark(); }
  else if (b.state === 'windup') {
    b.state = 'smash'; b.st = 0.32; b.n++; say(s, 'smash', null, { zone: b.zone });
    for (const p of s.players) if (inZone(b.zone, p.x, s.W)) { p.safe = 0; hurt(s, p, 0.1, s.mode === 'two' ? 8 + p.v * 0.06 : s.ref * (0.16 + 0.14 * H), 'boss'); if (s.phase !== 'boss') return; }
  } else if (b.state === 'smash') {
    if (b.combo < (s.mode === 'two' ? int(s, 0, 1) : random(s) < H * 1.1 ? 1 + int(s, 0, H > 0.6 ? 1 : 0) : 0)) { b.combo++; mark(); } else { b.combo = 0; b.rounds = (b.rounds ?? 0) + 1; if (b.rounds === 5 && s.mode === 'one') say(s, 'angry'); b.state = 'open'; b.st = 1; for (const p of s.players) p.struck = 0; say(s, 'open'); }
  } else if (b.state === 'open') mark();
}
export const score = (s, p = s.players[0]) => Math.round(p.top + p.coins * 5 + s.beaten * 10 + (s.phase === 'won' ? 100 * s.level : 0));
export const winner = (s) => { const [a, b] = s.players; return a.v === b.v ? (a.dealt >= b.dealt ? 0 : 1) : a.v > b.v ? 0 : 1; };
