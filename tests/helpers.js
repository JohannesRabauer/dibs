import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/js/rules.js';
import { PEOPLE, MIGHT } from '../public/js/content.js';
import { makeBot, playNight } from '../tools/bots.js';
export const jump = (k, { id, opts = {}, crew } = {}) => { const s = R.newNight({ seed: 'jump', ...opts }); s.k = k; while (s.streets.length <= k) s.streets.push('tram'); if (id) s.streets[k] = id; Object.assign(s.crews[0], crew); R.startStreet(s); return s; };
export const run = (s, bot, until, max = 60 * 240) => { let i = 0; while (!until(s) && i++ < max) R.step(s, [bot(s)]); return i < max; };
export const nights = (plan, n, skill = 0.7, opts = {}) => Array.from({ length: n }, (_, i) => playNight({ seed: `t${i}`, ...opts }, makeBot({ plan, skill, seed: i + 3 }), plan));
export const share = (list) => list.filter((s) => s.won).length / list.length;
export const mean = (list, f) => list.reduce((a, s) => a + f(s), 0) / list.length;
/** A normal crew for street k: about the people and the weapons that game expects there, a bit less. */
export const normal = (k, part = 0.7) => { const n = Math.round(PEOPLE[k] * part), crew = { n, specials: [], weapons: [{ id: 'cork', lv: 1, cool: 0 }, { id: 'tennis', lv: 1, cool: 0 }] }; for (let i = 0; R.might(crew) < MIGHT[k] * 0.85; i++) crew.weapons[i % 2].lv++; return crew; };
/** A copy to think ahead with; the layout of the street never changes and is shared. */
const light = (s) => { const { rows, ...street } = s.street, q = R.clone({ ...s, street, ev: [] }); q.street.rows = rows; return q; };
/** Someone careful: tries every lane a few seconds ahead with the real rules and takes the one that costs least. */
export const careful = (ahead = 140, every = 20) => { let wait = 0, lane = 0; return (s) => { if (wait-- > 0) return { lane, dibs: false }; wait = every; let best = 1e9;
  for (const l of [lane, 0, -1, 1]) { const q = light(s), n = q.crews[0].n; for (let i = 0; i < ahead && q.phase === 'street'; i++) R.step(q, [{ lane: l, dibs: false }]); const cost = (n - q.crews[0].n) / Math.max(1, n) + (l === lane ? 0 : 0.002); if (cost < best) { best = cost; lane = l; } }
  return { lane, dibs: false }; }; };
export function survives(id, seeds = 4) {
  for (let i = 0; i < seeds; i++) {
    const k = id === 'home' ? 5 : 1 + i % 4, s = jump(k, { id, opts: { seed: `s${i + 1}`, night: (i + 1) % 6 }, crew: normal(k) }), n = s.crews[0].n;
    assert.ok(run(s, careful(), (q) => q.phase !== 'street')); assert.ok(s.phase === 'parade' && s.crews[0].n > n * 0.55, `${id}, seed ${i + 1}: ${s.crews[0].n} of ${n}`);
  }
}
// The thinker stands at 4 fights and half the nights or more (plans.test.js). Every simple rule has to stay clearly below.
export const dull = (p, n = 16) => test(`always "${p}" is a bad plan`, () => { const l = nights(p, n), f = mean(l, (s) => s.stats.beaten); assert.ok(f < 3.8 && share(l) <= 0.45, `${f} fights, wins ${share(l)}`); });
