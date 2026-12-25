import test from 'node:test'; import assert from 'node:assert/strict'; import { wins } from './helpers.js';
test('upgrades help', () => { assert.ok(wins(20, 0.6) > wins(20, 0.6, 'think', 30, {}) + 0.15); });
