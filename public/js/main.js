// The page: screens, touch and keys, saving, the clock.
import * as R from './rules.js';
import { scene, MARKS } from './scene.js';
import * as A from './audio.js';
import { t, num, setLang, getLang } from './i18n.js';
import * as Series from './series.js';

const $ = (q) => document.querySelector(q), KEY = 'runguy.v1', FRESH = { level: 1, coins: 0, up: {}, chars: ['guy'], char: 'guy', char2: 'runa', best: 0, tries: 0, blood: true, seen: {}, q: null };
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object' && Number.isFinite(d.level) && Number.isFinite(d.coins)) return { ...FRESH, ...d, level: Math.max(1, d.level | 0), up: { ...d.up }, seen: { ...d.seen }, chars: Array.isArray(d.chars) ? d.chars : ['guy'] }; } catch { /* broken or blocked: start fresh */ } return structuredClone(FRESH); }
const store = load(), save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* storage blocked: keep playing */ } };
const canvas = $('#stage'), hud = $('#hud'), panel = $('#panel'), touch = matchMedia('(pointer: coarse)').matches; let muted = Series.getMuted(false); A.setMuted(muted);
let V = null; try { V = scene(canvas); } catch (e) { console.warn(e); }
let s = null, screen = 'menu', paused = false, acc = 0, lastT = 0, slow = 0, wins = [0, 0], hintT = 0, wait = 0, look = null, seat = 0;
setLang(Series.getLang()); document.documentElement.lang = getLang();

// ---- picture size and speed: starts modest on phones and steps down by itself when frames take too long
let q = store.q ?? (touch ? 1 : 2), slowFrames = 0, frames = 0, spent = 0;
function size() { const dpr = Math.min(devicePixelRatio || 1, [0.8, 1, 1.5, 2][q + 1]); V.E.quality = Math.max(0, q); V.E.resize(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)); }
function pace(ms) { if (ms > 200 || document.hidden) return; frames++; spent += ms; if (frames >= 80) { const avg = spent / frames; dbg.ms = avg; if (avg > 21.5) slowFrames++; else slowFrames = 0; if (slowFrames >= 2 && q > -1) { q--; store.q = q; slowFrames = 0; size(); } frames = spent = 0; } }

// ---- input: tap the left or right half to move one lane, hold to keep running that way; in two player mode everybody has two fields
const keys = new Set(), fingers = new Map(), CODES = [['KeyA', 'KeyD'], ['ArrowLeft', 'ArrowRight']];
const HOLD = 300, goals = [null, null], letGo = () => { keys.clear(); fingers.clear(); goals.fill(null); };
/** Whose field is at x, and which way does it point? */
const field = (x) => { const k = x / innerWidth; return s?.players.length > 1 ? { i: k < 0.5 ? 0 : 1, dir: (k * 2) % 1 < 0.5 ? -1 : 1 } : { i: 0, dir: k < 0.5 ? -1 : 1 }; };
function wish(i) {
  const two = s.players.length > 1, p = s.players[i], down = (n, k) => keys.has(CODES[n][k]), v = two ? down(i, 1) - down(i, 0) : (down(0, 1) || down(1, 1)) - (down(0, 0) || down(1, 0)); if (v) { goals[i] = null; return v; }
  for (const f of fingers.values()) if (f.i === i && performance.now() - f.at > HOLD) { goals[i] = null; return f.dir; }
  const g = goals[i]; if (!g) return 0; const e = g.x - p.x; if (Math.abs(e) < 0.06 && Math.abs(p.vx) < 0.6 || s.t - g.t > 1.2) { goals[i] = null; return 0; } return Math.max(-1, Math.min(1, e * 4));
}
canvas.addEventListener('pointerdown', (e) => {
  A.unlock(); if (e.button || !s) return; e.preventDefault(); const f = field(e.clientX), p = s.players[f.i]; fingers.set(e.pointerId, { ...f, at: performance.now() });
  if (screen === 'run' && !paused) goals[f.i] = { x: R.lane(goals[f.i]?.x ?? p.x, f.dir, s.W), t: s.t }; try { canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ }
});
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, (e) => fingers.delete(e.pointerId));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { A.unlock(); if (e.ctrlKey || e.metaKey || e.altKey) return; if (screen === 'run' && !paused && CODES.flat().includes(e.code)) { keys.add(e.code); e.preventDefault(); } if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (screen === 'run') { if (paused) resume(); else pause(); } else if (panel.querySelector('[data-back]')) panel.querySelector('[data-back]').click(); } });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { letGo(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (screen === 'run' && !paused) pause(); A.rest(true); } else A.rest(false); }); document.addEventListener('pointerdown', () => A.unlock(), { capture: true });
addEventListener('resize', () => V && size());

// ---- small helpers for screens
const ICON = { coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffc02e"/><circle cx="12" cy="12" r="8.8" fill="none" stroke="#f09a10" stroke-width="2"/><path d="M12 5.6l1.9 4 4.4.6-3.2 3 .8 4.4-3.9-2.1-3.9 2.1.8-4.4-3.2-3 4.4-.6z" fill="#fff3b0"/></svg>', gear: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>' };
const coinText = (n) => `<span class="coins">${ICON.coin}<b>${num(n)}</b></span>`;
function show(html, cls, acts) { panel.className = cls; panel.innerHTML = html; panel.hidden = false; panel.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; A.unlock(); A.play('tap'); acts[b.dataset.a]?.(b.dataset.v, b); }; panel.scrollTop = 0; (panel.querySelector('[data-first]') ?? panel.querySelector('button'))?.focus({ preventScroll: true }); }
const btn = (a, text, cls = '', extra = '') => `<button type="button" class="btn ${cls}" data-a="${a}" ${extra}>${text}</button>`;
function toast(text, ms = 2.6, big = '') { const h = $('#hint'); h.innerHTML = ''; if (big) { const b = document.createElement('b'); b.textContent = big; h.append(b); } const p = document.createElement('span'); p.textContent = text; h.append(p); h.classList.toggle('down', s?.phase === 'boss'); h.classList.add('on'); hintT = ms; }

function menu() {
  screen = 'menu'; s = null; look = { char: store.char, age: Math.min(7, Math.floor((store.level - 1) / 2)) }; hud.hidden = true; pads(false); A.mood('menu', look.age); paused = false; $('#hint').classList.remove('on');
  show(`<div class="top">${coinText(store.coins)}<button type="button" class="round" data-a="opts" aria-label="${t('opts')}">${ICON.gear}</button></div><div class="low"><h1>RUN GUY</h1><gs-legal game="dibs"></gs-legal>${store.best ? `<p class="best">${t('best', { n: num(store.best) })}</p>` : ''}${btn('go', t('go', { n: store.level }), 'main', 'data-first')}${btn('two', t('two'), 'blue')}<div class="pair">${btn('chars', t('chars'))}${btn('ups', t('ups'))}</div></div>`, 'menu', { go: () => start(), two: duelMenu, chars: () => chars(0), ups: () => upgrades(menu), opts: () => options(menu) });
}
function options(back) {
  const row = (a, name, val) => `<button type="button" class="row" data-a="${a}"><span>${name}</span><b>${val}</b></button>`;
  show(`<div class="card"><h2>${t('opts')}</h2>${row('sound', t('sound'), t(muted ? 'off' : 'on'))}${row('blood', t('blood'), t(store.blood ? 'on' : 'off'))}${row('lang', t('lang'), getLang() === 'de' ? 'Deutsch' : 'English')}${document.fullscreenEnabled ? row('full', t('full'), t(document.fullscreenElement ? 'on' : 'off')) : ''}${s ? '' : row('more', t('more'), '›')}${btn('back', t('back'), 'main', 'data-back data-first')}</div>`, 'sheet', {
    sound: () => { muted = !muted; Series.setMuted(muted); A.setMuted(muted); options(back); }, blood: () => { store.blood = !store.blood; V.blood = store.blood; save(); options(back); }, lang: () => { const l = getLang() === 'de' ? 'en' : 'de'; setLang(l); Series.setLang(l); document.documentElement.lang = l; if (s) buildHud(); options(back); },
    full: async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* refused */ } options(back); }, more: () => Series.openMoreGames('dibs', getLang()), back });
}
function chars(who, id = who ? store.char2 : store.char, back = menu) {
  screen = 'chars'; seat = who; look = { char: id, show: 1, age: 0 }; const list = R.CHARS, at = list.findIndex((c) => c.id === id), c = list[at], own = store.chars.includes(id), used = (who ? store.char2 : store.char) === id, free = store.level >= c.level;
  show(`<div class="top">${coinText(store.coins)}</div><div class="low"><div class="spin">${btn('go', '‹', 'round', `data-v="${(at + list.length - 1) % list.length}" aria-label="‹"`)}<div><h2>${t(`char.${id}.0`)}</h2><p>${t(`char.${id}.1`)}</p></div>${btn('go', '›', 'round', `data-v="${(at + 1) % list.length}" aria-label="›"`)}</div>${own || who ? btn('use', t(used ? 'used' : 'use'), 'main', 'data-first') : free ? btn('buy', `${t('buy')} ${coinText(c.cost)}`, 'main', store.coins < c.cost ? 'disabled' : 'data-first') : btn('no', t('from', { n: c.level }), '', 'disabled')}${btn('back', t('back'), '', 'data-back')}</div>`, 'menu chars', {
    go: (v) => chars(who, list[v].id, back), use: () => { store[who ? 'char2' : 'char'] = id; save(); back(); }, buy: () => { if (store.coins < c.cost) return; store.coins -= c.cost; store.chars.push(id); store.char = id; save(); A.play('evolve'); chars(who, id, back); }, back });
}
function upgrades(back) {
  const cards = R.UPGRADES.map((u) => { const n = store.up[u.id] ?? 0, full = n >= u.max, p = R.price(u.id, n); return `<div class="row up"><span><b>${t(`up.${u.id}.0`)}</b><small>${t(`up.${u.id}.1`)}</small><i style="--k:${n / u.max}"></i></span>${btn('buy', full ? t('max') : coinText(p), 'blue', `data-v="${u.id}" aria-label="${t(`up.${u.id}.0`)}, ${full ? t('max') : p}" ${full || store.coins < p ? 'disabled' : ''}`)}</div>`; }).join('');
  show(`<div class="card"><h2>${t('ups')} ${coinText(store.coins)}</h2>${cards}${btn('back', t('back'), 'main', 'data-back data-first')}</div>`, 'sheet', { buy: (id) => { const n = store.up[id] ?? 0, p = R.price(id, n); if (store.coins < p) return; store.coins -= p; store.up[id] = n + 1; save(); A.play('good'); upgrades(back); panel.querySelector(`[data-v="${id}"]:not(:disabled)`)?.focus(); }, back });
}
function duelMenu() {
  screen = 'menu'; look = { char: store.char, age: 2 }; const who = (i) => `<button type="button" class="seat s${i}" data-a="pick" data-v="${i}"><b>${t(i ? 'p2' : 'p1')}</b><span>${t(`char.${i ? store.char2 : store.char}.0`)}</span><small>${t('pick')}</small></button>`;
  show(`<div class="card"><h2>${t('two')}</h2><p>${t('duelHelp')}</p><p><b>${t(touch ? 'duelTouch' : 'duelKeys')}</b></p><div class="pair">${who(0)}${who(1)}</div>${btn('go', t('duelGo'), 'main', 'data-first')}${btn('back', t('back'), '', 'data-back')}</div>`, 'sheet', { pick: (v) => chars(Number(v), undefined, duelMenu), go: () => { wins = [0, 0]; start('two'); }, back: menu });
}

// ---- a run
function start(mode = 'one') {
  store.tries++; save(); const two = mode === 'two'; s = R.newRun({ level: two ? 3 : store.level, mode, seed: `${two ? 'duel' : store.level}.${store.tries}.${Math.floor(Math.random() * 1e6)}`, chars: [store.char, store.char2], up: store.up }); if (two && store.char === store.char2) s.twins = 1;
  V.reset(); V.blood = store.blood; screen = 'run'; paused = false; panel.hidden = true; panel.innerHTML = ''; look = null; letGo(); acc = 0; slow = 0; wait = 0; buildHud(); hud.hidden = false; pads(two && touch); A.mood('run', 0); canvas.focus({ preventScroll: true });
  if (two) toast(t(touch ? 'duelTouch' : 'duelKeys'), 3, t('round', { n: wins[0] + wins[1] + 1 })); else if (store.level < 3) toast(t(touch ? 'turnTouch' : 'turnKeys'), 3.2, t('level', { n: s.level })); else toast('', 1.4, t('level', { n: s.level }));
}
function pads(on) { $('#pads').hidden = !on; }
function buildHud() {
  const two = s.players.length > 1, chip = (i) => `<div class="chip c${i}"><b></b><small></small><i></i></div>`;
  hud.innerHTML = `<div class="bar"><span class="lv">${two ? `<em style="color:${MARKS[0]}">${wins[0]}</em> : <em style="color:${MARKS[1]}">${wins[1]}</em>` : t('level', { n: s.level })}</span><div class="way"><i></i></div>${two ? '' : coinText(0)}</div><button type="button" class="round" id="stop" aria-label="${t('pause')}">${Series.ICONS.pause}</button><div class="chips">${s.players.map((_, i) => chip(i)).join('')}</div>`; $('#stop').onclick = () => pause(); shown = {};
}
let shown = {}; const set = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
function drawHud() {
  const boss = s.phase === 'boss' || s.phase === 'won', way = hud.querySelector('.way'); set('way', boss ? `b${Math.round(s.boss.hp / s.boss.max * 200)}` : Math.round(s.d / s.end * 200), (v) => { way.classList.toggle('boss', boss); way.firstChild.style.width = `${(boss ? s.boss.hp / s.boss.max : s.d / s.end) * 100}%`; void v; });
  if (s.players.length < 2) set('coins', Math.floor(s.players[0].coins), (v) => { hud.querySelector('.coins b').textContent = num(v); });
  s.players.forEach((p, i) => { const c = hud.querySelectorAll('.chip')[i], a = R.AGES[p.age].from, b = R.AGES[p.age + 1]?.from; set(`a${i}`, p.age, (v) => { c.children[0].textContent = t(`ages.${v}`); c.children[1].textContent = t(`skills.${v}`); }); set(`k${i}`, b ? Math.round((p.v - a) / (b - a) * 100) : 100, (v) => { c.children[2].style.setProperty('--k', v / 100); }); });
}
function pause() { paused = true; letGo(); A.mood('rest'); show(`<div class="card"><h2>${t('pause')}</h2>${btn('go', t('resume'), 'main', 'data-first')}${btn('opts', t('opts'))}${btn('menu', t('menu'))}</div>`, 'sheet', { go: resume, opts: () => options(pause), menu }); }
function resume() { paused = false; panel.hidden = true; panel.innerHTML = ''; A.mood(s.phase === 'boss' ? 'boss' : 'run', s.players[0].age); canvas.focus({ preventScroll: true }); }
function react(e) {
  V.react(s, e); const map = { coin: 'coin', beat: 'beat', hurt: 'hurt', block: 'block', evolve: 'evolve', devolve: 'devolve', mark: 'mark', boss: 'boss', smash: 'smash', bump: 'bump', fall: 'fall', won: 'won', lost: 'lost', strike: 'beat', ping: 'ping' }; if (e.k === 'shoot') A.play(`shoot${e.age}`); if (e.k === 'strike' && R.GUNS[s.players[e.p].age]) A.play(`shoot${s.players[e.p].age}`); if (e.k === 'gate') A.play(e.good ? 'good' : 'bad'); else A.play(map[e.k]);
  if (e.k === 'hurt') slow = 0.09; if (e.k === 'won') slow = 0.7; if (touch && !muted && ['hurt', 'won'].includes(e.k) && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(e.k === 'won' ? [40, 60, 80] : 45);
  if (e.k === 'evolve') { if (!e.p) A.mood(s.phase === 'boss' ? 'boss' : 'run', e.age); if (s.players.length < 2) toast(t(`skills.${e.age}`), 2, t(`ages.${e.age}`)); }
  if (e.k === 'gate' && t(`gate.${e.op}`) !== `gate.${e.op}` && s.players.length < 2) toast(t(`gate.${e.op}`), 2);
  if (e.k === 'boss') { A.mood('boss'); if (store.seen.boss) toast('', 1.3, t('boss')); else toast(t('hintBoss'), 4, t('boss')); store.seen.boss = 1; } if (e.k === 'angry') toast(t('angry'), 1.8);
}
function finish() {
  screen = 'over'; const won = s.phase === 'won', p = s.players[0]; pads(false); hud.hidden = true; $('#hint').classList.remove('on'); A.mood('menu', p.age);
  if (s.players.length > 1) { const w = R.winner(s); wins[w]++; const done = wins[w] > 1, x = t(w ? 'p2' : 'p1'); show(`<div class="card end"><h2>${t(done ? 'matchWon' : 'roundWon', { x })}</h2><div class="big"><span style="color:${MARKS[0]}">${wins[0]}</span> : <span style="color:${MARKS[1]}">${wins[1]}</span></div><p>${num(s.players[0].v)} : ${num(s.players[1].v)}</p>${btn('go', t(done ? 'again' : 'nextRound'), 'main', 'data-first')}${btn('menu', t('menu'))}</div>`, 'sheet clear', { go: () => { if (done) wins = [0, 0]; start('two'); }, menu }); return; }
  const got = Math.round(p.coins), pts = R.score(s), rec = pts > store.best, before = store.level; store.coins += got; store.best = Math.max(store.best, pts); if (won) store.level++; save(); const freed = won ? R.CHARS.filter((c) => c.level > before && c.level <= store.level && !store.chars.includes(c.id)) : [];
  const line = (a, b) => `<li><span>${a}</span><b>${b}</b></li>`, inBoss = s.d >= s.end;
  show(`<div class="card end"><h2>${t(won ? 'won' : 'lost')}</h2>${won ? '' : `<p>${inBoss ? t('lostBoss', { n: num(s.boss.hp) }) : t('lostWhy', { n: Math.round(s.d / s.end * 100) })}</p>`}<div class="big">${num(pts)}</div>${rec ? `<p class="tag">${t('newBest')}</p>` : ''}<ul>${line(t('top'), num(p.top))}${line(t('beaten'), num(s.beaten))}${line(t('coins'), `+${num(got)}`)}</ul>${freed.map((c) => `<p class="tag">${t('freed', { x: t(`char.${c.id}.0`) })}</p>`).join('')}${btn('go', t(won ? 'next' : 'again'), 'main', 'data-first')}<div class="pair">${btn('ups', t('ups'))}${btn('menu', t('menu'))}</div></div>`, 'sheet clear', { go: () => start(), ups: () => upgrades(menu), menu });
}
function frame(at) {
  requestAnimationFrame(frame); const ms = at - lastT, dt = Math.min(0.05, ms / 1000); lastT = at; pace(ms);
  if (hintT > 0 && !paused && (hintT -= dt) <= 0) $('#hint').classList.remove('on');
  if (!s) { V.menu(dt, look); return; }
  if (!paused) {
    if (slow > 0) slow -= dt; acc += dt * (slow > 0 ? 0.3 : 1); while (acc >= R.STEP) { acc -= R.STEP; V.before(s); s.events.length = 0; R.step(s, dbg.input ?? s.players.map((_, i) => wish(i))); for (const e of s.events) react(e); }
    if (screen === 'run' && !store.seen.foe && s.things.some((o) => o.k === 'foe' && o.d - s.d < 20 && o.d > s.d)) { store.seen.foe = 1; toast(t('hintFoe'), 3.5); }
    if (screen === 'run') { drawHud(); if (s.phase === 'won' || s.phase === 'lost') { wait += dt; if (wait > (s.phase === 'won' ? 2.1 : 1.3)) finish(); } }
  }
  V.draw(s, paused ? 0 : dt * (slow > 0 ? 0.3 : 1), paused ? 1 : acc / R.STEP);
}
const dbg = {}; if (['localhost', '127.0.0.1'].includes(location.hostname)) globalThis.dibs = Object.defineProperties(dbg, Object.getOwnPropertyDescriptors({ R, store, get s() { return s; }, get V() { return V; }, get q() { return q; }, get screen() { return screen; }, get paused() { return paused; }, start, begin(x) { start(x.mode); s = x; V.reset(); buildHud(); } }));
if (V) { V.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; size(); menu(); requestAnimationFrame(frame); } else { panel.className = 'sheet'; panel.innerHTML = `<div class="card"><h2>Run Guy</h2><p>${t('noGl')}</p></div>`; panel.hidden = false; }
