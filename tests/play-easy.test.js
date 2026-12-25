import test from 'node:test'; import assert from 'node:assert/strict'; import { wins } from './helpers.js';
test('a beginner wins the first levels and struggles later', () => { assert.ok(wins(1, 0.25) >= 0.7); assert.ok(wins(3, 0.25) >= 0.6); assert.ok(wins(20, 0.25) <= 0.5); });
test('a good player can win any level', () => { for (const level of [5, 12, 25]) assert.ok(wins(level, 0.95) >= 0.8, `level ${level}`); });
