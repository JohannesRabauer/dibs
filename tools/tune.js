// Looks for a better thinker: random steps, same nights for everyone. node tools/tune.js secs=55 n=24 skill=0.7
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { makeBot, playNight, P } from './bots.js';
if (isMainThread) {
  const o = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), secs = Number(o.secs) || 55, n = Number(o.n) || 24, t0 = Date.now(), pool = Array.from({ length: 8 }, () => new Worker(fileURLToPath(import.meta.url)));
  const run = (p, from) => Promise.all(pool.map((w, k) => new Promise((r) => { w.once('message', r); w.postMessage({ p, from: from + k, n, skill: Number(o.skill) || 0.7 }); }))).then((a) => a.reduce((x, y) => x + y, 0) / n);
  let best = { ...P }, v = await run(best, 0); console.log('start', v.toFixed(2));
  while ((Date.now() - t0) / 1000 < secs) { const c = { ...best }; for (const k of Object.keys(c)) if (Math.random() < 0.35) c[k] = Math.max(0, +(c[k] * (0.55 + Math.random() * 0.95) + (Math.random() - 0.5) * 0.1).toFixed(3)); const x = await run(c, 0); if (x > v) { v = x; best = c; console.log(v.toFixed(2), JSON.stringify(best)); } }
  process.exit(0);
} else parentPort.on('message', ({ p, from, n, skill }) => { Object.assign(P, p); let sum = 0; for (let i = from; i < n; i += 8) { const s = playNight({ seed: `tune${i}` }, makeBot({ plan: 'thinker', skill, seed: i + 1 }), 'thinker'); sum += s.stats.beaten + (s.won ? 2 : 0) + Math.log10(1 + s.stats.maxPeople) * 0.1; } parentPort.postMessage(sum); });
