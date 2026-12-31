// Danit, the guide who speaks, stands on the front page and where an author builds, and is gone before anything is measured.
//
// WHAT THIS GUARDS (2026-12-31). A figure that moves and listens must never be on the page of a participant or a class, nor beside
// a run: words are shown for 20 to 50 ms and keys are timed in milliseconds. Before a visitor presses, nothing of hers is loaded.
//
// Her real script is not needed here: a stand-in of twenty lines takes its place, and nothing leaves the computer.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/danit_place.test.js
const puppeteer = require('puppeteer');
const fs = require('fs');
const { fileURLToPath } = require('url');

const ROOT = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/';
const HERS = 'https://danit.test/danit.js';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  <<' + JSON.stringify(extra) + '>>' : '')); }
}

const TYPES = [['stroop', 'Stroop'], ['semantic', 'Semantic'], ['number-priming', 'NumberPriming'], ['subliminal', 'Subliminal'], ['amp', 'AMP'],
  ['evaluative', 'EvaluativeConditioning'], ['affective', 'Affective'], ['social', 'Social'], ['negative', 'NegativePriming'], ['masked', 'MaskedLexical'],
  ['syntactic', 'SyntacticPriming'], ['repetition', 'RepetitionPriming'], ['goal', 'GoalPriming'], ['moral', 'MoralPriming'], ['money', 'MoneyPriming'],
  ['advertising', 'AdvertisingPriming'], ['false-memory', 'FalseMemory'], ['framing', 'DecisionFraming'], ['levels-of-processing', 'LevelsOfProcessing'],
  ['serial-position', 'SerialPosition'], ['anchoring', 'Anchoring']];
const FORBIDDEN = ['config', 'exp_id', 'open', 'exp', 'semantic', 'ec', 'amp', 'affective', 'social', 'negative', 'masked', 'syntactic', 'repetition', 'goal', 'moral',
  'money', 'advertising', 'false-memory', 'framing', 'levels-of-processing', 'serial-position', 'anchoring'];

// Her stand-in: a small picture, after a press a frame of 300 x 345 in the corner, and after remove() nothing
const STAND_IN = `(function () {
  var pressed = false, all = [];
  window.__calls = [];
  function add(tag, css, o) { var e = document.createElement(tag); e.id = 'danit-' + (tag === 'iframe' ? 'frame' : 'picture'); e.style.cssText = 'position:fixed;right:12px;' + (o.edge === 'top' ? 'top' : 'bottom') + ':12px;border:0;' + css + 'z-index:' + o.zIndex; document.body.appendChild(e); all.push(e); return e; }
  function clear() { all.forEach(function (e) { e.remove(); }); all = []; }
  function stand(o) { clear(); pressed = true; window.__hands = o.hands; add('iframe', 'width:300px;height:345px;background:#203040;', o).tabIndex = 0; o.onState('stands'); }
  window.Danit = {
    load: function (o) { __calls.push('load ' + o.side + ' ' + o.edge); if (pressed) stand(o); else { add('button', 'width:110px;height:125px;', o).onclick = function () { stand(o); }; o.onState('picture'); } return Promise.resolve('here'); },
    remove: function () { __calls.push('remove'); clear(); return Promise.resolve(); }
  };
})();`;

async function open(browser, page, opts) {
  opts = opts || {};
  const p = await browser.newPage();
  p.errors = []; p.asked = 0; p.outside = [];
  p.on('pageerror', e => p.errors.push(String(e)));
  p.on('dialog', d => d.accept());
  await p.setViewport({ width: opts.width || 1440, height: 900 });
  await p.setRequestInterception(true);
  p.on('request', r => {
    const url = r.url();
    if (/js\/danit_fab\.js$/.test(url) && !opts.asItIs) {
      let door = fs.readFileSync(fileURLToPath(url), 'utf8').replace(/var FROM = '[^']*';/, "var FROM = '" + HERS + "';");
      if (opts.hands !== undefined) door = door.replace(/var HANDS = \w+;/, 'var HANDS = ' + opts.hands + ';');
      return r.respond({ contentType: 'text/javascript', body: door });
    }
    if (url === HERS) { p.asked++; return opts.broken ? r.abort() : r.respond({ contentType: 'text/javascript', body: STAND_IN }); }
    if (/^(file|data|blob|about):/.test(url)) return r.continue();
    if (r.method() !== 'GET') p.outside.push(r.method() + ' ' + url.split('?')[0]);
    r.abort();
  });
  await p.evaluateOnNewDocument(() => { window.__PTBX_NO_TELEMETRY = true; window.alert = () => {}; window.open = u => { window.__opened = u; return null; }; });
  await p.goto(ROOT + page, { waitUntil: 'load' });
  await p.evaluate(() => {
    window.wait = ms => new Promise(f => setTimeout(f, ms));
    window.seen = e => !!e && e.getClientRects().length > 0;
    window.marked = name => [].filter.call(document.querySelectorAll('[data-danit="' + name + '"]'), seen);
    window.state = () => ({ calls: (window.__calls || []).slice(), picture: !!document.getElementById('danit-picture'), frame: !!document.getElementById('danit-frame'), room: document.body.classList.contains('danit-stands') });
    window.builder = type => { document.getElementById('experimentSelect').value = type; showTemplateBuilder(); };
  });
  await p.evaluate(() => wait(120));
  p.early = p.asked;                                          // the front page: nothing of hers until the introduction has had its turn (900 ms)
  if (await p.evaluate(() => !!document.getElementById('experimentOverlay'))) await p.evaluate(() => wait(950));
  return p;
}
const state = p => p.evaluate(async () => { await wait(120); return state(); });
const last = s => s.calls[s.calls.length - 1];

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--allow-file-access-from-files'] });
  try {
    console.log('\n[an author on the front page]');
    let p = await open(browser, 'index.html'), s = await state(p);
    ok('she is on the front page: her script comes, once, and draws the small picture', p.asked === 1 && s.picture && !s.frame && s.calls.join() === 'load right top', s);
    ok('she did not come before the introduction had its turn', p.early === 0);
    ok('the picture covers no word and no button of it', await p.evaluate(() => { const box = document.getElementById('danit-picture').getBoundingClientRect(); return ![...document.querySelectorAll('.module-card, .abcd-sidebar, .main h1, .main p, .main a, .sidebar *, #replay-intro')].some(e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return r.width && r.left < box.right && r.right > box.left && r.bottom > box.top && r.top < box.bottom; }); }));
    await p.evaluate(() => builder('stroop')); s = await state(p);
    ok('a Template Builder opens: she stays', p.asked === 1 && s.picture && !s.frame && s.calls.join() === 'load right top', s);
    ok('nothing moves before a press', !s.room);
    await p.click('#danit-picture'); s = await state(p);
    ok('after the press she stands there and the page makes room', s.frame && s.room);
    const over = await p.evaluate(async () => {
      const root = document.getElementById('stroop-builder-overlay'), hit = [];
      for (const at of [0, 400, 800, 1200, 99999]) {
        root.scrollTop = at; await wait(60);
        const box = document.getElementById('danit-frame').getBoundingClientRect();
        root.querySelectorAll('input, select, textarea, button, label, p, h1, h2, h3, td').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.left < box.right && r.right > box.left && r.bottom > box.top && r.top < box.bottom) hit.push(e.tagName + ' ' + e.textContent.slice(0, 20)); });
      }
      return hit;
    });
    ok('she covers no field and no text of the builder', over.length === 0, over.slice(0, 5));
    await p.evaluate(() => Stroop.closeBuilder()); s = await state(p);
    ok('the builder is closed: she stays, to go on to the next one', s.frame && s.room && last(s) === 'load right top', s);
    ok('and the front page makes room too', await p.evaluate(() => [...document.querySelectorAll('.module-card, .abcd-sidebar')].every(e => e.getBoundingClientRect().right <= document.documentElement.clientWidth - 312)));
    ok('its cards stay cards', await p.evaluate(() => [...document.querySelectorAll('.module-card')].every(e => e.getBoundingClientRect().width > 220 && e.scrollWidth <= e.clientWidth + 1)));
    await p.evaluate(() => showGetData()); s = await state(p);
    ok('"Get My Data" opens: she is gone', !s.frame && !s.room && last(s) === 'remove', s);
    await p.evaluate(() => { document.getElementById('getDataOverlay').classList.remove('active'); }); s = await state(p);
    ok('it is closed: she is there again, without a second press', s.frame && s.room && last(s) === 'load right top', s);
    await p.evaluate(() => PrimingIntro.start()); s = await state(p);
    ok('the introduction runs: she is gone', !s.frame && !s.room && last(s) === 'remove', s);
    await p.evaluate(() => PrimingIntro.stop()); s = await state(p);
    ok('it is over: she is there again', s.frame && s.room && last(s) === 'load right top', s);
    await p.evaluate(() => builder('affective')); s = await state(p);
    ok('the next builder: she is there again, without a second press', s.frame && s.room && p.asked === 1, s);
    ok('no page error, nothing sent', p.errors.length === 0 && p.outside.length === 0, p.errors.concat(p.outside));
    await p.close();

    console.log('\n[a preview: gone before anything is measured]');
    p = await open(browser, 'index.html');
    await p.evaluate(() => builder('subliminal')); await p.evaluate(() => wait(150));
    await p.click('#danit-picture'); await p.focus('#danit-frame');
    const key = await p.evaluate(async () => {
      window.__keys = 0; document.addEventListener('keydown', () => { window.__keys++; });
      const before = document.activeElement.tagName;
      Subliminal.previewFromBuilder();
      await wait(0);                                       // the watcher works before the next picture of the screen
      const at0 = state(); await wait(100);
      return { before, at0, after: document.activeElement.tagName, shown: seen(document.getElementById('subliminal-overlay')) };
    });
    ok('the experiment is on the screen', key.shown);
    ok('she is taken away at once', !key.at0.frame && !key.at0.room && key.at0.calls.slice(-1)[0] === 'remove', key.at0);
    await p.keyboard.press('KeyA');
    ok('the keyboard belongs to the page again', key.before === 'IFRAME' && key.after !== 'IFRAME' && await p.evaluate(() => window.__keys === 1), key);
    await p.close();

    console.log('\n[every one of the 21 builders]');
    for (const [type, name] of TYPES) {
      p = await open(browser, 'index.html?edit=' + type + '&utm_source=somewhere');
      s = await state(p);
      const marks = await p.evaluate(t => [marked('preview-' + t).length, marked('share-' + t).length], type);
      const came = p.asked === 1 && s.picture;
      await p.evaluate(t => marked('preview-' + t)[0] && marked('preview-' + t)[0].click(), type);
      s = await state(p);
      ok(type + ': she comes with the builder, its two buttons are marked, and she goes with the preview', came && marks.join() === '1,1' && !s.picture && last(s) === 'remove', { came, marks, s, errors: p.errors });
      await p.close();
    }

    console.log('\n[whoever comes for an experiment never meets her]');
    const quiet = [];
    for (const address of FORBIDDEN.map(w => w + '=x').concat(['edit=stroop&save=off', 'save=off', 'edit=stroop&anything=1', 'open=stroop&utm_source=x'])) {
      p = await open(browser, 'index.html?' + address);
      await p.evaluate(() => { try { builder('stroop'); } catch (e) { } });
      s = await state(p);
      if (p.asked || s.calls.length) quiet.push(address);
      await p.close();
    }
    ok('none of 26 addresses asks for her, not even when a builder is opened there', quiet.length === 0, quiet);
    p = await open(browser, 'index.html?edit=stroop', { width: 1100 }); s = await state(p);
    ok('nor a window that has no room for her', p.asked === 0);
    await p.close();
    p = await open(browser, 'index.html');
    await p.evaluate(() => { PTA.participantLink = true; builder('stroop'); }); s = await state(p);
    ok('a page that knows it is a participant\'s: she is gone', !s.picture && !s.frame && last(s) === 'remove', s);
    await p.close();

    console.log('\n[the two build pages]');
    for (const page of ['build/from-scratch.html', 'build/timeline.html']) {
      p = await open(browser, page, { width: 1280 }); s = await state(p);
      ok(page + ': she comes with the page', p.asked === 1 && s.picture, s);
      await p.click('#danit-picture'); s = await state(p);
      const where = await p.evaluate(() => { const w = document.querySelector('.sb-wrap').getBoundingClientRect(); return { left: w.left, right: innerWidth - w.right, wide: document.documentElement.scrollWidth - innerWidth }; });
      ok(page + ': the page stands beside her and nothing runs out of the window', s.room && where.right >= 312 && where.left >= 0 && where.wide <= 0, where);
      const marks = await p.evaluate(() => ['worked-example', 'check-design', 'try-design', 'share-design', 'use-timing'].map(n => marked(n).length).join());
      ok(page + ': its buttons are marked', marks === (page.indexOf('timeline') > 0 ? '1,1,1,1,1' : '1,1,1,1,0'), marks);
      await p.close();
      p = await open(browser, page + '?save=off'); await state(p);
      ok(page + ': not with save=off', p.asked === 0);
      await p.close();
    }
    p = await open(browser, 'build/from-scratch.html', { width: 1920 });
    const place = () => p.evaluate(() => document.querySelector('.sb-wrap').getBoundingClientRect().left), first = await place();
    await p.click('#danit-picture'); await state(p);
    ok('on a wide window there is room beside the page already: it stays where it is', Math.abs(await place() - first) < 2, [first, await place()]);
    await p.close();

    console.log('\n[her hands]');
    if (fs.existsSync(fileURLToPath(ROOT) + 'js/page_hands_fab.js')) {
      p = await open(browser, 'index.html?edit=semantic', { hands: true });
      const before = await p.evaluate(() => !!window.PageHands);
      await p.click('#danit-picture'); await state(p);
      const did = await p.evaluate(async () => { const h = window.__hands(); return h && { names: h.can().length, did: await h.do('set_prime_duration', { value: 150 }), field: document.getElementById('semantic-builder-prime') ? 1 : 0 }; });
      ok('they come only when she stands there, and they work', !before && did && did.names > 5 && did.did.ok && did.did.after === 150, did);
      await p.close();
      p = await open(browser, 'index.html?edit=semantic', { hands: false }); await p.click('#danit-picture'); await state(p);
      ok('without the word for it she has none', await p.evaluate(() => !window.PageHands && window.__hands() === null));
      await p.close();
    } else console.log('  (this copy has no page_hands_fab.js)');

    console.log('\n[the rest]');
    p = await open(browser, 'index.html'); await p.evaluate(() => showExperimentSelector ? showExperimentSelector() : 0).catch(() => {});
    ok('every experiment of the chooser is marked', await p.evaluate(() => { if (!document.getElementById('experiment-selector-modal')) showTryExperiment(); return document.querySelectorAll('[data-danit^="choose-"]').length === 21; }));
    await p.close();
    p = await open(browser, 'index.html?edit=stroop', { broken: true }); s = await state(p);
    ok('her script cannot be reached: the builder works and there is no error', p.asked === 1 && p.errors.length === 0 && !s.room && await p.evaluate(() => seen(document.getElementById('stroop-builder-overlay'))), p.errors);
    await p.close();
    const dir = fileURLToPath(ROOT), other = ['feedback.html', 'what-is-saved.html', 'article/abcd-framework.html'].concat(fs.readdirSync(dir + 'teach').filter(f => /html$/.test(f)).map(f => 'teach/' + f));
    ok('lessons, the article and the form do not know her', other.every(f => !/danit_fab/.test(fs.readFileSync(dir + f, 'utf8'))), other);
    ok('index_fab.html is index.html', fs.readFileSync(dir + 'index.html').equals(fs.readFileSync(dir + 'index_fab.html')));
  } finally { await browser.close(); }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('  FAIL the test itself: ' + e.message); console.log('\n' + pass + ' passed, ' + (fail + 1) + ' failed'); process.exit(1); });
