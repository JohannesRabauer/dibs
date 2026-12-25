// Players made of code. They see what a person sees and share the same hands: only their plans differ.
import * as R from '../public/js/rules.js';
import { WEAPONS, FOES, LEVEL, JUNK } from '../public/js/content.js';

const LANES = [-1, 0, 1];
export const PLANS = ['thinker', 'biggest', 'people', 'weapons', 'all', 'nothing', 'casual'];
const near = (th, l, w = 0.55) => Math.abs((th.to != null && th.y < 22 ? th.to : (th.sx ?? th.x)) - l) < w;

/** What the thinker cares about, found by tools/tune.js. */
export const P = { g0: 0.93, g1: 0.45, pw: 3.9, when: 0.3, safe: 0.6, leave: 0.05, grab: 1.425, junk: 0.585, sp: 1.045, ww: 2.6, threat: 0.291, gift: 0.29, wleave: 0.35 };
/** What opening this crate is worth to the plan. Zero or less: better not. */
function worth(plan, s, c, th, odds, left) {
  const st = s.street, n = th.n / Math.max(4, c.n);
  if (plan === 'nothing') return 0;
  if (plan === 'all') return th.type === 'junk' ? 0.2 : 1;
  if (plan === 'biggest') return th.hp / (st.people * st.power);
  if (plan === 'people') return th.type === 'people' || th.type === 'special' ? 1 + n : 0;
  if (plan === 'weapons') return th.type === 'weapon' ? 1.5 : 0;
  if (plan === 'casual') return th.type === 'junk' ? -0.2 : th.type === 'people' ? 0.8 + n : 1;
  // The thinker: more now while the street is young, more for later when the fight is safe.
  if (th.type === 'junk') return -P.junk;
  if (th.type === 'special') return P.sp;
  const grow = P.g0 + P.g1 * left;
  if (th.type === 'people') { let v = n * P.pw * grow * (th.tag ? 1.4 : 1); if (left < P.when) v *= odds < P.safe ? P.leave : P.grab; return v; }
  const own = c.weapons.find((w) => w.id === th.what), before = R.might(c), k = { ...c, weapons: c.weapons.map((w) => ({ ...w })) };
  if (own) k.weapons.find((w) => w.id === th.what).lv++; else { if (k.weapons.length >= R.slots(k)) k.weapons.splice(R.nextToGo(k), 1); k.weapons.push({ id: th.what, lv: 1 }); }
  let v = (R.might(k) / before - 1) * P.ww * grow;
  if (c.weapons.some((w) => WEAPONS[th.what].beats === w.id)) v += P.threat; // would jam mine
  if (c.weapons.some((w) => WEAPONS[w.id].beats === th.what)) v -= P.gift; // mine jams it: let him have it
  if (left < P.when && odds < P.safe) v -= P.wleave;
  return v;
}

export function makeBot({ plan = 'thinker', skill = 1, me = 0, seed = 1 } = {}) {
  let wait = 0, lane = 0, noise = seed * 9301 % 233280; const rnd = () => (noise = (noise * 9301 + 49297) % 233280) / 233280;
  const reaction = 0.3 - 0.18 * skill;
  return function bot(s) {
    const c = s.crews[me], out = { lane, dibs: false };
    if (s.phase === 'choose' || c.n <= 0) return out;
    wait -= R.DT; if (wait > 0) return out; wait = reaction * (0.7 + rnd() * 0.6);
    if (s.phase === 'parade') return out;
    const dps = R.damage(c), dir = c.dir || 1, w = R.width(c.n);
    if (s.phase === 'fight') { const o = fight(s, c, skill, rnd); lane = o.lane; return o; }
    if (s.phase === 'versus') {
      const f = s.crews[1 - me], inc = s.haz.find((h) => h.kind === 'throw' && h.from !== me && Math.abs(h.x - c.x) < 0.6);
      if (inc && rnd() < skill) lane = c.lane === 0 ? (rnd() < 0.5 ? 1 : -1) : 0; else if (rnd() < 0.6) lane = f.lane; else if (rnd() < 0.2) lane = LANES[Math.floor(rnd() * 3)];
      return { lane, dibs: c.dibs >= 1 && Math.abs(f.x - c.x) < 0.3 };
    }
    const duel = s.mode === 'duel', odds = duel ? 1 : R.odds(s, c), left = Math.max(0, 1 - s.street.dist / Math.max(1, s.street.len)), speed = s.street.speed;
    let best = -1e9, go = lane, shout = false;
    for (const l of LANES) {
      if (R.closedLane(s, c.y) === l) continue;
      let v = l === c.lane ? 0.12 : 0;
      const list = s.things.filter((th) => th.y > c.y + 0.3 && near(th, l)).sort((a, b) => a.y - b.y);
      let t = Math.abs(l - c.x) * 0.16, spent = 0;
      for (const th of list) {
        const arrive = (th.y - c.y) / (speed + (th.kind === 'foe' ? FOES[th.type].speed : 0)), inRange = Math.max(0, (th.y - c.y - 30) / speed), need = th.hp / dps;
        const from = Math.max(t + spent, inRange), can = from + need < arrive;
        if (th.kind === 'crate') { const k = worth(plan, s, c, th, odds, left); if (can) { v += k / (0.8 + from + need) * 2; } else if (k > 0) v += (from + need < arrive + 2.3 && c.dibs > 0.7 ? k * 0.5 : 0); spent += need; } else { spent += need; }
      }
      // Danger in the next moments, the same for every plan.
      let hurt = 0;
      for (const th of s.things) if (th.kind === 'foe' && th.type !== 'raccoon') { const x = th.to != null && th.y < 22 ? th.to : th.x, a = (th.y - c.y) / (speed + FOES[th.type].speed); if (a > -0.1 && a < 2.6 && Math.abs(x - l) < R.reach(c.n) + FOES[th.type].r + 0.05) hurt += th.bite * (a < 1.3 ? 1 : 0.4) * Math.min(1, th.hp * 2 / dps + 0.15 + (a < 0.8 ? 0.4 : 0)); }
      v -= hurt / Math.max(1, c.n) * (6 + 6 * skill);
      const tram = s.street.tram; if (tram && tram.lane === l && tram.y > c.y - 14 && tram.t > 0.9) v -= 4;
      v += (rnd() - 0.5) * 0.9 * (1 - skill);
      if (v > best) { best = v; go = l; }
    }
    const th = R.dibsTarget(s, c);
    if (c.dibs >= 1 && th && Math.abs(c.x - c.lane) < 0.1) {
      const pw = R.dibsPower(c);
      if (th.kind === 'crate' && worth(plan, s, c, th, odds, left) > 0 && th.hp <= pw && th.hp > pw * (0.25 + 0.4 * skill)) shout = true;
      else if (th.kind === 'foe' && th.y - c.y < 8 && s.things.filter((o) => o.kind === 'foe' && near(o, c.lane) && o.y < c.y + 10).length > 3) shout = true;
    }
    lane = go; return { lane, dibs: shout && rnd() < 0.4 + 0.6 * skill };
  };
}

function fight(s, c, skill, rnd) {
  const d = s.dealer, w = R.width(c.n); let best = -1e9, go = c.lane;
  for (const l of LANES) {
    const press = 0.35 + 0.5 * Math.min(1, c.n / Math.max(1, d.n)); let v = l === Math.round(d.x) ? press : c.weapons.every((x) => x.id === 'spray') ? 0.3 : 0; if (l === c.lane) v += 0.1;
    if (d.state === 'dizzy' && l === Math.round(d.x)) v += 1;
    for (const h of s.haz) {
      if (h.kind === 'pea') continue;
      if (h.miss == null) h.miss = rnd() < 0.05 + 0.6 * (1 - skill); if (h.miss) continue; // people overlook things
      const soon = h.kind === 'mark' ? h.t < 0.9 : h.t != null ? true : h.y > c.y && (h.y - c.y) / -h.v < 0.85; if (!soon) continue;
      if (h.kind === 'spray') { if (l !== h.gap) v -= 1.2; continue; }
      let x = h.x; if (h.vx) { const t = (h.y - c.y) / -h.v; x += h.vx * t; while (Math.abs(x) > 1.15) x = Math.sign(x) * 2.3 - x; }
      if (Math.abs(x - l) < h.half + w * 0.8) v -= 1.3 * Math.min(1, (h.half + w * 0.8 - Math.abs(x - l)) / 0.5);
    }
    for (const th of s.things) if (th.y > c.y - 0.5 && th.y < 9 && Math.abs(th.x - l) < R.reach(c.n) + 0.2) v -= th.bite / c.n * 5;
    v += (rnd() - 0.5) * 1.6 * (1 - skill);
    if (v > best) { best = v; go = l; }
  }
  return { lane: go, dibs: c.dibs >= 1 && Math.abs(d.x - c.x) < 0.45 && (d.state === 'windup' || (d.state === 'move' && rnd() < 0.02)) && rnd() < 0.3 + 0.7 * skill };
}

/** Picks after a fight. */
export function decide(s, plan) {
  const c = s.crews[0], list = s.offer.weapons; let k = -1, v = plan === 'nothing' ? 9 : R.might(c) * 1.02;
  list.forEach((w, i) => { const t = { ...c, weapons: c.weapons.map((x) => ({ ...x })) }, own = t.weapons.find((x) => x.id === w.id); if (own) own.lv = Math.max(own.lv + 1, w.lv); else { if (t.weapons.length >= R.slots(t)) t.weapons.splice(R.nextToGo(t), 1); t.weapons.push({ ...w }); } const m = R.might(t); if (m > v) { v = m; k = i; } });
  R.chooseWeapon(s, k); R.chooseStreet(s, s.offer.streets.length > 1 ? s.k % 2 : 0);
}
export function playNight(opts, bot, plan, { maxStreets = 6, log } = {}) {
  const s = R.newNight(opts); let steps = 0;
  while (s.phase !== 'over' && s.phase !== 'end' && steps++ < 60 * 60 * 20) {
    if (s.phase === 'choose') { log?.(s); if (s.k + 1 >= maxStreets) break; decide(s, plan); }
    R.step(s, [bot(s)]);
  }
  if (s.phase === 'end') log?.(s);
  return s;
}
