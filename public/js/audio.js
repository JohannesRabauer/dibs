// All sound is synthesised. Nothing plays before the first tap or key press.
let ctx = null, out, band, noise, muted = false, beat = 0, nextAt = 0, timer = 0, age = 0, mode = 'menu'; const last = {};
export function unlock() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; try { ctx = new AC(); } catch { return; }
    out = ctx.createGain(); out.gain.value = muted ? 0 : 0.7; out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination); band = ctx.createGain(); band.gain.value = 0.32; band.connect(out);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(music, 60);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function setMuted(m) { muted = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : 0.7, ctx.currentTime, 0.02); }
export function rest(on) { if (ctx) { if (on) ctx.suspend(); else ctx.resume(); } }
export function mood(m, a = age) { mode = m; age = a; }
const ready = (k, gap) => { if (!ctx || muted || ctx.state !== 'running') return false; const n = ctx.currentTime; if (n - (last[k] ?? -1) < gap) return false; last[k] = n; return true; };
function tone(f, dur, { type = 'triangle', vol = 0.2, to = f, at = 0, bus = out } = {}) { const n = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + dur); g.gain.setValueAtTime(0.0001, n); g.gain.linearRampToValueAtTime(vol, n + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, n + dur); o.connect(g).connect(bus); o.start(n); o.stop(n + dur + 0.02); }
function hiss(dur, { f = 1200, to = f, vol = 0.2, at = 0, q = 0.8, bus = out } = {}) { const n = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, n); b.frequency.exponentialRampToValueAtTime(to, n + dur); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.0001, n + dur); s.connect(b).connect(g).connect(bus); s.start(n); s.stop(n + dur + 0.02); }
const chord = (list, o) => list.forEach((f, i) => tone(f, 0.22, { at: i * 0.07, ...o })); let streak = 0;
const SOUNDS = {
  coin: () => { if (!ready('coin', 0.03)) return; streak = ctx.currentTime - (last.c2 ?? 0) < 0.5 ? Math.min(12, streak + 1) : 0; last.c2 = ctx.currentTime; tone(880 * 1.0595 ** streak, 0.1, { vol: 0.12, type: 'square', to: 1320 * 1.0595 ** streak }); },
  good: () => chord([523, 659, 784], { vol: 0.16 }), bad: () => { tone(300, 0.3, { type: 'sawtooth', vol: 0.13, to: 110 }); },
  beat: () => { if (!ready('beat', 0.04)) return; hiss(0.12, { f: 900, to: 180, vol: 0.5 }); tone(170, 0.16, { type: 'sine', vol: 0.5, to: 50 }); hiss(0.18, { f: 2600, to: 700, vol: 0.12, at: 0.04, q: 2 }); },
  hurt: () => { hiss(0.2, { f: 500, to: 120, vol: 0.6 }); tone(230, 0.3, { type: 'sawtooth', vol: 0.2, to: 70 }); }, block: () => { tone(1500, 0.3, { vol: 0.2, to: 1250 }); tone(2270, 0.25, { vol: 0.1, type: 'square', to: 2100 }); },
  shoot4: () => { hiss(0.22, { f: 1400, to: 160, vol: 0.45 }); tone(150, 0.14, { type: 'square', vol: 0.2, to: 45 }); }, shoot6: () => { if (ready('gun', 0.07)) tone(980, 0.09, { type: 'square', vol: 0.07, to: 260 }); }, shoot7: () => { if (ready('gun', 0.07)) tone(1700, 0.13, { type: 'sine', vol: 0.12, to: 320 }); }, ping: () => { if (ready('ping', 0.05)) tone(520, 0.05, { vol: 0.1, to: 380 }); },
  smash: () => { hiss(0.35, { f: 700, to: 90, vol: 0.8 }); tone(90, 0.35, { type: 'sine', vol: 0.7, to: 30 }); }, evolve: () => { chord([392, 523, 659, 784, 1047], { vol: 0.17, type: 'square' }); hiss(0.5, { f: 600, to: 5000, vol: 0.14 }); }, devolve: () => chord([523, 415, 311], { vol: 0.15, type: 'square' }),
  mark: () => { tone(440, 0.09, { type: 'square', vol: 0.13 }); tone(440, 0.09, { type: 'square', vol: 0.13, at: 0.14 }); }, boss: () => { tone(70, 0.9, { type: 'sawtooth', vol: 0.35, to: 45 }); hiss(0.8, { f: 200, to: 90, vol: 0.5 }); }, bump: () => { if (ready('bump', 0.12)) tone(140, 0.12, { type: 'sine', vol: 0.4, to: 70 }); },
  fall: () => tone(700, 0.5, { vol: 0.15, to: 120 }), won: () => { chord([523, 659, 784, 1047, 1319], { vol: 0.2, type: 'square' }); chord([262, 330, 392], { vol: 0.2, at: 0.4 }); }, lost: () => chord([392, 330, 262, 196], { vol: 0.18, type: 'sawtooth' }), tap: () => tone(620, 0.06, { vol: 0.12, to: 820 }),
};
export const play = (k) => { if (ctx && !muted && ctx.state === 'running') SOUNDS[k]?.(); };
// A loop of drums, bass and a small tune. Each age brings its own scale and voice.
const SCALE = [[0, 3, 5, 7, 10], [0, 1, 4, 5, 8], [0, 2, 5, 7, 9], [0, 2, 3, 7, 8], [0, 2, 3, 5, 7], [0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 7, 9, 11]], VOICE = ['triangle', 'sawtooth', 'triangle', 'square', 'triangle', 'square', 'sawtooth', 'sine'], TUNE = [0, 2, 4, 2, 3, 1, 4, 3, 0, 2, 4, 6, 5, 3, 2, 1];
function music() {
  if (!ctx || muted || ctx.state !== 'running') { nextAt = 0; return; } const n = ctx.currentTime, tempo = mode === 'boss' ? 0.1 : mode === 'run' ? 0.118 : 0.15; if (nextAt < n - 0.3) nextAt = n + 0.05;
  while (nextAt < n + 0.14) {
    const at = nextAt - n, i = beat % 16, bar = beat >> 4, sc = SCALE[age], root = 55 * 2 ** ([0, 0, 5, 3][bar & 3] / 12), quiet = mode === 'menu' ? 0.6 : 1;
    if (mode !== 'rest') { if (i % 4 === 0) tone(120, 0.13, { type: 'sine', vol: 0.75 * quiet, to: 42, at, bus: band }); if (i % 8 === 4) hiss(0.11, { f: 1700, vol: 0.4 * quiet, at, bus: band }); if (i & 1 || mode === 'boss') hiss(0.03, { f: 7000, vol: 0.16 * quiet, at, bus: band }); if (i % 4 === 2 || i % 8 === 7) tone(root * (mode === 'boss' && i % 8 === 7 ? 1.06 : 1), 0.16, { type: 'sawtooth', vol: 0.3 * quiet, at, bus: band }); if (i % 2 === 0 && (bar & 1 || i % 4 === 0)) { const q = TUNE[(i + bar * 3) % 16], f = root * 8 * 2 ** ((sc[q % 5] + 12 * (q >= 5 ? 1 : 0)) / 12) / (age === 5 ? 2 : 1); tone(f, 0.17, { type: VOICE[age], vol: VOICE[age] === 'triangle' || VOICE[age] === 'sine' ? 0.22 : 0.08, at, bus: band }); } }
    nextAt += tempo; beat++;
  }
}
