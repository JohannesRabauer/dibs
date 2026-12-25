// What stands on a street. Everything is laid out from the seed before the street begins,
// so the player can see it coming and a daily run is the same for everyone.
import { JUNK, SPECIALS, STREETS, STARTERS } from './content.js';
import { makeFound } from './rules.js';
import { random, int, pick, shuffle } from './rng.js';

const L = [-1, 0, 1];
/** How many seconds of a normal crew's fire things take. */
export const SEC = { people: 4.4, weapon: 4.3, special: 4.8, crowd: 2.6 };
export function makeRows(s, st, r, short = 0) {
  const def = STREETS[st.id], k = st.k, found = s.found || makeFound(s, st.id, k), gap = st.speed * 5.1;
  const specials = shuffle(r, SPECIALS), rows = [], out = { rows, found };
  // hp in seconds of a normal crew's fire
  const crate = (type, what, x, y, sec, share, i, more) => ({ kind: 'crate', type, what, x, lane: x, y, sec, share, ...more });
  const people = (x, y, size, i, more) => crate('people', null, x, y, SEC.people * size, 0.09 * size, i, more);
  const weapon = (x, y, i, id = pick(r, found), more) => crate('weapon', id, x, y, SEC.weapon, 0, i, more);
  const junk = (x, y, i) => crate('junk', pick(r, JUNK), x, y, 0.9, 0, i);
  const special = (x, y, i) => crate('special', specials.pop() || 'kid', x, y, SEC.special, 0.05, i);
  const crowd = (x, y, i, size = 1, type = null) => {
    type ||= pick(r, def.foes.filter((f) => f !== 'raccoon' && f !== 'wardrobe')) || 'gnome';
    const heavy = (s.night >= 4 ? 1.35 : 1), out = [];
    const n = type === 'gnome' ? int(r, 7, 10) + Math.min(6, k) : type === 'chair' ? int(r, 4, 6) : int(r, 4, 5);
    const total = SEC.crowd * size * heavy, bite = 0.55 * size * heavy, to = type === 'chair' ? pick(r, L.filter((l) => Math.abs(l - x) === 1)) : null;
    for (let j = 0; j < n; j++) { const ox = n > 5 ? ((j % 3) - 1) * 0.27 + (random(r) - 0.5) * 0.1 : ((j % 2) - 0.5) * 0.4, oy = Math.floor(j / (n > 5 ? 3 : 2)) * (type === 'gnome' ? 1.1 : 1.7); out.push({ kind: 'foe', type, x: x + ox, y: y + oy, sec: total / n, share: bite / n, to: to == null ? null : to + ox }); }
    return out;
  };
  const wardrobe = (x, y, i) => [{ kind: 'foe', type: 'wardrobe', x, y, sec: 2.3, share: 0.3 }];
  const n = short || (st.id === 'home' ? 10 : Math.min(14, 11 + Math.min(k, 3)));
  const P = {
    versus: (a, b, c, i) => [people(a, 0, 1, i), weapon(b, 0, i), ...(i > 3 ? crowd(c, 1, i, 0.6) : [])],
    guard: (a, b, c, i) => [...crowd(a, 0, i, 0.75), people(a, 9, 1.35, i), people(b, 3, 0.75, i), ...(random(r) < 0.5 ? [junk(c, 3, i)] : [])],
    tease: (a, b, c, i) => [junk(a, 0, i), random(r) < 0.5 ? weapon(a, 6, i) : people(a, 6, 1.35, i), people(b, 2, 0.9, i), ...crowd(c, 1, i, 0.6)],
    stampede: (a, b, c, i) => [...crowd(a, 0, i, 0.95), ...crowd(b, 1, i, 0.95), random(r) < 0.45 ? weapon(c, 2, i) : people(c, 2, 1, i)],
    someone: (a, b, c, i) => [special(a, 0, i), people(b, 0, 1.3, i), ...crowd(c, 2, i, 0.6)],
    heap: (a, b, c, i) => [junk(a, 0, i), junk(b, 0, i), weapon(c, 1, i), people(a, 6.5, 1, i)],
    three: (a, b, c, i) => [people(a, 0, 0.75, i), weapon(b, 0, i), people(c, 0, 0.85, i)],
    arms: (a, b, c, i) => { const [w, v] = shuffle(r, found); return [weapon(a, 0, i, w), weapon(b, 0, i, v), ...crowd(c, 2, i, 0.7)]; },
    cupboard: (a, b, c, i) => [...wardrobe(a, 0, i), weapon(a, 5.5, i), people(b, 1, 1, i), ...crowd(c, 4, i, 0.5, 'gnome')],
    robbery: (a, b, c, i) => [{ kind: 'foe', type: 'raccoon', x: a, y: -2.4, sec: 0.9, share: 0 }, random(r) < 0.5 ? people(a, 0, 1.5, i) : weapon(a, 0, i), people(b, 1, 1, i), ...crowd(c, 3, i, 0.5)],
    rest: (a, b, c, i) => [people(a, 0, 0.8, i)],
  };
  const base = ['versus', 'guard', 'tease', 'stampede', 'arms', 'three'];
  if (def.foes.includes('wardrobe')) base.push('cupboard', 'cupboard');
  if (def.foes.includes('raccoon')) base.push('robbery', 'robbery');
  if (st.id !== 'home') base.push('heap'); else base.splice(base.indexOf('tease'), 1);
  let bag = [], dist = 34, prev = '';
  const special1 = int(r, 2, 4), special2 = k >= 3 ? int(r, 6, n - 2) : -1;
  for (let i = 0; i < n; i++) {
    let name;
    if (i === 0) name = 'versus'; else if (!short && (i === special1 || i === special2)) name = 'someone'; else if (!short && i === Math.floor(n / 2) + 1) name = 'rest';
    else { if (!bag.length) bag = shuffle(r, base); name = bag.pop(); if (name === prev && bag.length) { const t = name; name = bag.pop(); bag.unshift(t); } }
    if (s.mode === 'duel' && (name === 'heap')) name = 'three';
    prev = name;
    let [a, b, c] = shuffle(r, L);
    let things = P[name](a, b, c, i);
    if (st.id === 'works' && i % 4 === 2 && i < n - 1) out.pending = true;
    if (st.id === 'market') for (const th of things) if (th.kind === 'crate' && th.type !== 'junk' && random(r) < 0.3) th.tag = true;
    rows.push({ i, at: dist, things, name });
    dist += gap * (name === 'rest' ? 0.7 : 1) + (['guard', 'tease', 'cupboard'].includes(name) ? 3 : 0);
  }
  // Road works: one lane is shut for a stretch, what stood there moves over.
  if (st.id === 'works') {
    out.block = []; delete out.pending;
    for (let i = 2; i < n - 1; i += 3) {
      const lane = pick(r, L), at = rows[i].at - gap * 0.45, len = gap * 1.9;
      out.block.push({ lane, at, len });
      for (const row of rows) { if (row.at < at - 6 || row.at > at + len) continue; const free = L.filter((l) => l !== lane); let bump = 0; for (const th of row.things) if (Math.round(th.x) === lane) { if (th.kind === 'foe' && !['wardrobe', 'raccoon'].includes(th.type)) { th.gone = true; continue; } const to = free[(row.i + bump) % 2]; th.x = th.x - lane + to; th.lane = to; th.y += 5; bump++; } row.things = row.things.filter((th) => !th.gone); }
    }
  }
  if (st.id === 'tram') { out.trams = []; for (let i = 1; i < n; i += 3) out.trams.push({ at: rows[i].at - 30 + random(r) * 12, lane: pick(r, L) }); }
  if (st.id === 'wind') { out.gusts = []; for (let i = 1; i < n; i += 2) out.gusts.push({ at: rows[i].at - 24 + random(r) * 8, dir: random(r) < 0.5 ? -1 : 1 }); }
  out.len = dist - gap + 6;
  return out;
}

/** The first street is laid out by hand: it teaches one thing after the other and ends with a fight you should win. */
export function tutorialRows(s, st, r) {
  st.speed = 5.6;
  const c = (type, x, y, sec, share, what = null) => ({ kind: 'crate', type, what, x, lane: x, y, sec, share });
  const g = (x, y, n) => Array.from({ length: n }, (_, j) => ({ kind: 'foe', type: 'gnome', x: x + ((j % 3) - 1) * 0.26, y: y + Math.floor(j / 3) * 1.1, sec: 0.13, share: 0.045, to: null }));
  const [w1, w2] = shuffle(r, ['tennis', 'toast', 'blow', 'spray'].filter((w) => w !== STARTERS[s.starter]?.weapon));
  const f = random(r) < 0.5 ? 1 : -1;
  const list = [
    [20, 1, [c('people', 0, 0, 2.4, 4)]],
    [46, 5, [c('people', f, 0, 2.6, 0.8), ...g(-f, 2, 3)]],
    [74, 9, [c('people', -f, 0, 3.6, 0.5), c('weapon', f, 0, 3.6, 0, w1)]],
    [104, 11, [c('junk', 0, 0, 0.8, 0, 'mattress'), c('people', f, 1, 3.2, 0.25), ...g(-f, 3, 6)]],
    [134, 14, [...g(0, 0, 9), ...g(f, 3, 6), c('people', -f, 2, 3, 0.25)]],
    [164, 17, [c('weapon', -f, 0, 3.6, 0, w2), c('people', f, 0, 3.4, 0.3), ...g(0, 4, 5)]],
    [194, 20, [c('junk', f, 0, 0.8, 0, 'dog'), c('people', f, 4, 3.2, 0.3), c('people', -f, 1, 3.2, 0.25)]],
  ];
  return { rows: list.map(([at, people, things], i) => ({ i, at, things, people, name: 'taught' })), len: 198, found: [w1, w2, 'cork'], trams: [], gusts: [] };
}
