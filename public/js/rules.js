// All rules. No DOM, no clock, no Math.random: the same seed and the same inputs always give the same night.
import { WEAPONS, LEVEL, SPECIALS, JUNK, FOES, STREETS, START_POOL, LAST, PEOPLE, MIGHT, HELPERS, STARTERS, comboOf, beatenBy } from './content.js';
import { makeRows, tutorialRows } from './street.js';
import { random, pick, shuffle, hash } from './rng.js';

export const DT = 1 / 60;
export const VIEW = 46;           // metres you can see ahead
export const DIBS_TIME = 7;       // seconds until the crew can shout again
export const LOOT = 3;            // everybody you left behind brings two friends
/** What is left of a weapon that is jammed in a fight. */
export const JAM = 0.4;
const PASS = -4;                  // here the Dealer reaches what you left

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const clone = (s) => JSON.parse(JSON.stringify(s));

// ---------- crews ----------
export const width = (n) => clamp(0.15 + 0.046 * Math.sqrt(n), 0.19, 0.86);
/** Only the core of a crowd gets hurt: the lane next door has to stay a way out, however many you are. */
export const reach = (n) => Math.min(0.42, width(n) * 0.7);
export const slots = (c) => 2 + (c.specials.includes('porter') ? 1 : 0);
const has = (c, sp) => c.specials.includes(sp);
const newCrew = (n, weapons, specials = []) => ({ n, x: 0, lane: 0, y: 0, weapons: weapons.map((w) => ({ id: w.id, lv: w.lv, cool: 0 })), specials: [...specials], junk: [], dibs: 1, shot: 0, slow: 0, tug: 4, hic: 5, shield: 0, umbrella: 0, down: 0 });
/** Damage per second of a crew without any handicap. */
export const damage = (c) => c.n * might(c);
export const might = (c) => c.weapons.reduce((a, w) => a + WEAPONS[w.id].pow * LEVEL ** (w.lv - 1), 0) / Math.sqrt(c.weapons.length);
/** The weapon that has to go when both hands are full. */
export function nextToGo(c) { let k = 0; c.weapons.forEach((w, i) => { if (w.lv < c.weapons[k].lv) k = i; }); return k; }

export function addWeapon(s, c, id, lv = 1) {
  const own = c.weapons.find((w) => w.id === id);
  if (own) { own.lv = Math.max(own.lv + 1, lv); s.ev.push({ t: 'level', id, lv: own.lv, c: s.crews.indexOf(c) }); return null; }
  let gone = null;
  if (c.weapons.length >= slots(c)) gone = c.weapons.splice(nextToGo(c), 1)[0];
  const before = comboOf(c.weapons);
  c.weapons.push({ id, lv, cool: 0 });
  for (const k of comboOf(c.weapons)) if (!before.includes(k)) { s.ev.push({ t: 'combo', id: k, c: s.crews.indexOf(c) }); s.stats.combos[k] = 1; }
  return gone;
}

// ---------- a night ----------
const emptyCart = () => ({ people: 0, lost: 0, foes: {}, weapons: [], specials: [], junk: [] });
const newStats = () => ({ opened: 0, left: 0, clean: 0, doubles: 0, combos: {}, beaten: 0, bestOdds: 0, junkGiven: 0, jam: 0, interrupts: 0, loot: 0, maxPeople: 0, lostInFight: 0, foes: 0, spotless: 0 });

export function newNight({ seed = 'dibs', starter = 'cork', night = 0, pool = START_POOL, extras = [], ghost = null, taught = true, daily = false } = {}) {
  const st = STARTERS[starter];
  const s = {
    mode: 'night', seed: String(seed), rng: hash(String(seed)), night, starter, pool: [...pool], extras: [...extras], ghost, daily, taught,
    k: 0, streets: ['garden'], phase: 'street', pt: 0, t: 0, ids: 1, score: 0, won: false, endless: false,
    crews: [newCrew(st.people, [{ id: st.weapon, lv: 1 }], st.special ? [st.special] : [])],
    cart: emptyCart(), dealer: null, things: [], shots: [], haz: [], ev: [], stats: newStats(), street: null, offer: null,
  };
  startStreet(s);
  return s;
}
const at = (list, k) => k < list.length ? list[k] : list.at(-1) * (list.at(-1) / list.at(-2)) ** (k - list.length + 1);
/** Halfway between what a normal crew has here and what this one has. Strength pays, a bad street does not end the night. */
const blend = (normal, mine) => normal ** 0.4 * mine ** 0.6;

export function startStreet(s) {
  const k = s.k, id = s.streets[k], def = STREETS[id], c = s.crews[0];
  const people = at(PEOPLE, k), power = Math.min(16, at(MIGHT, k));
  s.street = { id, k, speed: def.speed + Math.min(k, 9) * 0.08, dist: 0, people, power, next: 0, rows: [], len: 0, tram: null, wind: null, block: [], dark: id === 'dark' };
  const st = s.street, rng = { rng: hash(`${s.seed}/${k}/${id}`) };
  Object.assign(st, k === 0 && !s.endless ? tutorialRows(s, st, rng) : makeRows(s, st, rng));
  s.things = []; s.shots = []; s.haz = []; s.dealer = null; s.phase = 'street'; s.pt = 0; s.offer = null;
  for (const x of s.crews) { x.dibs = 1; x.lane = 0; x.tug = 4; x.hic = 5; x.shield = 0; }
  if (s.night >= 4 && k > 0) giveWeapon(s, { id: st.found[0], lv: 1 + (k > 2) });
  s.ev.push({ t: 'street', id, k });
}

/** How hard a fight looks: at 1 about every second one is lost (measured with tools/sim.js). Uses only what both panels show. */
export function odds(s, c = s.crews[0]) {
  const d = s.dealer || preview(s);
  const mine = c.n * Math.max(0.4, jammedMight(c, d.weapons)), his = d.n * d.toughness, hurt = d.n * dealerPower(d, c), hold = c.n;
  if (c.n <= 0) return 9;
  return clamp(Math.sqrt((his / mine) * (hurt / hold)) / (s.k === 0 ? 17 : 7.4), 0, 9);
}
const jammedMight = (c, his) => c.weapons.reduce((a, w) => a + WEAPONS[w.id].pow * LEVEL ** (w.lv - 1) * (his.some((h) => WEAPONS[h.id].beats === w.id) ? JAM : 1), 0) / Math.sqrt(c.weapons.length) * (c.junk.includes('mattress') ? 0.62 : 1) * (c.junk.includes('hiccup') ? 0.75 : 1);
const dealerPower = (d, c) => {
  if (!d.weapons.length) return 0.5;
  const p = d.weapons.map((w) => LEVEL ** ((w.lv - 1) * 0.9) * (c.weapons.some((m) => WEAPONS[m.id].beats === w.id) ? 0.15 : 1));
  return (0.75 + p.reduce((a, b) => a + b, 0) / p.length * 0.45 + 0.15 * p.length) * (d.junk.includes('mattress') ? 0.7 : 1) * (d.junk.includes('hiccup') ? 0.8 : 1) * (d.junk.includes('dog') ? 0.8 : 1);
};
/** How closely he grows with you. Later streets follow more, or a strong crew would run over the last fights. */
const follow = (k) => Math.min(0.8, 0.55 + 0.05 * k);
/** The Dealer as he would be if he turned round now. */
export function preview(s) {
  const k = s.k, st = s.street, cart = s.cart, last = isLast(s);
  const own = Math.round(at(HELPERS, k) * (st.people * 1.8) ** (0.85 - follow(k)) * Math.max(s.crews[0].n, 1) ** (follow(k) + 0.15) * (s.night >= 1 ? 1.45 : 1) * (s.endless ? 1 + 0.12 * Math.max(0, k - LAST) : 1));
  const g = last ? ghostFor(s) : null;
  return {
    own: own + (g ? g.n : 0), ghostN: g ? g.n : 0, n: own + (g ? g.n : 0) + cart.people + Math.round(cart.lost / 2),
    weapons: g ? mergeWeapons(g.weapons, cart.weapons) : cart.weapons.map((w) => ({ ...w })), specials: [...new Set([...cart.specials, ...(g ? g.specials : [])])], junk: [...cart.junk],
    foes: { ...cart.foes }, toughness: (k === 0 ? 90 : 60) * st.power ** (1.15 - follow(k)) * might(s.crews[0]) ** (follow(k) - 0.15) / 2 * (g ? 1.4 : k === 4 ? 1.2 : 1), ghost: Boolean(g),
  };
}
const mergeWeapons = (a, b) => { const out = a.map((w) => ({ id: w.id, lv: w.lv })); for (const w of b) { const o = out.find((x) => x.id === w.id); if (o) o.lv++; else out.push({ id: w.id, lv: w.lv }); } return out; };
export const isLast = (s) => s.mode === 'night' && !s.endless && s.k === LAST - 1;

/** Your previous crew. Never weaker than a sensible stand-in, so losing on purpose gains nothing. */
export function ghostFor(s) {
  const floor = Math.round(PEOPLE[5] * 1.25), g = s.ghost;
  if (!g) return { n: floor, weapons: [{ id: 'cork', lv: 2 }, { id: 'tennis', lv: 2 }], specials: [], own: false };
  return { n: Math.round(clamp(g.n, floor, PEOPLE[5] * 6)), weapons: g.weapons.slice(0, 3).map((w) => ({ id: w.id, lv: clamp(w.lv, 2, 6) })), specials: g.specials || [], own: true };
}
export const makeGhost = (s) => ({ n: s.stats.maxPeople, weapons: s.crews[0].weapons.map((w) => ({ id: w.id, lv: w.lv })), specials: [...s.crews[0].specials] });
/** A much weaker crew does not push out a strong old one, it only lets it fade a little: losing on purpose does not make the next last fight easy. */
export const nextGhost = (old, now) => (old && now.n < old.n * 0.6 ? { ghost: { ...old, n: Math.round(old.n * 0.92) }, fresh: false } : { ghost: now, fresh: true });

// ---------- opening and leaving ----------
function giveWeapon(s, w) { const o = s.cart.weapons.find((x) => x.id === w.id); if (o) o.lv = Math.max(o.lv + 1, w.lv); else s.cart.weapons.push({ id: w.id, lv: w.lv }); }

function open(s, c, th, clean) {
  th.dead = true;
  const ci = s.crews.indexOf(c);
  let n = th.n;
  if (th.type === 'people') {
    if (clean) n = Math.ceil(n * 1.2);
    if (has(c, 'twins')) n = Math.ceil(n * 1.25);
    c.n += n; s.stats.maxPeople = Math.max(s.stats.maxPeople, c.n);
  } else if (th.type === 'weapon') {
    const gone = addWeapon(s, c, th.what, clean ? 2 : 1);
    if (gone) { s.ev.push({ t: 'drop', id: gone.id, x: c.x, c: ci }); leave(s, { kind: 'crate', type: 'weapon', what: gone.id, n: 1, lv: gone.lv, x: c.x, y: PASS, dropped: true }, ci); }
  } else if (th.type === 'special') { if (!has(c, th.what)) c.specials.push(th.what); c.n += n; }
  else { c.junk.push(th.what); c.junk = [...new Set(c.junk)]; }
  if (th.type !== 'junk') { s.stats.opened++; s.street.opened = (s.street.opened || 0) + 1; }
  if (clean) s.stats.clean++;
  if (th.row != null) { s.street.took ??= {}; const g = s.street.took[th.row] = (s.street.took[th.row] || 0) + (th.type === 'junk' ? 0 : 1); if (g === 2) { s.stats.doubles++; s.ev.push({ t: 'double', x: c.x, c: ci }); } }
  s.ev.push({ t: 'open', type: th.type, what: th.what, n, x: th.x, y: th.y, clean, c: ci, id: th.id });
}

/** Whatever passes the last crew goes to the Dealer; in a duel it is simply gone. */
function leave(s, th) {
  if (s.mode === 'duel') { s.ev.push({ t: 'gone', x: th.x }); return; }
  const cart = s.cart, times = th.tag ? 2 : 1;
  if (th.kind === 'foe') { cart.foes[th.type] = (cart.foes[th.type] || 0) + 1; cart.bite = (cart.bite || 0) + th.bite; s.ev.push({ t: 'took', kind: 'foe', what: th.type, x: th.x }); return; }
  if (th.type === 'people') cart.people += th.n * times;
  else if (th.type === 'weapon') { giveWeapon(s, { id: th.what, lv: th.lv || 1 }); if (th.tag) giveWeapon(s, { id: th.what, lv: 1 }); }
  else if (th.type === 'special') { cart.specials = [...new Set([...cart.specials, th.what])]; cart.people += th.n * times; }
  else { cart.junk = [...new Set([...cart.junk, th.what])]; s.stats.junkGiven++; }
  if (th.type !== 'junk') { s.stats.left++; s.street.left = (s.street.left || 0) + 1; }
  s.ev.push({ t: 'took', kind: 'crate', type: th.type, what: th.what, n: th.n * times, x: th.x, tag: th.tag });
}

function hurt(s, c, n, x, why) {
  n = Math.min(c.n, Math.max(0, Math.round(n)));
  if (!n) return 0;
  if (has(c, 'granny') && c.shield <= 0 && n > 1) { c.shield = 9; s.ev.push({ t: 'granny', c: s.crews.indexOf(c) }); return 0; }
  c.n -= n; c.down = 0.3;
  if (s.mode === 'night' || s.mode === 'coop') { s.cart.lost += n; if (s.phase === 'street') s.street.lost = (s.street.lost || 0) + n; }
  if (s.phase === 'fight') s.stats.lostInFight += n;
  s.ev.push({ t: 'hurt', n, x, c: s.crews.indexOf(c), why });
  return n;
}

// ---------- shooting ----------
function hit(s, th, dmg, c, sx) {
  if (th.dead) return;
  if (th.type === 'junk' && Math.abs(th.x - c.x) > 0.55) return; // nobody gets junk by accident: only from its own lane
  th.hp -= dmg; th.flash = 0.09;
  if (th.kind === 'crate') { if (th.hp <= 0) open(s, c, th, false); else th.seen = true; }
  else if (th.hp <= 0) knock(s, th, c);
}
function knock(s, th, c) {
  th.dead = true; s.stats.foes++;
  s.ev.push({ t: 'ko', what: th.type, x: th.x, y: th.y, big: th.type === 'wardrobe' });
  if (FOES[th.type].boom) for (const o of s.things) if (!o.dead && o !== th && Math.abs(o.x - th.x) < 0.75 && Math.abs(o.y - th.y) < 3.2) hit(s, o, th.max * 1.3, c);
}
const jam = (s, w, d = s.dealer) => s.phase === 'fight' && d && d.weapons.some((h) => WEAPONS[h.id].beats === w.id);

/** In a duel the crew behind only gets at what has rolled past the one in front. */
const wall = (s, c) => { if (s.mode !== 'duel' || s.phase !== 'street') return 99; const o = s.crews[1 - s.crews.indexOf(c)]; return o.y > c.y ? o.y - 0.8 : 99; };
function shoot(s, c, ci) {
  if (c.n <= 0) return;
  const fight = s.phase === 'fight' || s.phase === 'versus';
  if (c.junk.includes('hiccup')) { c.hic -= DT; if (c.hic < -1.2) { c.hic = 3.2; } if (c.hic < 0) { if (c.hic > -DT * 1.5) s.ev.push({ t: 'hic', c: ci }); return; } }
  const stop = wall(s, c), combos = comboOf(c.weapons), share = 1 / Math.sqrt(c.weapons.length), dir = c.dir || 1;
  const best = c.weapons.reduce((a, w) => (WEAPONS[w.id].pow * LEVEL ** w.lv > WEAPONS[a.id].pow * LEVEL ** a.lv ? w : a), c.weapons[0]);
  for (const w of c.weapons) {
    const def = WEAPONS[w.id];
    w.cool -= DT;
    if (w.cool > 0) continue;
    w.cool += 1 / def.rate;
    let total = c.n * def.pow * LEVEL ** (w.lv - 1) * share / def.rate;
    if (c.junk.includes('mattress') && w === best) total *= 0.25;
    if (jam(s, w) || (s.phase === 'versus' && s.crews[1 - ci].weapons.some((h) => WEAPONS[h.id].beats === w.id))) total *= JAM;
    if (def.area) { area(s, c, ci, w, def, total, combos); continue; }
    const n = def.rate < 1 ? 1 : clamp(1 + Math.floor(Math.sqrt(c.n) / 2), 1, w.id === 'toast' ? 5 : 6), wd = Math.min(0.62, width(c.n) * 0.72);
    for (let i = 0; i < n; i++) {
      const off = ((c.shot++ * 0.618) % 1) * 2 - 1;
      s.shots.push({ w: w.id, x: c.x + off * wd * (n > 1 || c.n > 3 ? 1 : 0.2), y: c.y + 0.9 * dir, vx: 0, v: def.speed * dir, end: Math.min(stop, c.y + def.range * dir), d: total / n, c: ci, pierce: (def.pierce || 0) + (w.id === 'tennis' && combos.includes('fireball') ? 1 : 0), bounce: (def.bounce || 0) + (w.id === 'cork' && combos.includes('pingpong') ? 1 : 0), blast: def.blast || 0, splash: w.id === 'cork' && combos.includes('shower'), skewer: w.id === 'toast' && combos.includes('skewer'), last: 0 });
    }
    s.ev.push({ t: 'fire', w: w.id, c: ci });
  }
}
function area(s, c, ci, w, def, total, combos) {
  const stop = wall(s, c), range = def.range * (w.id === 'spray' && combos.includes('storm') ? 2 : 1), dir = c.dir || 1;
  s.ev.push({ t: 'fire', w: w.id, c: ci, range });
  for (const th of s.things) {
    const dy = (th.y - c.y) * dir;
    if (th.dead || dy < 0.2 || dy > range || th.y > stop || (def.area === 'lane' && Math.abs(th.x - c.x) > 0.55)) continue;
    if (w.id === 'blow' && !(combos.includes('revolving') && th.kind === 'crate')) th.push = 0.25;
    hit(s, th, total, c);
  }
  const d = s.dealer, foe = s.phase === 'versus' ? s.crews[1 - ci] : null;
  if (s.phase === 'fight' && d && Math.abs(d.y - c.y) < range && (def.area === 'all' || Math.abs(d.x - c.x) < 0.5 + width(d.n) * 0.5)) hitDealer(s, total, c);
  if (foe && Math.abs(foe.y - c.y) < range + 10 && (def.area === 'all' ? Math.abs(foe.x - c.x) < 1.4 : Math.abs(foe.x - c.x) < 0.6)) rivalHit(s, foe, total * (def.area === 'all' ? 0.5 : 1));
}

function moveShots(s) {
  const d = s.phase === 'fight' ? s.dealer : null;
  for (const q of s.shots) {
    const y0 = q.y; q.y += q.v * DT; q.x += q.vx * DT;
    if (q.tx != null && Math.abs(q.x - q.tx) < 0.06) { q.x = q.tx; q.vx = 0; q.tx = null; }
    const up = q.v > 0;
    let best = null;
    for (const th of s.things) {
      if (th.dead || th.id === q.last || (q.hits && q.hits.includes(th.id))) continue;
      const r = th.kind === 'crate' ? 0.43 : FOES[th.type].r + 0.05, ry = th.kind === 'crate' ? 0.7 : 0.45;
      if (Math.abs(th.x - q.x) > r) continue;
      if (up ? (th.y + ry < y0 || th.y - ry > q.y) : (th.y - ry > y0 || th.y + ry < q.y)) continue;
      if (!best || (up ? th.y < best.y : th.y > best.y)) best = th;
    }
    if (best) {
      const c = s.crews[q.c];
      hit(s, best, q.d, c, q.x); q.last = best.id;
      if (best.kind === 'foe' || !best.dead) s.ev.push({ t: 'hit', x: q.x, y: best.y, w: q.w, left: best.kind === 'crate' ? Math.max(0, best.hp / best.max) : null });
      if (q.blast) { blast(s, q.x, best.y, q.blast, q.d * 0.8, c, best); q.dead = true; continue; }
      if (q.splash) for (const o of s.things) if (!o.dead && o !== best && Math.abs(o.x - best.x) > 0.5 && Math.abs(o.x - best.x) < 1.4 && Math.abs(o.y - best.y) < 3) hit(s, o, q.d * 0.5, c);
      if (q.pierce > 0) { q.pierce--; (q.hits ||= []).push(best.id); if (q.skewer) q.d *= 1.35; if (q.bounce && q.pierce === 0) bounce(s, q, best); } else if (q.bounce > 0) bounce(s, q, best); else q.dead = true;
      continue;
    }
    if (d && up && q.y > d.y && y0 <= d.y + 1 && Math.abs(q.x - d.x) < Math.max(0.42, width(d.n) * 0.8) && d.state !== 'gone') {
      if (d.gust > 0 && !s.crews[q.c].weapons.some((w) => w.id === 'tennis') && q.w !== 'tennis') { q.dead = true; s.ev.push({ t: 'blown', x: q.x, y: d.y - 1 }); continue; }
      hitDealer(s, q.d * (q.w === 'tennis' ? 1.35 : q.blast ? 1.35 : 1), s.crews[q.c]); q.dead = true; s.ev.push({ t: 'hit', x: q.x, y: d.y, w: q.w }); continue;
    }
    if (s.phase === 'versus') { const f = s.crews[1 - q.c]; if (up ? q.y > f.y : q.y < f.y) { if (Math.abs(q.x - f.x) < Math.max(0.35, width(f.n))) { rivalHit(s, f, q.d * (q.w === 'tennis' ? 1.35 : 1)); s.ev.push({ t: 'hit', x: q.x, y: f.y, w: q.w }); } q.dead = true; } }
    if (up ? q.y > q.end : q.y < q.end) q.dead = true;
  }
  s.shots = s.shots.filter((q) => !q.dead);
}
/** Flies on to the nearest thing in the lane beside it. */
function bounce(s, q, from) {
  q.bounce--; let best = null, bd = 9;
  for (const o of s.things) { if (o.dead || o === from) continue; const dx = Math.abs(o.x - q.x), dy = o.y - q.y; if (dx < 0.45 || dx > 1.5 || dy < -5 || dy > 9) continue; const k = Math.abs(dy) + dx; if (k < bd) { bd = k; best = o; } }
  if (!best) { q.dead = true; return; }
  const dx = best.x - q.x, dy = best.y - q.y, t = Math.max(0.16, Math.hypot(dx * 4, dy) / 30);
  q.tx = best.x; q.vx = dx / t; q.v = Math.abs(dy) / t < 4 ? 6 : Math.abs(dy) / t; q.d *= 0.8;
  if (dy < 0) { q.y = best.y - q.v * t; } // short hop back: comes at it from below
}
function blast(s, x, y, r, dmg, c, not) {
  s.ev.push({ t: 'blast', x, y, r });
  for (const o of s.things) if (!o.dead && o !== not && Math.abs(o.y - y) < r && Math.abs(o.x - x) < 1.4) hit(s, o, dmg, c);
}

/** What one shout does. The second value is what it would leave of a crate. */
export const dibsPower = (c) => damage(c) * 2.3 + 2;
export function dibsTarget(s, c) {
  let best = null; const dir = c.dir || 1, stop = wall(s, c);
  for (const th of s.things) { const dy = (th.y - c.y) * dir; if (th.dead || th.y > stop || dy < 0 || dy > 34 || Math.abs(th.x - c.x) > 0.55) continue; if (!best || dy < (best.y - c.y) * dir) best = th; }
  return best;
}
function shout(s, c, ci) {
  if (c.dibs < 1 || c.n <= 0) { s.ev.push({ t: 'notyet', c: ci }); return; }
  c.dibs = 0;
  const power = dibsPower(c), th = dibsTarget(s, c), d = s.dealer;
  s.ev.push({ t: 'dibs', c: ci, x: c.x, y: th ? th.y : c.y + 24, n: c.n });
  if (th) {
    if (th.kind === 'crate') {
      const clean = th.hp <= power; th.hp -= power; th.flash = 0.2;
      if (clean) { open(s, c, th, th.type !== 'junk'); if (th.type !== 'junk') c.dibs = 0.45; }
    } else {
      let left = power * 1.4;
      for (const o of s.things.filter((o) => !o.dead && o.kind === 'foe' && Math.abs(o.x - c.x) < 0.6 && Math.abs(o.y - th.y) < 7).sort((a, b) => a.y - b.y)) { const k = Math.min(left, o.hp); if (k <= 0) break; left -= k; hit(s, o, k + 0.001, c); o.push = 0.5; }
    }
  } else if (s.phase === 'fight' && d && Math.abs(d.x - c.x) < 0.55) {
    if (d.state === 'windup') { d.state = 'dizzy'; d.st = 1.9; d.att = null; s.haz = s.haz.filter((h) => h.live); s.stats.interrupts++; c.dibs = 0.35; s.ev.push({ t: 'stop', x: d.x, y: d.y }); }
    hitDealer(s, power, c);
  } else if (s.phase === 'versus') s.haz.push({ kind: 'throw', x: c.x, y: c.y, v: 20 * (c.dir || 1), from: ci, d: power * 1.1, live: true });
}

// ---------- the road ----------
function spawn(s) {
  const st = s.street, front = Math.max(...s.crews.map((c) => c.y));
  while (st.next < st.rows.length && st.rows[st.next].at <= st.dist + VIEW + front) {
    const row = st.rows[st.next++];
    // Numbers follow what a normal crew has here and what this one has: getting strong pays, but never ends the pressure.
    const ease = s.mode === 'duel' ? 0.75 : 1, g = 1 + 0.1 * row.i, c = s.crews.reduce((a, b) => (b.y > a.y ? b : a)), normal = row.people || st.people * g, people = blend(normal, Math.max(c.n, normal * 0.15)), fire = people * blend(st.power * (1 + 0.03 * row.i), Math.max(1.5, might(c)));
    for (const t of row.things) { const th = t.sec == null ? { ...t } : { ...t, hp: t.kind === 'crate' ? Math.max(2, Math.round(t.sec * fire * ease * (s.crews.some((x) => has(x, 'smith')) ? 0.8 : 1))) : t.sec * fire }; if (t.sec != null) { if (t.kind === 'foe') th.bite = Math.max(1, t.share * people); else th.n = t.share ? Math.max(1, Math.round(t.share * people)) : 0; }
      s.things.push({ ...th, id: s.ids++, y: th.y + row.at - st.dist, max: th.hp, row: th.kind === 'crate' ? row.i : null, flash: 0, lx: th.x }); }
    if (row.first) s.ev.push({ t: 'meet', what: row.first });
  }
}
function moveThings(s) {
  const st = s.street, speed = s.phase === 'street' ? st.speed : s.phase === 'fight' ? 3.5 : 0;
  const last = s.crews.reduce((a, c) => (c.y < a.y ? c : a), s.crews[0]);
  for (const th of s.things) {
    if (th.dead) continue;
    th.flash = Math.max(0, th.flash - DT);
    let v = speed;
    if (th.kind === 'foe') {
      const f = FOES[th.type]; v += f.speed;
      if (f.swerve && th.to != null && th.y < 19 && th.y > 4) { const dx = th.to - th.x; th.x += Math.sign(dx) * Math.min(Math.abs(dx), 1.7 * DT); }
      // They run at you: whoever passes in the next lane still reaches for a wide crowd.
      if (f.home && th.y < 15 && th.y > 1) { const c = last, dx = c.x - th.x; if (Math.abs(dx) < 1.4) th.x += Math.sign(dx) * Math.min(Math.abs(dx), f.home * DT); }
      if (th.type === 'raccoon') { const tow = s.things.find((o) => o.id === th.id + 1 && !o.dead); if (tow) { v += 3; tow.towed = true; } else v += 5; }
    } else { if (th.towed) { v += 3; th.towed = false; } if (st.id === 'hill') v += th.type === 'weapon' ? 2.4 : th.type === 'people' ? 0 : 1; }
    if (th.push > 0) { th.push -= DT; th.tired = (th.tired || 0) + DT; if (th.tired < 3.4) v = th.kind === 'foe' && !FOES[th.type].big ? v * 0.05 - 1.5 : v * 0.3; }
    th.y -= v * DT;
    if (th.sx != null) { const dx = th.sx - th.x; th.x += Math.sign(dx) * Math.min(Math.abs(dx), 2.2 * DT); if (!dx) th.sx = null; }
  }
  // The vacuum draws crates and creatures from the lanes beside it.
  for (const c of s.crews) {
    const vac = c.weapons.some((w) => w.id === 'vac') && c.n > 0; if (!vac) continue;
    const only = comboOf(c.weapons).includes('revolving'), dir = c.dir || 1;
    for (const th of s.things) {
      if (th.dead || (only && th.kind === 'foe') || (th.kind === 'foe' && FOES[th.type].big)) continue;
      const dy = (th.y - c.y) * dir, dx = c.lane - th.x;
      if (dy < 2 || dy > 24 || th.y > wall(s, c) || Math.abs(dx) < 0.02 || Math.abs(dx) > 1.3) continue;
      // No two crates in one place: the one further away waits and queues up behind.
      if (th.kind === 'crate' && s.things.some((o) => o !== th && !o.dead && o.kind === 'crate' && Math.abs(o.x - c.lane) < Math.abs(dx) + 0.3 && Math.abs(o.y - th.y) < 3 && (Math.abs(o.x - c.lane) < Math.abs(dx) - 0.05 || o.y < th.y || (o.y === th.y && o.id < th.id)))) { th.y += 6 * DT * dir; continue; }
      th.x += Math.sign(dx) * Math.min(Math.abs(dx), (th.kind === 'crate' ? 0.62 : 0.5) * DT); th.lane = Math.round(th.x);
    }
  }
  // Contact, and what rolls on.
  for (const th of s.things) {
    if (th.dead) continue;
    if (th.kind === 'foe') for (const c of s.crews) {
      if (c.n <= 0 || Math.abs(th.y - c.y) > 0.8) continue;
      if (Math.abs(th.x - c.x) < reach(c.n) + FOES[th.type].r) { th.dead = true; if (th.type === 'raccoon') { s.ev.push({ t: 'ko', what: 'raccoon', x: th.x, y: th.y }); break; } hurt(s, c, th.bite, th.x, th.type); s.ev.push({ t: 'bump', what: th.type, x: th.x, y: th.y }); break; }
    } else {
      for (const c of s.crews) if (Math.abs(th.y - c.y) < 0.6 && Math.abs(th.x - c.x) < 0.5 && !th.bumped && c.n > 0) { th.bumped = true; s.ev.push({ t: 'shoved', x: th.x, y: th.y }); }
    }
    if (!th.dead && th.y < last.y + PASS) { th.dead = true; if (s.phase === 'street') leave(s, th); }
  }
  s.things = s.things.filter((th) => !th.dead);
}
/** One rule per street. */
function streetRule(s) {
  const st = s.street;
  if (st.id === 'tram') {
    if (!st.tram && st.trams.length && st.dist > st.trams[0].at) { st.tram = { lane: st.trams.shift().lane, t: 0 }; s.ev.push({ t: 'bell', lane: st.tram.lane }); }
    if (st.tram) {
      const q = st.tram; q.t += DT; q.y = q.t < 2.4 ? 60 : 60 - (q.t - 2.4) * 42;
      if (q.t > 2.4) {
        for (const th of s.things) if (!th.dead && Math.abs(th.x - q.lane) < 0.62 && th.y > q.y - 1 && th.y < q.y + 14) { th.dead = true; s.ev.push({ t: 'flat', x: th.x, y: th.y, what: th.type, crate: th.kind === 'crate' }); }
        for (const c of s.crews) if (!q['hit' + s.crews.indexOf(c)] && q.y < c.y + 1 && q.y > c.y - 14 && Math.abs(c.x - q.lane) < 0.5 + width(c.n) * 0.3) { q['hit' + s.crews.indexOf(c)] = true; hurt(s, c, Math.max(1, c.n * 0.3), c.x, 'tram'); }
      }
      if (q.y < -22) st.tram = null;
    }
  }
  if (st.id === 'wind') {
    if (!st.wind && st.gusts.length && st.dist > st.gusts[0].at) { st.wind = { dir: st.gusts.shift().dir, t: 0 }; s.ev.push({ t: 'vane', dir: st.wind.dir }); }
    if (st.wind) { const w = st.wind; w.t += DT; if (w.t > 2 && !w.done) { w.done = true; s.ev.push({ t: 'gust', dir: w.dir }); for (const th of s.things) if (th.y > 3) { const to = clamp(Math.round(th.sx ?? th.x) + w.dir, -1, 1) + (th.kind === 'foe' ? clamp(th.x - Math.round(th.x), -0.4, 0.4) : 0); if (th.kind === 'crate' && s.things.some((o) => o !== th && o.kind === 'crate' && Math.abs(o.y - th.y) < 2 && Math.round(o.sx ?? o.x) === to && to === Math.round(o.x) && to !== Math.round(th.x))) th.y += 3; th.sx = to; if (th.to != null) th.to = null; } } if (w.t > 3) st.wind = null; }
  }
  if (st.id === 'works') for (const b of st.block) {
    const y0 = b.at - st.dist, y1 = b.at + b.len - st.dist;
    for (const c of s.crews) if (y0 < c.y + 7 && y1 > c.y - 0.5 && c.lane === b.lane) { c.lane = b.lane === 0 ? (c.x >= 0 ? 1 : -1) : 0; s.ev.push({ t: 'detour', c: s.crews.indexOf(c) }); }
  }
}
/** The lane closed at the crew, or null. */
export function closedLane(s, y = 0, ahead = 7) { if (s.street?.id !== 'works' || s.phase !== 'street') return null; const b = s.street.block.find((b) => b.at - s.street.dist < y + ahead && b.at + b.len - s.street.dist > y - 0.5); return b ? b.lane : null; }

// ---------- the Dealer ----------
function startParade(s) {
  s.phase = 'parade'; s.pt = 0; s.things = []; s.shots = []; s.street.tram = null; s.street.wind = null;
  const p = preview(s), c = s.crews[0];
  if (has(c, 'thief') && p.weapons.length) { const w = p.weapons.reduce((a, b) => (b.lv > a.lv ? b : a)); p.weapons = p.weapons.filter((x) => x !== w); s.cart.weapons = s.cart.weapons.filter((x) => x.id !== w.id); s.ev.push({ t: 'stolen', id: w.id }); const gone = addWeapon(s, c, w.id, w.lv); if (gone) p.weapons.push({ id: gone.id, lv: gone.lv }), giveWeapon(s, gone); }
  p.items = [];
  if (p.ghost) p.items.push({ type: 'ghost', n: p.ghostN });
  if (s.cart.people + Math.round(s.cart.lost / 2) > 0) p.items.push({ type: 'people', n: s.cart.people + Math.round(s.cart.lost / 2) });
  for (const w of s.cart.weapons) p.items.push({ type: 'weapon', what: w.id, lv: w.lv, jam: c.weapons.some((m) => WEAPONS[m.id].beats === w.id) });
  for (const x of s.cart.specials) p.items.push({ type: 'special', what: x });
  for (const j of s.cart.junk) p.items.push({ type: 'junk', what: j });
  const foes = Object.values(s.cart.foes).reduce((a, b) => a + b, 0);
  if (foes) p.items.push({ type: 'foes', n: foes, what: Object.keys(s.cart.foes)[0] });
  s.dealer = Object.assign(p, { max: p.n, x: 0, lane: 0, y: 24, state: 'parade', st: 0, turn: 0, att: null, gust: 0, foeT: 5, angry: 0, shield: 0, hic: 4, tug: 3 });
  s.dealer.odds = odds(s, c); s.fightStart = c.n; s.fightLost = s.stats.lostInFight;
  s.paradeLen = 2.4 + p.items.length * 0.7;
  s.ev.push({ t: 'parade' });
}
export function hitDealer(s, dmg, c) {
  const d = s.dealer; if (!d || d.n <= 0) return;
  if (d.specials.includes('granny')) dmg *= 0.85;
  if (d.state === 'dizzy') dmg *= 1.6;
  d.hurt = (d.hurt || 0) + dmg / d.toughness; d.flash = 0.08;
  if (d.hurt >= 1) { const k = Math.min(d.n, Math.floor(d.hurt)); d.n -= k; d.hurt -= k; s.ev.push({ t: 'fell', n: k, x: d.x, y: d.y }); }
  if (d.n <= 0) win(s, c);
}
/** Helpers' steady fire, per helper and second. */
const PEA = 0.085;
/** Damage of an attack is a share of his helpers, so more helpers hurt more. */
const ATTACK = {
  spud: { wind: 1, act: 0.5, d: 0.1 }, cork: { wind: 0.95, act: 1.1, d: 0.19 }, toast: { wind: 1.15, act: 0.5, d: 0.2 }, tennis: { wind: 0.8, act: 1.5, d: 0.095 },
  blow: { wind: 0.9, act: 2.1, d: 0.06 }, spray: { wind: 0.9, act: 1.2, d: 0.13 }, vac: { wind: 0.9, act: 1.9, d: 0.17 }, party: { wind: 1.35, act: 0.5, d: 0.28 }, umbrella: { wind: 0.9, act: 1.6, d: 0.1 },
};
/** Small hits add up instead of being rounded away. */
const frac = (s, v) => { s.rest = (s.rest || 0) + v; const k = Math.floor(s.rest); s.rest -= k; return k; };
export function strike(s, lane, half, amount, why) {
  let any = false;
  for (const c of s.crews) {
    if (c.n <= 0) continue;
    const w = width(c.n), a = Math.max(c.x - w, lane - half), b = Math.min(c.x + w, lane + half), over = clamp((b - a) / (2 * w), 0, 1);
    if (over < 0.12) continue;
    if (c.weapons.some((x) => x.id === 'umbrella') && c.umbrella <= 0) { c.umbrella = 5; s.ev.push({ t: 'umbrella', c: s.crews.indexOf(c) }); any = true; continue; }
    hurt(s, c, frac(s, Math.min(amount * over, Math.max(s.fightStart || c.n, c.n) * 0.3 * over)), c.x, why); any = true;
  }
  return any;
}
function dealerTurn(s) {
  const d = s.dealer, c = s.crews.filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0] || s.crews[0], r = { rng: s.rng };
  const pace = (1 + 0.1 * Math.min(4, Math.max(0, d.weapons.length - 1)) + Math.min(0.4, s.k * 0.06) + (s.night >= 5 ? 0.4 : 0) + (d.specials.includes('kid') ? 0.2 : 0)) * (d.junk.includes('mattress') ? 0.65 : 1) * (s.k === 0 ? 0.75 : 1) * (1 + clamp((s.pt - 40) / 40, 0, 1));
  d.flash = Math.max(0, (d.flash || 0) - DT); d.st -= DT * (d.state === 'dizzy' ? 1 : pace); d.gust = Math.max(0, d.gust - DT);
  if (d.junk.includes('dog') && d.state !== 'dizzy') { d.tug -= DT; if (d.tug < 0) { d.tug = 5; if (d.state === 'windup') { d.state = 'dizzy'; d.st = 0.9; d.att = null; s.haz = s.haz.filter((h) => h.live); } d.lane = clamp(d.lane + (random(r) < 0.5 ? -1 : 1), -1, 1); s.ev.push({ t: 'dog', x: d.x, y: d.y }); } }
  const dx = d.lane - d.x; d.x += Math.sign(dx) * Math.min(Math.abs(dx), 2.6 * pace * DT);
  const dy = (d.wantY ?? 22) - d.y; d.y += Math.sign(dy) * Math.min(Math.abs(dy), 9 * DT);
  if (d.state === 'parade') { d.state = 'move'; d.st = 1; }
  if (d.st <= 0) {
    if (d.state === 'windup' && d.att.jam) { s.stats.jam++; s.ev.push({ t: 'jam', id: d.att.id, x: d.x, y: d.y }); s.haz = s.haz.filter((h) => h.kind !== 'mark'); d.state = 'dizzy'; d.st = 1.3; d.att = null; } else if (d.state === 'windup') { act(s, d, c); d.state = 'act'; d.st = ATTACK[d.att.id].act; } else if (d.state === 'act' || d.state === 'dizzy') {
      d.state = 'move'; d.st = 1.05 + random(r) * 0.4; d.att = null;
      d.lane = random(r) < 0.45 ? c.lane : pick(r, [-1, 0, 1]); d.wantY = 9 + random(r) * 12;
    } else {
      if (d.junk.includes('hiccup') && ++d.hic % 3 === 0) { d.state = 'dizzy'; d.st = 1.1; s.ev.push({ t: 'hic', c: -1, x: d.x, y: d.y }); } else {
        const list = d.weapons.length ? d.weapons : [{ id: 'spud', lv: 1 }], w = d.weapons.length === 1 && d.turn % 3 === 2 ? { id: 'spud', lv: 1 } : list[d.turn % list.length];
        d.turn++; d.state = 'windup'; d.st = ATTACK[w.id].wind;
        const jammed = c.weapons.some((m) => WEAPONS[m.id].beats === w.id);
        d.att = { id: w.id, lv: w.lv, jam: jammed }; aim(s, d, c, r);
      }
    }
  }
  // His helpers never stop throwing: whoever stands in his lane trades blow for blow.
  d.pea = (d.pea ?? 0.6) - DT;
  if (d.pea <= 0 && d.state !== 'dizzy') { d.pea = 0.35; s.haz.push({ kind: 'pea', x: d.x + (random(r) - 0.5) * Math.min(0.5, width(d.n)), half: 0.34, y: d.y - 1, v: -19, d: d.n * (s.k === 0 ? 0.5 : 1) * PEA * 0.35, live: true }); }
  // Creatures you let through run for him now.
  d.foeT -= DT;
  const kinds = Object.keys(d.foes).filter((k) => d.foes[k] > 0);
  if (d.foeT <= 0 && kinds.length && s.things.length < 40) {
    d.foeT = 4.5; const k = pick(r, kinds), n = Math.min(d.foes[k], k === 'wardrobe' ? 1 : 7), lane = pick(r, [-1, 0, 1]), total = Object.values(s.cart.foes).reduce((a, b) => a + b, 0) || 1;
    d.foes[k] -= n; const hp = s.street.people * s.street.power * 0.07, bite = Math.max(1, (s.cart.bite || 0) / total * 0.6);
    for (let i = 0; i < n; i++) s.things.push({ kind: 'foe', type: k === 'raccoon' ? 'gnome' : k, id: s.ids++, x: lane + (n > 1 ? (random(r) - 0.5) * 0.7 : 0), y: d.y - 1 + i * 0.5, hp: k === 'wardrobe' ? hp * 12 : hp, max: hp, bite, flash: 0, lx: 0 });
    s.ev.push({ t: 'charge', x: lane });
  }
  s.rng = r.rng;
}
/** Marks on the road show where it will land before anything flies. */
function aim(s, d, c, r) {
  const mark = (lane, half = 0.5) => s.haz.push({ kind: 'mark', x: lane, half, t: d.st, w: d.att.id });
  if (d.att.id === 'toast') { const a = c.lane, b = pick(r, [-1, 0, 1].filter((l) => l !== a)); d.att.lanes = d.att.lv > 1 || s.k > 1 ? [a, b] : [a]; } else if (d.att.id === 'party') d.att.lanes = [c.lane];
  else if (d.att.id === 'spray') { d.att.gap = pick(r, [-1, 0, 1]); d.att.lanes = [-1, 0, 1].filter((l) => l !== d.att.gap); } else if (d.att.id === 'tennis') { d.att.dir = random(r) < 0.5 ? 1 : -1; d.att.lanes = []; } else if (d.att.id === 'spud') { d.att.lanes = [c.lane]; } else { d.lane = random(r) < 0.7 ? c.lane : d.lane; d.att.lanes = [d.lane]; }
  for (const l of d.att.lanes) mark(l);
}
function act(s, d) {
  s.haz = s.haz.filter((h) => h.kind !== 'mark');
  const a = d.att, amount = d.n * (s.k ? 2.3 : 1.7) * ATTACK[a.id].d * LEVEL ** ((a.lv - 1) * 0.85) * (a.jam ? 0.35 : 1) * (d.specials.includes('porter') ? 1.2 : 1);
  s.ev.push({ t: 'attack', w: a.id, x: d.x, y: d.y });
  if (a.id === 'cork') for (let i = 0; i < 6; i++) s.haz.push({ kind: 'cork', x: a.lanes[0], half: 0.42, y: d.y + i * 3.2, v: -24, d: amount / 6, live: true });
  if (a.id === 'toast' || a.id === 'spud' || a.id === 'party') for (const l of a.lanes) s.haz.push({ kind: a.id, x: l, half: a.id === 'party' ? 0.95 : 0.48, y: d.y, v: -d.y / 0.42, lob: d.y, d: amount, live: true });
  if (a.id === 'tennis') for (let i = 0; i < 4; i++) s.haz.push({ kind: 'tennis', x: d.x, half: 0.3, y: d.y + i * 5, v: -15, vx: a.dir * (i % 2 ? -1 : 1) * 1.15, d: amount, live: true });
  if (a.id === 'spray') s.haz.push({ kind: 'spray', gap: a.gap, x: 0, y: d.y, v: -13, d: amount, live: true });
  if (a.id === 'blow') { d.gust = a.jam ? 0.6 : ATTACK.blow.act; s.haz.push({ kind: 'gust', x: a.lanes[0], half: 0.5, t: d.gust, d: amount / 8, live: true, tick: 0 }); }
  if (a.id === 'vac') s.haz.push({ kind: 'suck', x: a.lanes[0], half: 0.5, t: ATTACK.vac.act, d: amount / 9, live: true, tick: 0 });
  if (a.id === 'umbrella') { d.gust = 1.6; }
}
function hazards(s) {
  const d = s.dealer;
  for (const h of s.haz) {
    if (h.kind === 'mark') { h.t -= DT; continue; }
    if (h.kind === 'throw') { h.y += h.v * DT; const f = s.crews[1 - h.from]; if (h.v > 0 ? h.y >= f.y : h.y <= f.y) { h.dead = true; if (Math.abs(f.x - h.x) < 0.5 + width(f.n) * 0.3) { rivalHit(s, f, h.d); s.ev.push({ t: 'smash', x: f.x, y: f.y }); } } continue; }
    if (h.t != null) {
      h.t -= DT; h.tick -= DT; h.x = h.kind === 'suck' || h.kind === 'gust' ? d.x : h.x;
      if (h.tick <= 0) { h.tick = 0.2; const before = s.crews.reduce((a, c) => a + c.n, 0); strike(s, h.x, h.half, h.d, h.kind); if (h.kind === 'suck') { const got = before - s.crews.reduce((a, c) => a + c.n, 0); if (got) { d.n += Math.ceil(got * 0.5); s.ev.push({ t: 'sucked', n: got }); } } else for (const c of s.crews) if (Math.abs(c.x - h.x) < 0.3 && !h['p' + s.crews.indexOf(c)]) { h['p' + s.crews.indexOf(c)] = 1; c.lane = c.lane === 0 ? (c.x > 0 ? 1 : -1) : 0; s.ev.push({ t: 'pushed', c: s.crews.indexOf(c) }); } }
      if (h.t <= 0) h.dead = true;
      continue;
    }
    const y0 = h.y; h.y += h.v * DT;
    if (h.vx) { h.x += h.vx * DT; if (Math.abs(h.x) > 1.15) { h.vx = -h.vx; h.x = clamp(h.x, -1.15, 1.15); } }
    const cy = s.crews.at(-1).y;
    if (y0 > cy && h.y <= cy) {
      if (h.kind === 'spray') { for (const l of [-1, 0, 1]) if (l !== h.gap) strike(s, l, 0.5, h.d, 'spray'); } else if (strike(s, h.x, h.half, h.d, h.kind)) h.dead = h.kind !== 'party';
      s.ev.push({ t: 'land', w: h.kind, x: h.x, gap: h.gap });
      if (h.lob) h.dead = true;
    }
    if (h.y < cy - 6) h.dead = true;
  }
  s.haz = s.haz.filter((h) => !h.dead);
}

function win(s, c) {
  const d = s.dealer, cart = s.cart, n = Math.round(cart.people * LOOT + cart.lost);
  s.pt0 = s.pt; d.state = 'gone'; s.phase = 'loot'; s.pt = 0; s.haz = []; s.things = []; s.stats.beaten++;
  c.n += n; for (const x of cart.specials) if (!has(c, x)) c.specials.push(x);
  s.stats.loot += n; s.stats.maxPeople = Math.max(s.stats.maxPeople, c.n); s.stats.bestOdds = Math.max(s.stats.bestOdds, d.odds);
  const lost = s.stats.lostInFight - s.fightLost; if (!lost) s.stats.spotless++;
  const risk = 1 + Math.round(clamp(d.odds, 0, 2) * 20) / 10, gain = Math.round((d.max * 5 + (s.k + 1) * 100) * risk);
  s.score += gain;
  s.last = { time: s.pt0, hit: s.street.lost || 0, n, people: cart.people, lost: cart.lost, risk, gain, odds: d.odds, foes: d.max, specials: cart.specials, hadJunk: cart.junk.length, weapons: d.weapons.map((w) => w.id), fell: lost, ghost: d.ghost, jammed: d.weapons.some((w) => c.weapons.some((m) => WEAPONS[m.id].beats === w.id)) };
  s.offer = { weapons: cart.weapons.map((w) => ({ id: w.id, lv: w.lv + 1 })), streets: [] };
  s.ev.push({ t: 'win', n, x: d.x, y: d.y });
  if (d.ghost) { s.won = true; s.score += 2000 * (1 + s.night); }
}

/** Two streets to choose from, with what turns up there. */
function offerStreets(s) {
  const k = s.k + 1;
  if (!s.endless && k === LAST - 1) return ['home'];
  const pool = s.pool.filter((x) => (s.endless ? x !== s.streets.at(-1) : !s.streets.includes(x))), r = { rng: hash(`${s.seed}/fork/${k}`) };
  if (!s.taught && k === 1) return ['tram'];
  return shuffle(r, pool).slice(0, 2);
}
export const foundOn = (s, id, k = s.k + 1) => makeFound(s, id, k);
export function makeFound(s, id, k) { const r = { rng: hash(`${s.seed}/found/${k}/${id}`) }, all = ['cork', 'toast', 'tennis', 'blow', 'spray', 'vac', ...s.extras.filter((x) => WEAPONS[x])]; return shuffle(r, all).slice(0, 3); }

export function chooseWeapon(s, i) {
  if (s.phase !== 'choose' || !s.offer) return;
  const c = s.crews[0], w = s.offer.weapons[i], keep = emptyCart();
  s.cart = keep;
  if (w) { const own = c.weapons.find((x) => x.id === w.id), gone = addWeapon(s, c, w.id, w.lv); if (own) own.lv = Math.max(own.lv, w.lv); if (gone) giveWeapon(s, gone); }
  s.offer.weapons = []; s.offer.picked = true;
}
export function chooseStreet(s, i) {
  if (s.phase !== 'choose') return;
  if (!s.offer.picked) chooseWeapon(s, -1);
  // Harder nights: junk sticks for one more street, then it is gone too.
  const c = s.crews[0], old = c.stale || []; c.junk = s.night < 2 ? [] : c.junk.filter((j) => !old.includes(j)); c.stale = [...c.junk];
  s.streets.push(s.offer.streets[i] ?? s.offer.streets[0]); s.k++; startStreet(s);
}
/** After the ending the road goes on for whoever wants more. */
export function goOn(s) { s.endless = true; s.phase = 'choose'; s.offer ??= { weapons: [] }; s.offer.streets = offerStreets(s); }

// ---------- one step ----------
/** inputs: one { lane, dibs } per crew. Fills s.ev with what happened. */
export function step(s, inputs) {
  s.ev.length = 0;
  if (s.phase === 'over' || s.phase === 'choose' || s.phase === 'end') return s.ev;
  s.t += DT; s.pt += DT;
  s.crews.forEach((c, i) => {
    const q = inputs[i] || {};
    if (q.lane != null && q.lane !== c.lane && c.n > 0) { const closed = closedLane(s, c.y); let to = clamp(q.lane, -1, 1); if (to === closed) to = c.lane; c.lane = to; }
    if (c.junk.includes('dog') && (s.phase === 'street' || s.phase === 'fight')) { c.tug -= DT; if (c.tug < 0) { c.tug = 5.5; c.pull = (c.lane > 0 ? -1 : c.lane < 0 ? 1 : c.shot % 2 ? 1 : -1); c.pullT = 0.55; s.ev.push({ t: 'dog', c: i }); } if (c.pullT > 0) c.pullT -= DT; }
    const aimX = c.lane + (c.pullT > 0 ? c.pull * 0.9 : 0), dx = aimX - c.x, v = 7.5 / (1 + width(c.n) * 0.5);
    c.x += Math.sign(dx) * Math.min(Math.abs(dx), v * DT);
    c.dibs = Math.min(1, c.dibs + DT / DIBS_TIME * (has(c, 'kid') ? 1.6 : 1) * (s.night >= 3 ? 0.8 : 1)); c.shield -= DT; c.umbrella -= DT; c.down -= DT;
  });
  if (s.phase === 'street') {
    const st = s.street; st.dist += st.speed * DT;
    spawn(s); streetRule(s);
    s.crews.forEach((c, i) => { if (inputs[i]?.dibs) shout(s, c, i); shoot(s, c, i); });
    moveShots(s); moveThings(s);
    if (st.dist > st.len && !s.things.length) s.mode === 'duel' ? endStretch(s) : startParade(s);
  } else if (s.phase === 'parade') {
    if (s.pt > s.paradeLen || (s.pt > 0.6 && inputs[0]?.dibs)) { s.phase = 'fight'; s.pt = 0; for (const c of s.crews) c.dibs = Math.max(c.dibs, 0.6); s.ev.push({ t: 'fight' }); }
  } else if (s.phase === 'fight') {
    s.crews.forEach((c, i) => { if (inputs[i]?.dibs) shout(s, c, i); if (s.phase === 'fight') shoot(s, c, i); });
    if (s.phase === 'fight') moveShots(s);
    if (s.phase === 'fight') { moveThings(s); dealerTurn(s); hazards(s); }
  } else if (s.phase === 'versus') {
    s.crews.forEach((c, i) => { if (inputs[i]?.dibs) shout(s, c, i); shoot(s, c, i); }); moveShots(s); hazards(s); versus(s);
  } else if (s.phase === 'loot' && s.pt > 3.2) {
    if (s.won && isLast(s)) s.phase = 'end'; else { s.phase = 'choose'; s.offer.streets = offerStreets(s); }
    s.ev.push({ t: s.phase });
  }
  if (s.mode === 'night' && s.crews.every((c) => c.n <= 0) && s.phase !== 'over') { s.phase = 'over'; s.score += Math.round(s.street.dist); s.ev.push({ t: 'over' }); }
  if (s.mode === 'duel' && s.phase === 'street') for (const c of s.crews) c.n = Math.max(1, c.n);
  return s.ev;
}

// ---------- two players ----------
export const GAP = 20;
export function newDuel({ seed = 'duel', extras = [] } = {}) {
  const s = { mode: 'duel', seed: String(seed), rng: hash(String(seed)), night: 0, k: 1, streets: ['garden'], extras, pool: [], phase: 'street', pt: 0, t: 0, ids: 1, score: 0, crews: [newCrew(12, [{ id: 'cork', lv: 1 }]), newCrew(12, [{ id: 'cork', lv: 1 }])], cart: emptyCart(), dealer: null, things: [], shots: [], haz: [], ev: [], stats: newStats(), street: null, wins: [0, 0], round: 0, stretch: 0, first: 0 };
  startRound(s); return s;
}
export function startRound(s) {
  const r = { rng: hash(`${s.seed}/round/${s.round}`) };
  s.crews = [0, 1].map(() => newCrew(12, [{ id: 'cork', lv: 1 }])); s.stretch = 0; s.first = (hash(`${s.seed}/coin`) + s.round + (s.round === 2 ? hash(`${s.seed}/last`) : 0)) % 2; s.kind = ['garden', 'market', 'wind', 'tram', 'works'][s.round % 5]; s.winner = null;
  s.found = shuffle(r, ['toast', 'tennis', 'blow', 'spray', 'vac', 'cork']).slice(0, 4);
  startStretch(s);
}
function startStretch(s) {
  const people = [12, 24, 44, 70][s.stretch], power = [2, 2.3, 2.7, 3.1][s.stretch];
  s.street = { id: s.kind, k: 2, speed: 6.4, dist: 0, people, power, next: 0, rows: [], len: 0, tram: null, wind: null, block: [], dark: false };
  Object.assign(s.street, makeRows(s, s.street, { rng: hash(`${s.seed}/${s.round}/${s.stretch}`) }, 5));
  s.things = []; s.shots = []; s.haz = []; s.phase = 'street'; s.pt = 0;
  // The weaker crew goes in front and chooses first, otherwise a good start would decide the round.
  const [a, b] = s.crews.map((c) => c.n * damage(c)), front = s.stretch === 0 || a === b ? (s.first + s.stretch) % 2 : a < b ? 0 : 1;
  s.crews.forEach((c, i) => { c.y = i === front ? GAP : 0; c.dir = 1; c.dibs = 1; c.junk = []; });
  s.ev.push({ t: 'stretch', front, n: s.stretch });
}
function endStretch(s) {
  s.stretch++;
  if (s.stretch < 4) { startStretch(s); return; }
  s.phase = 'versus'; s.pt = 0; s.things = []; s.shots = []; s.haz = [];
  s.crews.forEach((c, i) => { c.y = i ? 25 : 0; c.dir = i ? -1 : 1; c.lane = i ? 1 : -1; c.dibs = 0.5; c.start = c.n; c.hp = 0; });
  s.ev.push({ t: 'versus' });
}
/** Hits are collected first, so neither side gains from being reckoned before the other. */
function rivalHit(s, f, dmg) { const other = s.crews[1 - s.crews.indexOf(f)]; f.due = (f.due || 0) + dmg / (7 * Math.max(2, (might(other) + might(f)) / 2)) * (1 + clamp((s.pt - 20) / 15, 0, 2)); }
function versus(s) {
  for (const f of s.crews) { f.hp = (f.hp || 0) + (f.due || 0); f.due = 0; const k = Math.floor(f.hp); if (k >= 1) { f.hp -= k; f.n -= k; f.down = 0.2; s.ev.push({ t: 'hurt', n: k, x: f.x, c: s.crews.indexOf(f), why: 'rival' }); } }
  const [p, q] = s.crews; if (p.n > 0 && q.n > 0) return;
  const w = p.n > q.n ? 0 : 1; for (const f of s.crews) f.n = Math.max(0, f.n); if (s.crews[w].n < 1) s.crews[w].n = 1;
  s.winner = w; s.wins[w]++; s.phase = s.wins[w] >= 2 ? 'over' : 'choose'; s.ev.push({ t: 'round', winner: w });
}
export function nextRound(s) { s.round++; startRound(s); }
export { SPECIALS, JUNK, LAST, beatenBy };
