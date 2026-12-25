import * as R from '../public/js/rules.js'; import { bot, play } from '../tools/bots.js'; import { hash, random } from '../public/js/rng.js';
export const dice = (seed) => { const o = { rng: hash(seed) }; return () => random(o); };
export const earned = (L) => ({ start: Math.min(20, L >> 1), tough: Math.min(10, L >> 1), hit: Math.min(15, L >> 1) });
/** How many of n runs of a level are won. */
export function wins(level, skill, plan = 'think', n = 30, up = earned(level)) { let w = 0; for (let i = 0; i < n; i++) w += play({ level, seed: `t${i}`, up }, [bot({ skill, plan, rnd: dice(`${plan}${i}`) })]).phase === 'won'; return w / n; }
export { R, bot, play };
