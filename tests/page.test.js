import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { STRINGS } from '../public/js/i18n.js';
import { WORDS } from '../public/js/series.js';
import * as C from '../public/js/content.js';
import { GOALS } from '../public/js/goals.js';
const read = (f) => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), mine = readdirSync(new URL('../public/js/', import.meta.url)).filter((f) => f !== 'series.js');
const holes = (x) => (x.match(/\{\w+\}/g) || []).sort().join();
test('both languages have the same texts with the same gaps', () => {
  const { en, de } = STRINGS; assert.deepEqual(Object.keys(en).sort(), Object.keys(de).sort());
  for (const k in en) { assert.ok(en[k] && de[k], k); assert.equal(holes(en[k]), holes(de[k]), k); assert.ok(!(k in WORDS.en), `${k} exists in the series already`); }
});
test('German speaks informally', () => { for (const [k, x] of Object.entries(STRINGS.de)) assert.ok(!/\b(Ihnen|Ihre?[mnrs]?)\b|(können|müssen|wählen|klicken|haben) Sie\b/.test(x), k); });
test('every text the page asks for exists', () => {
  const all = { ...WORDS.en, ...STRINGS.en }, src = mine.map((f) => read('js/' + f)).join('\n');
  for (const [, k] of src.matchAll(/\bt\('(\w+)'\s*[,)]/g)) assert.ok(k in all, k);
  for (const w in C.WEAPONS) { assert.ok(all['w_' + w] && all['wd_' + w], w); } for (const x of C.SPECIALS) assert.ok(all['s_' + x] && all['sd_' + x]); for (const x of C.JUNK) assert.ok(all['j_' + x] && all['jd_' + x]);
  for (const x in C.STREETS) assert.ok(all['st_' + x] && all['sr_' + x]); for (const x in C.COMBOS) assert.ok(all['c_' + x] && all['cd_' + x]); for (const x in C.STARTERS) assert.ok(all['b_' + x] && all['bd_' + x]); for (const g of GOALS) assert.ok(all['g_' + g.id] && all['u_' + g.gives]);
});
test('the page asks no other server and uses relative paths', () => {
  for (const f of ['index.html', 'style.css', ...mine.map((f) => 'js/' + f)]) { const x = read(f).replaceAll('http://www.w3.org/2000/svg', ''); assert.ok(!/(fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\/(?!johannesrabauer\.github\.io))/.test(x), f); assert.ok(!/(src|href)="\//.test(x), f); }
});
test('the rules know no page, clock or loose chance', () => { for (const f of ['rules.js', 'street.js', 'content.js', 'rng.js', 'goals.js']) assert.ok(!/Math\.random|Date\b|document|window|performance|localStorage/.test(read('js/' + f).replace(/\/\/.*|\/\*[^]*?\*\//g, '')), f); });
