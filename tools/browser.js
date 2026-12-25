// Plays the real page in headless Chrome with real mouse, key or touch input, steered by a bot, and takes pictures.
// npm start, then: node tools/browser.js size=1440x900 lang=en input=mouse skill=0.8 shots=5,20,60 max=60 out=dir
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bot as makeBot } from './bots.js';
export async function open(o = {}) {
  const [W, H] = (o.size || '1440x900').split('x').map(Number), touch = o.input === 'touch', out = o.out || join(tmpdir(), 'runguy'); mkdirSync(out, { recursive: true });
  const exe = o.chrome || process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(existsSync);
  const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'runguy-'))}`, '--no-first-run', '--mute-audio', ...(o.gpu ? ['--enable-gpu', '--use-angle=d3d11'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  process.on('exit', () => chrome.kill());
  const ws = await new Promise((res) => { let s = ''; chrome.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) res(m[0]); }); });
  const pages = await (await fetch(ws.replace(/^ws/, 'http').replace(/\/devtools.*/, '/json'))).json();
  const sock = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl); await new Promise((r) => { sock.onopen = r; });
  let id = 0; const wait = new Map(), errors = [];
  sock.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d.result ?? d.error); wait.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push(d.params.entry.text + ' ' + d.params.entry.url); };
  const cmd = (method, params = {}) => new Promise((r) => { wait.set(++id, r); sock.send(JSON.stringify({ id, method, params })); });
  const js = async (e) => { const r = await cmd('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
  const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const shot = async (n) => { const r = await cmd('Page.captureScreenshot', { format: 'png' }), f = join(out, `${o.name || 'shot'}-${n}.png`); writeFileSync(f, Buffer.from(r.data, 'base64')); return f; };
  await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Log.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: Number(o.dpr) || 1, mobile: touch });
  await cmd('Emulation.setLocaleOverride', { locale: o.lang === 'de' ? 'de-DE' : 'en-US' });
  if (touch) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (o.calm) await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (o.slow) await cmd('Emulation.setCPUThrottlingRate', { rate: Number(o.slow) });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try{if(!localStorage.getItem('drv')){localStorage.setItem('drv','1');localStorage.setItem('series.lang','${o.lang || 'en'}');${o.data ? `localStorage.setItem('dibs.1',${JSON.stringify(o.data)})` : ''}}}catch{}` });
  await cmd('Page.navigate', { url: o.url || `http://localhost:${process.env.PORT || 4181}/dibs/` }); await sleep(700);
  const click = async (x, y) => { if (touch) { await cmd('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 9 }] }); await cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); };
  const press = async (sel, n = 0) => { const p = await js(`(()=>{const e=document.querySelectorAll(${JSON.stringify(sel)})[${n}];if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); if (!p) throw new Error('nothing to press: ' + sel); await click(...p); await sleep(200); };
  const key = async (k, code = k, vk = 0) => { await cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }); };
  /** Anything cut off, too small or sticking out? */
  const fits = () => js(`(()=>{const bad=[];const p=[...document.querySelectorAll('.gs-dialog .gs-card,#panel .card')].at(-1);document.querySelectorAll('button,#hud *,#hint').forEach(b=>{const r=b.getBoundingClientRect(),v=getComputedStyle(b);if(!r.width||v.visibility==='hidden'||v.opacity==='0'||b.tagName==='CANVAS'||b.closest('svg'))return;if(b.scrollWidth>b.clientWidth+1&&v.display!=='inline'||r.right>innerWidth+1||r.left<-1||!(p&&p.contains(b))&&(r.top<-1||r.bottom>innerHeight+1)||(b.tagName==='BUTTON'&&(r.height<41.5||r.width<41.5)))bad.push((b.id||b.className)+' '+b.textContent.slice(0,24)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' @'+Math.round(r.x)+','+Math.round(r.y));});return{side:Math.max(document.documentElement.scrollWidth-innerWidth,p?p.scrollWidth-p.clientWidth:0),scroll:p?p.scrollHeight-p.clientHeight:0,bad:bad.slice(0,12)}})()`);
  const state = () => js(`JSON.stringify(dibs.s)`).then((t) => JSON.parse(t));
  /** Hold what the bot wants, through real keys, mouse or fingers. */
  const held = {}; const steer = async (list) => {
    for (const [i, v] of list.entries()) {
      const want = Math.abs(v) < 0.25 ? 0 : Math.sign(v); if ((held[i] ?? 0) === want) continue; const two = list.length > 1, set = two && !i ? ['KeyA', 'KeyD'] : ['ArrowLeft', 'ArrowRight'];
      if (o.input === 'keys') { if (held[i]) await cmd('Input.dispatchKeyEvent', { type: 'keyUp', code: set[held[i] < 0 ? 0 : 1], key: 'x' }); if (want) await cmd('Input.dispatchKeyEvent', { type: 'keyDown', code: set[want < 0 ? 0 : 1], key: 'x' }); held[i] = want; }
      else { held[i] = want; const points = list.map((_, k) => ({ x: Math.round(W * (two ? k * 0.5 + (held[k] < 0 ? 0.12 : 0.38) : held[k] < 0 ? 0.25 : 0.75)), y: Math.round(H * 0.7), id: k + 1 })).filter((_, k) => held[k]);
        if (touch) { await cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); if (points.length) await cmd('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points }); }
        else { await cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 9, y: H - 9, button: 'left', clickCount: 1 }); if (points[0]) await cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x: points[0].x, y: points[0].y, button: 'left', clickCount: 1 }); } }
    }
  };
  return { cmd, js, sleep, shot, click, press, key, fits, state, steer, errors, o, close: () => { sock.close(); chrome.kill(); } };
}
const isMain = process.argv[1]?.replaceAll('\\', '/').endsWith('tools/browser.js');
if (isMain) {
  const o = Object.fromEntries(process.argv.slice(2).map((a) => a.split(/=(.*)/s))), b = await open(o), two = o.mode === 'two', bots = [0, 1].map((i) => makeBot({ skill: Number(o.skill ?? 0.9) - i * 0.2 }));
  if (o.pre) await b.js(o.pre); if (two) { await b.press('[data-a=two]'); await b.sleep(300); await b.shot('menu'); } await b.press('[data-first]'); await b.sleep(200);
  const t0 = Date.now(), shots = (o.shots || '').split(',').filter(Boolean).map(Number), max = Number(o.max) || 60, log = []; let runs = Number(o.runs) || 1, prev = '', worst = 0;
  while ((Date.now() - t0) / 1000 < max) {
    const s = await b.state(), now = (Date.now() - t0) / 1000; if (!s) break; worst = Math.max(worst, await b.js('dibs.ms||0'));
    const ph = s.phase === 'boss' ? s.boss.state : s.phase; if (o.each && ph !== prev) { prev = ph; await b.sleep(ph === 'smash' ? 100 : 300); await b.shot(`${ph}-${Math.round(now)}`); }
    while (shots.length && now >= shots[0]) await b.shot(shots.shift());
    if (await b.js('dibs.screen') === 'over') { log.push(`L${s.level} ${s.phase} v${s.players.map((p) => p.v)} ${Math.round(s.t)}s`); await b.shot(`over${log.length}`); if (--runs <= 0) break; await b.steer(s.players.map(() => 0)); await b.sleep(100); await b.press('[data-first]'); await b.sleep(300); continue; }
    await b.steer(s.players.map((p, i) => bots[i](s, p)));
  }
  await b.shot('last'); console.log(o.name ?? '', JSON.stringify({ log, ms: worst, q: await b.js('dibs.q'), fits: await b.fits(), errors: b.errors })); b.close(); process.exit(0);
}
