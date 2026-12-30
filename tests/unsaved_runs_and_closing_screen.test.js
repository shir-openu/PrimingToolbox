// What happens to answers that could not be sent, and what the closing screen of a participant says about it.
//
// WHAT THIS GUARDS (2026-12-30). Two runs that failed in one second were kept under one name, so the second
// replaced the first. The red box stayed as it was after the first run: a second run could not be downloaded from
// it. With a blocked database it opened after the first answer, on top of the experiment, and when the results were
// closed it was gone. On a phone it covered the results. The closing screen said "recorded" also when nothing was, or
// not yet, and whoever closed the page while the answers were on their way lost them. And a link with save=off asked for
// the participant's ID, and asked the database about it.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/unsaved_runs_and_closing_screen.test.js
const puppeteer = require('puppeteer');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

// Nothing leaves the computer: the page runs without its libraries, and a stand-in for the database counts the calls
async function open(browser, search, database, width) {
  const p = await browser.newPage();
  if (width) await p.setViewport({ width, height: 844 });
  p.errors = [];
  p.on('pageerror', e => p.errors.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.abort()));
  await p.evaluateOnNewDocument(() => { window.alert = () => {}; });
  await p.goto(INDEX + (search || ''), { waitUntil: 'load' });
  p.on('dialog', d => { (p.dialogs = p.dialogs || []).push(d.type()); d.accept(); });
  await new Promise(r => setTimeout(r, 300));
  await p.evaluate(works => {
    Object.keys(localStorage).filter(k => /^ptbx/.test(k)).forEach(k => localStorage.removeItem(k));
    window.__calls = [];
    window.__files = [];
    PTA.exportToCSV = (rows, name) => window.__files.push({ n: rows.length, name, zone: rows.every(r => r.client_timezone) });
    window.__works = works;
    const answer = () => (window.__wait || Promise.resolve()).then(() => window.__works ? { data: false, error: null } : { data: null, error: { message: 'no way to the database' } });
    PTA.supabase = {
      rpc: name => { window.__calls.push(name); return answer(); },
      from: table => ({ insert: () => { window.__calls.push(table); return answer(); } })
    };
    window.__box = () => {
      const b = document.getElementById('pta-unsaved-panel');
      return b && b.getClientRects().length ? { text: b.innerText.replace(/\s+/g, ' '), button: !b.querySelector('button').disabled } : null;
    };
    window.__kept = () => JSON.parse(localStorage.getItem('ptbx_unsaved_index') || '[]').map(e => JSON.parse(localStorage.getItem(e.key)).rows.length);
  }, database);
  return p;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new', args: ['--allow-file-access-from-files']
  });

  console.log('\n=== two runs that could not be sent ===');
  {
    const p = await open(browser, '', false);
    const r = await p.evaluate(async () => {
      const rows = n => Array.from({ length: n }, (_, i) => ({ participant_id: 'p', trial_number: i + 1 }));
      const out = {};
      await PTA.saveAllResults('experiment_results', rows(3), { experimentName: 'First' });
      await PTA.saveAllResults('experiment_results', rows(2), { experimentName: 'Second' });
      out.kept = window.__kept();
      out.boxes = document.querySelectorAll('#pta-unsaved-panel').length;
      out.both = window.__box();
      document.querySelector('#pta-unsaved-panel button').click();
      out.after = window.__box();
      await PTA.saveAllResults('experiment_results', rows(4), { experimentName: 'Third' });
      out.third = window.__box();
      document.querySelector('#pta-unsaved-panel button').click();
      out.files = window.__files;
      return out;
    });
    ok('each has its own copy in the browser', r.kept.join() === '3,2,4' || r.kept.join() === '3,2', r.kept.join());
    ok('one red box offers both', r.boxes === 1 && r.both && /5 trials/.test(r.both.text) && r.both.button, JSON.stringify(r.both));
    ok('after the download the button is off', r.after && !r.after.button, JSON.stringify(r.after));
    ok('a later run can be downloaded as well', r.third && r.third.button && /4 trials/.test(r.third.text), JSON.stringify(r.third));
    ok('the two files hold 5 and 4 rows, with the time zone', r.files.map(f => f.n).join() === '5,4' && r.files.every(f => f.zone), JSON.stringify(r.files));
    await p.close();
  }

  console.log('\n=== the red box waits for the end of a run ===');
  {
    const p = await open(browser, '?open=framing', false);
    const r = await p.evaluate(async () => {
      const wait = ms => new Promise(f => setTimeout(f, ms)), out = {};
      DecisionFraming.start();
      const answer = async () => { document.querySelector('.framing-plan').click(); await wait(DecisionFraming.timing.iti_ms + 60); };
      await answer();
      await wait(3200);
      out.during = window.__box(); out.keptDuring = window.__kept().length;
      for (let i = 0; i < 5; i++) await answer();
      out.results = document.getElementById('framing-results').style.display;
      await wait(3200);
      out.end = window.__box();
      return out;
    });
    ok('nothing covers the experiment, but the answer is kept at once', r.during === null && r.keptDuring === 1, JSON.stringify(r));
    ok('with the results it offers all six answers', r.results === 'block' && r.end && /6 trials/.test(r.end.text), JSON.stringify(r.end));
    ok('no script errors', p.errors.length === 0, p.errors.join(' | '));
    await p.close();
  }

  console.log('\n=== a second run, with the first one still waiting in the red box ===');
  {
    const p = await open(browser, '?open=framing', false);
    const r = await p.evaluate(async () => {
      const wait = ms => new Promise(f => setTimeout(f, ms)), out = {};
      const run = async n => { for (let i = 0; i < n; i++) { document.querySelector('.framing-plan').click(); await wait(DecisionFraming.timing.iti_ms + 60); } };
      DecisionFraming.start();
      await run(6); await wait(2500);
      out.first = window.__box();
      DecisionFraming.restart();
      out.atOnce = window.__box() === null;
      await wait(700);
      out.hidden = window.__box() === null;
      await run(1); await wait(2500);
      document.querySelector('#pta-unsaved-panel button').click();                 // even if somebody reached it now
      await run(5); await wait(2500);
      out.second = window.__box();
      document.querySelector('#pta-unsaved-panel button').click();
      out.files = window.__files.map(f => f.n);
      DecisionFraming.restart();
      await wait(700);
      out.gone = !document.getElementById('pta-unsaved-panel');
      return out;
    });
    ok('the box of the first run is not over the second, from the first moment', r.atOnce && r.first && /6 trials/.test(r.first.text) && r.hidden, JSON.stringify(r));
    ok('all twelve answers are in the two files, none twice', r.files.join() === '7,5', r.files.join());
    ok('after the download the box goes away with the next run', r.gone);
    await p.close();
  }

  console.log('\n=== the results are closed before the download ===');
  {
    const p = await open(browser, '', false);
    const r = await p.evaluate(async () => {
      const wait = ms => new Promise(f => setTimeout(f, ms)), out = {};
      const overlay = document.getElementById('semantic-overlay'), results = document.getElementById('semantic-results');
      document.getElementById('semantic-setup').classList.remove('active');
      document.getElementById('semantic-setup').style.display = 'none';
      overlay.classList.add('active'); results.classList.add('active');
      await PTA.saveAllResults('experiment_results', [{ participant_id: 'p', trial_number: 1 }], { host: results });
      const box = document.getElementById('pta-unsaved-panel');
      out.inside = box.parentNode === results && !!window.__box();
      overlay.classList.remove('active');
      await wait(700);
      out.outside = document.getElementById('pta-unsaved-panel').parentNode === document.body && !!window.__box();
      document.querySelector('#pta-unsaved-panel button').click();
      await wait(700);
      out.says = window.__box();
      await wait(4000);
      out.gone = !document.getElementById('pta-unsaved-panel');
      document.getElementById('experimentOverlay').classList.add('active');
      document.getElementById('experimentTrial').classList.add('active');
      out.engine = PTA._duringARun();
      return out;
    });
    ok('the box stands on the results, and comes out when they are closed', r.inside && r.outside, JSON.stringify(r));
    ok('after the download it says where the file is, and goes away', r.says && /Downloaded/.test(r.says.text) && r.gone, JSON.stringify(r));
    ok('a trial of Build From Scratch counts as a run too', r.engine);
    await p.close();
  }

  console.log('\n=== the closing screen says what happened ===');
  const closing = p => p.evaluate(async () => {
    const names = Object.keys(window).filter(k => window[k] && typeof window[k] === 'object' && typeof window[k].showThankYou === 'function');
    const said = {};
    for (const n of names) {
      const before = new Set(document.body.children);
      window[n].showThankYou();
      const m = Array.from(document.body.children).find(e => !before.has(e) && /Thank You/.test(e.textContent));
      said[n] = m ? m.innerText.replace(/\s+/g, ' ') : 'nothing';
      if (m) m.remove();
    }
    return said;
  });
  {
    const p = await open(browser, '', true), early = Object.values(await closing(p));
    ok('nobody answered: no word about recording', early.length === 21 && early.every(t => /Thank You! You may close this window\./.test(t)), early[0]);
    await p.evaluate(() => PTA.saveAllResults('experiment_results', [{ participant_id: 'p', trial_number: 1 }]));
    const said = await closing(p), all = Object.values(said);
    ok('all ' + all.length + ' experiments: recorded, when nothing went wrong', all.length === 21 && all.every(t => /Your responses were recorded\./.test(t)), JSON.stringify(said));
    await p.close();
  }
  {
    const p = await open(browser, '', false);
    await p.evaluate(() => PTA.saveAllResults('experiment_results', [{ participant_id: 'p', trial_number: 1 }]));
    const said = await closing(p), all = Object.values(said), box = await p.evaluate(async () => { await new Promise(f => setTimeout(f, 50)); return window.__box(); });
    ok('all: not sent, and where to download, when the database did not answer', all.length === 21 && all.every(t => /could not be sent.*red box/.test(t)), JSON.stringify(said));
    ok('and the red box is on the screen', box && box.button, JSON.stringify(box));
    await p.close();
  }

  console.log('\n=== on a phone ===');
  {
    const p = await open(browser, '?open=framing', false, 390);
    const r = await p.evaluate(async () => {
      const wait = ms => new Promise(f => setTimeout(f, ms)), out = {};
      const onTop = e => { const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!t && (t === e || e.contains(t)); };
      let n = 0;                                                                     // only the second and the fourth answer fail
      PTA.supabase.from = () => ({ insert: () => { n++; const bad = n === 2 || n === 4; return Promise.resolve(bad ? { error: { message: 'Too many requests' } } : { error: null }); } });
      DecisionFraming.start();
      for (let i = 0; i < 6; i++) { document.querySelector('.framing-plan').click(); await wait(DecisionFraming.timing.iti_ms + 60); }
      await wait(2600);
      const results = document.getElementById('framing-results'), box = document.getElementById('pta-unsaved-panel');
      out.box = window.__box();
      out.inside = box.parentNode === results;
      results.scrollIntoView();
      out.free = Array.from(results.querySelectorAll('h2, h3, button')).filter(e => e.getClientRects().length).every(e => { e.scrollIntoView({ block: 'center' }); return onTop(e); });
      out.wide = document.documentElement.scrollWidth > innerWidth;
      DecisionFraming.showThankYou();
      await wait(700);
      const line = document.getElementById('pta-closing-line');
      out.under = !!line.closest('div').querySelector('#pta-unsaved-panel') && onTop(line);
      out.line = line.textContent;
      document.querySelector('#pta-unsaved-panel button').click();
      await wait(700);
      out.after = [line.textContent, window.__box().text];
      line.closest('div').querySelector(':scope > button').click();
      await wait(700);
      out.back = document.getElementById('pta-closing-line') === null && window.__box() !== null;
      return out;
    });
    ok('two of six failed: the box says so, and does not blame the connection', r.box && /^Some answers were NOT saved to the database\. 2 trials could not be sent\./.test(r.box.text), JSON.stringify(r.box));
    ok('it stands inside the results and covers nothing', r.inside && r.free && !r.wide, JSON.stringify(r));
    ok('on the closing screen it stands under the words about it', r.under && /red box/.test(r.line), JSON.stringify(r));
    ok('after the download both ask for the file', /send the file/.test(r.after[0]) && /Please send the file.*Downloaded/.test(r.after[1]), r.after.join(' | '));
    ok('no script errors', p.errors.length === 0, p.errors.join(' | '));
    await p.close();
  }

  {
    const p = await open(browser, '', false, 568);
    await p.setViewport({ width: 568, height: 320 });
    const r = await p.evaluate(async () => {
      const out = {};
      await PTA.saveAllResults('experiment_results', [{ participant_id: 'p', trial_number: 1 }]);
      for (const n of ['DecisionFraming', 'Semantic', 'MaskedLexical']) {
        window[n].showThankYou();
        await new Promise(f => setTimeout(f, 700));
        const card = document.getElementById('pta-closing-line').closest('p').parentNode, close = card.querySelector(':scope > button');
        const seen = e => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!t && (t === e || e.contains(t)); };
        out[n] = [seen(card.querySelector('h2')), seen(document.querySelector('#pta-unsaved-panel button')), seen(close)].join();
        close.click();
      }
      return out;
    });
    ok('a phone on its side: the heading, the download and Close can all be reached', Object.values(r).every(v => v === 'true,true,true'), JSON.stringify(r));
    await p.close();
  }

  console.log('\n=== the page is closed while answers are on their way ===');
  for (const [name, search, database, asks, copies] of [['on their way', '', 'waits', true, '3'], ['not downloaded', '', false, true, '3'], ['saved', '', true, false, ''], ['with save=off', '?save=off', 'waits', false, '']]) {
    const p = await open(browser, search, database === true);
    await p.mouse.click(5, 5);                                                       // the browser asks only somebody who used the page
    await p.evaluate(async waits => {
      if (waits) window.__wait = new Promise(() => {});
      PTA.saveAllResults('experiment_results', [1, 2, 3].map(i => ({ participant_id: 'p', trial_number: i, experiment_id: 'semantic' })));
      await new Promise(f => setTimeout(f, 200));
    }, database === 'waits');
    await p.goto('about:blank').catch(() => {});
    await p.goto(INDEX, { waitUntil: 'load' });
    const kept = await p.evaluate(() => PTA.listUnsavedResults().map(e => JSON.parse(localStorage.getItem(e.key)).rows.length).join());
    ok(name + ': ' + (asks ? 'the browser asks first, and a copy stays' : 'the page closes, and no copy stays'), !!p.dialogs === asks && kept === copies, JSON.stringify([p.dialogs, kept]));
    await p.close();
  }

  {
    const p = await open(browser, '', true);
    const r = await p.evaluate(async () => {
      const wait = ms => new Promise(f => setTimeout(f, ms)), line = () => document.getElementById('pta-closing-line').textContent, out = {};
      let go; window.__wait = new Promise(f => { go = f; });
      PTA.saveToSupabase({ participant_id: 'p', trial_number: 1 });
      PTA.saveAllResults('experiment_results', [{ participant_id: 'p', trial_number: 2 }]);
      Semantic.showThankYou();
      out.early = line();
      go(); await wait(700);
      out.later = line();
      window.__works = false; window.__wait = null;
      PTA.saveToSupabase({ participant_id: 'p', trial_number: 3 });
      await wait(700); out.between = line();
      await wait(2200); out.some = line();
      out.box = window.__box();
      document.querySelector('#pta-unsaved-panel button').click();
      await wait(700); out.file = line();
      return out;
    });
    ok('while the answers are on their way it says so, and then that they were recorded', /being sent/.test(r.early) && /were recorded/.test(r.later), JSON.stringify(r));
    ok('when some fail it says "some"', !/recorded/.test(r.between) && /^Some of your answers could not be sent/.test(r.some) && /^Some answers were NOT saved.*1 trial could not be sent/.test(r.box.text), JSON.stringify(r));
    ok('after the download it asks for the file', /send the file/.test(r.file), r.file);
    await p.close();
  }

  console.log('\n=== a link with save=off ===');
  {
    const p = await open(browser, '?save=off', true);
    const said = await closing(p), all = Object.values(said);
    const r = await p.evaluate(async () => {
      const asked = await PTA.checkDuplicateParticipation('experiment_results', 'x', 'dummy');
      const id = await Promise.race([PTA.collectExternalId({ experimentId: 'x' }), new Promise(f => setTimeout(() => f('waits'), 300))]);
      PTA.logEvent('session_start', { page: 'index' });
      const saved = await PTA.saveAllResults('experiment_results', [{ participant_id: 'p', trial_number: 1 }]);
      PTA.saveToSupabase({ participant_id: 'p', trial_number: 2 });
      await new Promise(f => setTimeout(f, 2200));
      return { address: location.search, off: PTA.savingIsOff(), asked, id, saved, calls: window.__calls, box: window.__box(), stored: Object.keys(localStorage).filter(k => /^ptbx/.test(k)) };
    });
    ok('all: it says that nothing was recorded', all.length === 21 && all.every(t => /saves no answers, so nothing was recorded/.test(t)), JSON.stringify(said));
    ok('the closing screen tidies the address, and still nothing is saved', r.address === '' && r.off && r.saved.blocked === true, JSON.stringify(r));
    ok('no call to the database, not even with the ID of the participant', r.calls.length === 0 && r.asked.isDuplicate === false, r.calls.join());
    ok('nobody is asked for a participant ID', r.id === null, String(r.id));
    ok('nothing is left in the browser', r.stored.length === 0 && r.box === null, r.stored.join());
    await p.close();
  }
  {
    const link = {};
    for (const off of ['', '&save=off']) {
      const p = await open(browser, '', true);
      const config = await p.evaluate(() => PTA.encodeConfig({ template: 'amp', requireExternalId: true }));
      await p.goto('about:blank');
      await p.goto(INDEX + '?amp=' + encodeURIComponent(config) + off, { waitUntil: 'load' });
      await new Promise(r => setTimeout(r, 400));
      link[off] = await p.evaluate(() => [!!document.getElementById('amp-external-id-modal'), document.getElementById('amp-overlay').getClientRects().length > 0]);
      await p.close();
    }
    ok('the implicit-attitude task asks for the ID, and with save=off it opens at once', link[''].join() === 'true,false' && link['&save=off'].join() === 'false,true', JSON.stringify(link));
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
