import test from 'node:test';
import assert from 'node:assert/strict';
import { nights, share, mean } from './helpers.js';
const fights = (l) => mean(l, (s) => s.stats.beaten);
test('thinking about the Dealer wins most nights, not all', () => { const l = nights('thinker', 24); assert.ok(share(l) >= 0.5 && share(l) <= 0.95, `wins ${share(l)}`); assert.ok(fights(l) >= 4, `${fights(l)} fights`); });
