import test from 'node:test';
import assert from 'node:assert/strict';
import { nights, mean } from './helpers.js';
test('a beginner usually gets to the second fight', () => { const l = nights('casual', 20, 0.15); assert.ok(l.filter((s) => s.k >= 1).length >= 17); assert.ok(mean(l, (s) => s.stats.beaten) >= 1); });
