import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/js/rules.js';
import { WEAPONS, RING, beatenBy, PEOPLE, COMBOS } from '../public/js/content.js';
import { makeBot } from '../tools/bots.js';
import { jump, run } from './helpers.js';
const still = () => ({ lane: 0, dibs: false });

test('the same seed and input give the same night', () => {
  const go = () => { const s = R.newNight({ seed: 'x' }), b = makeBot({ seed: 4 }); for (let i = 0; i < 5000; i++) R.step(s, [b(s)]); return JSON.stringify(s); };
  assert.equal(go(), go());
});
test('a saved night goes on exactly as it would have', () => {
  const s = jump(2, { crew: { n: 180 } }); for (let i = 0; i < 900; i++) R.step(s, [still()]);
  const copy = R.clone(s); for (let i = 0; i < 1500; i++) { R.step(s, [still()]); R.step(copy, [still()]); }
  assert.deepEqual(JSON.parse(JSON.stringify(s)), JSON.parse(JSON.stringify(copy)));
});
test('what passes you lands on his cart, what you open does not', () => {
  const s = R.newNight({ seed: 'c' }); run(s, makeBot({ skill: 0.8, seed: 2 }), (q) => q.phase !== 'street');
  const left = s.cart.people + s.cart.weapons.length; assert.ok(left > 0); assert.equal(s.dealer.own + s.cart.people + Math.round(s.cart.lost / 2), s.dealer.max);
});
test('leaving a weapon arms the Dealer with that weapon', () => {
  const s = jump(1); s.things = [{ kind: 'crate', type: 'weapon', what: 'spray', id: 999, x: 1, y: -3.9, hp: 9, max: 9, n: 0, flash: 0 }];
  R.step(s, [still()]); assert.deepEqual(s.cart.weapons, [{ id: 'spray', lv: 1 }]); assert.equal(R.preview(s).weapons[0].id, 'spray');
});
test('beating him brings back what he had, with friends', () => {
  const s = jump(1, { crew: { n: 500 } }); s.cart.people = 40; s.things = []; s.street.rows = []; s.street.dist = s.street.len + 1;
  run(s, still, (q) => q.phase === 'fight'); const n = s.crews[0].n, lost = s.cart.lost; R.hitDealer(s, 1e9, s.crews[0]);
  assert.equal(s.phase, 'loot'); assert.equal(s.crews[0].n, n + 40 * R.LOOT + lost);
});
test('weapons jam each other in one ring', () => {
  assert.equal(RING.length, 6); for (const [i, w] of RING.entries()) { assert.equal(WEAPONS[w].beats, RING[(i + 1) % 6]); assert.equal(beatenBy(RING[(i + 1) % 6]), w); }
});
test('jamming his weapon lowers the odds, being jammed raises them', () => {
  const odds = (his) => { const s = jump(2, { crew: { n: 200, weapons: [{ id: 'cork', lv: 2, cool: 0 }] } }); s.cart.weapons = [{ id: his, lv: 1 }]; return R.odds(s); };
  assert.ok(odds('vac') < odds('tennis')); assert.ok(odds('toast') > odds('tennis'));
});
test('every person you leave him raises the odds', () => { const s = jump(2, { crew: { n: 200 } }), a = R.odds(s); s.cart.people = 60; assert.ok(R.odds(s) > a); });
test('two hands: the weakest weapon goes to the Dealer when a third is opened', () => {
  const s = jump(1); R.addWeapon(s, s.crews[0], 'toast', 3); const gone = R.addWeapon(s, s.crews[0], 'vac'); assert.equal(gone.id, 'cork'); assert.equal(s.crews[0].weapons.length, 2);
  s.crews[0].specials.push('porter'); assert.equal(R.addWeapon(s, s.crews[0], 'blow'), null);
});
test('every combination is found when both weapons are there', () => {
  for (const [k, [a, b]] of Object.entries(COMBOS)) { const s = jump(1); s.crews[0].weapons = [{ id: a, lv: 1, cool: 0 }]; R.addWeapon(s, s.crews[0], b); assert.ok(s.stats.combos[k], k); }
});
test('a shout at the right moment opens a crate clean and comes back sooner', () => {
  const s = jump(1, { crew: { n: 40 } }); s.things = [{ kind: 'crate', type: 'people', what: null, id: 9, x: 0, y: 15, hp: 30, max: 90, n: 10, flash: 0 }];
  R.step(s, [{ lane: 0, dibs: true }]); assert.equal(s.crews[0].n, 52); assert.ok(s.crews[0].dibs > 0.4 && s.crews[0].dibs < 0.6);
});
test('a shout stops him while he winds up', () => {
  const s = jump(1, { crew: { n: 60 } }); s.things = []; s.street.rows = []; s.street.dist = s.street.len + 1; run(s, still, (q) => q.phase === 'fight');
  assert.ok(run(s, (q) => ({ lane: Math.round(q.dealer.x), dibs: q.dealer.state === 'windup' }), (q) => q.stats.interrupts > 0 || q.phase !== 'fight')); assert.ok(s.stats.interrupts > 0);
});
test('losing on purpose never gives a weaker last fight', () => {
  const none = R.ghostFor(R.newNight()), weak = R.ghostFor(R.newNight({ ghost: { n: 3, weapons: [{ id: 'cork', lv: 1 }], specials: [] } }));
  assert.ok(weak.n >= none.n); assert.ok(weak.weapons[0].lv >= 2); assert.ok(R.ghostFor(R.newNight({ ghost: { n: 1e9, weapons: [{ id: 'cork', lv: 40 }], specials: [] } })).n <= PEOPLE[5] * 6);
});
test('one thrown night does not replace a strong old crew', () => {
  const strong = { n: 50000, weapons: [{ id: 'cork', lv: 5 }], specials: [] }, bad = { n: 30, weapons: [{ id: 'cork', lv: 1 }], specials: [] }, a = R.nextGhost(strong, bad);
  assert.equal(a.fresh, false); assert.equal(a.ghost.n, 46000); assert.equal(R.nextGhost(bad, strong).ghost, strong); assert.equal(R.nextGhost(null, bad).ghost, bad);
});
test('harder nights: junk sticks for one more street and no longer', () => {
  const s = jump(1, { opts: { night: 2 } }), next = () => { s.phase = 'choose'; s.offer = { weapons: [], streets: ['tram'] }; R.chooseStreet(s, 0); };
  s.crews[0].junk = ['dog']; next(); assert.deepEqual(s.crews[0].junk, ['dog']); next(); assert.deepEqual(s.crews[0].junk, []);
});
test('the daily run lays out the same streets for everyone', () => {
  const a = R.newNight({ seed: '2027-01-01', daily: true }), b = R.newNight({ seed: '2027-01-01', daily: true }), c = R.newNight({ seed: '2027-01-02', daily: true });
  assert.deepEqual(a.street.rows, b.street.rows); assert.notDeepEqual(a.street, c.street);
});
test('nothing opens in a lane closed by road works', () => {
  const s = jump(2, { id: 'works', crew: { n: 200 } }); let saw = false;
  for (let i = 0; i < 60 * 60 && s.phase === 'street'; i++) { const shut = R.closedLane(s, 0); if (shut != null) saw = true; R.step(s, [{ lane: shut ?? 0, dibs: false }]); const now = R.closedLane(s, 0); if (now != null) assert.notEqual(s.crews[0].lane, now); }
  assert.ok(saw);
});
test('nobody gets junk by accident: the sprinkler leaves it alone in the next lane', () => {
  const s = jump(1, { crew: { n: 60, weapons: [{ id: 'spray', lv: 3, cool: 0 }] } }), junk = (x, id) => ({ kind: 'crate', type: 'junk', what: 'dog', id, x, y: 9, hp: 5, max: 5, n: 0, flash: 0 });
  s.street.rows = []; s.things = [junk(1, 901)]; run(s, still, (q) => !q.things.length); assert.deepEqual(s.crews[0].junk, []); assert.deepEqual(s.cart.junk, ['dog']);
  const q = jump(1, { crew: { n: 60 } }); q.street.rows = []; q.things = [junk(0, 902)]; run(q, still, (z) => !z.things.length); assert.deepEqual(q.crews[0].junk, ['dog']);
});
test('the pickpocket never leaves him with the same weapon twice', () => {
  const s = jump(5, { id: 'home', crew: { n: 9000, specials: ['thief'], weapons: [{ id: 'cork', lv: 4, cool: 0 }, { id: 'tennis', lv: 2, cool: 0 }] } });
  s.street.rows = []; s.things = []; s.cart.weapons = [{ id: 'vac', lv: 9 }]; s.street.dist = s.street.len + 1; run(s, still, (q) => q.phase === 'parade');
  const ids = s.dealer.weapons.map((w) => w.id); assert.equal(new Set(ids).size, ids.length); assert.ok(s.crews[0].weapons.some((w) => w.id === 'vac'));
});
