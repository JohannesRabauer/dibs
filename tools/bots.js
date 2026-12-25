// Players without eyes on a screen. They only use what a person can see: numbers, positions, marked zones.
import * as R from '../public/js/rules.js';
/** Danger and worth of being at x when passing thing t. */
function worth(s, p, t, x) {
  const eta = Math.max(0, (t.d - s.d) / (s.speed + (t.go ? t.sp : 0))), tx = t.m ? t.x + Math.sin((s.t + eta) * t.m.sp + t.m.ph) * t.m.amp : t.x, off = Math.abs(x - tx);
  if (t.k === 'coin') return off < 0.6 ? p.v * 0.012 + 0.3 : 0;
  if (t.k === 'gate') { if (off > t.w + 0.1) return 0; return t.op === '+' ? t.n : t.op === '-' ? -t.n : t.op === '×' ? p.v * (t.n - 1) : t.op === '÷' ? -p.v / 2 : p.v * 0.16; }
  if (t.k === 'foe') return off > (t.r ?? 0.4) + 0.55 ? 0 : R.beats(p, t) ? off < 0.6 ? t.v * 0.12 + 1 : 0 : -p.v * 0.3 - 5;
  if (t.k === 'spikes') return off > t.w + 0.2 || Math.sin((s.t + eta) * t.sp + t.ph) < 0 ? 0 : -p.v * 0.25 - 5;
  const smash = t.k === 'wall' && (p.age === 5 || p.giant > 1), reach = t.k === 'wall' ? t.w + 0.5 : t.k === 'bar' ? Math.abs(Math.cos((s.t + eta) * t.sp + t.ph)) * t.len + 0.65 : t.r + 0.55;
  return smash || off > reach ? 0 : -p.v * 0.25 - 5;
}
const holeAt = (s, d, x) => !s.floor.some((f) => d >= f.a && d <= f.b && x >= f.x0 + 0.15 && x <= f.x1 - 0.15);
/** skill 0..1: how often it looks, how far, how exactly it steers. `plan` picks a one-track mind. */
export function bot({ skill = 0.9, plan = 'think', taps = 0, rnd = Math.random } = {}) {
  let next = 0, goal = 0;
  return (s, p) => {
    if (s.t >= next) {
      next = s.t + 0.06 + (1 - skill) * 0.32;
      if (s.phase === 'boss') { const b = s.boss, W = s.W; if (b.state === 'windup' && b.wind - b.st > 0.16 + (1 - skill) * 0.4) goal = b.zone === 'left' ? 0.9 : b.zone === 'right' ? -0.9 : b.zone === 'mid' ? W * 0.75 * (p.x < 0 ? -1 : 1) : 0; if (rnd() < (1 - skill) * 0.1) goal = -goal; }
      else {
        let best = -1e9; const look = s.speed * (0.7 + skill * 0.9), near = s.things.filter((t) => !t.gone && t.d > s.d - 0.4 && t.d < s.d + look);
        for (let i = 0; i <= (taps ? 2 : 14); i++) {
          const x = taps ? (i - 1) * 0.64 * s.W : (i / 7 - 1) * (s.W - 0.35); let v = -Math.abs(x - p.x) * p.v * 0.004;
          for (const t of near) {
            const eta = Math.max(0.01, (t.d - s.d) / s.speed), can = eta * 5.6 + 0.15, there = Math.abs(x - p.x) <= can ? x : p.x + Math.sign(x - p.x) * can;
            let w = worth(s, p, t, there); if (plan === 'coins' && t.k === 'coin') w *= 60; if (plan === 'coins' && t.k === 'gate') w = 0; if (plan === 'gates' && t.k !== 'gate') w = 0; if (plan === 'fight' && t.k === 'foe') w = Math.abs(w); if (plan === 'still') w = 0;
            v += w * (1 - 0.45 * (t.d - s.d) / look);
          }
          if (plan !== 'gates' && plan !== 'still' && p.age !== 7) for (let k = 1; k <= 9; k++) { const dd = k * look / 9, can = dd / s.speed * 5.6 + 0.1, there = Math.abs(x - p.x) <= can ? x : p.x + Math.sign(x - p.x) * can; if (holeAt(s, s.d + dd, there)) v -= p.v * 0.3 * (1 - k / 14); }
          if (v > best) { best = v; goal = x; }
        }
        if (!taps) goal += (rnd() - 0.5) * (1 - skill) * 1.6;
      }
    }
    if (taps) goal = (Math.abs(goal) < 0.3 ? 0 : Math.sign(goal)) * 0.64 * s.W; // only the three lanes a tap can reach
    const e = goal - p.x; return Math.abs(e) < 0.08 ? 0 : Math.max(-1, Math.min(1, e * 4));
  };
}
export function play(opts, bots, max = 240) {
  const s = R.newRun(opts); while (s.t < max && !['won', 'lost'].includes(s.phase)) { s.events.length = 0; R.step(s, s.players.map((p, i) => bots[i](s, p))); if (opts.watch) opts.watch(s); } return s;
}
/** One career: replays lost levels, spends coins like a person would. */
export function career(seed, skill, levels = 20, tries = 60) {
  let L = 1, coins = 0, up = {}, lost = {}, time = 0;
  for (let i = 0; i < tries && L <= levels; i++) {
    const s = play({ level: L, seed: `${seed}${L}.${i}`, up }, [bot({ skill })]); coins += s.players[0].coins; time += s.t;
    if (s.phase === 'won') L++; else lost[L] = (lost[L] ?? 0) + 1;
    for (;;) { const b = R.UPGRADES.filter((u) => (up[u.id] ?? 0) < u.max).sort((a, c) => R.price(a.id, up[a.id] ?? 0) - R.price(c.id, up[c.id] ?? 0))[0]; if (!b || R.price(b.id, up[b.id] ?? 0) > coins) break; coins -= R.price(b.id, up[b.id] ?? 0); up[b.id] = (up[b.id] ?? 0) + 1; }
  }
  return { L, up, lost, time };
}
