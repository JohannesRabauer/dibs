// Every drawing. Origin is where a thing touches the ground, 100 units are one lane.
// Each figure is drawn once per size and then only copied.
export const INK = '#2b1b33', PAPER = '#fff6e0';
export const C = { red: '#c8324f', blue: '#1f6f96', yellow: '#f0b93a', green: '#5f9a63', wood: '#d99b5b', wood2: '#b87a42', teal: '#4f9a94', pink: '#eb93a0', grey: '#a9adb8', brown: '#8a5a3c', orange: '#e8823c', cream: PAPER, olive: '#7d8250', plum: '#77507d' };
let g; // current context
const TAU = Math.PI * 2;
const pen = (w = 5) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; };
const shade = 'rgba(43,27,51,.16)', light = 'rgba(255,250,235,.38)';
/** Fill, one flat shadow on the right, one flat light on the left, then the ink line. */
function ink(path, fill, w = 5, flat = false) {
  const p = typeof path === 'string' ? new Path2D(path) : path;
  g.fillStyle = fill; g.fill(p);
  if (!flat) { g.save(); g.clip(p); g.fillStyle = shade; const b = ink.box; g.beginPath(); g.moveTo(b[0] + (b[2] - b[0]) * 0.7, b[1] - 9); g.lineTo(b[2] + 9, b[1] - 9); g.lineTo(b[2] + 9, b[3] + 9); g.lineTo(b[0] + (b[2] - b[0]) * 0.56, b[3] + 9); g.fill(); g.restore(); }
  if (w) { pen(w); g.stroke(p); }
}
ink.box = [-50, -100, 50, 0];
const box = (a, b, c, d) => { ink.box = [a, b, c, d]; };
const R = (x, y, w, h, r = 6) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const O = (x, y, rx, ry = rx, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; };
const line = (d, w = 5, col = INK) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
const dot = (x, y, r, col = INK) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function rr(x, y, w, h, r, fill, lw = 5, flat) { box(x, y, x + w, y + h); ink(R(x, y, w, h, r), fill, lw, flat); }
function oo(x, y, rx, ry, fill, lw = 5, flat, a = 0) { box(x - rx, y - ry, x + rx, y + ry); ink(O(x, y, rx, ry, a), fill, lw, flat); }
function pp(d, b, fill, lw = 5, flat) { box(...b); ink(d, fill, lw, flat); }

// ---------- people ----------
const SKIN = ['#f6cfa8', '#e0a878', '#b97a50', '#8a5638', '#f3bfa0'];
export const LOOKS = [
  { coat: '#e8823c', skin: 0, hair: '#8a5a3c', style: 'short', hat: 'cap', hatCol: '#4f9a94' }, { coat: '#4f9a94', skin: 2, hair: '#2b1b33', style: 'bun' }, { coat: '#f0b93a', skin: 1, hair: '#c8643c', style: 'long' },
  { coat: '#eb93a0', skin: 3, hair: '#5b3a4a', style: 'puff' }, { coat: '#7fa7c9', skin: 0, hair: '#e2b55a', style: 'tails' }, { coat: '#9a6fa0', skin: 4, hair: '#b9b9c4', style: 'short' }, { coat: '#8fae5d', skin: 2, hair: '#5a3a2a', style: 'short', hat: 'cap', hatCol: '#eb93a0' }, { coat: '#fff6e0', skin: 1, hair: '#d98a4a', style: 'tails' },
];
export const HERO = {
  cork: { coat: '#c8324f', skin: 0, hair: '#5a3a2a', style: 'short', hat: 'cap', hatCol: '#f0b93a', scarf: '#fff6e0' },
  granny: { coat: '#9a6fa0', skin: 4, hair: '#d9d6dc', style: 'bun', glasses: 1, bag: '#c8324f', skirt: 1 },
  kid: { coat: '#f0b93a', skin: 2, hair: '#2b1b33', style: 'puff', small: 1, horn: 1 },
  porter: { coat: '#3f7f96', skin: 3, hair: '#2b1b33', style: 'short', hat: 'cap', hatCol: '#3f7f96', wide: 1, beard: 1 },
  gardener: { coat: '#6d9a55', skin: 1, hair: '#c8643c', style: 'long', hat: 'straw', hatCol: '#ecc873' },
  magpie: { coat: '#3b2d4a', skin: 0, hair: '#fff6e0', style: 'long', hat: 'beret', hatCol: '#2b1b33', mask: 1 },
  smith: { coat: '#8a5a3c', skin: 2, hair: '#8b8b95', style: 'short', hat: 'cap', hatCol: '#6b5668', key: 1, beard: 1 },
  thief: { coat: '#3b2d4a', skin: 0, hair: '#5a3a2a', style: 'short', hat: 'beret', hatCol: '#2b1b33', mask: 1 },
  twins: { coat: '#eb93a0', skin: 0, hair: '#e2b55a', style: 'tails', twin: 1 },
};
const HELPER = [{ coat: '#7d8250', skin: 1, hair: '#5a3a2a', style: 'short', hat: 'bowler', hatCol: '#4b4a3a', grim: 1 }, { coat: '#8a6b58', skin: 0, hair: '#c8643c', style: 'long', hat: 'bowler', hatCol: '#5b4a3a', grim: 1 }, { coat: '#6f7a7a', skin: 3, hair: '#2b1b33', style: 'puff', hat: 'bowler', hatCol: '#3d3a4a', grim: 1 }];

/** view: 'back' runs away from us, 'front' comes at us, 'sit' is dizzy on the ground. frame 0..3 */
export function person(L, view = 'back', frame = 0) {
  if (L.twin) { g.save(); g.scale(0.86, 0.86); g.translate(-17, 0); person({ ...L, twin: 0 }, view, frame); g.translate(36, 0); person({ ...L, twin: 0, coat: '#7fa7c9' }, view, (frame + 2) % 4); g.restore(); return; }
  g.save(); if (L.small) g.scale(0.86, 0.86); if (L.wide) g.scale(1.16, 1.06);
  const skin = SKIN[L.skin], sit = view === 'sit', back = view === 'back', bob = sit ? 0 : [0, -3, 0, -3][frame], st = [9, 0, -9, 0][frame];
  if (sit) { oo(-15, -5, 11, 6, '#4a3a55', 4); oo(15, -5, 11, 6, '#4a3a55', 4); g.translate(0, 12); } else {
    for (const [x, k] of [[-8, st], [8, -st]]) { const up = Math.max(0, k) * 0.8; line(`M${x} -24L${x + k * 0.25} ${-7 - up}`, 12); line(`M${x} -24L${x + k * 0.25} ${-7 - up}`, 5, '#5b4a6b'); oo(x + k * 0.25, -4 - up, 8, 5, '#4a3a55', 3.5, true); }
    g.translate(0, bob);
  }
  // arms
  const arm = (x, y, x2, y2) => { line(`M${x} ${y}L${x2} ${y2}`, 13); line(`M${x} ${y}L${x2} ${y2}`, 6.5, L.coat); dot(x2, y2, 5.6); dot(x2, y2, 3.6, skin); };
  if (sit) { arm(-15, -42, -25, -24); arm(15, -42, 25, -24); } else if (back) { arm(-16, -46, -24, -58 - st * 0.6); arm(16, -46, 25, -60 + st * 0.6); } else { arm(-16, -44, -25, -36 - st); arm(16, -44, 25, -36 + st); }
  pp(L.skirt ? 'M-13 -56Q0 -62 13 -56L22 -18Q0 -11 -22 -18Z' : 'M-15 -54Q0 -61 15 -54L18 -21Q0 -15 -18 -21Z', [-20, -60, 20, -16], L.coat, 4.5);
  if (L.scarf) pp('M-14 -56Q0 -48 14 -56L15 -49Q0 -40 -15 -49Z', [-15, -57, 15, -42], L.scarf, 3.5, true);
  if (back && !L.bag) { rr(-9, -50, 18, 20, 5, L.pack || '#c8324f', 3.5); line('M-5 -41H5', 2.5); } else if (!back && L.team !== 0) line('M0 -50V-26', 2.5);
  if (L.bag) { line('M14 -48L25 -30', 3); rr(16, -34, 20, 16, 4, L.bag, 3.5); }
  // head
  const hy = -74, hair = L.hair;
  if (L.style === 'long') pp(`M-20 ${hy}Q-22 -52 -15 -50L15 -50Q22 -52 20 ${hy}Z`, [-20, -80, 20, -50], hair, 4);
  if (L.style === 'tails') { oo(-22, hy + 7, 7, 10, hair, 3.5, true, 0.4); oo(22, hy + 7, 7, 10, hair, 3.5, true, -0.4); }
  if (L.style === 'puff') oo(0, hy - 6, 25, 21, hair, 4);
  oo(0, hy, 18, 18.5, skin, 4.5);
  if (back) { if (L.style !== 'puff') pp(`M-18 ${hy + 5}Q-20 ${hy - 21} 0 ${hy - 20}Q20 ${hy - 21} 18 ${hy + 5}Q9 ${hy + 13} 0 ${hy + 11}Q-9 ${hy + 13} -18 ${hy + 5}Z`, [-18, hy - 20, 18, hy + 12], hair, 4); else oo(0, hy - 3, 19, 17, hair, 0, true); } else {
    if (L.style !== 'puff') pp(`M-18 ${hy - 2}Q-19 ${hy - 21} 0 ${hy - 20}Q19 ${hy - 21} 18 ${hy - 2}Q9 ${hy - 11} 0 ${hy - 9}Q-9 ${hy - 11} -18 ${hy - 2}Z`, [-18, hy - 20, 18, hy], hair, 4);
    if (L.mask) { rr(-17, hy - 7, 34, 11, 5, '#2b1b33', 0, true); dot(-7, hy - 1, 4, PAPER); dot(7, hy - 1, 4, PAPER); }
    if (sit) { for (const x of [-7, 7]) { line(`M${x - 4} ${hy - 4}L${x + 4} ${hy + 4}M${x + 4} ${hy - 4}L${x - 4} ${hy + 4}`, 3); } oo(0, hy + 10, 4, 3, '#8a3848', 2, true); } else {
      dot(-7, hy, 2.9); dot(7, hy, 2.9);
      if (L.grim) { line(`M-12 ${hy - 7}L-4 ${hy - 4}M12 ${hy - 7}L4 ${hy - 4}`, 3); line(`M-5 ${hy + 9}Q0 ${hy + 6} 5 ${hy + 9}`, 2.6); } else line(`M-6 ${hy + 7}Q0 ${hy + 13} 6 ${hy + 7}`, 2.8);
      if (L.beard) pp(`M-15 ${hy + 3}Q-13 ${hy + 21} 0 ${hy + 22}Q13 ${hy + 21} 15 ${hy + 3}Q0 ${hy + 13} -15 ${hy + 3}Z`, [-15, hy, 15, hy + 22], hair, 3, true);
      if (L.glasses) { g.strokeStyle = INK; g.lineWidth = 2.6; for (const x of [-7, 7]) { g.beginPath(); g.arc(x, hy, 6, 0, TAU); g.stroke(); } }
    }
  }
  if (L.style === 'bun') oo(0, hy - 23, 9, 8, hair, 4);
  if (L.hat === 'cap') { pp(`M-19 ${hy - 8}Q-18 ${hy - 27} 0 ${hy - 27}Q18 ${hy - 27} 19 ${hy - 8}Q0 ${hy - 15} -19 ${hy - 8}Z`, [-19, hy - 27, 19, hy - 8], L.hatCol, 4); if (!back) pp(`M-13 ${hy - 11}Q0 ${hy - 17} 13 ${hy - 11}Q15 ${hy - 4} 0 ${hy - 5}Q-15 ${hy - 4} -13 ${hy - 11}Z`, [-14, hy - 15, 14, hy - 4], L.hatCol, 3.5, true); dot(0, hy - 27, 3.4); }
  if (L.hat === 'bowler') { pp(`M-15 ${hy - 11}Q-15 ${hy - 31} 0 ${hy - 31}Q15 ${hy - 31} 15 ${hy - 11}Z`, [-15, hy - 31, 15, hy - 11], L.hatCol, 4); pp(`M-24 ${hy - 12}Q0 ${hy - 20} 24 ${hy - 12}Q0 ${hy - 4} -24 ${hy - 12}Z`, [-24, hy - 17, 24, hy - 6], L.hatCol, 4); }
  if (L.hat === 'straw') { oo(0, hy - 12, 31, 8, L.hatCol, 4); pp(`M-14 ${hy - 13}Q-14 ${hy - 31} 0 ${hy - 31}Q14 ${hy - 31} 14 ${hy - 13}Q0 ${hy - 8} -14 ${hy - 13}Z`, [-14, hy - 31, 14, hy - 10], L.hatCol, 4); line(`M-14 ${hy - 16}Q0 ${hy - 11} 14 ${hy - 16}`, 4, '#c8324f'); }
  if (L.hat === 'beret') { oo(-3, hy - 17, 21, 9, L.hatCol, 4); line(`M-3 ${hy - 26}V${hy - 30}`, 4); }
  if (L.horn) { g.save(); g.translate(24, -52); g.rotate(-0.5); pp('M-6 -5L16 -15V15L-6 5Z', [-6, -15, 16, 15], '#fff6e0', 4); rr(-12, -5, 8, 10, 2, '#c8324f', 3.5); g.restore(); }
  if (L.key) { g.save(); g.translate(26, -40); g.rotate(0.3); g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(0, -8, 7, 0, TAU); g.moveTo(0, 0); g.lineTo(0, 22); g.moveTo(0, 14); g.lineTo(8, 14); g.stroke(); g.strokeStyle = '#f0b93a'; g.lineWidth = 4; g.stroke(); g.restore(); }
  if (sit) for (let i = 0; i < 3; i++) star(-18 + i * 18, hy - 30 - (i % 2) * 7, 6, '#f0b93a');
  g.restore();
}
function star(x, y, r, col, w = 3) { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); g.fillStyle = col; g.fill(p); pen(w); g.stroke(p); }

// ---------- weapons (about 90 wide, standing on the ground) ----------
const WPN = {
  cork() { pp('M-13 0Q-20 -4 -20 -14V-44Q-20 -56 -8 -64V-84H8V-64Q20 -56 20 -44V-14Q20 -4 13 0Z', [-20, -84, 20, 0], '#5f9a63'); rr(-20, -40, 40, 22, 2, PAPER, 4, true); star(0, -29, 8, '#c8324f', 2.5); pp('M-9 -64L-10 -88H10L9 -64Z', [-10, -88, 10, -64], '#f0b93a', 4); pp('M-8 -90L-10 -108Q0 -114 10 -108L8 -90Z', [-10, -112, 10, -90], '#d99b5b', 4); line('M-22 -100L-34 -108M22 -100L34 -108M-20 -114L-28 -126M20 -114L28 -126', 4); },
  toast() { pp('M-22 -62V-88Q-34 -100 -16 -106H14Q32 -100 20 -88V-62Z', [-28, -106, 28, -62], '#e0a052', 4.5); pp('M-14 -66V-86Q-22 -94 -10 -97H8Q20 -94 12 -86V-66Z', [-18, -97, 18, -66], '#f6d49a', 0, true); pp('M-44 -8Q-46 -66 -28 -70H28Q46 -66 44 -8Q42 -2 34 -2H-34Q-42 -2 -44 -8Z', [-44, -70, 44, 0], '#c8324f'); rr(-28, -74, 56, 8, 4, '#6b2338', 3.5, true); dot(-14, -42, 5); dot(14, -42, 5); line('M-12 -24Q0 -16 12 -24', 5); rr(44, -52, 10, 14, 4, '#2b1b33', 3, true); },
  tennis() { g.save(); g.rotate(0.12); rr(-34, -52, 60, 48, 8, '#4f9a94'); g.restore(); g.save(); g.translate(6, -58); g.rotate(-0.7); rr(-14, -15, 62, 30, 8, '#fff6e0'); oo(48, 0, 8, 15, '#2b1b33', 4, true); g.restore(); oo(-28, -66, 15, 15, '#d8dd55', 4); line('M-40 -72Q-28 -66 -30 -53', 3, PAPER); oo(-8, -74, 14, 14, '#d8dd55', 4); oo(-20, 0 - 4, 9, 9, '#2b1b33', 3, true); oo(20, -2, 9, 9, '#2b1b33', 3, true); },
  blow() { pp('M-40 -20Q-46 -58 -8 -60Q26 -60 26 -34L54 -84L70 -74L36 -8Q10 2 -20 0Q-38 0 -40 -20Z', [-44, -84, 70, 0], '#e8823c'); oo(-8, -28, 18, 18, '#fff6e0', 4.5); line('M-8 -40V-16M-20 -28H4M-16 -36L0 -20M0 -36L-16 -20', 4); line('M-30 -56Q-20 -80 4 -62', 9); line('M66 -96Q74 -108 86 -100M76 -84Q90 -90 94 -78', 4); },
  spray() { rr(-34, -14, 68, 12, 5, '#1f6f96'); rr(-8, -46, 16, 34, 4, '#f0b93a'); pp('M-30 -46Q-30 -60 0 -60Q30 -60 30 -46Z', [-30, -60, 30, -46], '#5f9a63'); for (const [a, b] of [[-26, -92], [0, -104], [26, -92]]) { line(`M${a * 0.5} -64Q${a} ${b + 8} ${a * 1.7} ${b + 14}`, 5, '#4f9ac0'); pp(`M${a * 1.8} ${b}Q${a * 1.8 + 9} ${b + 16} ${a * 1.8} ${b + 18}Q${a * 1.8 - 9} ${b + 16} ${a * 1.8} ${b}Z`, [a * 1.8 - 8, b, a * 1.8 + 8, b + 18], '#8fc9e0', 3, true); } },
  vac() { line('M18 -40Q60 -70 40 -96Q26 -112 4 -100', 15); line('M18 -40Q60 -70 40 -96Q26 -112 4 -100', 7, '#a9adb8'); pp('M-22 -112L10 -106L6 -90L-30 -92Z', [-30, -112, 10, -90], '#6b5668', 4.5); pp('M-44 -14Q-46 -50 -6 -52Q38 -52 40 -14Q38 -4 28 -4H-34Q-44 -4 -44 -14Z', [-44, -52, 40, 0], '#9a6fa0'); oo(-26, -4, 11, 11, '#2b1b33', 3, true); oo(24, -4, 11, 11, '#2b1b33', 3, true); dot(-16, -30, 4.5); dot(6, -30, 4.5); line('M-14 -18Q-5 -12 4 -18', 4); },
  party() { g.save(); g.rotate(0.3); pp('M-20 -10L-30 -80H30L20 -10Q0 0 -20 -10Z', [-30, -80, 30, 0], '#f0b93a'); for (let i = 0; i < 3; i++) line(`M${-26 + i * 3} ${-64 + i * 22}L${26 - i * 3} ${-54 + i * 22}`, 7, ['#c8324f', '#1f6f96', '#c8324f'][i]); oo(0, -80, 30, 9, '#6b2338', 4.5, true); g.restore(); for (const [x, y, c] of [[2, -112, '#c8324f'], [28, -108, '#4f9a94'], [44, -92, '#f0b93a'], [18, -124, '#eb93a0']]) rr(x, y, 10, 10, 2, c, 3, true); },
  umbrella() { line('M0 -90V-8Q0 4 12 2Q18 0 18 -8', 11); line('M0 -90V-8Q0 4 12 2Q18 0 18 -8', 4, '#d99b5b'); pp('M-52 -54Q-46 -106 0 -108Q46 -106 52 -54Q39 -66 26 -54Q13 -66 0 -54Q-13 -66 -26 -54Q-39 -66 -52 -54Z', [-52, -108, 52, -54], '#c8324f'); pp('M-26 -54Q-22 -92 0 -108Q22 -92 26 -54Q13 -66 0 -54Q-13 -66 -26 -54Z', [-26, -108, 26, -54], '#fff6e0', 4, true); line('M0 -108V-116', 5); },
  spud() { pp('M-30 -18Q-34 -46 -6 -50Q28 -52 34 -24Q34 -2 4 -2Q-26 0 -30 -18Z', [-32, -50, 34, 0], '#c99a5b'); dot(-10, -32, 3); dot(8, -20, 3); dot(14, -36, 3); },
};
// ---------- shots ----------
const SHOT = {
  cork() { pp('M-8 -10L-10 8Q0 13 10 8L8 -10Q0 -14 -8 -10Z', [-10, -13, 10, 11], '#d99b5b', 4); }, toast() { pp('M-14 14V-4Q-22 -14 -8 -17H8Q22 -14 14 -4V14Z', [-19, -17, 19, 14], '#e0a052', 4); pp('M-8 9V-4Q-13 -10 -4 -11H4Q13 -10 8 -4V9Z', [-10, -11, 10, 9], '#f6d49a', 0, true); },
  tennis() { oo(0, 0, 12, 12, '#d8dd55', 4); line('M-9 -6Q0 0 -2 10', 2.6, PAPER); }, vac() { oo(0, 0, 11, 9, '#b9a7bf', 4); line('M-11 -5L-17 -9M11 -5L17 -9M-8 7L-13 13M8 7L13 13', 3); dot(-4, -1, 1.8); dot(4, -1, 1.8); },
  party() { oo(0, 0, 24, 24, '#f0b93a', 5); line('M-21 -8Q0 4 21 -8M-22 8Q0 20 22 8', 6, '#c8324f'); oo(0, 0, 24, 24, 'rgba(0,0,0,0)', 5, true); }, umbrella() { line('M0 14V-10Q0 -18 -8 -16', 9); line('M0 14V-10Q0 -18 -8 -16', 3.5, '#f0b93a'); },
  spud() { oo(0, 0, 17, 14, '#c99a5b', 4.5); dot(-5, -3, 2); dot(6, 3, 2); }, pea() { oo(0, 0, 8, 8, '#7d8250', 4); }, drop() { pp('M0 -12Q10 2 0 8Q-10 2 0 -12Z', [-7, -12, 7, 8], '#8fc9e0', 3.2, true); }, puff() { line('M-13 6Q-14 -8 0 -8Q12 -8 10 2Q6 8 1 3', 7); line('M-13 6Q-14 -8 0 -8Q12 -8 10 2Q6 8 1 3', 3, PAPER); },
};
// ---------- junk ----------
const JNK = {
  mattress() { g.save(); g.rotate(-0.06); rr(-46, -84, 92, 78, 12, '#dfe3d0'); for (let i = 0; i < 4; i++) line(`M${-32 + i * 21} -80V-10`, 5, '#a3b7c9'); oo(-16, -34, 17, 11, '#c9b06a', 0, true); oo(22, -62, 10, 7, '#c9b06a', 0, true); rr(-46, -84, 92, 78, 12, 'rgba(0,0,0,0)', 5, true); dot(-14, -52, 4); dot(14, -52, 4); line('M-10 -34Q0 -42 10 -34', 4); g.restore(); for (const x of [-30, 0, 30]) pp(`M${x} -6Q${x + 7} 6 ${x} 8Q${x - 7} 6 ${x} -6Z`, [x - 6, -6, x + 6, 8], '#8fc9e0', 3, true); },
  dog() { line('M34 -36Q52 -44 48 -62', 12); line('M34 -36Q52 -44 48 -62', 5, '#d99b5b'); for (const x of [-20, -6, 16, 30]) { line(`M${x} -22V-6`, 13); line(`M${x} -22V-6`, 6, '#d99b5b'); } pp('M-28 -44Q0 -54 34 -44Q44 -20 26 -16H-20Q-34 -22 -28 -44Z', [-30, -50, 40, -16], '#d99b5b'); oo(-28, -56, 25, 22, '#d99b5b'); pp('M-46 -70L-52 -92L-30 -76Z', [-52, -92, -30, -70], '#8a5a3c', 4.5); pp('M-14 -74L-4 -92L-6 -66Z', [-14, -92, -4, -66], '#8a5a3c', 4.5); oo(-36, -46, 15, 10, PAPER, 4, true); oo(-38, -52, 6, 4.500, INK, 0, true); pp('M-46 -42Q-36 -28 -26 -42Z', [-46, -42, -26, -30], '#c8324f', 4, true); dot(-36, -64, 3); dot(-20, -64, 3); line('M-62 -56L-72 -62M-62 -44L-74 -44M-60 -34L-70 -26', 4); },
  hiccup() { rr(-36, -48, 72, 46, 4, '#8a5a3c'); line('M-36 -26H36M-12 -48V-2M12 -48V-2', 4); for (const [x, y, r, c] of [[-20, -66, 15, '#eb93a0'], [12, -72, 19, '#a9d5c5'], [30, -98, 10, '#f0b93a'], [-10, -98, 11, '#a9c9e0']]) { oo(x, y, r, r, c, 4); dot(x - r * 0.3, y - 1, 2.4); dot(x + r * 0.3, y - 1, 2.4); oo(x, y + r * 0.45, 2.6, 3.4, INK, 0, true); } },
};
// ---------- creatures ----------
const FOE = {
  gnome(f) { const s = [6, 0, -6, 0][f]; oo(-9 + s * 0.4, -4, 9, 6, '#4a3a55', 4, true); oo(9 - s * 0.4, -4 - Math.abs(s) * 0.4, 9, 6, '#4a3a55', 4, true); pp('M-18 -34Q0 -42 18 -34L21 -8Q0 -2 -21 -8Z', [-20, -40, 20, -4], '#4a7fb0'); line('M-19 -16H19', 5); line(`M-18 -30L-30 ${-44 - s}M18 -30L30 ${-44 + s}`, 10); line(`M-18 -30L-30 ${-44 - s}M18 -30L30 ${-44 + s}`, 4, '#4a7fb0'); oo(0, -46, 16, 14, '#f3bfa0', 4); pp('M-17 -46Q-16 -18 0 -14Q16 -18 17 -46Q8 -38 0 -40Q-8 -38 -17 -46Z', [-17, -46, 17, -14], '#fff6e0', 4); pp('M-20 -52Q-10 -72 4 -98Q12 -76 20 -52Q0 -60 -20 -52Z', [-20, -98, 20, -50], '#c8324f'); oo(0, -43, 5, 4, '#e07a6a', 3, true); dot(-7, -50, 2.6); dot(7, -50, 2.6); line('M-13 -56L-4 -53M13 -56L4 -53', 3.4); },
  chair(f) { const a = [0, 6, 0, -6][f]; for (const x of [-26, 0, 26]) { line(`M0 -16L${x + a * 0.3} -8`, 8); oo(x + a * 0.3, -5, 6, 6, INK, 0, true); } line('M0 -36V-14', 10); rr(-30, -48, 60, 16, 7, '#4f9a94'); pp('M-26 -52Q-32 -104 0 -106Q32 -104 26 -52Z', [-28, -106, 28, -52], '#4f9a94'); line('M-30 -46Q-46 -60 -36 -72M30 -46Q46 -60 36 -72', 8); oo(-10, -82, 8, 9, PAPER, 3.5, true); oo(10, -82, 8, 9, PAPER, 3.5, true); dot(-9, -79, 3.4); dot(9, -79, 3.4); line('M-20 -95L-5 -89M20 -95L5 -89', 4.5); pp('M-14 -68H14Q10 -56 0 -56Q-10 -56 -14 -68Z', [-14, -68, 14, -56], '#6b2338', 3.5, true); rr(-8, -68, 6, 5, 1, PAPER, 0, true); rr(3, -68, 6, 5, 1, PAPER, 0, true); },
  toaster(f) { const h = [0, 7, 11, 5][f]; g.translate(0, -h); line('M-16 -8L-20 2M16 -8L20 2', 8); if (f > 1) for (const x of [-14, 12]) pp(`M${x - 10} -60V-78Q${x - 14} -88 ${x} -88Q${x + 14} -88 ${x + 10} -78V-60Z`, [x - 12, -88, x + 12, -60], '#e0a052', 3.5); pp('M-34 -10Q-37 -60 -20 -64H20Q37 -60 34 -10Q30 -6 0 -6Q-30 -6 -34 -10Z', [-35, -64, 35, -6], '#a9adb8'); rr(-24, -68, 48, 8, 3, '#4a3a55', 3, true); line('M-24 -50L-6 -42M24 -50L6 -42', 5.500); dot(-13, -36, 5, '#c8324f'); dot(13, -36, 5, '#c8324f'); dot(-13, -36, 2); dot(13, -36, 2); pp('M-18 -24H18L12 -13H-12Z', [-18, -24, 18, -13], '#6b2338', 3.5, true); line('M-9 -24V-14M0 -24V-13M9 -24V-14', 3, PAPER); line('M34 -20Q48 -16 46 -2', 5); },
  wardrobe(f) { const a = [-1.5, 0, 1.5, 0][f]; g.rotate(a * 0.02); rr(-34, -12, 14, 12, 3, '#6b4630', 4); rr(20, -12, 14, 12, 3, '#6b4630', 4); rr(-44, -134, 88, 126, 5, '#a9683f'); pp('M-50 -132Q0 -160 50 -132V-122H-50Z', [-50, -150, 50, -122], '#8a5235'); rr(-37, -116, 34, 94, 3, '#c07f50', 4); rr(3, -116, 34, 94, 3, '#c07f50', 4); oo(-19, -88, 10, 12, PAPER, 4, true); oo(19, -88, 10, 12, PAPER, 4, true); dot(-17, -84, 4.500); dot(17, -84, 4.500); line('M-32 -106L-8 -99M32 -106L8 -99', 6); pp('M-24 -62H24V-34H-24Z', [-24, -62, 24, -34], '#4a2433', 4, true); for (let i = 0; i < 5; i++) pp(`M${-24 + i * 9.6} -62L${-19.2 + i * 9.6} -52L${-14.4 + i * 9.6} -62Z`, [0, 0, 1, 1], PAPER, 2.2, true); rr(-16, -44, 32, 12, 3, '#c8324f', 3, true); },
  raccoon(f) { const s = [5, 0, -5, 0][f]; line(`M26 -26Q48 -34 ${44 + s} -60`, 19); line(`M26 -26Q48 -34 ${44 + s} -60`, 11, '#8b8b95'); line(`M38 -36L45 -30M43 -48L52 -44`, 6); for (const x of [-14, 12]) line(`M${x} -14L${x + s} -3`, 11); pp('M-24 -40Q0 -52 26 -40Q32 -12 18 -10H-16Q-30 -14 -24 -40Z', [-28, -46, 30, -10], '#8b8b95'); oo(0, -58, 25, 20, '#a9adb8'); pp('M-22 -70L-22 -86L-6 -76Z', [-22, -86, -6, -70], '#8b8b95', 4); pp('M22 -70L22 -86L6 -76Z', [6, -86, 22, -70], '#8b8b95', 4); pp('M-24 -62Q-12 -70 0 -60Q12 -70 24 -62Q20 -48 8 -52Q0 -56 -8 -52Q-20 -48 -24 -62Z', [-24, -68, 24, -50], INK, 0, true); dot(-10, -58, 4, PAPER); dot(10, -58, 4, PAPER); dot(-9, -57, 2); dot(11, -57, 2); oo(0, -48, 4, 3, INK, 0, true); line('M-6 -43Q0 -39 6 -43', 3); },
};
/** The Dealer: patched top hat, moustache, long coat. mood 0 trots, 1 grins, 2 winds up, 3 dizzy */
export function dealer(mood = 0, f = 0) {
  const s = [8, 0, -8, 0][f], b = [0, -3, 0, -3][f];
  for (const [x, k] of [[-12, s], [12, -s]]) { line(`M${x} -34L${x + k * 0.3} ${-6 - Math.max(0, k) * 0.8}`, 15); pp(`M${x + k * 0.3 - 9} ${-Math.max(0, k) * 0.8}Q${x + k * 0.3 - 10} ${-12 - Math.max(0, k) * 0.8} ${x + k * 0.3 + 4} ${-11 - Math.max(0, k) * 0.8}Q${x + k * 0.3 + 14} ${-6 - Math.max(0, k) * 0.8} ${x + k * 0.3 + 12} ${-Math.max(0, k) * 0.8}Z`, [x - 10, -14, x + 14, 0], '#6b4630', 4, true); }
  g.translate(0, b);
  const arm = (x, y, x2, y2) => { line(`M${x} ${y}L${x2} ${y2}`, 20); line(`M${x} ${y}L${x2} ${y2}`, 11, '#5d7a56'); oo(x2, y2, 8, 8, '#e0a878', 4, true); };
  if (mood === 2) { arm(-24, -88, -44, -124); arm(24, -88, 44, -124); } else if (mood === 3) { arm(-24, -86, -40, -56); arm(24, -86, 40, -56); } else { arm(-24, -86, -38, -62 + s * 0.4); arm(24, -86, 38, -62 - s * 0.4); }
  pp('M-24 -98Q0 -108 24 -98Q30 -60 34 -20Q20 -14 6 -22L0 -50L-6 -22Q-20 -14 -34 -20Q-30 -60 -24 -98Z', [-34, -104, 34, -14], '#5d7a56'); pp('M-12 -100L0 -64L12 -100Q0 -106 -12 -100Z', [-12, -104, 12, -64], '#c8a24a', 4, true); dot(0, -80, 2.600); dot(0, -90, 2.600);
  rr(-30, -46, 15, 14, 2, '#c8324f', 3, true); line('M-34 -39H-28M-23 -50V-44M-11 -39H-17', 2.600); rr(14, -62, 13, 12, 2, '#f0b93a', 3, true);
  const y = -120; oo(0, y, 23, 23, '#e0a878'); oo(-23, y + 2, 5, 7, '#e0a878', 4, true); oo(23, y + 2, 5, 7, '#e0a878', 4, true);
  if (mood === 3) { line(`M-14 ${y - 8}L-4 ${y + 2}M-4 ${y - 8}L-14 ${y + 2}M14 ${y - 8}L4 ${y + 2}M4 ${y - 8}L14 ${y + 2}`, 4); } else { oo(-9, y - 3, 7, 7, PAPER, 3.5, true); oo(9, y - 3, 7, 7, PAPER, 3.5, true); const e = mood === 0 ? -3 : 1; dot(-8, y - 3 + e, 3); dot(10, y - 3 + e, 3); line(mood === 2 ? `M-18 ${y - 15}L-4 ${y - 9}M18 ${y - 15}L4 ${y - 9}` : `M-18 ${y - 12}Q-10 ${y - 18} -3 ${y - 12}M18 ${y - 12}Q10 ${y - 18} 3 ${y - 12}`, 4.5); }
  if (mood === 1 || mood === 2) pp(`M-13 ${y + 12}Q0 ${y + 16} 13 ${y + 12}Q8 ${y + 25} 0 ${y + 24}Q-8 ${y + 25} -13 ${y + 12}Z`, [-13, y + 12, 13, y + 25], PAPER, 3.5, true);
  oo(0, y + 4, 6, 5, '#d08860', 3.5, true); pp(`M0 ${y + 8}Q-12 ${y + 3} -28 ${y + 10}Q-34 ${y + 2} -36 ${y + 8}Q-30 ${y + 22} -14 ${y + 17}Q-4 ${y + 16} 0 ${y + 10}Q4 ${y + 16} 14 ${y + 17}Q30 ${y + 22} 36 ${y + 8}Q34 ${y + 2} 28 ${y + 10}Q12 ${y + 3} 0 ${y + 8}Z`, [-34, y + 4, 34, y + 20], '#6b4630', 4, true);
  g.save(); if (mood === 3) { g.translate(6, 0); g.rotate(0.14); } pp(`M-20 ${y - 16}L-23 ${y - 64}Q0 ${y - 74} 23 ${y - 64}L20 ${y - 16}Z`, [-23, y - 70, 23, y - 16], '#4a3a55'); pp(`M-21 ${y - 30}L-20.500 ${y - 20}Q0 ${y - 13} 20.500 ${y - 20}L21 ${y - 30}Q0 ${y - 23} -21 ${y - 30}Z`, [-21, y - 30, 21, y - 16], '#c8324f', 3.5, true); pp(`M-36 ${y - 16}Q0 ${y - 27} 36 ${y - 16}Q0 ${y - 4} -36 ${y - 16}Z`, [-36, y - 22, 36, y - 8], '#4a3a55'); rr(3, y - 55, 14, 13, 2, '#c8a24a', 3, true); line(`M2 ${y - 60}V${y - 53}M0 ${y - 49}H6M18 ${y - 44}L13 ${y - 41}`, 2.500); g.restore();
  if (mood === 3) for (let i = 0; i < 4; i++) star(-36 + i * 24, y - 78 - (i % 2) * 9, 8, '#f0b93a');
}
export function cart() { pp('M-62 -44H62L52 -10H-52Z', [-62, -44, 62, -10], '#d99b5b'); line('M-58 -30H58M-22 -44L-19 -10M22 -44L19 -10', 4); line('M62 -40L92 -58M-62 -40L-92 -58', 9); line('M62 -40L92 -58M-62 -40L-92 -58', 3.500, '#b87a42'); for (const x of [-34, 34]) { oo(x, -10, 17, 17, '#c8324f'); oo(x, -10, 10, 10, PAPER, 4, true); line(`M${x - 10} -10H${x + 10}M${x} -20V0`, 3.500); } }
// ---------- crates ----------
export function crate(type) {
  const wood = type === 'special' ? '#eb93a0' : type === 'weapon' ? '#7fb3c4' : '#d99b5b';
  if (type === 'people') { for (const [x, i, y] of [[-24, 0, 0], [22, 3, 2], [0, 4, 8]]) { g.save(); g.translate(x, -22 + y); g.scale(0.72, 0.72); person(LOOKS[i], 'front', 1); g.restore(); } }
  rr(-43, -60, 86, 58, 5, wood); line('M-43 -45H43M-43 -17H43', 3.5, 'rgba(43,27,51,.55)'); for (const x of [-37, 37]) for (const y of [-53, -9]) dot(x, y, 2.600);
  rr(-34, -52, 68, 40, 6, PAPER, 4, true);
}
function mark(kind) { // small round tags
  if (kind === 'tag') { g.save(); g.rotate(-0.12); pp('M-32 -13H20L33 0L20 13H-32Z', [-32, -13, 33, 13], '#c8324f', 4.5, true); dot(21, 0, 3.5, PAPER); g.fillStyle = PAPER; g.font = '900 21px Rockwell, "Roboto Slab", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('×2', -7, 1); g.restore(); }
  if (kind === 'cover') { pp('M-46 -4Q-52 -70 -20 -92Q0 -104 22 -90Q52 -70 46 -4Q34 -12 24 -2Q12 -12 0 -2Q-12 -12 -24 -2Q-34 -12 -46 -4Z', [-48, -98, 48, 0], '#6f6a9a'); line('M-20 -84Q-30 -50 -26 -16M18 -84Q28 -50 24 -16', 4, 'rgba(43,27,51,.4)'); g.fillStyle = PAPER; g.font = '900 44px Rockwell, "Roboto Slab", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = INK; g.strokeText('?', 0, -62); g.fillText('?', 0, -62); }
  if (kind === 'star') star(0, 0, 17, '#f0b93a', 4); if (kind === 'p1') oo(0, 0, 15, 15, '#c8324f', 5, true); if (kind === 'p2') pp('M0 -19L19 0L0 19L-19 0Z', [-19, -19, 19, 19], '#1f6f96', 5, true);
  if (kind === 'horn') { pp('M-8 -7L18 -19V19L-8 7Z', [-8, -19, 18, 19], '#f0b93a', 5, true); rr(-18, -7, 11, 14, 3, '#c8324f', 4.5, true); }
  if (kind === 'heart') pp('M0 14Q-22 -2 -14 -13Q-6 -19 0 -9Q6 -19 14 -13Q22 -2 0 14Z', [-18, -16, 18, 14], '#c8324f', 4, true);
}
// ---------- the town ----------
const HOUSE = [['#e9a05c', '#a8453f'], ['#d9726a', '#6d4a6b'], ['#8fb59a', '#3f6e73'], ['#f0cd7c', '#b5593f'], ['#a9b8d4', '#5a5688'], ['#e6b7a0', '#7d8250']];
export function house(i, lit) {
  const [wall, roof] = HOUSE[i % 6], h = [190, 235, 170, 210, 250, 180][i % 6], w = [84, 72, 96, 78, 70, 90][i % 6];
  rr(-w, -h, w * 2, h, 3, wall, 6);
  if (i % 3 === 0) pp(`M${-w - 12} ${-h}L0 ${-h - 84}L${w + 12} ${-h}Z`, [-w, -h - 84, w, -h], roof, 6); else if (i % 3 === 1) pp(`M${-w} ${-h}V${-h - 26}H${-w * 0.6}V${-h - 50}H${-w * 0.25}V${-h - 74}H${w * 0.25}V${-h - 50}H${w * 0.6}V${-h - 26}H${w}V${-h}Z`, [-w, -h - 74, w, -h], roof, 6); else pp(`M${-w - 10} ${-h}Q${-w} ${-h - 60} ${-w * 0.5} ${-h - 62}H${w * 0.5}Q${w} ${-h - 60} ${w + 10} ${-h}Z`, [-w, -h - 62, w, -h], roof, 6);
  rr(w * 0.45, -h - 84, 18, 40, 2, '#a8453f', 5);
  const rows = Math.floor((h - 78) / 58);
  for (let r = 0; r < rows; r++) for (const x of w > 80 ? [-52, 0, 52] : [-34, 34]) { const on = (r * 3 + x + i * 7) % 4 < (lit ? 3 : 1); rr(x - 15, -h + 18 + r * 58, 30, 36, 3, on ? '#ffe9a3' : '#5f6f8f', 4.5, true); line(`M${x} ${-h + 20 + r * 58}V${-h + 52 + r * 58}M${x - 13} ${-h + 35 + r * 58}H${x + 13}`, 3); if (on && (r + i) % 3 === 0 && x <= 0) { g.save(); g.beginPath(); g.rect(x - 13, -h + 20 + r * 58, 26, 33); g.clip(); g.translate(x, -h + 82 + r * 58); g.scale(0.62, 0.62); person(LOOKS[(i + r) % 8], 'front', 1); g.restore(); rr(x - 15, -h + 18 + r * 58, 30, 36, 3, 'rgba(0,0,0,0)', 4.5, true); } rr(x - 18, -h + 55 + r * 58, 36, 7, 2, roof, 3.5, true); }
  rr(-17, -56, 34, 56, 4, roof, 5); dot(9, -28, 3.5, '#f0b93a'); rr(-24, -4, 48, 7, 2, '#cbb8a8', 4, true);
  if (i % 2) { pp(`M${-w + 6} -52H${-22}V-40Q${-w * 0.4} -30 ${-w + 6} -40Z`, [-w, -52, -20, -34], PAPER, 4.5); }
}
export function prop(i, pal) {
  if (i === 0) { line('M0 0V-150', 12); line('M0 0V-150', 5, '#6b5668'); pp('M-17 -150H17L11 -184H-11Z', [-17, -184, 17, -150], '#ffe9a3', 5, true); pp('M-15 -184Q0 -200 15 -184Z', [-15, -196, 15, -184], '#6b5668', 5, true); rr(-9, -8, 18, 9, 3, '#6b5668', 4.5, true); } else if (i === 1) { rr(-8, -54, 16, 54, 4, '#8a5a3c'); oo(-20, -84, 34, 32, pal.tree, 6); oo(22, -92, 32, 32, pal.tree, 6); oo(0, -122, 34, 32, pal.tree, 6); g.fillStyle = pal.tree; g.beginPath(); g.arc(0, -95, 26, 0, TAU); g.fill(); line('M-24 -100Q-16 -108 -8 -100M12 -128Q20 -134 26 -126M18 -84Q26 -90 32 -82', 4, 'rgba(43,27,51,.45)'); } else if (i === 2) { rr(-52, -46, 104, 34, 12, '#d9726a'); rr(-60, -62, 22, 52, 9, '#c8584f'); rr(38, -62, 22, 52, 9, '#c8584f'); rr(-40, -84, 80, 42, 12, '#d9726a'); line('M0 -82V-46', 4); } else if (i === 3) { rr(-26, -108, 52, 104, 7, '#c9dce0'); line('M-26 -70H26M14 -92V-80M14 -60V-40', 5); rr(30, -46, 46, 42, 3, '#d99b5b'); line('M53 -46V-4M30 -25H76', 4); } else if (i === 4) { line('M-30 0L-18 -46M30 0L18 -46', 7); oo(0, -48, 40, 12, '#b87a42'); line('M0 -58Q-6 -80 0 -92', 6); pp('M-28 -92L-14 -126H14L28 -92Z', [-28, -126, 28, -92], '#f0b93a'); } else if (i === 5) { for (const [x, y, r] of [[-26, 0, 0.1], [20, 0, -0.1], [-4, -34, 0]]) { g.save(); g.translate(x, y); g.rotate(r); pp('M-22 0Q-30 -30 -8 -38L-12 -50L0 -44L12 -50L8 -38Q30 -30 22 0Z', [-26, -48, 26, 0], '#5b5570'); g.restore(); } } else { line('M-34 0V-34M0 0V-34M34 0V-34', 8, INK); line('M-46 -14H46M-46 -28H46', 9); line('M-46 -14H46M-46 -28H46', 3.500, PAPER); }
}
export function tram() { rr(-46, -128, 92, 122, 14, '#c8324f', 6); rr(-37, -112, 74, 46, 8, '#bfe0e4', 5); line('M0 -112V-66', 5); rr(-46, -58, 92, 14, 0, PAPER, 5, true); oo(-26, -28, 9, 9, '#ffe9a3', 4.5, true); oo(26, -28, 9, 9, '#ffe9a3', 4.5, true); oo(0, -28, 12, 12, '#f0b93a', 4.5, true); rr(-22, -146, 44, 18, 4, INK, 0, true); rr(-40, -10, 80, 12, 3, '#4a3a55', 5, true); g.fillStyle = '#f0b93a'; g.font = '900 15px Rockwell, serif'; g.textAlign = 'center'; g.fillText('13', 0, -132); }
export function barrier() { line('M-38 0V-40M38 0V-40', 9); rr(-48, -62, 96, 26, 4, PAPER, 5); g.save(); g.beginPath(); g.rect(-46, -60, 92, 22); g.clip(); for (let i = -3; i < 4; i++) pp(`M${i * 30 - 6} -36L${i * 30 + 14} -62H${i * 30 + 28}L${i * 30 + 8} -36Z`, [0, 0, 1, 1], '#c8324f', 0, true); g.restore(); rr(-48, -62, 96, 26, 4, 'rgba(0,0,0,0)', 5, true); oo(-34, -72, 9, 9, '#f0b93a', 4.5, true); oo(34, -72, 9, 9, '#f0b93a', 4.500, true); }

// ---------- one picture per figure and size ----------
const DRAW = {
  crew: (i, f) => person({ ...LOOKS[i % 8] }, 'back', f), crewA: (i, f) => person({ ...LOOKS[i % 8], coat: ['#c8324f', '#d9626f'][i % 2], pack: PAPER }, 'back', f), crewB: (i, f) => person({ ...LOOKS[i % 8], coat: ['#1f6f96', '#4f94b5'][i % 2], pack: PAPER }, 'back', f),
  frontA: (i, f) => person({ ...LOOKS[i % 8], coat: ['#c8324f', '#d9626f'][i % 2] }, 'front', f), frontB: (i, f) => person({ ...LOOKS[i % 8], coat: ['#1f6f96', '#4f94b5'][i % 2] }, 'front', f),
  front: (i, f) => person(LOOKS[i % 8], 'front', f), sit: (i) => person(LOOKS[i % 8], 'sit', 0), helper: (i, f) => person(HELPER[i % 3], 'front', f), helperSit: (i) => person(HELPER[i % 3], 'sit', 0),
  hero: (id, f) => person(HERO[id], 'back', f), heroFront: (id, f) => person(HERO[id], 'front', f || 0),
  weapon: (id) => { g.scale(0.86, 0.86); WPN[id](); }, shot: (id) => SHOT[id](), junk: (id) => JNK[id](), foe: (id, f) => FOE[id](f), dealer: (m, f) => dealer(m, f), cart, crate, mark, house: (i, lit) => house(i, lit), prop: (i, p) => prop(i, PAL[p] || PAL.garden), tram, barrier,
};
const BOX = { house: [-125, -350, 125, 12], prop: [-85, -205, 90, 12], dealer: [-62, -215, 62, 8], cart: [-102, -66, 102, 14], tram: [-56, -156, 56, 10], weapon: [-60, -122, 90, 12], foe: [-66, -165, 66, 12], crate: [-52, -112, 52, 8], junk: [-82, -122, 62, 16], shot: [-34, -34, 34, 34], mark: [-56, -108, 56, 34], barrier: [-58, -88, 58, 8] }, PERSON = [-46, -122, 50, 8];
const cache = new Map(), STEPS = [12, 18, 26, 38, 54, 76, 108, 150, 210, 300, 420];
export const cacheSize = () => cache.size;
/** Draws a figure standing at x, y. `size` is the width of a lane there in pixels. */
export function put(ctx, kind, a, b, x, y, size, { flip = 1, squash = 1, turn = 0, alpha = 1 } = {}) {
  const dpr = put.dpr, want = size * dpr; let px = STEPS.at(-1); for (const s of STEPS) if (s >= want * 0.92) { px = s; break; }
  const key = kind + '|' + a + '|' + b + '|' + px, bx = BOX[kind] || PERSON, k = px / 100;
  let im = cache.get(key);
  if (!im) {
    im = document.createElement('canvas'); im.width = Math.ceil((bx[2] - bx[0]) * k) + 2; im.height = Math.ceil((bx[3] - bx[1]) * k) + 2;
    const c = im.getContext('2d'), old = g; c.translate(1 - bx[0] * k, 1 - bx[1] * k); c.scale(k, k); g = c; DRAW[kind](a, b); g = old; cache.set(key, im);
  }
  const q = size / 100, w = (bx[2] - bx[0]) * q, h = (bx[3] - bx[1]) * q;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  if (flip === 1 && squash === 1 && !turn) ctx.drawImage(im, x + bx[0] * q, y + bx[1] * q, w, h); else { ctx.save(); ctx.translate(x, y); if (turn) ctx.rotate(turn); ctx.scale(flip * (2 - squash), squash); ctx.drawImage(im, bx[0] * q, bx[1] * q, w, h); ctx.restore(); }
  if (alpha !== 1) ctx.globalAlpha = 1;
}
put.dpr = 1;
/** A picture for a card or a button. */
export function icon(kind, a, b, px = 48, zoom = 1) {
  const el = document.createElement('canvas'), d = Math.min(3, globalThis.devicePixelRatio || 1); el.width = el.height = px * d; el.style.width = el.style.height = px + 'px'; el.setAttribute('aria-hidden', 'true');
  const bx = kind === 'shot' || kind === 'mark' && a !== 'cover' ? [-26, -26, 26, 26] : kind === 'weapon' ? [-58, -112, 72, 6] : kind.includes('hero') || kind === 'front' || kind === 'helper' ? [-46, -112, 46, 4] : BOX[kind] || PERSON, c = el.getContext('2d');
  const k = px * d / Math.max(bx[2] - bx[0], bx[3] - bx[1]) * zoom; c.translate(px * d / 2 - (bx[0] + bx[2]) / 2 * k, px * d / 2 - (bx[1] + bx[3]) / 2 * k); c.scale(k, k); const old = g; g = c; DRAW[kind](a, b); g = old; return el;
}
export const PAL = {
  garden: { sky: '#f7c98b', sky2: '#f2ac7a', far: '#c98a7a', ground: '#9dbb7c', ground2: '#90af70', walk: '#e9d6b4', road: '#c3b3bd', road2: '#b9a8b4', tree: '#6d9a55', line: '#fff6e0' },
  tram: { sky: '#f3b98f', sky2: '#e89a80', far: '#a8707c', ground: '#d4b28c', ground2: '#c9a57e', walk: '#eed9bd', road: '#b7aab9', road2: '#ab9eae', tree: '#7f9a55', line: '#fff6e0' },
  works: { sky: '#f8d79a', sky2: '#f0b76d', far: '#b98a62', ground: '#d8bb7e', ground2: '#ccad6e', walk: '#ead9b8', road: '#bfae9f', road2: '#b4a293', tree: '#8a9a4d', line: '#fff6e0' },
  market: { sky: '#e9a7a0', sky2: '#d98a95', far: '#8f5a78', ground: '#c9a3a0', ground2: '#bd9593', walk: '#f0d9c4', road: '#bba6bb', road2: '#af99af', tree: '#6d8f62', line: '#fff6e0' },
  dark: { sky: '#4b4f86', sky2: '#5f5f9a', far: '#34386a', ground: '#5b7a80', ground2: '#527077', walk: '#8f8aa8', road: '#7f7a9c', road2: '#767192', tree: '#3f6a62', line: '#d9d3ea', night: 1 },
  wind: { sky: '#bcd3cf', sky2: '#a3c2c0', far: '#7f979c', ground: '#c9b06a', ground2: '#bda35d', walk: '#e6dcc0', road: '#b3b0ba', road2: '#a8a4af', tree: '#d98a3c', line: '#fff6e0' },
  hill: { sky: '#a9cfe0', sky2: '#8fbdd4', far: '#6f94a0', ground: '#8fb58a', ground2: '#82a87d', walk: '#e4dcc4', road: '#bab4bd', road2: '#aea8b2', tree: '#4f8a66', line: '#fff6e0' },
  home: { sky: '#8a6a9c', sky2: '#b57a94', far: '#5d4676', ground: '#7f9a7a', ground2: '#748f70', walk: '#d9c4c0', road: '#a797b0', road2: '#9c8ca6', tree: '#5a7f62', line: '#fff6e0', night: 0.5 },
};
