// Danit's opening words: the front page has come up, and she says hello in the corner where her picture stands.
//
// WHAT THIS GUARDS (2026-12-31). She greets each time the page is opened, with sound when the browser allows it and otherwise from the
// first press on; her blue button can be pressed all the time; she is quiet at once when the visitor does something; and she never
// speaks to a participant, over an experiment, after the introduction (it has its own opening words) or to a program that tests the site.
//
// The living Danit is replaced by a stand-in with the same picture, button and place. The site is served by this file; nothing leaves the computer.
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/danit_hello.test.js
const puppeteer = require('puppeteer');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = 'D:/Dropbox/Research/PRIMING_TOOLBOX/';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  <<' + JSON.stringify(extra) + '>>' : '')); }
}
const nap = ms => new Promise(f => setTimeout(f, ms));
const KIND = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webm': 'video/webm', '.png': 'image/png' };
const server = http.createServer((q, a) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!fs.existsSync(f)) { a.writeHead(404); return a.end(); }
  const all = fs.statSync(f).size, r = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), from = r ? +r[1] : 0, to = r && r[2] ? +r[2] : all - 1;
  const head = { 'Content-Type': KIND[path.extname(f)] || 'application/octet-stream', 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes' };
  if (r) head['Content-Range'] = 'bytes ' + from + '-' + to + '/' + all;
  a.writeHead(r ? 206 : 200, head);
  fs.createReadStream(f, { start: from, end: to }).pipe(a);
});

// the living Danit's stand-in: her host element, her small picture with the blue button, her frame after a press; how it is with her: window.__danit
const STAND_IN = `(function () {
  var host = null, o = null;
  window.__said = [];
  function say(s) { window.__said.push(s); o.onState(s); return s; }
  function stand() { host.shadowRoot.querySelector('.picture').remove(); host.shadowRoot.appendChild(document.createElement('iframe')).className = 'corner'; say('stands'); }
  window.Danit = {
    load: function (opts) {
      o = opts;
      return new Promise(function (f) { setTimeout(f, window.__late || 200); }).then(function () {
        if (window.__danit === 'gone') return say('gone');
        host = document.createElement('div'); host.setAttribute('data-danit-place', '');
        host.style.cssText = 'all:initial!important;display:block!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:' + o.zIndex + '!important';
        host.attachShadow({ mode: 'open' }).innerHTML = '<style>*{box-sizing:border-box}.corner{position:absolute;top:12px;right:12px;pointer-events:auto;z-index:2}.picture{width:155px;display:grid;justify-items:center;gap:4px;font:14px/1.25 system-ui,sans-serif;text-align:center}' +
          '.picture i{width:110px;height:125px;background:#a0a}.picture button{font:600 14px/1.3 system-ui;color:white;background:#0369a1;border:0;border-radius:18px;padding:8px 14px}.picture small{background:white;font:11px/1.3 system-ui}iframe{display:block;width:300px;height:345px;border:0}</style>' +
          '<div class="picture corner"><i></i><button type="button">Talk with Danit</button><small>The first time she loads about 300 MB.</small></div>';
        host.shadowRoot.querySelector('button').onclick = stand;
        document.body.append(host);
        if (window.__danit === 'stands') return stand();
        return say('picture');
      });
    },
    remove: function () { if (host) host.remove(); host = null; return Promise.resolve(); }
  };
})();`;

const EXE = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chrome = quiet => puppeteer.launch({ executablePath: EXE, headless: 'new', args: ['--autoplay-policy=' + (quiet ? 'user-gesture-required' : 'no-user-gesture-required')] });

async function visit(browser, address, how = {}) {
  const p = await browser.newPage(), home = 'http://127.0.0.1:' + server.address().port + '/';
  Object.assign(p, { home, errors: [], out: [], films: 0 });
  p.on('pageerror', e => p.errors.push(String(e).slice(0, 200)));
  p.on('dialog', d => d.accept());
  await p.setViewport({ width: how.width || 1366, height: 720 });
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = r.url();
    if (/danit_hello_\d\.webm/.test(u)) p.films++;
    if (u.startsWith(home) || /^(data|blob|about):/.test(u)) return r.continue();
    if (/danit_here_v\d+\.js/.test(u)) { return r.respond({ contentType: 'text/javascript', body: STAND_IN }); }
    if (r.method() !== 'GET') p.out.push(r.method() + ' ' + u.split('?')[0]);
    r.abort();
  });
  await p.evaluateOnNewDocument((danit, robot, late) => {
    window.__PTBX_NO_TELEMETRY = true; window.__danit = danit; window.__late = late; window.alert = () => { };
    if (!robot) Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
  }, how.danit || 'picture', !!how.robot, how.late || 0);
  if (how.first) await p.evaluateOnNewDocument(how.first);
  p.cdp = await p.createCDPSession();
  await p.goto(home + address, { waitUntil: 'load' });
  return p;
}
/** asks the page without giving it the right to speak: puppeteer's own evaluate() counts as a press of the visitor */
const ask = async (p, what) => (await p.cdp.send('Runtime.evaluate', { expression: '(' + what + ')()', returnByValue: true, userGesture: false })).result.value;
const look = p => ask(p, () => {
  const S = window.DanitHello && DanitHello._state(), host = document.querySelector('[data-danit-place]'), b = host && host.shadowRoot.querySelector('button');
  const r = e => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.right, x.bottom].map(Math.round); };
  const o = { speaks: !!S, host: host ? ['transform', 'clip-path', 'opacity'].map(x => host.style.getPropertyValue(x).replace('initial', '')) : null, said: (window.__said || []).slice(), boxes: document.querySelectorAll('.hello').length };
  if (b) { const q = r(b); o.button = q; o.free = document.elementFromPoint((q[0] + q[2]) / 2, (q[1] + q[3]) / 2) === host; }
  if (S) Object.assign(o, {
    film: S.film.src.split('/').pop(), t: S.film.currentTime, muted: S.film.muted, place: r(S.film), words: document.querySelector('.hello-say p').innerText.trim(),
    lit: document.querySelectorAll('.hello-say .said').length, loud: !document.querySelector('.hello-loud').hidden, say: r(document.querySelector('.hello-say'))
  });
  return o;
});
/** waits until she speaks (and her film moves), or for so many milliseconds */
async function until(p, what, ms = 5000) { for (const end = Date.now() + ms; Date.now() < end; await nap(60)) if (await ask(p, what).catch(() => false)) return true; return false; }
const SPEAKS = () => !!(window.DanitHello && DanitHello._state() && DanitHello._state().film.currentTime > .7 && document.querySelector('.hello:not(.small)') && DanitHello._state().film.getBoundingClientRect().width > 299);     // she has grown
/** a press on a place of the page where nothing is: no card, no button, no words of hers */
async function press(p) {
  const at = await ask(p, () => {
    for (let y = 40; y < innerHeight; y += 20) for (let x = 20; x < innerWidth - 340; x += 20) {
      const e = document.elementFromPoint(x, y);
      if (e && !e.closest('a, button, input, select, textarea, label, summary, [onclick], [role=button], .module-card, .abcd-sidebar, .hello, [data-danit-place]')) return [x, y];
    }
  });
  await p.mouse.click(at[0], at[1]);
}
const QUIET = () => !DanitHello.isSpeaking();
const NEW_HERE = 'index.html?utm_source=youtube_ad';        // no introduction: the visitor has just seen it as a film
const films = p => ask(p, () => DanitHello._films);

(async () => {
  await new Promise(f => server.listen(0, '127.0.0.1', f));

  const greets = async () => {
    const b = await chrome(), p = await visit(b, NEW_HERE), came = await until(p, SPEAKS), s = await look(p), F = await films(p);
    ok('the page has come up: Danit speaks, with sound', came && s.speaks && !s.muted && !s.loud, s);
    ok('to somebody new: the first film, and all its words are written', s.film === F.first.film.split('/').pop() && s.words === F.first.words.map(w => w[0]).join(' '), s);
    ok('she stands in the upper right corner, 300 pixels wide', s.place[1] === 12 && s.place[2] === 1354 && Math.abs(s.place[2] - s.place[0] - 300) < 2, s.place);
    ok('her blue button is right below her, nothing covers it, and her small picture is not seen twice', s.free && s.button[1] > s.place[3] - 12 && s.button[1] < s.place[3] + 20 && /inset\(137px/.test(s.host[1]), s);
    ok('her words stand beside her, inside the window, and cover neither her nor the button', s.say[0] > 0 && s.say[2] <= s.place[0] && s.say[3] < 720, s.say);
    const lit = [s.lit];
    for (let i = 0; i < 14; i++) { await nap(250); const x = await look(p); if (x.speaks) lit.push(x.lit); }
    ok('the words light up as she says them', lit[lit.length - 1] > lit[0] && lit.every((x, i) => !i || x >= lit[i - 1]), lit);
    ok('she ends by herself', await until(p, QUIET, 1000 * F.first.length + 2000));
    const e = await look(p);
    ok('then the small picture is there as ever', !e.boxes && !e.host.join('') && e.button[1] === 141 && e.free, e);
    await nap(1500);
    ok('once', !(await look(p)).speaks);
    await p.reload({ waitUntil: 'load' });
    ok('the page is opened again: she greets again, with the other film', await until(p, SPEAKS) && (await look(p)).film === F.again.film.split('/').pop());
    ok('nothing was sent, no error', !p.out.length && !p.errors.length, [p.out, p.errors]);
    // back and forth between the pages of the site
    const inner = async () => { await p.goto(p.home + 'teach/index.html', { waitUntil: 'load' }); await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), ask(p, () => { location.href = '../index.html'; })]); return until(p, SPEAKS, 3500); };
    ok('back from a lesson page: she has said "again" already, so she is quiet', !await inner(), await look(p));
    await ask(p, () => sessionStorage.setItem('ptbx_danit_met', '1'));
    ok('but once in a visit she says it there too', await inner());
    await b.close();
  };

  const slow = async () => {                                 // whether she can come to this computer is known only after six and a half seconds
    const b = await chrome(), p = await visit(b, NEW_HERE, { late: 6500 }), F = await films(p), came = await until(p, SPEAKS, 4000);
    ok('she does not wait for her own script: she speaks as soon as the page is there', came && !(await look(p)).host);
    await until(p, () => !!document.querySelector('[data-danit-place]'), 9000);
    const at = await look(p);
    ok('but of the blue button she speaks only when it is there', at.speaks && at.t < F.first.blue && at.t >= F.first.alone - .1, at);
    ok('then she goes on, and the button is right below her', await until(p, () => DanitHello._state() && DanitHello._state().film.currentTime > 6, 3000) && (await look(p)).free);
    await b.close();
  };

  const interrupted = async () => {
    const b = await chrome(), p = await visit(b, NEW_HERE);
    await until(p, SPEAKS);
    const card = await ask(p, () => { const c = document.querySelector('.module-card'), r = c.getBoundingClientRect(); c.addEventListener('click', () => { window.__opened = true; }); return [r.left + 40, r.top + 40]; });
    await p.mouse.click(card[0], card[1]);
    let s = await look(p);
    ok('a card is pressed: she is quiet at once, and the card opens', !s.speaks && await ask(p, () => !!window.__opened), s);
    await p.close();
    const q = await visit(b, NEW_HERE);
    await until(q, SPEAKS);
    s = await look(q);
    await q.mouse.click((s.button[0] + s.button[2]) / 2, (s.button[1] + s.button[3]) / 2);
    await nap(100);
    s = await look(q);
    ok('her blue button is pressed while she speaks: the living Danit comes to her place, the film is gone', !s.speaks && !s.boxes && s.said.join() === 'picture,stands' && !s.host.join(''), s);
    await q.close();
    const e = await visit(b, NEW_HERE);
    await until(e, SPEAKS);
    await e.keyboard.press('Escape');
    ok('the Escape key: quiet', !(await look(e)).speaks);
    await e.close();
    const x = await visit(b, NEW_HERE);
    await until(x, SPEAKS);
    await x.evaluate(() => showGetData());
    await nap(150);
    ok('"Get My Data" opens: quiet, and she is gone', await x.evaluate(() => !DanitHello.isSpeaking() && !document.querySelector('[data-danit-place], .hello')));
    await b.close();
  };

  const waits = async () => {                                // a browser that lets a page speak only after a click
    const b = await chrome(true), p = await visit(b, NEW_HERE), came = await until(p, SPEAKS);
    let s = await look(p);
    ok('a browser that wants a click first: her lips and the words begin, and a button offers her voice', came && s.muted && s.loud, s);
    await nap(700);
    await press(p);
    await nap(200);
    const t = await look(p);
    ok('a press on an empty place gives her voice, from the first word', t.speaks && !t.muted && !t.loud && t.t < s.t, [s.t, t]);
    await p.close();
    const q = await visit(b, NEW_HERE), F = await films(q);
    await until(q, SPEAKS);
    await until(q, QUIET, 1000 * F.first.length + 2000);
    await press(q);
    ok('she has ended without a voice, then a press: she says it aloud', await until(q, SPEAKS, 2500) && !(await look(q)).muted, await look(q));
    await until(q, QUIET, 1000 * F.first.length + 2000);
    await press(q);
    await nap(900);
    ok('and only once', !(await look(q)).speaks);
    await q.close();
    const f = await visit(b, NEW_HERE);
    await until(f, SPEAKS);
    s = await look(f);
    await f.mouse.click((s.place[0] + s.place[2]) / 2, (s.place[1] + s.place[3]) / 2);
    await nap(200);
    s = await look(f);
    ok('a click on herself does it, and does not fall through to the page', s.speaks && !s.muted && await ask(f, () => ![...document.querySelectorAll('[id$="-overlay"], [id$="Overlay"]')].some(e => e.getClientRects().length > 0)), s);
    await f.close();
    const k = await visit(b, NEW_HERE);
    await until(k, SPEAKS);
    await k.keyboard.press('a');
    await nap(200);
    s = await look(k);
    ok('a key does it too', s.speaks && !s.muted, s);
    await b.close();
  };

  const rules = async () => {
    const b = await chrome();
    const p = await visit(b, NEW_HERE, { danit: 'gone' }), F = await films(p), came = await until(p, SPEAKS), s = await look(p);
    ok('on a computer on which she cannot come: the welcome, and not a word of a button', came && s.words === F.first.words.filter(w => w[1] < F.first.alone).map(w => w[0]).join(' ') && !/button/.test(s.words) && !s.host, s);
    await p.reload({ waitUntil: 'load' });
    ok('there "again" is said only when it has something to say without the button', await until(p, SPEAKS, 3500) === !!F.again.alone);
    await p.close();
    for (const [what, address, how] of [
      ['she already stands there and speaks for herself', NEW_HERE, { danit: 'stands', first: () => sessionStorage.setItem('danit_here', '1') }],
      ['a program that tests the site', NEW_HERE, { robot: true }],
      ['a link to an experiment', 'index.html?open=stroop', {}],
      ['a link to a class experiment that saves nothing', 'index.html?open=stroop&save=off', {}],
      ['a narrow window, in which her picture does not stand', NEW_HERE, { width: 1100 }],
      ['a visitor who has already pressed something', NEW_HERE, { first: () => addEventListener('load', () => setTimeout(() => { document.querySelector('#experimentSelect').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }, 100)), press: true }]
    ]) {
      const q = await visit(b, address, how);
      if (how.press) await q.click('#experimentSelect');
      ok('no greeting: ' + what, !await until(q, () => document.querySelector('.hello'), 2600));
      if (!/danit=|press/.test(JSON.stringify(how)) && !/stands/.test(how.danit || '')) ok('   and her film is not even loaded', !q.films, q.films);
      await q.close();
    }
    const i = await visit(b, 'index.html');
    const ran = await until(i, () => PrimingIntro.isRunning(), 2500);
    await nap(600);
    ok('while the introduction runs, she says nothing else', ran && !(await look(i)).speaks);
    await i.keyboard.press('Escape');
    ok('after the introduction her picture comes, without a second greeting', await until(i, () => (window.__said || []).includes('picture'), 2500) && !await until(i, () => document.querySelector('.hello'), 1500));
    await i.reload({ waitUntil: 'load' });
    ok('the next time in this tab she says "again"', await until(i, SPEAKS) && (await look(i)).film === F.again.film.split('/').pop());
    await b.close();
  };

  await Promise.all([greets(), interrupted(), waits(), rules(), slow()]);
  server.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
