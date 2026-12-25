import test from 'node:test'; import assert from 'node:assert/strict'; import { wins } from './helpers.js';
for (const plan of ['fight', 'still']) test(`one-track plan "${plan}" falls well behind`, () => { const lazy = wins(12, 0.9, plan), good = wins(12, 0.9); assert.ok(good - lazy > 0.25, `${plan} ${lazy}, thinking ${good}`); });
