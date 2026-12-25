// node tools/sim.js plan=thinker,people n=40 skill=0.8 night=0 log=1
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { makeBot, playNight, PLANS } from './bots.js';
import * as R from '../public/js/rules.js';
if (isMainThread) {
  const o = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
  const plans = o.plan ? o.plan.split(',') : PLANS, n = Number(o.n) || 30; const jobs = plans.map((p) => ({ p, ...o, n }));
  const out = []; const run = async () => { while (jobs.length) { const j = jobs.shift(); out.push(await new Promise((r, f) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: j }); w.on('message', r); w.on('error', f); })); } };
  await Promise.all(Array.from({ length: 6 }, run));
  for (const x of out.sort((a, b) => plans.indexOf(a.p) - plans.indexOf(b.p))) { console.log(`${x.p.padEnd(9)} win ${String(Math.round(x.win * 100)).padStart(3)}%  fights won, mean ${x.mean.toFixed(1)}  score ${x.score}  min ${x.min.toFixed(1)}  reach ${x.reach.join(' ')}`); for (const l of x.lines) console.log('   ', l); }
} else {
  const { p, n, skill = 0.8, night = 0, starter = 'cork', log } = workerData, reach = [0, 0, 0, 0, 0, 0, 0], sc = [], agg = {}; let win = 0, min = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    let dead; const s = playNight({ seed: `sim${i}`, night: Number(night), starter }, makeBot({ plan: p, skill: Number(skill), seed: i + 1 }), p, { log: (q) => { const a = agg[q.k] ||= { n: [], o: [], might: [], loot: [], fell: [], t: [], op: [], le: [], ft: [], hit: [] }; a.n.push(q.crews[0].n); a.o.push(q.last.odds); a.might.push(R.might(q.crews[0])); a.loot.push(q.last.people); a.fell.push(q.last.fell); a.t.push(q.t); a.ft.push(q.last.time); a.hit.push(q.last.hit); a.op.push(q.street.opened || 0); a.le.push(q.street.left || 0); } });
    if (s.won) win++; sum += s.stats.beaten; min += s.t / 60; sc.push(s.score); reach[s.stats.beaten]++; dead = s;
    if (log === '2') agg['x' + i] = `${dead.k} ${dead.phase} n=${dead.crews[0].n} odds=${dead.dealer?.odds} d=${dead.dealer?.n}/${dead.dealer?.max} ${dead.streets.at(-1)} dist ${Math.round(dead.street.dist)}/${Math.round(dead.street.len)} ${JSON.stringify(dead.dealer?.weapons || dead.cart.weapons)}`;
  }
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const lines = log ? Object.entries(agg).map(([k, a]) => typeof a === 'string' ? a : `street ${+k + 1}: ${a.n.length} people ${med(a.n)} might ${med(a.might).toFixed(1)} odds ${med(a.o).toFixed(2)} loot ${med(a.loot)} fell ${med(a.fell)} hit ${med(a.hit)} fight ${med(a.ft).toFixed(0)}s  open ${med(a.op)} left ${med(a.le)} at ${(med(a.t) / 60).toFixed(1)}`) : [];
  parentPort.postMessage({ p, win: win / n, mean: sum / n, score: med(sc), min: min / n, reach, lines });
}
