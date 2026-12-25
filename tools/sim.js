// npm run sim: how often each way of playing wins, level by level.
import { bot, play, career } from './bots.js';
const N = 40, row = (name, o, up = () => ({})) => console.log(name.padEnd(10), [1, 2, 3, 5, 8, 12, 20, 40].map((level) => { let won = 0, t = 0, v = 0; for (let i = 0; i < N; i++) { const s = play({ level, seed: `s${i}`, up: up(level) }, [bot(o)]); won += s.phase === 'won'; t += s.t; v += s.players[0].v / s.ref; } return `L${level} ${Math.round(100 * won / N)}% ${Math.round(t / N)}s v${(v / N).toFixed(1)}`; }).join(' | '));
const earned = (L) => ({ start: Math.min(20, L >> 1), tough: Math.min(10, L >> 1), hit: Math.min(15, L >> 1), coins: Math.min(10, L >> 1) });
const ALL = { taps: () => row('taps+up', { skill: 0.95, taps: 1 }, earned), tapsokay: () => row('taps okay', { skill: 0.6, taps: 1 }, earned), good: () => row('good', { skill: 0.95 }), goodup: () => row('good+up', { skill: 0.95 }, earned), okay: () => row('okay+up', { skill: 0.6 }, earned), begin: () => row('begin+up', { skill: 0.25 }, earned) };
for (const plan of ['gates', 'coins', 'fight', 'still']) ALL[plan] = () => row(plan, { skill: 0.9, plan }, earned);
for (const k of [0.9, 0.6, 0.3]) ALL[`career${k}`] = () => console.log('career', k, JSON.stringify(career('c', k, 20, 50)));
const pickOnly = process.argv.slice(2); for (const k of Object.keys(ALL)) if (!pickOnly.length || pickOnly.includes(k)) ALL[k]();
