import test from 'node:test';
import { survives } from './helpers.js';
for (const id of ['tram', 'works']) test(`careful feet get through ${id} with most of the crew`, () => survives(id));
