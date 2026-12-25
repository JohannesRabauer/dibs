import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/js/rules.js';
import { makeBot } from '../tools/bots.js';
const play = (seed, n0, a = 0.7, b = 0.7) => { const s = R.newDuel({ seed }), bots = [makeBot({ skill: a, me: 0, seed: n0 + 5 }), makeBot({ skill: b, me: 1, seed: n0 + 61 })]; let n = 0; while (s.phase !== 'over' && n++ < 60 * 60 * 14) { if (s.phase === 'choose') R.nextRound(s); R.step(s, [bots[0](s), bots[1](s)]); } return s; };
test('a duel always ends, best of three, and neither side is favoured', () => {
  let one = 0; for (let i = 0; i < 16; i++) { const s = play('duel' + i, i); assert.equal(s.phase, 'over'); assert.equal(Math.max(...s.wins), 2); one += s.wins[0] === 2; }
  assert.ok(one >= 4 && one <= 12, `player one won ${one} of 16`);
});
test('the front crew chooses, only the rest reaches the crew behind', () => {
  const s = R.newDuel({ seed: 'front' }); let early = 0;
  for (let i = 0; i < 1500; i++) { R.step(s, [{ lane: -1 }, { lane: 1 }]); const front = s.crews[0].y > s.crews[1].y ? 0 : 1; for (const e of s.ev) if (e.t === 'open' && e.c !== front && e.y > s.crews[front].y) early++; }
  assert.equal(early, 0);
});
test('the better player usually wins the duel', () => { let won = 0; for (let i = 0; i < 10; i++) won += play('skill' + i, i, i % 2 ? 0.9 : 0.1, i % 2 ? 0.1 : 0.9).wins[i % 2 ? 0 : 1] === 2; assert.ok(won >= 7, `${won} of 10`); });
