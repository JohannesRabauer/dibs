import test from 'node:test'; import assert from 'node:assert/strict'; import { wins } from './helpers.js';
for (const plan of ['coins', 'gates', 'fight', 'still']) test(`one-track plan "${plan}" falls well behind`, () => { const lazy = wins(12, 0.9, plan), good = wins(12, 0.9); assert.ok(good - lazy > 0.25, `${plan} ${lazy}, thinking ${good}`); });
test('upgrades help', () => { assert.ok(wins(20, 0.6) > wins(20, 0.6, 'think', 30, {}) + 0.15); });
