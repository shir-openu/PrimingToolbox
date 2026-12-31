// The introduction: Danit shows the front page to somebody who enters it.
// PREVIOUS VERSION ON GITHUB: https://github.com/shir-openu/PrimingToolbox/blob/c42e6bb/tests/intro_tour.test.js
//   before that: https://github.com/shir-openu/PrimingToolbox/blob/3fcf604/tests/intro_tour.test.js
//   before that: https://github.com/shir-openu/PrimingToolbox/blob/c779391/tests/intro_tour.test.js
//
// WHAT THIS GUARDS (2026-12-31). It must run from the first to the last second without an error, let nothing out (no answer,
// no visit counted for the pages it opens, nothing in the memory of the browser), leave the page as it was, end at a click
// (when the browser waited for a click to let her speak, the first one gives her voice), at Escape and at "Skip", and never begin on a link to an experiment, a class or a builder, in a narrow window, for a
// visitor who has begun to work, or twice in one visit. Danit never stands on the button that she explains.
//
// The site is served by this file and the clock is its own, so that the minute takes a few seconds.
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/intro_tour.test.js
const puppeteer = require('puppeteer');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = 'D:/Dropbox/Research/PRIMING_TOOLBOX/';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  <<' + extra + '>>' : '')); }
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

// timers, animation frames and performance.now stand still until they are moved
function stillClock() {
  let now = 0, id = 1, frames = [];
  const timers = new Map(), begin = Date.now();
  window.setTimeout = (f, d, ...a) => { timers.set(id, { at: now + Math.max(0, d || 0), f, a }); return id++; };
  window.setInterval = (f, d, ...a) => { timers.set(id, { at: now + Math.max(1, d || 0), f, a, every: Math.max(1, d || 0) }); return id++; };
  window.clearTimeout = window.clearInterval = n => { timers.delete(n); };
  window.requestAnimationFrame = f => { frames.push([id, f]); return id++; };
  window.cancelAnimationFrame = n => { frames = frames.filter(x => x[0] !== n); };
  performance.now = () => now;
  Date.now = () => begin + now;
  window.__move = ms => {
    const goal = now + ms;
    for (;;) {
      let first = null;
      timers.forEach((t, n) => { if (t.at <= goal && (!first || t.at < first.t.at)) first = { t, n }; });
      if (!first) break;
      now = Math.max(now, first.t.at);
      if (first.t.every) first.t.at += first.t.every; else timers.delete(first.n);
      if (typeof first.t.f === 'function') first.t.f(...first.t.a);
    }
    now = goal;
    const due = frames; frames = [];
    due.forEach(x => x[1](now));
  };
}

const photo = () => {                                        // the page as the visitor has it, to compare before and after
  const l = document.querySelector('.layout'), r = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round).join(' '); };
  return JSON.stringify([document.body.className, l.getAttribute('style'), l.inert, document.getElementById('experimentSelect').value, scrollX, scrollY,
    [...document.querySelectorAll('.module-card, .abcd-sidebar, .main h1, .timeline-container, .site-footer')].map(r), document.querySelectorAll('.intro').length]);
};

async function open(browser, address, size, how = {}) {
  const c = await browser.createBrowserContext(), p = await c.newPage(), home = 'http://127.0.0.1:' + server.address().port + '/';
  Object.assign(p, { home, errors: [], out: [], counted: [], context: c });
  p.on('pageerror', e => p.errors.push(String(e).slice(0, 200)));
  p.on('console', m => { if (/^intro:/.test(m.text())) p.errors.push(m.text().slice(0, 200)); });
  p.on('dialog', d => d.accept());
  await p.setViewport({ width: size[0], height: size[1] });
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = r.url();
    if (u.startsWith(home) && !(how.deaf && /\.webm/.test(u))) return r.continue();
    if (/^(data|blob|about):/.test(u)) return r.continue();
    if (/beacon\.js/.test(u)) p.counted.push(r.frame() === p.mainFrame() ? 'the page' : 'a frame');
    else if (!/cdn\.sheetjs|jsdelivr|fonts\.g|\.webm|\/real-time-conversational-realistic-avatar\//.test(u)) p.out.push(r.method() + ' ' + u.split('?')[0].slice(0, 80));
    r.abort();
  });
  if (!how.real) await p.evaluateOnNewDocument(stillClock);
  if (!how.real) await p.evaluateOnNewDocument(() => { if (window === top) { window.__t = 0; window.__introClock = () => window.__t; } });
  if (how.human) await p.evaluateOnNewDocument(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  if (how.first) await p.evaluateOnNewDocument(how.first);
  await p.goto(home + address, { waitUntil: 'load' });
  if (!how.real) await p.evaluate(() => { window.__before = null; });
  return p;
}
const runs = p => p.evaluate(() => !!(window.PrimingIntro && PrimingIntro.isRunning()));
async function step(p, t, ms) {                              // the introduction and every page in it move together
  await p.evaluate((t, ms) => { window.__t = t; window.__move(ms); }, t, ms);
  await Promise.all(p.frames().filter(f => f !== p.mainFrame()).map(f => f.evaluate(ms => window.__move && window.__move(ms), ms).catch(() => { })));
}

(async () => {
  await new Promise(f => server.listen(0, '127.0.0.1', f));
  const chrome = () => puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });

  // from the first to the last second, in three windows; one browser each, because a page behind another one is not drawn
  const whole = async size => {
    const browser = await chrome(), name = size.join(' x ');
    const p = await open(browser, 'index.html?utm_source=test&intro=1', size);
    await p.evaluate(() => { document.getElementById('experimentSelect').value = 'amp'; });
    const before = await p.evaluate(photo), kept = await p.evaluate(() => JSON.stringify(localStorage));
    await p.evaluate(() => window.__move(750));
    const r = { began: await runs(p), covered: [], small: [], opened: new Set(), seen: new Set(), end: 0 };
    await nap(700);
    for (let t = 0, n = 0; t < 90; t += .05, n++) {
      await step(p, t, 50);
      if (n % 25 === 0) await nap(50);
      if (n % 6) continue;
      const now = await p.evaluate(() => {
        if (!PrimingIntro.isRunning()) return null;
        const box = e => e.getBoundingClientRect(), side = box(document.querySelector('.intro-side')), hit = [];
        const near = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const large = side.left < innerWidth * .6;           // the first seconds, when she stands in the middle
        document.querySelectorAll('.intro-glow').forEach((g, i) => { if (+g.style.opacity > .3 && !large && near(box(g), side)) hit.push(i); });
        const windows = [...document.querySelectorAll('.intro-win')].filter(w => w.style.visibility === 'visible');
        windows.forEach(w => { if (+w.style.opacity > .99 && near(box(w), side)) hit.push('window'); });
        return {
          hit, name: document.querySelector('.intro-name').textContent, side: [side.left, side.top, side.right, side.bottom].map(Math.round),
          guide: !!document.querySelector('script[src*="realistic-avatar"]'),
          font: parseFloat(getComputedStyle(document.querySelector('.intro-say')).fontSize),
          open: windows.map(w => w.firstChild.contentDocument.title.split(' - ')[0].slice(0, 30)),
          texts: windows.map(w => (w.firstChild.contentDocument.body || {}).innerText || '').join(' ').slice(0, 60000)
        };
      });
      if (!now) { r.end = t; break; }
      if (now.guide) r.guide = true;
      if (now.hit.length) r.covered.push(t.toFixed(1) + ':' + now.hit);
      if (now.side[2] > size[0] || now.side[3] > size[1] || now.side[1] < -8) r.small.push(t.toFixed(1) + ':' + now.side);
      if (now.font < 15) r.small.push('font ' + now.font);
      r.seen.add(now.name);
      now.open.forEach(x => r.opened.add(x));
      for (const [mark, sign] of [['answer', 'Correct'], ['list', 'Select an Experiment'], ['words', 'Related Word Pairs'], ['link', 'Your Experiment Link is Ready'], ['data', 'Found 48 trials']])
        if (now.texts.includes(sign)) r.opened.add(mark);
      if (/Prime = \d+ ms/.test(now.texts)) r.opened.add('drag');
    }
    console.log('\n=== the whole introduction, ' + name + ' ===');
    ok(name + ': it begins, and it ends by itself with the film', r.began && r.end > 55 && r.end < 75, r.end);
    ok(name + ': no error on the page or in the pages it opens', !p.errors.length, p.errors.join(' | '));
    ok(name + ': every button is named', ['Be a Participant', 'Try an Experiment', 'Template Builder', 'Build From Scratch', 'Build With The Timeline', 'Get My Data', 'The ABCD Framework', 'Community', 'For teachers'].every(x => r.seen.has(x)), [...r.seen].join());
    ok(name + ': an answer is given, the list, the words, the link, the timeline and the data are shown', ['answer', 'list', 'words', 'link', 'drag', 'data'].every(x => r.opened.has(x)), [...r.opened].join());
    ok(name + ': Danit and her words cover no glowing button and no page', !r.covered.length, r.covered.slice(0, 6).join(' '));
    ok(name + ': she and her words are inside the window and can be read', !r.small.length, r.small.slice(0, 6).join(' '));
    ok(name + ': the Danit one can talk with waits until the introduction is over', !r.guide);
    ok(name + ': nothing was sent', !p.out.length, p.out.join(' | '));
    ok(name + ': one visit is counted, that of the page itself', p.counted.join() === 'the page', p.counted.join());
    ok(name + ': the memory of the browser is as before', await p.evaluate(() => JSON.stringify(localStorage)) === kept);
    const after = await p.evaluate(photo);
    ok(name + ': the page is as before, the chosen experiment too', after === before, before + ' / ' + after);
    await browser.close();
  };

  // the ways to end it, and when it must not begin
  const rules = async () => {
    const browser = await chrome();
    console.log('\n=== how it ends ===');
    for (const [what, act, then] of [
      ['Escape', p => p.keyboard.press('Escape')],
      ['"Skip"', p => p.click('.intro-skip')],
      ['a turn of the wheel', async p => { await p.mouse.move(300, 300); await p.mouse.wheel({ deltaY: 500 }); await nap(80); }],
      ['a click on "Get My Data"', async p => { const r = await p.evaluate(() => { const b = document.querySelector('[onclick*="showGetData"]').getBoundingClientRect(); return [b.left + 40, b.top + 60]; }); await p.mouse.click(r[0], r[1]); },
        p => p.evaluate(() => document.getElementById('getDataOverlay').classList.contains('active'))],
      ['a click on the opened Stroop task', async p => { for (let t = 6.6; t < 10.5; t += .05) { await step(p, t, 50); if (t < 7) await nap(40); } await p.mouse.click(400, 300); await p.evaluate(() => window.__move(100)); },
        p => p.evaluate(() => { const e = document.getElementById('experiment-selector-modal') || document.querySelector('#stroop-overlay.active'); return !!e; })]
    ]) {
      const p = await open(browser, 'index.html?intro=1', [1366, 700]);
      const before = await p.evaluate(photo);
      await p.evaluate(() => window.__move(750));
      await nap(500);
      for (let t = 0; t < 6.6; t += .1) await step(p, t, 100);
      const during = await runs(p);
      await act(p);
      const same = await p.evaluate(photo) === before;
      ok(what + ' ends it, and the page is as before', during && !await runs(p) && same, [during, same].join());
      if (then) ok(what + ' also opens what was clicked', await then(p));
      ok(what + ': no error', !p.errors.length, p.errors.join(' | '));
      await p.context.close();
    }
    {
      const p = await open(browser, 'index.html?intro=1', [1366, 700]);
      await p.evaluate(() => window.__move(750));
      await p.keyboard.press('Escape');
      await p.click('#replay-intro');
      const again = await runs(p);
      await p.keyboard.press('Escape');
      ok('"Replay intro" shows it again', again && !await runs(p));
      await p.context.close();
    }
    {
      const p = await open(browser, 'index.html?intro=1', [1366, 700], { deaf: true });
      await p.evaluate(() => window.__move(750));
      await nap(300);
      await step(p, 3, 50);
      const r = await p.evaluate(() => [PrimingIntro.isRunning(), document.querySelector('.intro-figure').hidden, document.querySelector('.intro-say').textContent.length > 20]);
      ok('without her film the introduction goes on with her words', r.every(Boolean), r.join());
      await p.context.close();
    }

    console.log('\n=== when it begins by itself ===');
    const config = Buffer.from(JSON.stringify({ template: 'semantic-priming', stimuli: {} })).toString('base64');
    for (const [what, address, size, how, expected] of [
      ['somebody enters the front page', 'index.html', [1366, 700], {}, true],
      ['somebody comes from an advertisement', 'index.html?utm_source=google_search&gclid=abc&gad_source=1', [1366, 700], {}, true],
      ['somebody has just seen the film on YouTube', 'index.html?utm_source=youtube_ad&gclid=abc', [1366, 700], {}, false],
      ['a link to an experiment', 'index.html?open=stroop', [1366, 700], {}, false],
      ['a link that saves nothing', 'index.html?open=stroop&save=off', [1366, 700], {}, false],
      ['a link to a builder', 'index.html?edit=semantic', [1366, 700], {}, false],
      ['a link of a researcher', 'index.html?semantic=' + encodeURIComponent(config), [1366, 700], {}, false],
      ['a narrow window', 'index.html', [900, 700], {}, false],
      ['a phone, even when it is asked for', 'index.html?intro=1', [390, 844], {}, false],
      ['the second time in one visit', 'index.html', [1366, 700], { first: () => sessionStorage.setItem('ptbx_intro_seen', '1') }, false],
      ['a page of the introduction itself', 'index.html', [1366, 700], { first: () => { window.__PTBX_INTRO = true; } }, false]
    ]) {
      const p = await open(browser, address, size, Object.assign({ human: true }, how));
      await p.evaluate(() => window.__move(750));
      ok(what + ': ' + (expected ? 'yes' : 'no'), await runs(p) === expected);
      await p.context.close();
    }
    {
      const p = await open(browser, 'index.html', [1366, 700], { human: true });
      await p.mouse.click(700, 60);
      await p.evaluate(() => window.__move(750));
      ok('somebody who has already clicked: no', !await runs(p));
      await p.context.close();
      const q = await open(browser, 'index.html', [1366, 700]);
      await q.evaluate(() => window.__move(750));
      ok('a program that tests the site: no', !await runs(q));
      await q.context.close();
      const w = await open(browser, 'index.html', [1366, 700], { human: true, first: () => { window.__away = true; Object.defineProperty(Document.prototype, 'hidden', { get: () => window.__away }); } });
      await w.evaluate(() => window.__move(750));
      const early = await runs(w);
      await w.evaluate(() => { window.__away = false; document.dispatchEvent(new Event('visibilitychange')); window.__move(750); });
      ok('opened in a tab behind another one: it begins when somebody looks at it', !early && await runs(w), early);
      await w.context.close();
    }
    await browser.close();
  };

  // in real time: her film is the clock
  const live = async () => {
    const browser = await chrome();
    const p = await open(browser, 'index.html?intro=1', [1366, 700], { real: true });
    const t = [];
    for (let i = 0; i < 40; i++) { await nap(100); t.push(await p.evaluate(() => { const s = window.PrimingIntro && PrimingIntro._state(); return s ? [s.time, s.film.currentTime, s.film.muted] : null; })); }
    const seen = t.filter(x => x && x[1] > .3);
    console.log('\n=== in real time ===');
    ok('the picture follows her film to a tenth of a second', seen.length > 15 && seen.every(x => Math.abs(x[0] - x[1]) < .1), JSON.stringify(seen.slice(0, 5)));
    ok('it only moves forward', seen.every((x, i) => !i || x[0] >= seen[i - 1][0]));
    ok('with sound, when the browser allows it', seen.length && seen.every(x => !x[2]));
    ok('no error', !p.errors.length, p.errors.join(' | '));
    await browser.close();
    const quiet = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=user-gesture-required'] });
    const q = await open(quiet, 'index.html?intro=1', [1366, 700], { real: true });
    await nap(2500);
    const first = await q.evaluate(() => { const s = PrimingIntro._state(); return [s.film.muted, s.film.currentTime > .3, !document.querySelector('.intro-loud').hidden]; });
    ok('a browser that wants a click first: she speaks without sound, and the button for her voice is there', first.every(Boolean), first.join());
    const fits = async p => p.evaluate(() => ['.intro-loud', '.intro-name', '.intro-say'].map(x => document.querySelector(x).getBoundingClientRect()).every(r => r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth));
    ok('the button and all her words are inside the window', await fits(q));
    await q.click('.intro-loud');
    await nap(500);
    const then = await q.evaluate(() => { const s = PrimingIntro._state(); return [!s.film.muted, s.film.currentTime < 1.2, document.querySelector('.intro-loud').hidden]; });
    ok('the button gives her voice, and she begins again', then.every(Boolean), then.join());
    await q.context.close();
    for (const size of [[1536, 730], [1280, 600], [1920, 950]]) {
      const low = await open(quiet, 'index.html?intro=1', size, { real: true });
      await nap(2500);
      ok('also in a window of ' + size.join(' x '), await low.evaluate(() => PrimingIntro._state().film.muted && PrimingIntro._state().time < 5) && await fits(low));
      await low.context.close();
    }
    const face = await open(quiet, 'index.html?intro=1', [1366, 700], { real: true });
    await nap(2500);
    const at = await face.evaluate(() => { const r = document.querySelector('.intro-figure').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, PrimingIntro._state().film.muted]; });
    await face.mouse.click(at[0], at[1]);
    await nap(300);
    ok('a click on her face gives her voice too', at[2] && await face.evaluate(() => PrimingIntro.isRunning() && !PrimingIntro._state().film.muted));
    await face.context.close();
    for (const [what, way] of [['a click on an empty place', p => p.mouse.click(3, 350)], ['a key', p => p.keyboard.press('a')]]) {
      const any = await open(quiet, 'index.html?intro=1', [1366, 700], { real: true });
      await nap(2500);
      const silent = await any.evaluate(() => PrimingIntro._state().film.muted);
      await way(any);
      await nap(300);
      ok(what + ' gives her voice, and the introduction goes on', silent && await any.evaluate(() => PrimingIntro.isRunning() && !PrimingIntro._state().film.muted && document.querySelector('.layout').inert));
      await any.mouse.click(3, 350);
      await nap(150);
      ok('   the next click ends it, as ever', !await runs(any));
      await any.context.close();
    }
    const card = await open(quiet, 'index.html?intro=1', [1366, 700], { real: true });
    await nap(2500);
    const at2 = await card.evaluate(() => { const c = document.querySelector('.module-card'), r = c.getBoundingClientRect(); c.addEventListener('click', () => { window.__opened = true; }); return [r.left + 40, r.top + 40]; });
    await card.mouse.click(at2[0], at2[1]);
    await nap(300);
    ok('without her voice too, a click on a card ends it and opens the card', !await runs(card) && await card.evaluate(() => !!window.__opened), at2.join());
    await quiet.close();
  };

  await Promise.all([whole([1280, 720]), whole([1536, 730]), whole([1920, 950]), rules()]);
  await live();                                              // alone: this one looks at the time
  server.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
