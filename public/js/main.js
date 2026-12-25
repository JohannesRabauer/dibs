// Screens, input, saving, and everything around the road.
import * as R from './rules.js';
import { Stage } from './render.js';
import { icon, PAL } from './art.js';
import { WEAPONS, RING, STARTERS, SPECIALS, JUNK, LAST, ZONES, comboOf } from './content.js';
import { t, num, setLang, getLang } from './i18n.js';
import * as series from './series.js';
import * as snd from './audio.js';
import { GOALS, reached, starters, pool, extras, topNight } from './goals.js';

const $ = (id) => document.getElementById(id), hud = $('hud'), panel = $('panel'), canvas = $('stage');
const KEY = 'dibs.1', save = { starter: 'cork', night: 0, wins: 0, best: 0, bestK: 0, goals: {}, seen: {}, combos: {}, ghost: null, daily: {}, run: null, nights: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* blocked or broken: start fresh */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage blocked: keep going */ } };
let lang = series.getLang(), muted = series.getMuted(false); setLang(lang); snd.setMuted(muted);
const media = matchMedia('(prefers-reduced-motion: reduce)'), stage = new Stage(canvas, { calm: () => media.matches, num: (n) => num(n, true), words: t });
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const niceDay = (d) => { const [y, m, q] = d.split('-').map(Number); return new Date(y, m - 1, q).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long' }); };
const short = (n) => num(n, true), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let s, screen = 'menu', acc = 0, last = performance.now(), freeze = 0, slow = 1, device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
let want = [null, null], shout = [false, false], fresh = [], demoBot = 0, chooser = 0, stamp = '', fps = 60, slowFor = 0, wasReady = false;

// ---------- the scene behind the menu ----------
function demo() { s = R.newNight({ seed: 'menu' + Math.random(), starter: save.starter }); s.crews[0].n = 14; stage.reset(); }
function demoInput(q) { demoBot -= R.DT; if (demoBot <= 0) { demoBot = 0.4; const c = q.crews[0]; let best = -9; for (const l of [-1, 0, 1]) { const th = q.things.filter((o) => o.y > 1 && Math.abs(o.x - l) < 0.6).sort((a, b) => a.y - b.y)[0]; const v = !th ? 0 : th.kind === 'foe' ? (th.y < 9 ? -1 : 0.5) : th.type === 'junk' ? -1 : 1 + 6 / (6 + th.y); if (v > best) { best = v; want[0] = l; } } shout[0] = c.dibs >= 1 && Math.random() < 0.3; } }

// ---------- starting ----------
function begin(state) { s = state; screen = 'play'; want = [null, null]; shout = [false, false]; acc = 0; freeze = 0; stamp = ''; fresh = []; wasReady = false; hints.clear(); stage.reset(); panel.hidden = true; panel.replaceChildren(); hud.hidden = false; buildHud(); document.body.classList.add('playing'); canvas.focus({ preventScroll: true }); last = performance.now(); }
function newRun(daily = false) {
  const opts = daily ? { seed: 'day ' + today(), daily: true, pool: pool({ junk: 1 }), extras: ['umbrella', 'party'] } : { seed: `${Date.now()}-${Math.random()}`, starter: save.starter, night: save.night, pool: pool(save.goals), extras: extras(save.goals), ghost: save.ghost, taught: save.nights > 0 };
  begin(R.newNight(opts)); keep(); street();
}
function resume() { begin(save.run); s.ev = []; if (s.phase === 'choose') offer(); else street(); }
const keep = () => { if (s.mode === 'night') { save.run = R.clone(s); store(); } };
function street() { const k = s.k, id = s.street.id; banner(t('st_' + id), t('sr_' + id)); say(`${t('street', { n: k + 1 })}. ${t('st_' + id)}. ${t('sr_' + id)}`); if (k === 0) hint(device === 'touch' ? 'h_movetouch' : device === 'keys' ? 'h_movekeys' : 'h_move', 5, true); }
function duel() { begin(R.newDuel({ seed: 'duel' + Math.random(), extras: extras(save.goals) })); front(); }
const front = () => { const i = s.crews[0].y > s.crews[1].y ? 0 : 1; banner(t('stretch', { n: s.stretch + 1 }), t('front', { p: t('player' + (i + 1)) })); };

// ---------- hints, one at a time ----------
const hints = { now: null, left: 0, clear() { this.now = null; this.left = 0; $('hint').classList.remove('on'); } };
function hint(key, secs = 4.5, always = false, vars) { if (screen !== 'play' || (!always && save.seen[key] >= 2) || (hints.now && hints.left > 1.2 && !always) || hints.now === key) return; save.seen[key] = (save.seen[key] || 0) + 1; hints.now = key; hints.left = secs; const el = $('hint'); el.textContent = t(key, vars); el.classList.add('on'); el.classList.toggle('hot', ['h_mark', 'h_tram', 'h_dibs', 'h_dibstouch', 'h_wind'].includes(key)); }
function banner(big, small = '') { const el = $('banner'); el.innerHTML = '<b></b><span></span>'; el.classList.toggle('long', big.length > 24); el.children[0].textContent = big; el.children[1].textContent = small; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
const say = (text) => { $('live').textContent = text; };

// ---------- what happened: sound, hints, freezes ----------
function react(ev) {
  const me = s.crews[0], night = s.mode === 'night', live = screen === 'play';
  if (!live) return;
  for (const e of ev) {
    if (e.t === 'fire') snd.sfx.fire(e.w); else if (e.t === 'hit') e.left != null ? snd.sfx.tick(e.left) : snd.sfx.hit();
    else if (e.t === 'open') { e.type === 'junk' ? snd.sfx.junk() : snd.sfx.open(e.type, e.clean); if (e.clean) freeze = 0.05; buzz(e.clean ? 25 : 10); if (e.type === 'junk') hint('h_ownjunk'); if (e.type === 'special') banner(t('s_' + e.what), t('sd_' + e.what)); }
    else if (e.t === 'took') { snd.sfx.took(e.kind === 'crate' && e.type !== 'junk'); if (night) hint(e.kind === 'foe' ? 'h_foes' : 'h_took', 5); } else if (e.t === 'drop') hint('h_full', 5);
    else if (e.t === 'ko') e.big || e.what === 'toaster' ? snd.sfx.bang() : snd.sfx.ko(); else if (e.t === 'hurt') { snd.sfx.hurt(); buzz(30); if (e.n > me.n * 0.25 && night) freeze = Math.max(freeze, 0.05); }
    else if (e.t === 'dibs') { snd.sfx.dibs(e.n); buzz(15); } else if (e.t === 'notyet') snd.sfx.no(); else if (e.t === 'combo') { snd.sfx.combo(); save.combos[e.id] = 1; if (night) banner(t('c_' + e.id), t('cd_' + e.id)); }
    else if (e.t === 'bell') { snd.sfx.bell(); hint('h_tram', 3, save.seen.h_tram < 4); } else if (e.t === 'vane') { hint('h_wind', 2.500); snd.sfx.boing(); } else if (e.t === 'gust') snd.sfx.gust(); else if (e.t === 'granny' || e.t === 'umbrella' || e.t === 'pushed' || e.t === 'detour') snd.sfx.boing(); else if (e.t === 'dog') snd.sfx.dog(); else if (e.t === 'hic') snd.sfx.hic();
    else if (e.t === 'parade') { snd.sfx.parade(); s.dealer.items.forEach((_, i) => setTimeout(() => s.phase === 'parade' && screen === 'play' && snd.sfx.item(i), 1300 + i * 600)); snd.setMood('fight'); hint(s.dealer.ghost ? (s.ghost ? 'h_ghost' : 'h_ghost0') : 'h_parade', 5, s.dealer.ghost); say(t('h_parade')); } else if (e.t === 'fight') { snd.sfx.fight(); }
    else if (e.t === 'attack') { snd.sfx.attack(); if (s.k > 0) hint('h_stop'); } else if (e.t === 'stop') { snd.sfx.stop(); freeze = 0.09; } else if (e.t === 'jam') snd.sfx.jam(); else if (e.t === 'charge') snd.sfx.boing(); else if (e.t === 'smash' || e.t === 'blast') snd.sfx.bang();
    else if (e.t === 'win') { snd.sfx.win(); freeze = 0.14; slow = 0.35; buzz(80); hint('h_loot', 4); say(t('won')); }
    else if (e.t === 'street') { snd.setMood('street', s.k); keep(); street(); } else if (e.t === 'stretch') { snd.setMood('street', s.stretch); front(); } else if (e.t === 'versus') { banner(t('versus')); snd.setMood('fight'); snd.sfx.fight(); }
    else if (e.t === 'choose') { keep(); offer(); } else if (e.t === 'over') { slow = 0.3; snd.sfx.over(); setTimeout(() => finish(), 1100); } else if (e.t === 'end') finish(); else if (e.t === 'round') { snd.sfx.win(); slow = 0.4; setTimeout(() => roundOver(), 1000); }
  }
  if (night && s.phase !== 'choose') { for (const g of reached(s, save.combos)) if (!save.goals[g] && !(s.daily && ['win'].includes(g) && false)) { save.goals[g] = 1; fresh.push(g); store(); snd.sfx.goal(); const gl = GOALS.find((x) => x.id === g); toast(t('goal_done', { g: t('g_' + g) }), t('unlocked', { x: t('u_' + gl.gives) })); } }
}
function toast(a, b) { setTimeout(() => { if (screen === 'play') banner(a, b); }, s.phase === 'loot' ? 700 : 0); }
const buzz = (ms) => { if (device === 'touch' && !muted && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };
/** Hints that depend on what is on the road right now. */
function watch() {
  if (screen !== 'play' || s.mode !== 'night') return; const c = s.crews[0];
  if (s.phase === 'street') { const th = R.dibsTarget(s, c); if (c.dibs >= 1 && th?.kind === 'crate' && th.type !== 'junk' && th.hp <= R.dibsPower(c) && !(s.stats.clean > 2)) hint(device === 'touch' ? 'h_dibstouch' : 'h_dibs', 3); for (const q of s.things) { if (q.y > 36 || q.y < 8) continue; if (q.kind === 'crate' && q.type === 'junk') hint('h_junk'); else if (q.kind === 'foe' && q.type !== 'gnome') hint('h_' + q.type); else if (q.kind === 'crate' && q.type === 'weapon' && s.k === 0) hint('h_both'); } }
  if (s.phase === 'fight' && s.haz.some((h) => h.kind === 'mark')) hint('h_mark', 3);
  const ready = c.dibs >= 1; if (ready && !wasReady && s.phase !== 'loot') snd.sfx.ready(); wasReady = ready;
}

// ---------- the two sides ----------
const add = (el, ...kids) => { el.append(...kids); return el; };
function make(tag, cls, text) { const el = document.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = text; return el; }
function button(text, fn, cls = '', svg = '') { const b = make('button', 'gs-btn ' + cls); b.type = 'button'; if (svg) b.innerHTML = svg; if (text) b.append(make('span', '', text)); b.addEventListener('click', (e) => { snd.unlock(); snd.sfx.click(); fn(e); }); return b; }
function buildHud() {
  const two = s.mode === 'duel'; hud.replaceChildren(); const top = make('div'); top.id = 'top'; const sc = make('div', 'plate'); sc.id = 'score'; sc.innerHTML = '<div class="gs-score"></div><div class="gs-label"></div><div id="way"><i></i></div>';
  const tools = make('div'); tools.id = 'tools'; const p = button('', pause, 'icon', series.ICONS.pause); p.setAttribute('aria-label', t('pause')); tools.append(p, muteButton()); add(top, sc, tools);
  const sides = make('div'); sides.id = 'sides'; for (const id of ['mine', 'his']) { const d = make('section', 'plate side'); d.id = id; d.setAttribute('aria-label', two ? t(id === 'mine' ? 'player1' : 'player2') : t(id === 'mine' ? 'crew' : 'dealer')); sides.append(d); } add(hud, top, sides); if (two) $('his').style.background = 'var(--gs-paper)';
}
function muteButton() { const b = button('', () => { muted = !muted; series.setMuted(muted); snd.setMuted(muted); document.querySelectorAll('.mute').forEach(show); }, 'icon mute'); const show = (x) => { x.innerHTML = muted ? series.ICONS.soundOff : series.ICONS.soundOn; x.setAttribute('aria-label', t(muted ? 'soundOff' : 'soundOn')); x.setAttribute('aria-pressed', String(!muted)); }; show(b); return b; }
function gear(list, foes, full, his) {
  const g = make('div', 'gear' + (list.length > 3 ? ' many' : ''));
  list.forEach((w, i) => { const r = make('div'), x = make('div'), b = make('b', '', t('w_' + w.id)), p = make('i', 'pips'); p.style.fontStyle = 'normal'; for (let k = 0; k < Math.min(8, w.lv); k++) p.append(make('i')); if (w.lv > 1) b.append(' ', p); x.append(b, make('span', 'lv', String(w.lv))); const hit = foes.find((f) => WEAPONS[w.id].beats === f.id), by = foes.find((f) => WEAPONS[f.id].beats === w.id);
    if (his ? by : hit) x.append(make('span', 'good', '✓ ' + t(s.mode === 'duel' ? 'jams2' : his ? 'his_jammed' : 'jams', { w: t('w_' + (his ? by : hit).id) }))); else if (his ? hit : by) x.append(make('span', 'bad', '! ' + t(s.mode === 'duel' ? 'jammed2' : his ? 'his_jams' : 'jammed_by', { w: t('w_' + (his ? hit : by).id) }))); else if (full === i) x.append(make('span', '', '↓ ' + t('next_out'))); const good = his ? by : hit, bad = his ? hit : by; if (good || bad) x.querySelector('.lv').append(make('i', good ? 'good' : 'bad', good ? '✓' : '!')); r.append(icon('weapon', w.id, 0, 38), x); g.append(r); });
  return g;
}
const chip = (kind, id, text, cls = '') => { const c = make('span', 'chip ' + cls); c.title = text; if (kind) c.append(icon(kind, id, 1, 26, kind === 'heroFront' ? 1.25 : 1)); c.append(text); return c; };
const zone = (o) => ZONES.filter((z) => o >= z).length, needle = (o) => { const z = zone(o), a = z ? ZONES[z - 1] : 0, b = ZONES[z] ?? 2.2; return clamp(z * 25 + (o - a) / (b - a) * 25, 2, 98); };
function side(el, c, foes, name, mark) {
  const h = make('h2'); if (mark) h.innerHTML = mark; h.append(name); const line = make('div', 'line'), big = make('div', 'big'); big.append(make('span', 'n'), make('small', '', t('people'))); const full = c.weapons.length >= R.slots(c) && foes ? R.nextToGo(c) : -1; line.append(big, gear(c.weapons, foes || [], s.mode === 'night' ? full : -1)); if (innerWidth > 760 || innerWidth > innerHeight) line.style.display = 'block';
  const chips = make('div', 'chips'); for (const k of comboOf(c.weapons)) chips.append(Object.assign(chip(null, null, t('c_' + k), 'combo'), { title: t('cd_' + k) })); for (const x of c.specials) chips.append(chip('heroFront', x, t('s_' + x))); for (const j of c.junk) chips.append(chip('junk', j, t('j_' + j), 'junk'));
  const sh = make('div'); sh.id = mark ? '' : 'shout'; if (!mark) sh.innerHTML = '<div><i></i></div>', sh.append(add(make('p'), make('span', '', device === 'touch' ? t('tap') : t('space')), make('b', '', t('ready')))); el.replaceChildren(h, line, chips, sh);
}
function sides() {
  const two = s.mode === 'duel', c = s.crews[0], d = two ? s.crews[1] : s.dealer && s.dealer.state !== 'gone' ? s.dealer : R.preview(s), foes = Object.values(d.foes || {}).reduce((a, b) => a + b, 0);
  const sig = JSON.stringify([c.weapons.map((w) => [w.id, w.lv]), c.specials, c.junk, d.weapons.map((w) => [w.id, w.lv]), d.specials, d.junk, foes, device, lang, innerWidth, s.mode]);
  if (sig !== stamp) {
    stamp = sig; if (two) { side($('mine'), c, d.weapons, t('player1'), series.ICONS.player1); side($('his'), d, c.weapons, t('player2'), series.ICONS.player2); } else {
      side($('mine'), c, d.weapons, t('crew')); const el = $('his'), line = make('div', 'line'), big = make('div', 'big'); big.append(make('span', 'n'), make('small', '', t('helpers'))); line.append(big, gear(d.weapons, c.weapons, -1, true)); if (innerWidth > 760 || innerWidth > innerHeight) line.style.display = 'block'; const chips = make('div', 'chips'); for (const x of d.specials) chips.append(chip('heroFront', x, t('s_' + x))); for (const j of d.junk) chips.append(chip('junk', j, t('j_' + j), 'junk')); if (foes) chips.append(chip('foe', Object.keys(d.foes)[0], foes + ' ' + t('crowd')));
      const o = make('div', 'odds'); o.append(make('p', '', t('oddslabel')), add(make('div'), make('i')), make('b')); el.replaceChildren(make('h2', '', t('dealer')), line, chips, o);
    }
  }
  for (const [id, n, one, many] of [['mine', c.n, 'person', 'people'], ['his', Math.max(0, d.n), two ? 'person' : 'helper', two ? 'people' : 'helpers']]) { $(id).querySelector('.n').textContent = short(n); $(id).querySelector('.big small').textContent = t(n === 1 ? one : many); }
  if (!two) { const o = R.odds(s), sh = $('shout'); $('his').querySelector('.odds i').style.left = needle(o) + '%'; $('his').querySelector('.odds b').textContent = t('odds' + zone(o)); sh.querySelector('i').style.width = c.dibs * 100 + '%'; sh.classList.toggle('on', c.dibs >= 1); }
  if (!two) $('his').classList.toggle('gone-now', s.phase === 'loot' || s.phase === 'choose' || s.phase === 'end');
  const [a, b, w] = $('score').children; a.textContent = two ? t('rounds', { a: s.wins[0], b: s.wins[1] }) : num(s.score); b.textContent = two ? t('stretch', { n: Math.min(4, s.stretch + 1) }) : s.endless ? t('endless', { n: s.k + 1 }) : t('streetof', { n: s.k + 1, m: LAST }); w.firstChild.style.width = (s.phase === 'street' ? clamp(s.street.dist / s.street.len, 0, 1) * 100 : 100) + '%';
}

// ---------- cards ----------
function card(cls, ...kids) { const c = make('section', 'gs-card ' + cls); c.append(...kids.filter(Boolean)); panel.replaceChildren(c); panel.hidden = false; document.body.classList.remove('playing'); hints.clear(); c.scrollTop = 0; (c.querySelector('[data-first]') || c.querySelector('button'))?.focus({ preventScroll: true }); return c; }
const first = (b) => { b.dataset.first = 1; return b; };
const title = (x) => make('h1', 'gs-title', x), row = (...b) => add(make('div', 'gs-row'), ...b), foot = (b) => add(make('div', 'foot'), b);
function relabel() { document.documentElement.lang = lang; document.title = 'Dibs · ' + (lang === 'de' ? 'Alles meins' : 'All mine'); document.querySelector('meta[name=description]').content = t('tagline'); canvas.setAttribute('aria-label', 'Dibs'); }
function pickLang(l) { lang = l; series.setLang(l); setLang(l); relabel(); stamp = ''; }
function langSwitch(again) { const g = make('div', 'gs-lang'); for (const l of ['de', 'en']) { const b = make('button', '', l.toUpperCase()); b.type = 'button'; b.lang = l; b.setAttribute('aria-pressed', String(l === lang)); b.addEventListener('click', () => { pickLang(l); again(); }); g.append(b); } return g; }
let browse = null;
function menu() {
  if (screen !== 'menu') { screen = 'menu'; demo(); } hud.hidden = true; $('banner').classList.remove('on'); snd.setMood('menu'); relabel();
  const mine = starters(save.goals), all = ['cork', 'granny', 'kid', 'gardener', 'porter', 'magpie']; browse ??= mine.includes(save.starter) ? save.starter : 'cork'; const open = mine.includes(browse), who = make('div', 'who'), mid = make('div', open ? '' : 'shut');
  const goal = GOALS.find((g) => g.gives === browse), move = (d) => { browse = all[(all.indexOf(browse) + d + all.length) % all.length]; if (mine.includes(browse)) { save.starter = browse; store(); s.starter = browse; } menu(); panel.querySelectorAll('.who button')[d < 0 ? 0 : 1].focus(); };
  mid.append(icon('heroFront', browse, 0, 64, 1.12), add(make('div'), make('b', '', t('b_' + browse)), make('small', '', open ? t('bd_' + browse) : t('locked', { goal: t('g_' + goal.id) })))); const l = button('‹', () => move(-1), 'icon'), r = button('›', () => move(1), 'icon'); l.setAttribute('aria-label', t('starter') + ' ‹'); r.setAttribute('aria-label', t('starter') + ' ›'); who.append(l, mid, r);
  const run = save.run && save.run.phase !== 'over' ? save.run : null, done = GOALS.filter((g) => save.goals[g.id]).length, go = first(run ? button(t('go_on', { n: run.k + 1 + (run.phase === 'choose' ? 1 : 0) }), resume, 'main') : button(t('play'), () => newRun(), 'main')); go.disabled = !run && !open;
  const top = topNight(save.wins); let nights = null; if (top > 0) { nights = make('div', 'col'); const bar = make('div', 'nights'); for (let i = 0; i <= top; i++) { const b = make('button', '', String(i)); b.type = 'button'; b.setAttribute('aria-label', i ? t('night', { n: i }) : t('night0')); b.setAttribute('aria-pressed', String(save.night === i)); b.addEventListener('click', () => { save.night = i; store(); menu(); }); bar.append(b); } nights.append(make('p', 'note', `${t('nightsub')}: ${save.night ? t('n' + save.night) : t('night0')}`), bar); }
  const left = add(make('div', 'col'), title('Dibs'), make('p', 'gs-tag', t('tagline')), who, ...(nights ? [nights] : []), ...(save.best ? [make('p', 'gs-note', t('best0', { n: num(save.best) }))] : []));
  const right = add(make('div', 'col'), go, ...(run ? [button(t('fresh'), () => newRun())] : []), row(button(t('two'), two), button(t('daily'), dailyCard)), row(button(`${t('goals')} ${done}/${GOALS.length}`, goals), button(t('help'), help)), add(make('div', 'gs-foot'), langSwitch(menu), muteButton(), button(t('more'), () => series.openMoreGames('dibs', lang))));
  card('menu', left, right);
}
function dailyCard() { const d = today(), b = save.daily[d]; card('', title(t('daily')), make('p', 'gs-tag', t('dailysub', { d: niceDay(d) })), b ? make('p', 'note strong', t('daily_best', { n: num(b) })) : null, first(button(t('play'), () => newRun(true), 'main')), button(t('menu'), menu)); }
function two() { const k = device === 'touch' ? 't' : 'k', col = (i) => { const d = make('div'); d.innerHTML = series.ICONS['player' + i]; d.append(make('b', '', t('player' + i)), make('span', '', t(`two_${k}${i}`))); return d; }; card('', title(t('two')), make('p', 'gs-tag', t('twotag')), add(make('div', 'duo'), col(1), col(2)), make('p', 'note', t('two1')), make('p', 'note strong', t('two2')), first(button(t('start'), duel, 'main')), button(t('menu'), menu)); }
function goals() { const ul = make('ul', 'gs-goals goal-list'); for (const g of GOALS) { const li = make('li', save.goals[g.id] ? 'done' : ''); li.append(g.gives === 'hill' ? icon('barrier', 0, 0, 38) : icon(g.icon[0], g.icon[1], 0, 38), add(make('div'), make('b', '', t('g_' + g.id)), make('small', '', t('unlocked', { x: t('u_' + g.gives) })))); ul.append(li); } card('', title(t('goals')), make('p', 'gs-note', t('goalsub', { n: GOALS.filter((g) => save.goals[g.id]).length, m: GOALS.length })), ul, foot(first(button(t('menu'), menu)))); }
function help(back) {
  const step = (k, a, text) => add(make('li'), icon(...[].concat(k), a, 0, 58), make('span', '', text)), steps = add(make('ul', 'steps'), step('crate', 'people', t('help1')), step('cart', 0, t('help2')), step('dealer', 2, t('help3')), step('mark', 'horn', t('help4')));
  const ring = make('div', 'ring'); RING.forEach((w, i) => { ring.append(add(make('div'), icon('weapon', w, 0, 44), t('w_' + w))); if (i < 5) ring.append(make('i', '', '›')); }); ring.append(make('i', '', '↺'));
  const leg = make('ul', 'legend'), entry = (kind, id, a, b) => leg.append(add(make('li'), icon(kind, id, 0, 42), add(make('div'), make('b', '', a), b))); for (const w of [...RING, 'umbrella', 'party']) entry('weapon', w, t('w_' + w), t('wd_' + w)); for (const x of SPECIALS) entry('heroFront', x, t('s_' + x), t('sd_' + x)); for (const j of JUNK) entry('junk', j, t('j_' + j), t('jd_' + j));
  const exit = typeof back === 'function' && back !== menu && screen === 'pause' ? pauseCard : menu; card('wide', title(t('help')), steps, make('p', 'note strong', t(device === 'touch' ? 'helptouch' : 'helpkeys')), make('h3', '', t('helpring')), ring, make('p', 'note', t('helpring2')), leg, foot(first(button(t(exit === menu ? 'menu' : 'resume'), exit))));
}
function pause() { if (screen !== 'play' || s.phase === 'over' || s.phase === 'choose' || s.phase === 'end') return; screen = 'pause'; sides(); snd.rest(true); pauseCard(); }
function pauseCard() { card('', title(t('pause')), make('p', 'gs-note', s.mode === 'duel' ? '' : t('paused_run')), first(button(t('resume'), unpause, 'main')), button(t('help'), () => help(pauseCard)), row(langSwitch(() => { buildHud(); stamp = ''; sides(); pauseCard(); }), muteButton()), button(t('menu'), () => { snd.rest(false); menu(); })); }
function unpause() { snd.rest(false); screen = 'play'; panel.hidden = true; panel.replaceChildren(); document.body.classList.add('playing'); last = performance.now(); acc = 0; shout = [false, false]; canvas.focus({ preventScroll: true }); }

/** After a fight: what came over, one of his weapons, the next street. */
function offer() {
  screen = 'choose'; const l = s.last, c = s.crews[0], o = s.offer;
  if (o.weapons.length && !o.picked) {
    const picks = make('div', 'picks'); o.weapons.slice(0, 5).forEach((w, i) => { const own = c.weapons.find((x) => x.id === w.id), full = !own && c.weapons.length >= R.slots(c) ? c.weapons[R.nextToGo(c)] : null, test = own ? c.weapons : [...c.weapons.filter((x) => x !== full), w], combo = comboOf(test).filter((k) => !comboOf(c.weapons).includes(k))[0], lv = own ? Math.max(own.lv + 1, w.lv) : w.lv, b = make('button', 'pick'); b.type = 'button'; b.append(icon('weapon', w.id, 0, 66), make('b', '', t('w_' + w.id)), make('span', '', own ? t('to_level', { n: lv }) : t('lvl', { n: lv })), make('span', '', own ? '' : full ? t('replaces', { w: t('w_' + full.id) }) : t('free_hand')), ...(combo ? [make('em', 'good', t('new_combo', { c: t('c_' + combo) }))] : []), make('kbd', '', String(i + 1))); b.addEventListener('click', () => { snd.sfx.open('weapon'); const n = c.weapons.length ? Object.keys(s.stats.combos) : []; R.chooseWeapon(s, i); for (const e of s.ev) if (e.t === 'combo') save.combos[e.id] = 1; s.ev.length = 0; keep(); offer(); }); picks.append(b); });
    const none = make('button', 'pick'); none.type = 'button'; none.append(icon('mark', 'star', 0, 66, 0.8), make('b', '', t('keep')), make('span', '', t('keep_d')), make('kbd', '', '0')); none.addEventListener('click', () => { R.chooseWeapon(s, -1); keep(); offer(); }); picks.append(none);
    card('wide', haul(l), make('h3', '', t('take_one')), picks); return;
  }
  const picks = make('div', 'picks'); o.streets.forEach((id, i) => { const b = make('button', 'pick'), strip = make('div', 'strip'); strip.append(view(id)); b.type = 'button'; const f = make('div', 'finds'); for (const w of R.foundOn(s, id)) { const x = icon('weapon', w, 0, 40); x.title = t('w_' + w); f.append(x); } b.append(strip, make('b', '', t('st_' + id)), make('span', '', t('sr_' + id)), make('span', 'gs-label', t('finds')), f, make('kbd', '', String(i + 1))); b.setAttribute('aria-label', `${t('st_' + id)}. ${t('sr_' + id)} ${t('finds')} ${R.foundOn(s, id).map((w) => t('w_' + w)).join(', ')}`); b.addEventListener('click', () => { snd.sfx.click(); R.chooseStreet(s, i); const ev = s.ev.map((e) => ({ ...e })); s.ev.length = 0; unpause(); stage.events(s, ev); react(ev); }); picks.append(b); });
  card('wide', o.picked && l?.weapons?.length ? null : haul(l), make('h3', '', o.streets.length > 1 ? t('which') : o.streets[0] === 'home' ? t('last_street') : t('start_street')), picks);
}
function haul(l) { if (!l) return null; const d = make('div', 'col'); d.append(make('h1', 'happened', t('won'))); if (l.n) d.append(add(make('div', 'haul'), icon('front', 0, 1, 46), make('b', '', '+' + num(l.n)), icon('front', 3, 1, 46)), make('p', 'note', [l.people ? t('from_left', { n: num(Math.round(l.people * R.LOOT)) }) : '', l.lost ? t('from_lost', { n: num(l.lost) }) : ''].filter(Boolean).join(' · '))); d.append(make('p', 'note strong', `${t('risktext', { word: t('odds' + zone(l.odds)), x: num10(l.risk) })} · +${num(l.gain)}`)); return d; }
const num10 = (x) => x.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 });
function view(id) { const c = document.createElement('canvas'), p = PAL[id]; c.width = 340; c.height = 124; const g = c.getContext('2d'), k = '#2b1b33'; g.fillStyle = p.sky; g.fillRect(0, 0, 340, 60); g.fillStyle = p.sky2; g.fillRect(0, 34, 340, 30); g.fillStyle = p.ground; g.fillRect(0, 58, 340, 70); g.fillStyle = p.road; g.strokeStyle = k; g.lineWidth = 4; g.beginPath(); g.moveTo(140, 58); g.lineTo(200, 58); g.lineTo(300, 126); g.lineTo(40, 126); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, 58); g.lineTo(340, 58); g.stroke(); const things = { garden: ['foe', 'gnome'], tram: ['tram', 0], works: ['barrier', 0], market: ['mark', 'tag'], dark: ['mark', 'cover'], wind: ['shot', 'puff'], hill: ['foe', 'chair'], home: ['heroFront', save.ghost ? save.starter : 'cork'] }[id]; const im = icon(things[0], things[1], 1, 96); g.drawImage(im, 122, 20, 96, 96); return c; }

function finish() {
  if (screen !== 'play') return; screen = 'over'; hud.hidden = true; $('banner').classList.remove('on'); const won = s.phase === 'end', q = s.stats, d = s.dealer, old = s.daily ? save.daily[today()] || 0 : save.best; let mineNow = false; const record = s.score > old;
  if (s.daily) save.daily = { [today()]: Math.max(old, s.score) }; else { save.best = Math.max(old, s.score); save.bestK = Math.max(save.bestK, s.k); if (q.maxPeople > 20 && !s.endless) { const g = R.nextGhost(save.ghost, R.makeGhost(s)); mineNow = g.fresh; save.ghost = g.ghost; } save.nights++; if (won && s.night >= save.wins) save.wins = Math.min(9, s.night + 1); }
  save.run = null; store();
  const what = make('p', 'happened', won ? t(s.ghost ? 'end_ghost' : 'end') : s.phase === 'over' && d ? t('over_fight', { n: s.k + 1 }) : t('over_run', { n: s.k + 1 }));
  const why = won ? null : make('p', 'note', d ? t('over_why', { n: num(d.max), w: s.cart.weapons.length ? t('over_with', { w: s.cart.weapons.map((w) => t('w_' + w.id)).join(', ') }) : '' }) + ' ' + t('near_boss', { n: num(Math.max(1, d.n)) }) : `${t('over_no')} ${t('near_street', { n: num(Math.max(1, s.street.len - s.street.dist)) })}`);
  const left = add(make('div', 'col'), what, ...(why ? [why] : []), make('div', 'gs-result', num(s.score)), record && s.score ? make('div', 'gs-new', t('newBest')) : make('p', 'gs-note', t('record_gap', { n: num(old - s.score) })), make('p', 'note', t('most', { n: num(q.maxPeople) }) + (mineNow ? '. ' + t('next_ghost') : '')));
  const list = make('ul', 'gs-goals'), next = GOALS.filter((g) => !save.goals[g.id]).slice(0, fresh.length ? 1 : 2); const gift = (g) => t('u_' + GOALS.find((x) => x.id === g).gives), shown = fresh.length > 3 ? 2 : 3; for (const g of fresh.slice(0, shown)) { const li = make('li', 'done'); li.append(add(make('span'), t('g_' + g), make('br'), make('b', '', t('unlocked', { x: t('u_' + GOALS.find((x) => x.id === g).gives) })))); list.append(li); } if (fresh.length > shown) list.append(add(make('li', 'done'), make('b', '', t('unlocked', { x: fresh.slice(shown).map(gift).join(', ') })))); for (const g of next) list.append(add(make('li'), make('span', '', t('g_' + g.id))));
  const copy = button(t('copy'), async () => { const text = t('copytext', { day: s.daily ? t('copyday', { d: today() }) : t('copynight', { d: s.night }), n: num(s.score), k: q.beaten, m: num(q.maxPeople), url: location.href.split(/[?#]/)[0] }); let ok = true; try { await navigator.clipboard.writeText(text); } catch { ok = false; } copy.lastChild.textContent = t(ok ? 'copied' : 'copyfail'); });
  const right = add(make('div', 'col'), list, ...(won ? [button(t('onward'), () => { save.nights++; R.goOn(s); s.cart = s.cart; screen = 'choose'; hud.hidden = false; keep(); offer(); }, '')] : []), first(button(t('again'), () => (s.daily ? newRun(true) : newRun()), 'main')), row(button(t('menu'), menu), copy)); say(what.textContent + ' ' + t('points', { n: num(s.score) })); card('over', left, right);
}
function roundOver() { if (screen !== 'play') return; screen = 'over'; const p = t('player' + (s.winner + 1)), done = s.phase === 'over'; const m = make('div', 'haul'); m.innerHTML = series.ICONS['player' + (s.winner + 1)].replace('<svg', '<svg width="54" height="54"'); card('', m, make('p', 'happened', t(done ? 'match_won' : 'round_won', { p })), make('div', 'gs-result', t('rounds', { a: s.wins[0], b: s.wins[1] })), first(done ? button(t('again'), duel, 'main') : button(t('next_round'), () => { R.nextRound(s); stage.reset(); unpause(); stamp = ''; front(); snd.setMood('street', 0); }, 'main')), button(t('menu'), menu)); }

// ---------- input ----------
const setDevice = (d) => { if (device !== d) { device = d; stamp = ''; document.body.classList.toggle('mouse', d === 'mouse'); } }; document.body.classList.toggle('mouse', device === 'mouse');
const laneAt = (x) => { const k = (x - stage.cx) / stage.lane; return k < -0.5 ? -1 : k > 0.5 ? 1 : 0; };
const touches = new Map();
canvas.addEventListener('pointerdown', (e) => {
  snd.unlock(); if (screen !== 'play') return; e.preventDefault(); const two = s.mode === 'duel', who = two && e.clientX > innerWidth / 2 ? 1 : 0;
  if (e.pointerType === 'mouse') { setDevice('mouse'); if (two) return; want[0] = laneAt(e.clientX); shout[0] = true; return; }
  setDevice('touch'); try { canvas.setPointerCapture(e.pointerId); } catch { /* gone already */ } touches.set(e.pointerId, { who, x: e.clientX, y: e.clientY, at: performance.now(), base: s.crews[who].lane, moved: false });
});
canvas.addEventListener('pointermove', (e) => { if (screen !== 'play') return; if (e.pointerType === 'mouse') { if (s.mode === 'duel' || (!e.movementX && !e.movementY && device !== 'mouse')) return; setDevice('mouse'); want[0] = laneAt(e.clientX); return; } const q = touches.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, stepPx = Math.min(56, stage.lane * 0.5); if (Math.abs(dx) > stepPx) { const k = Math.trunc(dx / stepPx); q.base = clamp((want[q.who] ?? s.crews[q.who].lane) + k, -1, 1); q.x = e.clientX; q.moved = true; want[q.who] = q.base; } });
const lift = (e) => { const q = touches.get(e.pointerId); touches.delete(e.pointerId); if (q && e.type === 'pointerup' && !q.moved && Math.abs(e.clientX - q.x) < 14 && performance.now() - q.at < 350) shout[q.who] = true; }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  snd.unlock(); if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === 'm' && !e.repeat) { document.querySelector('.mute')?.click(); return; }
  if (screen === 'play') {
    if (k === 'escape' || k === 'p') { pause(); e.preventDefault(); return; } const two = s.mode === 'duel', go = (i, d) => { want[i] = clamp(s.crews[i].lane + d, -1, 1); if (want[i] === R.closedLane(s, s.crews[i].y)) want[i] = clamp(want[i] + d, -1, 1); }; if (e.repeat && k !== 'tab') { if (k.startsWith('arrow') || k === ' ') e.preventDefault(); return; }
    let used = true; if (k === 'a') go(0, -1); else if (k === 'd') go(0, 1); else if (k === 'arrowleft') go(two ? 1 : 0, -1); else if (k === 'arrowright') go(two ? 1 : 0, 1); else if (k === 'w' || k === ' ' || (k === 's' && two)) shout[0] = true; else if (k === 'arrowup' || k === 'enter') shout[two ? 1 : 0] = true; else used = false; if (used) { if (document.activeElement !== canvas) canvas.focus({ preventScroll: true }); setDevice('keys'); e.preventDefault(); } return;
  }
  if (document.querySelector('.gs-dialog')) return;
  if (k === 'escape') { if (screen === 'pause') unpause(); else if (screen === 'menu' && !panel.querySelector('.menu')) menu(); return; }
  if (screen === 'choose' && /^[0-9]$/.test(k)) { const p = panel.querySelectorAll('.pick'); (k === '0' ? p[p.length - 1] : p[+k - 1])?.click(); return; }
  if (k.startsWith('arrow')) { const all = [...panel.querySelectorAll('button:not(:disabled)')], i = all.indexOf(document.activeElement); if (all.length) { e.preventDefault(); all[(i + (k === 'arrowright' || k === 'arrowdown' ? 1 : -1) + all.length) % all.length].focus(); } }
});
addEventListener('blur', () => { touches.clear(); if (screen === 'play') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play') pause(); });
addEventListener('resize', () => { stage.resize(); stamp = ''; });

// ---------- the clock ----------
function frame(now) {
  requestAnimationFrame(frame); const real = Math.min(0.1, (now - last) / 1000); last = now; fps += ((1 / Math.max(0.001, real)) - fps) * 0.05;
  if (fps < 44 && screen === 'play') { slowFor += real; if (slowFor > 2 && stage.quality > 0.4) { stage.quality -= 0.25; stage.resize(); slowFor = 0; fps = 55; } } else slowFor = Math.max(0, slowFor - real);
  const moving = screen === 'play' || screen === 'menu' || screen === 'over'; let dt = moving ? real : 0; if (freeze > 0) { freeze -= real; dt = 0; } slow = Math.min(1, slow + real * 0.9); dt *= slow; acc += dt; const ev = [];
  while (acc >= R.DT) { acc -= R.DT; if (screen === 'menu') { demoInput(s); if (s.phase !== 'street') demo(); } for (const e of R.step(s, s.crews.map((c, i) => ({ lane: want[i], dibs: shout[i] })))) ev.push({ ...e }); shout = [false, false]; if (screen === 'choose') break; }
  stage.events(s, ev); react(ev); stage.draw(s, dt || (screen === 'choose' ? real : 0)); if (screen === 'play' || screen === 'choose') { sides(); watch(); } if (hints.now && screen === 'play') { hints.left -= real; if (hints.left <= 0) hints.clear(); }
}
if (['localhost', '127.0.0.1'].includes(location.hostname)) globalThis.dibs = { get s() { return s; }, set s(v) { s = v; }, R, stage, save, get paused() { return screen !== 'play'; }, get fps() { return fps; }, begin, get screen() { return screen; } };
demo(); menu(); requestAnimationFrame(frame);
