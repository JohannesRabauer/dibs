// Goals teach the tricks of the Dealer. Most of them bring something new to the street.
import { START_POOL, NIGHTS, ZONES } from './content.js';
export const GOALS = [
  { id: 'first', gives: 'granny', icon: ['heroFront', 'granny'] }, { id: 'jam', gives: 'umbrella', icon: ['weapon', 'umbrella'] }, { id: 'double', gives: 'kid', icon: ['heroFront', 'kid'] },
  { id: 'junk', gives: 'hill', icon: ['prop', 0] }, { id: 'clean', gives: 'party', icon: ['weapon', 'party'] }, { id: 'brave', gives: 'gardener', icon: ['heroFront', 'gardener'] },
  { id: 'stop', gives: 'porter', icon: ['heroFront', 'porter'] }, { id: 'combo', gives: 'magpie', icon: ['heroFront', 'magpie'] }, { id: 'spotless', gives: 'honour', icon: ['mark', 'star'] },
  { id: 'win', gives: 'night', icon: ['mark', 'star'] }, { id: 'old', gives: 'honour', icon: ['mark', 'star'] }, { id: 'far', gives: 'honour', icon: ['mark', 'star'] },
];
/** Which goals this moment fulfils. combos: all found so far over all nights. */
export function reached(s, combos = {}) {
  const got = [], q = s.stats, l = s.phase === 'loot' ? s.last : null;
  if (l) { got.push('first'); if (l.hadJunk >= 2) got.push('junk'); if (l.jammed) got.push('jam'); if (l.odds >= ZONES[1]) got.push('brave'); if (s.k >= 2 && l.fell === 0) got.push('spotless'); if (l.ghost) { got.push('win'); if (s.ghost) got.push('old'); } }
  if (q.doubles >= 5) got.push('double'); if (q.clean >= 12) got.push('clean'); if (q.interrupts >= 6) got.push('stop'); if (Object.keys({ ...combos, ...q.combos }).length >= 3) got.push('combo'); if (s.k >= 8) got.push('far');
  return got;
}
const has = (goals, gift) => GOALS.some((g) => g.gives === gift && goals[g.id]);
export const starters = (goals) => ['cork', 'granny', 'kid', 'gardener', 'porter', 'magpie'].filter((x) => x === 'cork' || has(goals, x));
export const pool = (goals) => [...START_POOL, ...(has(goals, 'hill') ? ['hill'] : [])];
export const extras = (goals) => ['umbrella', 'party'].filter((x) => has(goals, x));
export const topNight = (wins) => Math.min(NIGHTS, wins);
