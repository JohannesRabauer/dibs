// People, giants and a mammoth, built from rounded solids on a real skeleton. A pose is a list of joint angles, so any two can be blended.
import { M, BOX, CYL, RING } from './gl.js';

// Pose: 0 height, 1 lean forward, 2 twist, 3 roll, 4 head nod, 5 head turn, 6-8 left arm (forward, out, elbow), 9-11 right arm, 12-14 left leg (forward, out, knee), 15-17 right leg, 18 whole body pitch, 19 lift
const S = Math.sin, C = Math.cos, up = (x) => Math.max(0, x);
export const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const RUN = [ // how each age moves: lean, arm swing, elbow, knee, bounce, arms out, twist
  [0.42, 0.75, 1.0, 1.25, 0.09, 0.42, 0.22], [0.1, 0.85, 1.5, 1.2, 0.05, 0.12, 0.12], [0.2, 0.7, 1.35, 1.15, 0.05, 0.2, 0.1], [0.16, 0.6, 1.0, 1.0, 0.07, 0.32, 0.2],
  [0.12, 0.95, 0.9, 1.4, 0.1, 0.45, 0.3], [0.24, 0.8, 1.2, 1.1, 0.07, 0.3, 0.16], [0.26, 1.15, 1.6, 1.7, 0.08, 0.1, 0.16], [0.5, 0.2, 0.35, 0.4, 0.03, 0.35, 0.05]];
export function run(age, ph, fast = 1) {
  const [lean, arm, el, knee, hop, out, tw] = RUN[age], s = S(ph), c = C(ph);
  if (age === 7) return [0.02, lean, s * 0.05, S(ph * 0.5) * 0.05, -lean * 0.8, 0, -0.75, out, 0.35, -0.55 + s * 0.06, out, 0.35, -0.35 + s * 0.08, 0.06, 0.45, 0.2 - s * 0.08, 0.06, 0.75, 0, 0.32 + S(ph * 0.4) * 0.06];
  const leg = (q) => [S(q) * 0.92 * fast + 0.12, 0.05, up(-C(q + 0.35)) * knee * fast + 0.12];
  return [-0.05 + Math.abs(c) * hop, lean, -s * tw, c * 0.03, -lean * 0.7, s * tw * 0.7, -s * arm * fast, out, el + s * 0.2, s * arm * fast, out, el - s * 0.2, ...leg(ph), ...leg(ph + Math.PI), 0, 0];
}
export const stand = (t, age = 0) => { const b = S(t * 2.6) * 0.025, wide = 0.16; return [-0.05 + b, 0.1 + (age === 0 ? 0.25 : 0), 0.22, 0, -0.08, -0.2, 0.35 + b, 0.3, 0.95, 0.2 - b, 0.35, 0.85, 0.22, wide, 0.3, -0.2, wide, 0.2, 0, 0]; };
/** Overhead blow, k 0..1 */
export function swing(p, k) { const q = [...p], a = k < 0.35 ? k / 0.35 : 1, b = k < 0.35 ? 0 : Math.min(1, (k - 0.35) / 0.25), out = k > 0.7 ? (k - 0.7) / 0.3 : 0, w = 1 - out; const raise = 2.7 * a - 2.3 * b; q[9] = p[9] * out + raise * w; q[10] = p[10] * out + (0.35 - 0.5 * b) * w; q[11] = p[11] * out + (0.9 - 0.7 * b) * w; q[2] += (-0.5 * a + 1.0 * b) * w; q[1] += (-0.15 * a + 0.45 * b) * w; return q; }
export const flinch = (p, k, dir = 1) => { const w = S(Math.min(1, k) * Math.PI), q = [...p]; q[1] -= 0.55 * w; q[3] += 0.35 * w * dir; q[4] -= 0.4 * w; q[6] = p[6] * (1 - w) + 1.2 * w; q[9] = p[9] * (1 - w) + 1.2 * w; q[7] += 0.7 * w; q[10] += 0.7 * w; return q; };
const LIE = [[-0.62, 0, 0.1, 0.1, 0.1, 0.5, 1.9, 1.1, 0.5, 0.4, 1.2, 0.3, 0.15, 0.35, 0.2, 0.7, 0.2, 1.1, -1.5, 0], [-0.62, 0, -0.2, -0.1, 0.1, -0.6, 0.3, 1.35, 0.2, 2.4, 0.7, 0.4, 0.6, 0.3, 1.0, 0.05, 0.45, 0.1, -1.5, 0], [-0.6, 0, 0.1, 0, -0.1, 0.8, 2.6, 0.5, 0.2, 2.2, 0.9, 0.7, -0.1, 0.4, 0.5, 0.1, 0.35, 0.3, 1.5, 0]];
/** Knocked down: flies a little, lands, stays there like a toy. */
export function down(k, kind = 0) { const e = Math.min(1, k * 1.15), w = e * e * (3 - 2 * e), p = LIE[kind % 3].map((v) => v * w); p[19] = S(Math.min(1, k) * Math.PI) * 0.9 + (k > 1 ? Math.abs(S(Math.min(1, (k - 1) * 2.5) * Math.PI)) * 0.1 : 0); const f = up(1 - k) * S(k * 16); p[6] += f; p[9] -= f; p[12] += f * 0.6; p[15] -= f * 0.6; return p; }
export const cheer = (t) => { const j = Math.abs(S(t * 5)); return [j * 0.05 - 0.08, 0, S(t * 2.5) * 0.3, 0, -0.25, 0, 2.7, 0.35, 0.4 + j * 0.3, 2.9, 0.3, 0.2 + j * 0.3, 0.1 + j * 0.15, 0.14, 0.35 - j * 0.2, -0.1, 0.14, 0.3 - j * 0.2, 0, j * 0.35]; };
export const tumble = (t) => [0, 0.5, 0, 0, 0, 0, 2.2 + S(t * 14) * 0.6, 0.8, 0.5, 2.2 - S(t * 14) * 0.6, 0.8, 0.5, 0.7 + S(t * 11) * 0.7, 0.2, 0.8, 0.7 - S(t * 11) * 0.7, 0.2, 0.8, -t * 5, 0];

export const BODIES = {
  guy: { skin: '#f0b48c', hair: '#5a3420', eye: '#2b2233' }, runa: { skin: '#c98a5e', hair: '#d8432f', eye: '#2b2233', tail: 1 }, grandpa: { skin: '#f3c3a4', hair: '#f4f4f6', eye: '#33507a', beard: 1 },
  gorilla: { skin: '#3a3d4a', face: '#767a8a', hair: '#2b2d38', eye: '#ffffff', big: 1 }, bones: { skin: '#f1eee2', hair: null, eye: '#20202c', skull: 1 }, robot: { skin: '#b9c4d2', hair: null, eye: '#3cf0ff', metal: 1 }, gold: { skin: '#ffc43a', hair: '#e79a12', eye: '#6b3a00', metal: 1 },
  foe0: { skin: '#e2a47e', hair: '#2e2430', eye: '#2b2233', brow: 1 }, foe1: { skin: '#9a623f', hair: '#1f1a26', eye: '#2b2233', brow: 1 }, foe2: { skin: '#f2c3a6', hair: '#8a4b22', eye: '#2b2233', brow: 1 },
};
// colours of each age: [main, second, accent, legs, shoes]; the rivals wear a darker, redder set
const DRESS = [['#d9863a', '#7a4422', '#fff1d6', null, null], ['#fbfaf4', '#f2b632', '#2468c9', null, '#d9a441'], ['#d13a35', '#c9d3df', '#f2b632', null, '#8a5530'], ['#c6d0dc', '#3568d4', '#f2b632', '#aab6c6', '#8d99aa'],
  ['#23407c', '#f6f1e4', '#f2b632', '#5b3b2a', '#2e2430'], ['#8a5530', '#f1e3c6', '#e0a02c', '#4a4152', '#33282f'], ['#ff7a2e', '#ffffff', '#23c4b4', '#35569c', '#ffffff'], ['#f4f8ff', '#2a3350', '#25e6ff', '#dfe8f6', '#25e6ff']];
const RIVAL = [['#7c4a3a', '#4a2a24', '#e9d6c0', null, null], ['#54303c', '#c98a2b', '#8e2438', null, '#6d4a2a'], ['#4a2440', '#77808f', '#b3283c', null, '#4a2f2a'], ['#5d6474', '#8e2438', '#b98a2b', '#4d5464', '#3c4252'],
  ['#5c1f30', '#d9cfc2', '#b98a2b', '#2e2430', '#1d1822'], ['#3f3540', '#b8a68e', '#a8682a', '#2c2734', '#1d1822'], ['#33313f', '#c0343f', '#c0343f', '#23222e', '#c0343f'], ['#33364a', '#15172a', '#ff3d5e', '#3b3f56', '#ff3d5e']];

/**
 * Draws a figure. root: feet position and direction (looks along -z). body: entry of BODIES. o.rival, o.far (fewer parts), o.flash, o.shield, o.alpha
 */
export function figure(E, root, p, age, body, o = {}) {
  const [main, second, acc, legs, shoes] = (o.rival ? RIVAL : DRESS)[age], f = { flash: o.flash ?? 0, gloss: 0.12 }, metal = { flash: f.flash, gloss: 0.85 }, glow = { flash: f.flash, glow: 0.9, gloss: 0.4 }, skin = body.skin, sk = body.metal ? metal : f, far = o.far;
  const put = (mesh, m, x, y, z, hx, hy, hz, r, c, q = f) => E.put(mesh, x || y || z ? M.move(m, x, y, z) : m, hx, hy, hz, r, c, q), ball = (m, x, y, z, r, c, q = f) => put(BOX, m, x, y, z, r, r, r, r, c, q);
  const taper = (k, q = f) => ({ ...q, taper: k }), w = body.big ? 1.22 : 1, armour = age === 3;
  let hip = M.move(root, 0, 0.84 + p[0] + p[19], 0); if (p[18]) hip = M.turn(hip, p[18]);
  hip = M.turn(hip, 0, p[2] * -0.4, p[3]);
  const chest = M.turn(M.move(hip, 0, 0.1, 0), -p[1], p[2]), neck = M.move(chest, 0, 0.56, 0), head = M.turn(M.move(neck, 0, 0.27, -0.02), -p[4], p[5]);
  // legs
  for (const sd of [-1, 1]) {
    const i = sd < 0 ? 12 : 15, th = M.turn(M.move(hip, sd * 0.13 * w, -0.03, 0), p[i], 0, sd * p[i + 1]), kn = M.turn(M.move(th, 0, -0.38, 0), -p[i + 2]), ft = M.turn(M.move(kn, 0, -0.37, 0), 0.12);
    put(BOX, th, 0, -0.18, 0, 0.115 * w, 0.27, 0.125 * w, 0.115, legs ?? skin, legs ? (armour ? metal : f) : sk); put(BOX, kn, 0, -0.17, 0, 0.09 * w, 0.24, 0.095 * w, 0.09, legs && age !== 1 ? legs : skin, armour ? metal : legs ? f : sk);
    if (armour) ball(kn, 0, 0.0, -0.05, 0.1, second, metal);
    if (age === 4 || age === 5) put(CYL, kn, 0, -0.24, 0, 0.125, 0.16, 0.125, 0.04, shoes, taper(1.15));
    if (age === 2 && !far) put(CYL, kn, 0, -0.2, 0, 0.105, 0.12, 0.105, 0.03, second, metal);
    put(BOX, ft, 0, -0.03, -0.07, 0.1 * w, 0.075, 0.18, 0.07, shoes ?? skin, age === 7 ? glow : armour ? metal : shoes ? f : sk);
    if (age === 6) put(BOX, ft, 0, -0.085, -0.07, 0.108, 0.03, 0.19, 0.03, '#23c4b4');
    if (age === 7) put(CYL, ft, 0, -0.2 - S(p[14] * 9) * 0.02, 0.03, 0.07, 0.12, 0.07, 0.06, acc, { glow: 1, alpha: 0.5 });
  }
  // body
  const bare = age === 1; put(BOX, hip, 0, 0.0, 0, 0.21 * w, 0.14, 0.155 * w, 0.13, bare ? main : legs ?? main, armour ? metal : f);
  put(BOX, chest, 0, 0.27, 0, 0.26 * w, 0.32, 0.17 * w, 0.16, bare ? skin : age === 2 || age === 3 ? (age === 2 ? second : main) : main, taper(1.08, bare ? sk : age === 2 || armour ? metal : f));
  if (body.skull && bare && !far) for (const y of [0.2, 0.32, 0.44]) put(BOX, chest, 0, y, -0.15, 0.17, 0.02, 0.03, 0.02, '#20202c');
  if (age === 0) { put(CYL, hip, 0, -0.12, 0, 0.29 * w, 0.13, 0.22 * w, 0.03, main, taper(0.78)); put(BOX, chest, -0.13, 0.5, 0, 0.13, 0.1, 0.19, 0.08, second); if (!far) for (const [x, y] of [[0.1, 0.35], [-0.12, 0.2], [0.02, 0.08], [0.17, 0.12]]) { put(BOX, chest, x, y, 0.16, 0.04, 0.03, 0.025, 0.025, second); put(BOX, chest, -x, y, -0.16, 0.04, 0.03, 0.025, 0.025, second); } }
  if (age === 1) { put(CYL, hip, 0, -0.13, 0, 0.3, 0.16, 0.24, 0.02, main, taper(0.72)); put(CYL, hip, 0, 0.05, 0, 0.235, 0.05, 0.19, 0.02, second, metal); put(BOX, hip, 0, -0.14, -0.23, 0.05, 0.15, 0.02, 0.02, acc); put(CYL, chest, 0, 0.5, 0, 0.27, 0.05, 0.21, 0.03, second, taper(0.6, metal)); if (!far) put(CYL, chest, 0, 0.45, 0, 0.29, 0.03, 0.225, 0.02, acc, taper(0.92)); }
  if (age === 2) { for (let i = 0; i < (far ? 3 : 7); i++) { const a = (i / (far ? 3 : 7)) * 6.283; put(BOX, M.turn(M.move(hip, S(a) * 0.22, -0.13, C(a) * 0.17), 0, a), 0, 0, 0, 0.075, 0.14, 0.025, 0.02, i & 1 ? main : '#8a5530'); } put(BOX, chest, 0, 0.17, 0, 0.27, 0.025, 0.185, 0.02, acc, metal); put(BOX, chest, 0, 0.31, 0, 0.275, 0.02, 0.19, 0.02, acc, metal); const cape = M.turn(M.move(chest, 0, 0.5, 0.18), 0.25 + Math.abs(p[12]) * 0.25); put(BOX, cape, 0, -0.35, 0.02, 0.24, 0.4, 0.025, 0.025, main, taper(0.75)); }
  if (age === 3) { put(BOX, chest, 0, 0.22, 0, 0.2, 0.3, 0.19, 0.08, second); put(BOX, chest, 0, 0.3, 0, 0.035, 0.14, 0.2, 0.02, acc, metal); put(BOX, chest, 0, 0.35, 0, 0.1, 0.035, 0.2, 0.02, acc, metal); put(CYL, hip, 0, -0.08, 0, 0.28, 0.12, 0.21, 0.02, second, taper(0.8)); }
  if (age === 4) { put(BOX, chest, 0, 0.27, -0.09, 0.1, 0.3, 0.1, 0.05, second); if (!far) for (const y of [0.1, 0.24, 0.38]) put(BOX, chest, 0, y, -0.1, 0.103, 0.025, 0.1, 0.02, '#c8323f'); put(CYL, hip, 0, -0.17, 0.02, 0.31, 0.2, 0.23, 0.03, main, taper(0.72)); put(CYL, hip, 0, 0.06, 0, 0.245, 0.045, 0.19, 0.02, '#c8323f'); for (const x of [-0.27, 0.27]) put(BOX, chest, x, 0.52, 0, 0.11, 0.035, 0.12, 0.03, acc, metal); }
  if (age === 5) { put(BOX, chest, 0, 0.3, -0.11, 0.11, 0.26, 0.08, 0.05, second); put(CYL, hip, 0, 0.05, 0, 0.235, 0.05, 0.19, 0.02, '#33282f'); put(BOX, chest, 0, 0.33, 0.24, 0.17, 0.2, 0.1, 0.05, '#b8702e', metal); for (const x of [-0.13, 0.13]) put(CYL, chest, x, 0.58, 0.26, 0.045, 0.16, 0.045, 0.02, '#e0a02c', metal); if (!far) put(RING, M.turn(M.move(chest, 0, 0.32, 0.345), 1.571, 0, p[12]), 0, 0, 0, 0.1, 0.03, 0.1, 0.03, acc, metal); }
  if (age === 6) { put(BOX, chest, 0, 0.5, 0.12, 0.17, 0.09, 0.1, 0.08, main); put(BOX, chest, 0, 0.13, -0.13, 0.15, 0.07, 0.06, 0.05, '#e5641c'); put(BOX, chest, 0, 0.27, 0.22, 0.18, 0.22, 0.09, 0.08, acc); if (!far) put(BOX, chest, 0, 0.2, 0.31, 0.12, 0.09, 0.03, 0.03, '#189a8e'); }
  if (age === 7) { put(BOX, chest, 0, 0.3, 0, 0.2, 0.2, 0.185, 0.09, second, metal); put(BOX, chest, 0, 0.36, 0, 0.09, 0.03, 0.2, 0.02, acc, glow); put(BOX, chest, 0, 0.3, 0.22, 0.15, 0.2, 0.08, 0.06, main, metal); for (const x of [-0.15, 0.15]) put(BOX, chest, x, 0.3, 0.27, 0.04, 0.15, 0.05, 0.03, acc, glow); }
  // arms, weapon in the right hand
  let hand;
  for (const sd of [-1, 1]) {
    const i = sd < 0 ? 6 : 9, sh = M.turn(M.move(chest, sd * 0.31 * w, 0.46, 0), p[i], 0, sd * p[i + 1]), el = M.turn(M.move(sh, 0, -0.29, 0), p[i + 2]), sleeve = age !== 0 && age !== 1, long = age > 2 && age !== 5;
    put(BOX, sh, 0, -0.13, 0, 0.088 * w, 0.215, 0.092 * w, 0.088, sleeve ? (age === 5 ? second : main) : skin, armour ? metal : sleeve ? f : sk); put(BOX, el, 0, -0.13, 0, 0.074 * w, 0.2, 0.078 * w, 0.074, long ? main : skin, armour ? metal : long ? f : sk);
    if (age === 2 || armour || age === 7) ball(sh, sd * 0.02, 0.02, 0, 0.135, age === 7 ? second : armour ? main : second, metal);
    if (age === 1) put(CYL, el, 0, -0.18, 0, 0.09, 0.045, 0.09, 0.02, second, metal); if (age === 4) put(CYL, el, 0, -0.22, 0, 0.1, 0.05, 0.1, 0.03, acc, metal); if (age === 7) put(CYL, el, 0, -0.18, 0, 0.085, 0.03, 0.085, 0.02, acc, glow);
    const h = M.move(el, 0, -0.33, 0); put(BOX, h, 0, 0, 0, 0.09 * w, 0.1, 0.095 * w, 0.085, armour ? main : age === 5 ? '#5b3b2a' : skin, armour ? metal : sk); if (sd > 0) hand = h;
    else if (age === 2 || age === 3 || o.shield) { const q = M.turn(M.move(el, -0.12, -0.18, 0), 0, 1.4 * sd, 0); if (age === 3) { put(BOX, q, 0, 0.08, -0.04, 0.24, 0.24, 0.045, 0.045, second, metal); put(BOX, q, 0, -0.16, -0.04, 0.16, 0.18, 0.04, 0.04, second, metal); put(BOX, q, 0, 0, -0.08, 0.035, 0.27, 0.03, 0.02, acc, metal); put(BOX, q, 0, 0.08, -0.08, 0.18, 0.035, 0.03, 0.02, acc, metal); } else { put(BOX, q, 0, 0, -0.04, 0.25, 0.37, 0.045, 0.045, main); put(BOX, q, 0, 0, -0.08, 0.03, 0.3, 0.02, 0.02, acc, metal); ball(q, 0, 0, -0.08, 0.085, acc, metal); } }
  }
  weapon(put, ball, hand, age, main, second, acc, f, metal, glow, far);
  // head
  put(CYL, neck, 0, 0.03, 0, 0.085, 0.09, 0.085, 0.03, armour ? '#8d99aa' : skin, sk);
  put(BOX, head, 0, 0.04, 0, 0.225 * (body.big ? 1.1 : 1), 0.255, 0.225, body.metal && !body.hair ? 0.09 : 0.2, skin, sk);
  if (!far || o.face) {
    const e = body.metal && !body.hair ? glow : { gloss: 0.9 };
    if (body.face) { put(BOX, head, 0, -0.06, -0.15, 0.15, 0.12, 0.13, 0.1, body.face); put(BOX, head, 0, 0.1, -0.17, 0.18, 0.08, 0.08, 0.07, body.face); }
    if (body.skull) { for (const x of [-0.09, 0.09]) ball(head, x, 0.05, -0.185, 0.065, body.eye); put(BOX, head, 0, -0.15, -0.2, 0.1, 0.022, 0.03, 0.02, body.eye); }
    else {
      for (const x of [-0.088, 0.088]) { ball(head, x, 0.055, -0.19, 0.05, body.metal && !body.hair ? body.eye : '#ffffff', e); ball(head, x * 0.95, 0.05, -0.222, 0.027, body.face ? '#20202c' : body.eye, e); if (body.hair) put(BOX, M.turn(M.move(head, x, 0.14, -0.21), 0, 0, (body.brow ? 0.35 : -0.08) * Math.sign(x)), 0, 0, 0, 0.06, 0.018, 0.022, 0.018, body.hair); }
      if (body.hair && !body.face) { ball(head, 0, -0.01, -0.235, 0.038, skin, sk); for (const x of [-0.225, 0.225]) ball(head, x, 0.02, 0, 0.055, skin, sk); }
      for (const x of [-0.03, 0.03]) put(BOX, M.turn(M.move(head, x, -0.112, -0.212), 0, 0, (body.brow ? -0.35 : 0.35) * Math.sign(x)), 0, 0, 0, 0.042, 0.016, 0.02, 0.016, '#8e2f36');
    }
    if (body.beard) { put(BOX, head, 0, -0.19, -0.14, 0.15, 0.13, 0.1, 0.1, body.hair); put(BOX, head, 0, -0.075, -0.235, 0.1, 0.03, 0.035, 0.03, body.hair); }
  }
  hat(put, ball, head, age, body, main, second, acc, f, metal, glow, far, p);
}
function weapon(put, ball, h, age, main, second, acc, f, metal, glow, far) {
  const g = M.turn(h, 1.45); // along the grip, away from the arm
  const wood = '#8a5530', steel = '#dbe4ee', tp = (k, q = f) => ({ ...q, taper: k });
  if (age === 0) { put(CYL, g, 0, 0.32, 0, 0.055, 0.42, 0.055, 0.04, wood, tp(2.1)); ball(g, 0, 0.72, 0, 0.13, wood); if (!far) for (const [x, y, z] of [[0.12, 0.6, 0], [-0.12, 0.7, 0], [0, 0.55, 0.12], [0, 0.72, -0.13]]) put(CYL, M.turn(M.move(g, x, y, z), z ? Math.sign(z) * 1.57 : 0, 0, x ? -Math.sign(x) * 1.57 : 0), 0, 0.03, 0, 0.03, 0.06, 0.03, 0.01, '#fff1d6', tp(0.2)); }
  if (age === 1) { put(CYL, g, 0, 0.12, 0, 0.035, 0.22, 0.035, 0.02, wood); let m = M.move(g, 0, 0.34, 0); for (let i = 0; i < 4; i++) { m = M.move(M.turn(m, [-0.5, 0.45, 0.45, 0.35][i]), 0, 0.15, 0); put(BOX, m, 0, 0, 0, 0.022, 0.1, 0.055, 0.02, '#f2b632', metal); m = M.move(m, 0, 0.02, 0); } }
  if (age === 2) { put(CYL, g, 0, 0.02, 0, 0.035, 0.12, 0.035, 0.02, wood); ball(g, 0, -0.12, 0, 0.055, acc, metal); put(BOX, g, 0, 0.15, 0, 0.04, 0.03, 0.1, 0.03, acc, metal); put(BOX, g, 0, 0.44, 0, 0.022, 0.3, 0.065, 0.02, steel, metal); }
  if (age === 3) { put(CYL, g, 0, 0, 0, 0.032, 0.14, 0.032, 0.02, '#5b3b2a'); ball(g, 0, -0.15, 0, 0.055, acc, metal); put(BOX, g, 0, 0.15, 0, 0.035, 0.03, 0.18, 0.025, acc, metal); put(BOX, g, 0, 0.62, 0, 0.022, 0.48, 0.06, 0.02, steel, tp(0.75, metal)); }
  if (age === 4) { put(CYL, g, 0, 0, 0, 0.032, 0.11, 0.032, 0.02, wood); put(BOX, g, 0, 0.02, -0.09, 0.02, 0.12, 0.02, 0.02, acc, metal); put(BOX, g, 0, 0.13, -0.02, 0.05, 0.025, 0.1, 0.02, acc, metal); let m = M.move(g, 0, 0.14, 0); for (let i = 0; i < 4; i++) { m = M.move(M.turn(m, 0.16), 0, 0.14, 0); put(BOX, m, 0, 0, 0, 0.018, 0.1, 0.05 + i * 0.004, 0.015, steel, metal); m = M.move(m, 0, 0.05, 0); } }
  if (age === 5) { put(CYL, g, 0, 0.3, 0, 0.042, 0.42, 0.042, 0.02, '#77808f', metal); put(BOX, g, 0, 0.74, 0, 0.1, 0.1, 0.21, 0.04, '#b8702e', metal); for (const z of [-0.2, 0.2]) put(BOX, g, 0, 0.74, z, 0.125, 0.125, 0.04, 0.03, acc, metal); }
  if (age === 6) { put(CYL, g, 0, 0.35, 0, 0.036, 0.46, 0.036, 0.03, '#f0c27a', tp(2, { ...f, gloss: 0.5 })); put(CYL, g, 0, 0, 0, 0.042, 0.13, 0.042, 0.02, '#23c4b4'); ball(g, 0, -0.13, 0, 0.055, '#23c4b4'); }
  if (age === 7) { put(CYL, g, 0, 0.02, 0, 0.045, 0.14, 0.045, 0.02, second, metal); put(BOX, g, 0, 0.62, 0, 0.032, 0.46, 0.032, 0.032, '#ffffff', { glow: 1 }); put(BOX, g, 0, 0.62, 0, 0.075, 0.5, 0.075, 0.075, acc, { glow: 1, alpha: 0.45 }); }
}
function hat(put, ball, h, age, body, main, second, acc, f, metal, glow, far, p) {
  const tp = (k, q = f) => ({ ...q, taper: k }), hair = body.hair;
  if (hair && ![3, 7].includes(age)) {
    put(BOX, h, 0, 0.13, 0.07, 0.24, 0.17, 0.2, 0.16, hair, body.metal ? metal : f); if (![1, 2].includes(age)) put(BOX, h, 0, 0.225, -0.1, 0.2, 0.07, 0.14, 0.07, hair, body.metal ? metal : f);
    if (age === 0) for (const [x, z, a] of [[-0.14, 0, 0.5], [0, 0.04, 0], [0.14, 0, -0.5], [0.05, 0.17, -0.2], [-0.08, 0.16, 0.3]]) put(CYL, M.turn(M.move(h, x, 0.28, z), z * 3, 0, a), 0, 0.04, 0, 0.09, 0.1, 0.09, 0.03, hair, tp(0.25));
    if (body.tail) { const t = M.turn(M.move(h, 0, 0.1, 0.24), 0.7 + Math.abs(p[12]) * 0.35); ball(t, 0, 0, 0, 0.075, '#fff1d6'); put(BOX, t, 0, -0.2, 0.02, 0.085, 0.22, 0.085, 0.085, hair, tp(1.3)); }
  }
  if (age === 0) put(CYL, M.turn(M.move(h, 0, 0.34, 0.02), 0, 0, 1.57), 0, 0, 0, 0.03, 0.2, 0.03, 0.03, '#fff6e2');
  if (age === 1) { put(BOX, h, 0, 0.14, 0.05, 0.265, 0.19, 0.235, 0.17, acc); put(BOX, h, 0, 0.13, -0.14, 0.25, 0.035, 0.1, 0.03, second, metal); for (const x of [-0.24, 0.24]) { put(BOX, h, x, -0.12, 0.02, 0.07, 0.24, 0.12, 0.05, acc, tp(0.7)); if (!far) for (const y of [-0.26, -0.13, 0]) put(BOX, h, x, y, 0.02, 0.078, 0.025, 0.126, 0.02, second, metal); } put(CYL, h, 0, 0.23, -0.21, 0.025, 0.07, 0.025, 0.02, second, metal); }
  if (age === 2) { put(BOX, h, 0, 0.15, 0.03, 0.255, 0.19, 0.25, 0.18, second, metal); for (const x of [-0.225, 0.225]) put(BOX, h, x, -0.05, -0.06, 0.025, 0.15, 0.09, 0.02, second, metal); put(BOX, h, 0, 0.12, -0.2, 0.24, 0.03, 0.05, 0.02, acc, metal); put(BOX, h, 0, 0.37, 0.04, 0.035, 0.05, 0.1, 0.02, acc, metal); put(BOX, h, 0, 0.45, 0.05, 0.04, 0.11, 0.25, 0.04, main); }
  if (age === 3) { put(BOX, h, 0, 0.06, 0.01, 0.262, 0.29, 0.265, 0.17, main, metal); put(BOX, h, 0, 0.07, -0.25, 0.18, 0.025, 0.03, 0.01, '#20202c'); put(BOX, h, 0, 0, -0.255, 0.022, 0.23, 0.03, 0.02, acc, metal); put(BOX, h, 0, 0.13, -0.25, 0.19, 0.02, 0.03, 0.02, acc, metal); const q = M.turn(M.move(h, 0, 0.33, 0.06), 0.9 + Math.abs(p[12]) * 0.2); put(BOX, q, 0, 0.02, 0.0, 0.05, 0.17, 0.09, 0.05, second); put(BOX, q, 0, -0.08, 0.13, 0.045, 0.14, 0.08, 0.045, second); }
  if (age === 4) { put(CYL, h, 0, 0.2, 0, 0.34, 0.03, 0.3, 0.03, '#2a2433'); put(CYL, h, 0, 0.29, 0.01, 0.2, 0.1, 0.19, 0.05, '#2a2433'); for (const a of [-1.05, 1.05, 3.14]) put(BOX, M.turn(M.move(h, S(a) * 0.23, 0.27, -C(a) * 0.21), 0.25, -a), 0, 0, 0, 0.23, 0.09, 0.025, 0.025, '#342d40'); put(BOX, h, 0, 0.35, -0.2, 0.05, 0.045, 0.03, 0.03, '#ffffff'); put(BOX, h, 0, 0.185, 0, 0.345, 0.012, 0.305, 0.01, acc, metal); }
  if (age === 5) { put(CYL, h, 0, 0.22, 0, 0.33, 0.022, 0.33, 0.02, '#33282f'); put(CYL, h, 0, 0.42, 0, 0.2, 0.21, 0.2, 0.03, '#33282f', tp(1.12)); put(CYL, h, 0, 0.27, 0, 0.21, 0.04, 0.21, 0.02, main); for (const x of [-0.09, 0.09]) { put(CYL, M.turn(M.move(h, x, 0.3, -0.2), 1.57), 0, 0, 0, 0.075, 0.035, 0.075, 0.02, acc, metal); put(CYL, M.turn(M.move(h, x, 0.3, -0.225), 1.57), 0, 0, 0, 0.05, 0.025, 0.05, 0.02, '#4fd0e8', metal); } }
  if (age === 6) { put(BOX, h, 0, 0.21, 0.02, 0.245, 0.12, 0.24, 0.12, '#23c4b4'); put(BOX, h, 0, 0.17, -0.27, 0.17, 0.02, 0.13, 0.02, '#189a8e'); put(RING, M.turn(M.move(h, 0, 0.1, 0.02), 1.57), 0, 0, 0, 0.29, 0.028, 0.29, 0.028, '#2a2433'); for (const x of [-0.26, 0.26]) put(CYL, M.turn(M.move(h, x, 0.02, 0.02), 0, 0, 1.57), 0, 0, 0, 0.1, 0.05, 0.1, 0.03, '#ffffff'); }
  if (age === 7) { put(BOX, h, 0, 0.07, 0.03, 0.262, 0.285, 0.255, 0.2, main, metal); put(BOX, h, 0, 0.06, -0.14, 0.215, 0.13, 0.13, 0.1, acc, { gloss: 1, glow: 0.45, flash: f.flash }); put(BOX, h, 0, 0.35, 0.04, 0.03, 0.03, 0.17, 0.03, acc, glow); for (const x of [-0.26, 0.26]) put(CYL, M.turn(M.move(h, x, 0.05, 0.04), 0, 0, 1.57), 0, 0, 0, 0.08, 0.04, 0.08, 0.02, second, metal); }
}
/** The beast: a mammoth, looking along -z. k: 0..1 rearing up, step: walking phase */
export function mammoth(E, root, { rear = 0, step = 0, dead = 0, flash = 0 }) {
  const f = { flash, gloss: 0.05 }, fur = '#8a4f33', dark = '#6a3a28', ivory = '#fff3dc'; let b = M.move(root, 0, 1.25, 0); if (dead) b = M.turn(M.move(b, 0, -0.55 * dead, 0), 0, 0, 1.45 * dead); b = M.turn(b, rear * 0.55); b = M.move(b, 0, rear * 0.35, 0);
  const put = (m, x, y, z, hx, hy, hz, r, c, q = f) => E.put(BOX, M.move(m, x, y, z), hx, hy, hz, r, c, q);
  put(b, 0, 0.1, 0.25, 0.62, 0.62, 0.85, 0.5, fur); put(b, 0, 0.5, -0.1, 0.45, 0.42, 0.5, 0.36, fur); put(b, 0, -0.35, 0.25, 0.6, 0.3, 0.8, 0.2, dark, { ...f, taper: 1.1 });
  for (const [x, z, i] of [[-0.4, -0.35, 0], [0.4, -0.35, 1], [-0.4, 0.8, 1], [0.4, 0.8, 0]]) { const l = M.turn(M.move(b, x, -0.35, z), Math.sin(step + i * Math.PI) * 0.4 + (z < 0 ? rear * 0.7 : -rear * 0.5)); put(l, 0, -0.42, 0, 0.21, 0.5, 0.22, 0.17, dark); put(l, 0, -0.82, -0.05, 0.23, 0.09, 0.25, 0.07, ivory); }
  const h = M.turn(M.move(b, 0, 0.55, -0.8), -rear * 0.2 + Math.sin(step) * 0.05); put(h, 0, 0.1, -0.05, 0.42, 0.46, 0.4, 0.34, fur); put(h, 0, 0.5, 0.02, 0.26, 0.2, 0.25, 0.18, dark);
  for (const s of [-1, 1]) { put(M.turn(M.move(h, s * 0.42, 0.12, 0.08), 0, s * -0.5), s * 0.14, -0.1, 0, 0.22, 0.27, 0.05, 0.05, dark); put(h, s * 0.2, 0.12, -0.41, 0.07, 0.07, 0.05, 0.05, '#ffffff'); put(h, s * 0.19, 0.11, -0.45, 0.035, 0.04, 0.03, 0.03, '#20202c'); put(M.turn(M.move(h, s * 0.2, 0.23, -0.42), 0, 0, s * 0.4), 0, 0, 0, 0.1, 0.03, 0.04, 0.03, '#3a2018'); let t = M.turn(M.move(h, s * 0.24, -0.25, -0.35), 0.6, 0, s * 0.35); for (let i = 0; i < 6; i++) { t = M.turn(M.move(t, 0, -0.17, 0), 0.42, 0, -s * 0.16); put(t, 0, 0, 0, 0.085 - i * 0.01, 0.13, 0.085 - i * 0.01, 0.08 - i * 0.01, ivory, { flash, gloss: 0.6 }); } }
  let t = M.turn(M.move(h, 0, -0.12, -0.42), 0.35 + rear * 1.3); for (let i = 0; i < 7; i++) { t = M.turn(M.move(t, 0, -0.16, 0), (rear ? 0.3 : -0.12 + i * 0.05) + Math.sin(step * 0.7 + i) * 0.06); put(t, 0, 0, 0, 0.15 - i * 0.012, 0.13, 0.15 - i * 0.012, 0.11, i & 1 ? fur : '#7c452d'); }
}
