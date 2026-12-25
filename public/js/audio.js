// All sound is synthesised. Nothing plays before the first tap or key press.
let ctx = null, master, fx, band, noise, muted = false, timer = null, step = 0, nextAt = 0, mood = 'street', heat = 0;
const lastAt = {};
export function unlock() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; try { ctx = new AC(); } catch { return; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.75; const comp = ctx.createDynamicsCompressor(); master.connect(comp).connect(ctx.destination);
    fx = ctx.createGain(); fx.gain.value = 0.85; fx.connect(master); band = ctx.createGain(); band.gain.value = 0.3; band.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume(); music();
}
export function setMuted(m) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.75, ctx.currentTime, 0.02); }
export function rest(on) { if (ctx) on ? ctx.suspend() : ctx.resume(); }
export function setMood(m, h = 0) { mood = m; heat = h; }
const ok = (key, gap) => { if (!ctx || muted || ctx.state !== 'running') return false; if (key) { const now = ctx.currentTime; if (now - (lastAt[key] ?? -1) < gap) return false; lastAt[key] = now; } return true; };
function tone(f, dur, { type = 'triangle', vol = 0.2, to = f, delay = 0, out = fx, attack = 0.004 } = {}) { const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02); }
function hiss(dur, { f = 1200, to = f, q = 0.8, vol = 0.2, delay = 0, type = 'bandpass', out = fx } = {}) { const t = ctx.currentTime + delay, n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noise; n.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(b).connect(g).connect(out); n.start(t, Math.random() * 0.4); n.stop(t + dur + 0.02); }
/** A crowd shouting two syllables' worth of "dibs": a buzz through two moving formants. */
function voice(pitch, size, delay = 0) { const t = ctx.currentTime + delay; for (let i = 0; i < size; i++) { const o = ctx.createOscillator(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), g = ctx.createGain(), m = ctx.createGain(); o.type = 'sawtooth'; const p = pitch * (0.9 + i * 0.09); o.frequency.setValueAtTime(p * 0.9, t); o.frequency.linearRampToValueAtTime(p * 1.25, t + 0.07); o.frequency.linearRampToValueAtTime(p * 0.8, t + 0.3); a.type = b.type = 'bandpass'; a.Q.value = 5; b.Q.value = 9; a.frequency.setValueAtTime(260, t); a.frequency.linearRampToValueAtTime(430, t + 0.06); b.frequency.setValueAtTime(1500, t); b.frequency.linearRampToValueAtTime(2150, t + 0.07); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 / size ** 0.6, t + 0.025); g.gain.setValueAtTime(0.4 / size ** 0.6, t + 0.17); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.27); m.gain.value = 0.7; o.connect(a).connect(g); o.connect(b).connect(m).connect(g); g.connect(fx); o.start(t); o.stop(t + 0.32); } hiss(0.14, { f: 6500, vol: 0.13, delay: delay + 0.24, q: 1.5 }); }
const N = (n) => 220 * 2 ** (n / 12);
const FIRE = { cork: () => tone(520, 0.05, { to: 260, vol: 0.05, type: 'sine' }), toast: () => { tone(180, 0.09, { to: 420, vol: 0.09, type: 'square' }); }, tennis: () => tone(300, 0.07, { to: 170, vol: 0.1, type: 'sine' }), vac: () => tone(120, 0.08, { to: 190, vol: 0.05, type: 'sawtooth' }), blow: () => hiss(0.2, { f: 500, to: 900, vol: 0.05 }), spray: () => hiss(0.16, { f: 3800, to: 2600, vol: 0.04 }), party: () => { hiss(0.25, { f: 700, to: 90, vol: 0.3, type: 'lowpass' }); tone(110, 0.2, { to: 45, vol: 0.25 }); }, umbrella: () => tone(640, 0.05, { to: 900, vol: 0.05 }) };
export const sfx = {
  fire: (w) => ok('f' + w, 0.1) && FIRE[w]?.(),
  /** Rises as the number runs out. left: 0..1 */
  tick: (left) => ok('tick', 0.045) && tone(N(24 - Math.round(left * 19)), 0.05, { vol: 0.055, type: 'square' }),
  hit: () => ok('hit', 0.05) && hiss(0.03, { f: 1800, vol: 0.05 }),
  open: (type, clean) => { if (!ok('open', 0.05)) return; hiss(0.16, { f: 900, to: 220, vol: 0.32 }); hiss(0.05, { f: 2500, vol: 0.2, delay: 0.03 }); const up = clean ? 5 : 0; (type === 'weapon' ? [0, 7, 12, 19] : type === 'special' ? [0, 4, 7, 12, 16] : [0, 4, 7]).forEach((n, i) => tone(N(n + 12 + up), 0.22, { vol: 0.13, delay: 0.04 + i * 0.055 })); if (type === 'people' || type === 'special') for (let i = 0; i < 3; i++) voice(210 + i * 70, 1, 0.1 + i * 0.07); },
  junk: () => ok('junk', 0.1) && [7, 6, 5, 4].forEach((n, i) => tone(N(n - 5), 0.16, { vol: 0.13, type: 'sawtooth', delay: i * 0.1 })),
  took: (good) => { if (!ok('took', 0.08)) return; hiss(0.07, { f: 420, vol: 0.2 }); tone(140, 0.09, { to: 90, vol: 0.2 }); if (good) [3, 7].forEach((n, i) => tone(N(n - 12), 0.13, { vol: 0.1, type: 'square', delay: 0.07 + i * 0.09 })); },
  ko: () => ok('ko', 0.05) && (tone(420, 0.09, { to: 160, vol: 0.12 }), hiss(0.05, { f: 2400, vol: 0.12 })), bang: () => ok('bang', 0.07) && (hiss(0.28, { f: 1000, to: 90, vol: 0.32, type: 'lowpass' }), tone(130, 0.22, { to: 45, vol: 0.28 })),
  hurt: () => ok('hurt', 0.12) && (hiss(0.18, { f: 700, to: 250, vol: 0.3 }), tone(330, 0.22, { to: 120, vol: 0.18, type: 'square' })),
  dibs: (n) => ok('dibs', 0.1) && (voice(190, Math.min(5, 2 + Math.floor(Math.log10(n + 1)))), hiss(0.3, { f: 700, to: 2400, vol: 0.12 })), no: () => ok('no', 0.15) && tone(150, 0.08, { to: 120, vol: 0.12, type: 'square' }), ready: () => ok('ready', 0.5) && [12, 19].forEach((n, i) => tone(N(n), 0.1, { vol: 0.07, type: 'sine', delay: i * 0.06 })),
  parade: () => ok() && [0, 0, 3, -2, 0, 5].forEach((n, i) => tone(N(n - 12), 0.18, { vol: 0.2, type: 'square', delay: i * 0.16 })), item: (i) => ok() && (tone(N([0, 2, 3, 5, 7, 8, 10][i % 7]), 0.12, { vol: 0.13, type: 'square' }), hiss(0.05, { f: 500, vol: 0.2 })), fight: () => ok() && ([0, 7, 12].forEach((n) => tone(N(n - 12), 0.5, { vol: 0.14, type: 'sawtooth' })), hiss(0.3, { f: 400, vol: 0.3 })),
  wind: () => ok('wind', 0.2) && tone(240, 0.34, { to: 520, vol: 0.08, type: 'square' }), attack: () => ok('att', 0.1) && (hiss(0.16, { f: 1100, to: 400, vol: 0.2 }), tone(200, 0.12, { to: 90, vol: 0.18 })), stop: () => ok() && (tone(900, 0.35, { to: 140, vol: 0.18, type: 'square' }), [12, 16, 19, 24].forEach((n, i) => tone(N(n), 0.18, { vol: 0.1, delay: 0.1 + i * 0.05 }))), jam: () => ok('jam', 0.3) && [0, 1, 2].forEach((i) => hiss(0.05, { f: 300 + i * 120, vol: 0.25, delay: i * 0.07 })),
  win: () => ok() && (hiss(0.7, { f: 1600, to: 120, vol: 0.4, type: 'lowpass' }), [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(N(n + 7), 0.4, { vol: 0.14, delay: 0.15 + i * 0.08 })), [0, 1, 2, 3].forEach((i) => voice(180 + i * 60, 2, 0.6 + i * 0.13))), over: () => ok() && [7, 5, 3, 0, -5].forEach((n, i) => tone(N(n - 5), 0.36, { vol: 0.2, delay: i * 0.17, type: 'square' })),
  bell: () => ok() && [0, 0.18, 0.5, 0.68].forEach((d) => { tone(1320, 0.3, { vol: 0.14, type: 'sine', delay: d }); tone(2210, 0.2, { vol: 0.06, type: 'sine', delay: d }); }), gust: () => ok() && hiss(0.8, { f: 400, to: 1600, vol: 0.3, q: 1.5 }), boing: () => ok('boing', 0.2) && tone(180, 0.2, { to: 480, vol: 0.14, type: 'sine' }), dog: () => ok() && [0, 0.13].forEach((d) => tone(620, 0.08, { to: 330, vol: 0.18, type: 'sawtooth', delay: d })), hic: () => ok() && tone(420, 0.09, { to: 980, vol: 0.16, type: 'sine' }),
  goal: () => ok() && [7, 12, 16, 19, 24].forEach((n, i) => tone(N(n + 5), 0.28, { vol: 0.12, type: 'sine', delay: i * 0.07 })), click: () => ok() && tone(520, 0.05, { to: 660, vol: 0.09, type: 'sine' }), combo: () => ok() && [0, 7, 4, 12, 16].forEach((n, i) => tone(N(n + 12), 0.2, { vol: 0.12, type: 'square', delay: i * 0.06 })),
};
// A small street band: tuba, off-beat accordion and a clarinet. In a fight it hurries and turns minor.
const BASS = { street: [0, 7, 0, 7, 5, 0, 7, 2], fight: [0, 7, 0, 7, -4, 3, -5, 2] }, LEAD = { street: [12, null, 16, 19, 21, 19, 16, null, 17, 16, 14, null, 12, null, null, null, 16, null, 19, 24, 23, 21, 19, null, 17, 19, 14, null, 12, null, null, null], fight: [12, 12, 15, 12, 19, null, 18, 19, 20, 19, 15, null, 14, 11, 7, null, 12, 12, 15, 12, 24, null, 22, 20, 19, 17, 15, 14, 12, null, 12, null] };
function music() {
  if (timer || !ctx) return; nextAt = ctx.currentTime + 0.1;
  timer = setInterval(() => {
    if (ctx.state !== 'running' || muted) { nextAt = ctx.currentTime + 0.1; return; } if (nextAt < ctx.currentTime - 0.4) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.3) {
      const fight = mood === 'fight', m = fight ? 'fight' : 'street', beat = mood === 'menu' ? 0.2 : fight ? 0.135 : 0.17 - Math.min(5, heat) * 0.004, delay = Math.max(0, nextAt - ctx.currentTime), b = BASS[m][(step >> 2) % 8], third = fight ? 3 : 4;
      if (step % 4 === 0) tone(N(b) / 4, 0.24, { vol: 0.55, delay, out: band, type: 'triangle' }); if (step % 4 === 2) for (const n of [12, 12 + third, 19]) tone(N(b % 12 === 5 || b === 0 || b === 7 ? b - (b === 7 ? 12 : 0) + n : n) / 2, 0.08, { vol: 0.13, delay, out: band, type: 'square' });
      const l = LEAD[m][(step >> 1) % 32]; if (step % 2 === 0 && l != null && ((step >> 6) % 4 !== 3 || fight) && mood !== 'menu') tone(N(l), beat * 1.8, { vol: 0.12, delay, out: band, type: 'square', attack: 0.02 }); if (mood !== 'menu' && step % 2 && (heat > 1 || fight)) hiss(0.03, { f: 6500, vol: 0.1, delay, out: band }); if (fight && step % 8 === 4) hiss(0.08, { f: 1500, vol: 0.25, delay, out: band });
      nextAt += beat; step++;
    }
  }, 90);
}
