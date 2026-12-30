// The form "What should we improve?": it saves what was written, it says so only when it arrived, and it stays out of
// the way of experiments.
//
// WHAT THIS GUARDS (2026-12-30). An opinion must not be connected to a browser, a visit or a run. The form must not
// open in a link to a researcher's experiment, on a run, with save=off, or twice by itself.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/feedback_form.test.js
const puppeteer = require('puppeteer');
const fs = require('fs');

const ROOT = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

// Nothing leaves the computer: a stand-in for the database keeps the rows
async function open(browser, page, size) {
  const p = await browser.newPage();
  p.errors = [];
  p.on('pageerror', e => p.errors.push(String(e)));
  p.on('dialog', d => d.accept());
  if (size) await p.setViewport({ width: size[0], height: size[1] });
  await p.setRequestInterception(true);
  p.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.abort()));
  await p.evaluateOnNewDocument(() => { window.alert = () => {}; });
  await p.goto(ROOT + page, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 300));
  await p.evaluate(() => {
    localStorage.clear();
    window.__rows = [];
    window.__works = true;
    PTA.supabase = {
      rpc: () => Promise.resolve({ data: false, error: null }),
      from: table => ({ insert: async row => {
        window.__rows.push([table, row]);
        if (window.__gate) await window.__gate;                      // a slow connection
        return { error: window.__works ? null : { message: 'no way to the database' } };
      } })
    };
    window.wait = ms => new Promise(f => setTimeout(f, ms));
    window.seen = e => !!e && e.getClientRects().length > 0;
    window.pick = (name, value) => document.querySelector('input[name="' + name + '"][value="' + value + '"]').click();
    window.write = (name, text) => { document.querySelector('textarea[name="' + name + '"]').value = text; };
    window.runFraming = async () => {
      for (let i = 0; i < 6; i++) { document.querySelector('.framing-plan').click(); await wait(DecisionFraming.timing.iti_ms + 60); }
      await wait(200);
    };
  });
  return p;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new', args: ['--allow-file-access-from-files']
  });

  console.log('\n=== the page of the form ===');
  {
    const p = await open(browser, 'feedback.html?from=teachers%20page');
    const r = await p.evaluate(async () => {
      const out = { questions: Array.from(document.querySelectorAll('legend')).map(e => e.textContent) };
      const send = () => document.querySelector('.fb-end button').click(), state = () => document.querySelector('.fb-state').textContent;
      send(); await wait(50);
      out.empty = [state(), __rows.length];
      out.before = ['what_happened', 'built_text', 'class_text'].map(n => seen(document.querySelector('textarea[name=' + n + ']'))).join();
      pick('worked', 'no'); write('what_happened', '  The arrow keys did nothing in Stroop.  ');
      pick('missing', 'Flanker task'); pick('missing', 'Mental rotation'); write('missing_other', 'Ebbinghaus');
      pick('built', 'hard'); write('built_text', 'I could not save it');
      pick('who', 'teacher'); write('class_text', 'A version in Spanish');
      pick('found', 'chat'); write('wish', 'More languages');
      out.after = ['what_happened', 'built_text', 'class_text'].map(n => seen(document.querySelector('textarea[name=' + n + ']'))).join();
      pick('built', 'easy');                                        // changed the mind: what was written there does not count
      window.__works = false; send(); await wait(100);
      out.failed = [state(), document.querySelector('textarea[name=wish]').value, document.querySelector('.fb-end button').disabled];
      let arrive; window.__gate = new Promise(f => { arrive = f; });
      window.__works = true; send(); await wait(8300); send(); await wait(50);
      out.slow = [state(), __rows.length, document.querySelector('textarea[name=wish]').matches(':disabled')];
      arrive(); await wait(100); window.__gate = null;
      out.thanks = document.getElementById('feedback-form').innerText.replace(/\s+/g, ' ');
      out.share = document.querySelector('.fb-share input').value;
      out.asked = !!localStorage.getItem('ptbx_feedback_asked');
      out.table = __rows.map(x => x[0]).join();
      out.row = __rows[1][1];
      out.key = localStorage.getItem('ptbx_experimenter_key');
      return out;
    });
    ok('six questions', r.questions.length === 6 && r.questions[0] === 'Did everything work?', JSON.stringify(r.questions));
    ok('nothing answered: nothing is sent, and it says so', /at least one/.test(r.empty[0]) && r.empty[1] === 0, JSON.stringify(r.empty));
    ok('the place to write opens after the answer it belongs to', r.before === 'false,false,false' && r.after === 'true,true,true', r.before + ' ' + r.after);
    ok('when it does not arrive it says so and keeps the words', /could not be sent/.test(r.failed[0]) && r.failed[1] === 'More languages' && r.failed[2] === false, JSON.stringify(r.failed));
    ok('on a slow connection it waits: one press is one row, and nothing can be written into it meanwhile', /Still sending/.test(r.slow[0]) && r.slow[1] === 2 && r.slow[2] === true, JSON.stringify(r.slow));
    ok('the answers are one row of platform_events', r.table === 'platform_events,platform_events' && r.row.event_type === 'feedback' &&
      JSON.stringify(r.row.payload) === JSON.stringify({ worked: 'no', what_happened: 'The arrow keys did nothing in Stroop.', missing: ['Flanker task', 'Mental rotation'], missing_other: 'Ebbinghaus',
        built: 'easy', who: 'teacher', class_text: 'A version in Spanish', found: 'chat', wish: 'More languages', from: 'teachers page' }), JSON.stringify(r.row));
    ok('with no number of the browser or the visit, and no address', r.row.experimenter_key === 'feedback' && /^fb_/.test(r.row.session_id) && r.row.experimenter_email === null && r.key === null, JSON.stringify(r.row));
    ok('then it thanks and offers a link to pass on', /Thank you, it arrived/.test(r.thanks) && /\/teach\/\?utm_source=colleague$/.test(r.share), r.thanks + ' ' + r.share);
    ok('and it will not open by itself any more', r.asked);
    ok('no script errors', p.errors.length === 0, p.errors.join(' | '));
    await p.close();
  }
  for (const [link, name, right] of [['feedback.html?from=timeline', 'from the timeline, its question comes first', r => /timeline/.test(r.first)],
    ['feedback.html?save=off', 'with save=off it says why it cannot be sent', r => /save=off/.test(r.state) && r.rows === 0]]) {
    const p = await open(browser, link);
    const r = await p.evaluate(async () => {
      pick('worked', 'yes'); document.querySelector('.fb-end button').click(); await wait(50);
      const state = document.querySelector('.fb-state');
      return { first: (document.querySelector('legend') || {}).textContent, state: state && state.textContent, rows: __rows.length };
    });
    if (link.includes('timeline')) { await p.reload({ waitUntil: 'load' }); r.first = await p.evaluate(() => document.querySelector('legend').textContent); }
    ok(name, right(r), JSON.stringify(r));
    await p.close();
  }

  console.log('\n=== after an experiment ===');
  {
    const p = await open(browser, 'index.html?open=framing');
    const r = await p.evaluate(async () => {
      const out = {}, card = () => document.getElementById('fb-card');
      DecisionFraming.start(); await runFraming();
      const line = document.querySelector('#framing-results .fb-invite button');
      out.invited = seen(line) && !card();
      line.click(); await wait(50);
      out.whole = card().querySelectorAll('fieldset').length === 6 && Array.from(card().querySelectorAll('fieldset')).every(seen);
      DecisionFraming.restart(); await wait(50);
      out.gone = !card();                                            // it would lie on the run
      await runFraming();
      document.querySelector('#framing-results .fb-invite button').click();
      pick('worked', 'no'); write('what_happened', 'half a sentence');
      document.querySelector('#framing-results .fb-invite button').click();        // pressed once more: the words stay
      DecisionFraming.restart(); await wait(50);
      out.waits = !!card() && !seen(card());
      await runFraming();
      out.back = seen(card()) && card().querySelector('textarea').value;
      card().querySelector('.fb-close').click();
      localStorage.clear();                                          // as in a browser that has not seen it yet
      out.lines = document.querySelectorAll('#framing-results .fb-invite').length;
      DecisionFraming.close(); await wait(900);
      out.short = !!card() && Array.from(card().querySelectorAll('fieldset')).filter(seen).length === 1 && !seen(card().querySelector('.fb-end'));
      card().querySelector('.fb-all').click();                       // the other questions without an answer to the first
      out.skip = Array.from(card().querySelectorAll('fieldset')).filter(seen).length === 6 && !seen(card().querySelector('.fb-all'));
      card().querySelector('form').classList.add('fb-short');
      pick('worked', 'yes'); await wait(50);
      out.opens = Array.from(card().querySelectorAll('fieldset')).filter(seen).length;
      card().querySelector('.fb-end button').click(); await wait(100);
      out.rows = __rows.filter(x => x[0] === 'platform_events').map(x => x[1].payload);
      card().querySelector('.fb-close').click();
      out.closed = !card();
      DecisionFraming.open(); await wait(50); DecisionFraming.start(); await runFraming(); DecisionFraming.close(); await wait(900);
      out.twice = !!card();
      return out;
    });
    ok('the results screen has a line that opens the whole form beside it', r.invited && r.whole, JSON.stringify(r));
    ok('it goes away when the next run begins', r.gone && r.lines === 1, JSON.stringify(r));
    ok('but what was written in it waits, and comes back with the next results', r.waits && r.back === 'half a sentence', JSON.stringify(r));
    ok('when the results are closed it opens by itself, with one question', r.short, JSON.stringify(r));
    ok('and a way to the other questions', r.skip, JSON.stringify(r));
    ok('an answer opens the rest, and it is sent with the name of the experiment', r.opens === 6 && r.rows.length === 1 && r.rows[0].worked === 'yes' && r.rows[0].after === 'framing', JSON.stringify(r.rows));
    ok('it opens by itself once in a browser', r.closed && r.twice === false, JSON.stringify(r));
    ok('no script errors', p.errors.length === 0, p.errors.join(' | '));
    await p.close();
  }

  console.log('\n=== after a builder, and beside another experiment ===');
  {
    const p = await open(browser, 'index.html');
    const r = await p.evaluate(async () => {
      const out = {}, card = () => document.getElementById('fb-card');
      for (const [name, start, end] of [['kit', () => { DecisionFraming.open(); DecisionFraming.openBuilder(); }, () => { DecisionFraming.closeBuilder(); DecisionFraming.close(); }],
        ['legacy', () => Stroop.openBuilder(), () => Stroop.closeBuilder()]]) {
        localStorage.clear();
        start(); await wait(50); const early = !!card(); end(); await wait(800);
        out[name] = [early, card() ? card().querySelector('legend').textContent : 'no card'];
        if (name === 'kit') card().querySelector('.fb-close').click();
      }
      DecisionFraming.open(); await wait(50);                        // the form was not touched, and an experiment opens
      out.left = !!card();
      DecisionFraming.close(); await wait(800);
      out.again = !!card();
      return out;
    });
    ok('when a builder is closed it asks about building first', [r.kit, r.legacy].every(v => v[0] === false && /build or change/.test(v[1])), JSON.stringify(r));
    ok('it goes away when an experiment opens, and does not come again', r.left === false && r.again === false, JSON.stringify(r));
    ok('no script errors', p.errors.length === 0, p.errors.join(' | '));
    await p.close();
  }

  console.log('\n=== first the answers of the experiment ===');
  for (const works of [true, false]) {
    const p = await open(browser, 'index.html?open=framing');
    const r = await p.evaluate(async works => {
      const card = () => !!document.getElementById('fb-card');
      let arrive; window.__gate = new Promise(f => { arrive = f; }); window.__works = works;
      DecisionFraming.start(); await runFraming(); DecisionFraming.close(); await wait(900);
      const early = card();
      arrive(); await wait(2600);
      return { early, late: card(), unsent: PTA._notDownloaded.length };
    }, works);
    ok(works ? 'it waits until they have arrived' : 'it does not open when they could not be sent', r.early === false && r.late === works && !!r.unsent === !works, JSON.stringify(r));
    await p.close();
  }
  {
    const p = await open(browser, 'index.html');
    const r = await p.evaluate(async () => {
      Stroop.openBuilder(); await wait(50); Stroop.closeBuilder(); await wait(80);
      DecisionFraming.open(); DecisionFraming.start(); await wait(100);
      let looks = 0; const real = Element.prototype.getClientRects;
      Element.prototype.getClientRects = function () { looks++; return real.call(this); };
      await wait(800);
      Element.prototype.getClientRects = real;
      DecisionFraming.close(); await wait(800);
      const full = Storage.prototype.setItem; let opened = 0;
      document.querySelectorAll('.fb-close').forEach(b => b.click()); localStorage.clear();
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
      for (let i = 0; i < 2; i++) { Stroop.openBuilder(); await wait(50); Stroop.closeBuilder(); await wait(800); opened += !!document.getElementById('fb-card'); }
      Storage.prototype.setItem = full;
      return { looks, opened };
    });
    ok('nothing of the form runs in a run that begins right after a builder', r.looks === 0, JSON.stringify(r));
    ok('a browser that cannot remember is not asked again and again', r.opened === 0, JSON.stringify(r));
    await p.close();
  }

  console.log('\n=== where it must not open ===');
  for (const [name, link] of [['a link to a researcher\'s experiment', 'config'], ['a link with save=off', 'off']]) {
    const p = await open(browser, link === 'off' ? 'index.html?open=framing&save=off' : 'index.html');
    if (link === 'config') {
      const search = await p.evaluate(() => {
        const c = DecisionFraming.toConfig();
        return 'index.html?framing=' + encodeURIComponent(PTA.encodeConfig(c));
      });
      await p.close();
      const q = await open(browser, search);
      const r = await q.evaluate(async () => {
        const mode = DecisionFraming.isParticipantMode;
        DecisionFraming.start(); await runFraming();
        const line = !!document.querySelector('.fb-invite');
        DecisionFraming.close(); await wait(900);
        return { mode, line, card: !!document.getElementById('fb-card'), links: Array.from(document.querySelectorAll('a[href*="feedback.html"]')).filter(seen).length };
      });
      ok(name + ': no line, no form and no link to it', r.mode === true && !r.line && !r.card && r.links === 0, JSON.stringify(r));
      await q.close();
    } else {
      const r = await p.evaluate(async () => {
        DecisionFraming.start(); await runFraming();
        const line = !!document.querySelector('.fb-invite');
        DecisionFraming.close(); await wait(900);
        return { line, card: !!document.getElementById('fb-card'), rows: __rows.length, stored: Object.keys(localStorage).join(), links: Array.from(document.querySelectorAll('a[href*="feedback.html"]')).filter(seen).length };
      });
      ok(name + ': no line, no form, no link to it, nothing sent or kept', !r.line && !r.card && r.links === 0 && r.rows === 0 && r.stored === '', JSON.stringify(r));
      await p.close();
    }
  }

  console.log('\n=== every experiment ===');
  {
    const p = await open(browser, 'index.html');
    const r = await p.evaluate(async () => {
      const names = Object.keys(window).filter(k => window[k] && typeof window[k] === 'object' && typeof window[k].showThankYou === 'function'), out = {};
      for (const n of names) {
        window[n].open(); await wait(20);
        const setup = PTA._openScreen(), results = setup && document.getElementById(setup.id.replace(/-setup$/, '-results'));
        if (!results) { out[n] = 'no results screen'; continue; }
        setup.style.display = 'none'; results.style.display = 'block'; results.classList.add('active');
        await wait(20);
        const line = results.querySelector('.fb-invite button');
        localStorage.clear();
        window[n].close(); await wait(700);
        const card = document.getElementById('fb-card');
        out[n] = [line ? 'line' : 'no line', card ? 'opens' : 'does not open'].join(', ');
        if (card) card.querySelector('.fb-close').click();
        results.style.display = ''; results.classList.remove('active'); setup.style.display = '';
      }
      return out;
    });
    const all = Object.values(r);
    ok('all ' + all.length + ' have the line on their results, and the form opens when they are closed', all.length === 21 && all.every(v => v === 'line, opens'), JSON.stringify(r));
    await p.close();
  }

  console.log('\n=== on a phone ===');
  for (const [width, height] of [[390, 844], [568, 320]]) {
    const p = await open(browser, 'index.html', [width, height]);
    const r = await p.evaluate(async () => {
      const top = e => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!t && (t === e || e.contains(t)); };
      Feedback.open({}); await wait(50);
      pick('who', 'teacher');
      const c = document.getElementById('fb-card'), b = c.getBoundingClientRect();
      return { inside: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, wide: c.scrollWidth > c.clientWidth,
        reach: [c.querySelector('legend'), c.querySelector('textarea[name=class_text]'), c.querySelector('.fb-end button')].map(top).join(), close: top(c.querySelector('.fb-close')) };
    });
    ok(width + ' x ' + height + ': it fits, and everything can be reached', r.inside && !r.wide && r.reach === 'true,true,true' && r.close, JSON.stringify(r));
    await p.close();
  }

  {
    const p = await open(browser, 'build/timeline.html', [390, 844]);
    const r = await p.evaluate(() => Array.from(document.querySelectorAll('#sb-root input:not([type=checkbox]):not([type=radio])')).filter(seen).slice(0, 8).map(e => {
      e.scrollIntoView({ block: 'center' });
      const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return t === e;
    }));
    ok('the timeline does not cover the steps under it', r.length > 3 && r.every(Boolean), r.join());
    await p.close();
  }

  console.log('\n=== every page has a link to it ===');
  {
    const here = ROOT.replace('file:///', '');
    const pages = ['index.html', 'index_fab.html', 'what-is-saved.html', 'feedback.html', 'article/abcd-framework.html', 'build/from-scratch.html', 'build/timeline.html'].concat(
      fs.readdirSync(here + 'teach').filter(f => /\.html$/.test(f)).map(f => 'teach/' + f));
    const bad = pages.filter(f => !new RegExp('<footer class="site-footer">[^]*href="' + (f.includes('/') ? '\\.\\./' : '') + 'feedback\\.html').test(fs.readFileSync(here + f, 'utf8')));
    ok('all ' + pages.length + ' pages', pages.length === 12 && bad.length === 0, bad.join());
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
