// Seeded randomness. The state is a plain number inside the game state, so runs can be saved and repeated.
export function hash(text) { let h = 1779033703 ^ text.length; for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } h = Math.imul(h ^ (h >>> 16), 2246822507); return (h ^ (h >>> 13)) >>> 0; }
export function random(o) { o.rng = (o.rng + 0x6d2b79f5) >>> 0; let t = o.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const int = (o, a, b) => a + Math.floor(random(o) * (b - a + 1));
export const pick = (o, list) => list[Math.floor(random(o) * list.length)];
export function shuffle(o, list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random(o) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
