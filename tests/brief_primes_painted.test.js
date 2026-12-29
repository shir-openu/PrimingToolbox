// Every task with a brief prime really shows it, for the time asked, and says so.
//
// WHAT THIS GUARDS (2026-12-28). Until then only the masked task (js/subliminal.js) measured what the
// screen did. The others put the prime on the page with one timer and took it off with another, so a
// 43 ms prime could be on the screen for 33 or for 50, or - when both fell between two refreshes - not
// at all, and nothing recorded which. PTK.brief (js/paradigm_kit_fab.js) shows it for whole screen
// frames and reads the browser's own report of its paints. Checked here in a real run of each task,
// from its Start button's function to its results screen:
//   - the browser reports the prime of every trial, within one screen frame of the time asked
//   - the results screen says "Prime check: passed", the saved rows carry the measured time
//   - when the prime cannot be seen the line says "failed" and the difference is not interpreted
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/brief_primes_painted.test.js
const puppeteer = require('puppeteer');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

const PIXEL = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#c33"/></svg>');

// how each task is started (short waits, never a shorter prime), how the right answer is given, where its rows are
const TASKS = {
  'number priming (43 ms)': {
    asked: 43, panel: 'number-priming-results', results: 'NumberPriming.state.results', trials: 48, reading: 'np-explanation',
    start: `NumberPriming.open();
            Object.assign(NumberPriming.builderSettings, { fixationDuration: 40, forwardMaskDuration: 40, backwardMaskDuration: 40 });
            NumberPriming.data.timing && Object.assign(NumberPriming.data.timing, { iti: 20, feedback: 10 });
            NumberPriming.builderSettings.itiDuration = 20; NumberPriming.builderSettings.showFeedback = false;
            NumberPriming.start();`,
    ready: `NumberPriming.state.awaitingResponse`,
    answer: `const M = NumberPriming; M.handleResponse(M.state.trials[M.state.currentTrial].correctResponse);`,
    done: `document.getElementById('number-priming-results').classList.contains('active')`
  },
  'masked repetition (50 ms)': {
    asked: 50, panel: 'masked-results', results: 'MaskedLexical.state.results', reading: 'masked-interpretation',
    start: `MaskedLexical.timing.mask_ms = 40; MaskedLexical.timing.iti_ms = 20; MaskedLexical.timing.prime_ms = 50;
            MaskedLexical.practiceTrials = 0; MaskedLexical.open(); MaskedLexical.start();`,
    ready: `MaskedLexical.state.awaiting`,
    answer: `const M = MaskedLexical, t = M.state.trials[M.state.currentTrial];
             document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: t.lexical === 'word' ? M.responseKeys.word : M.responseKeys.nonword }));`,
    done: `document.getElementById('masked-results').style.display === 'block'`
  },
  'AMP, emoji primes (75 ms)': {
    asked: 75, panel: 'amp-results', results: 'AMP.state.results', trials: 18, reading: 'amp-interpretation',
    start: `Object.assign(AMP.config.timing, { fixation: 40, isi: 40, target: 60, iti: 20 }); AMP.config.trials.perCondition = 6;
            AMP.open(); AMP.start();`,
    ready: `AMP.state.awaitingResponse || document.getElementById('amp-continue-btn')`,
    answer: `const go = document.getElementById('amp-continue-btn');          // before the practice, and before the real trials
             if (go) go.click(); else AMP.handleResponse(AMP.state.currentTrial % 2 ? 'pleasant' : 'unpleasant');`,
    done: `document.getElementById('amp-results').classList.contains('active')`
  },
  'AMP, picture primes (75 ms)': {
    asked: 75, panel: 'amp-results', results: 'AMP.state.results', trials: 18, reading: 'amp-interpretation',
    start: `Object.values(AMP.stimuli.primes).forEach(list => list.forEach(p => { p.url = PIXEL; }));
            Object.assign(AMP.config.timing, { fixation: 40, isi: 40, target: 60, iti: 20 }); AMP.config.trials.perCondition = 6;
            AMP.open(); AMP.start();`,
    ready: `AMP.state.awaitingResponse || document.getElementById('amp-continue-btn')`,
    answer: `const go = document.getElementById('amp-continue-btn');          // before the practice, and before the real trials
             if (go) go.click(); else AMP.handleResponse(AMP.state.currentTrial % 2 ? 'pleasant' : 'unpleasant');`,
    done: `document.getElementById('amp-results').classList.contains('active')`
  },
  'semantic (200 ms)': {
    asked: 200, panel: 'semantic-results', results: 'Semantic.state.results', trials: 60, reading: 'semantic-explanation',
    start: `Object.assign(Semantic.timing, { fixation: 40, iti: 10, feedbackDuration: 10 }); Semantic.open(); Semantic.start();`,
    ready: `Semantic.state.awaitingResponse`,
    answer: `const M = Semantic; M.handleResponse(M.responseKeys[M.state.trials[M.state.currentTrial].correctResponse]);`,
    done: `document.getElementById('semantic-results').classList.contains('active')`
  },
  'semantic, target straight after the prime': {
    asked: 100, panel: 'semantic-results', results: 'Semantic.state.results', trials: 30, reading: 'semantic-explanation',
    start: `Object.assign(Semantic.timing, { fixation: 40, iti: 10, feedbackDuration: 10, primeDuration: 100, soa: 60 });
            Semantic.trialsPerCondition = 1; Semantic.open(); Semantic.start();`,
    ready: `Semantic.state.awaitingResponse`,
    answer: `const M = Semantic; M.handleResponse(M.responseKeys[M.state.trials[M.state.currentTrial].correctResponse]);`,
    done: `document.getElementById('semantic-results').classList.contains('active')`
  },
  'affective': {
    asked: null, panel: 'affective-results', results: 'Affective.state.results', reading: 'affective-results-body',
    start: `Object.assign(Affective.timing, { fixation: 40, iti: 20 }); Affective.practiceTrials = 0; Affective.open(); Affective.start();`,
    ready: `Affective.state.awaitingResponse`,
    answer: `const M = Affective; document.dispatchEvent(new KeyboardEvent('keydown',
             { bubbles: true, key: M.responseKeys[M.state.trials[M.state.currentTrial].targetVal] }));`,
    done: `document.getElementById('affective-results').style.display === 'block'`
  },
  'the engine: simple builder, semantic (200 ms, blank 50)': {
    asked: 200, panel: 'experimentResults', results: 'PTA.Engine.state.trials', trials: 32, engine: true, reading: null,
    start: `loadExperimentConfig('semantic'); Object.assign(currentConfig.presentation, { fixation_ms: 40, ITI_ms: 20 });
            document.getElementById('experimentOverlay').classList.add('active'); startExperiment();`,
    ready: `(PTA.Engine.state.trials[PTA.Engine.state.currentTrial] || {}).targetOnset`,
    answer: `const E = PTA.Engine, t = E.state.trials[E.state.currentTrial];
             document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: E.config.response.keys[t.correctResponse] }));`,
    done: `document.getElementById('experimentResults').classList.contains('active')`
  },
  'the engine: a design with a 50 ms prime and no blank': {
    asked: 50, panel: 'experimentResults', results: 'PTA.Engine.state.trials', trials: 32, engine: true, reading: null,
    start: `loadExperimentConfig('affective'); Object.assign(currentConfig.presentation, { fixation_ms: 40, ITI_ms: 20, prime_duration_ms: 50, ISI_ms: 0 });
            document.getElementById('experimentOverlay').classList.add('active'); startExperiment();`,
    ready: `(PTA.Engine.state.trials[PTA.Engine.state.currentTrial] || {}).targetOnset`,
    answer: `const E = PTA.Engine, t = E.state.trials[E.state.currentTrial];
             document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: E.config.response.keys[t.correctResponse] }));`,
    done: `document.getElementById('experimentResults').classList.contains('active')`
  }
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new',
    args: ['--allow-file-access-from-files', '--disable-background-timer-throttling',
           '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
  });

  async function open() {
    const p = await browser.newPage();
    await p.setCacheEnabled(false);
    await p.setRequestInterception(true);
    p.on('request', r => /supabase\.(co|in)|workers\.dev|beacon\.js/.test(r.url()) ? r.abort() : r.continue());
    p.errors = [];
    p.on('pageerror', e => p.errors.push(e.message));
    await p.evaluateOnNewDocument(() => { window.alert = function () {}; window.__PTBX_NO_TELEMETRY = true; });
    await p.goto(INDEX, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 400));
    await p.evaluate(() => {
      // what would be saved is kept here; nothing can leave the page
      window.__rows = [];
      PTA.saveAllResults = async (table, rows) => { window.__rows = window.__rows.concat(rows); return { data: null }; };
      PTA.saveToSupabase = row => { window.__rows.push(row); };
    });
    return p;
  }

  async function play(p, task, breakIt) {
    return p.evaluate(async (t, pixel, breakIt) => {
      window.PIXEL = pixel;
      if (breakIt) (new Function(breakIt))();
      (new Function('PIXEL', t.start))(pixel);
      const nap = ms => new Promise(r => setTimeout(r, ms));
      const ready = new Function('return ' + t.ready), answer = new Function(t.answer), done = new Function('return ' + t.done);
      const until = performance.now() + 60000;
      while (!done() && performance.now() < until) {
        await nap(5);
        if (!ready()) continue;
        await nap(60);             // nobody answers sooner, and the browser reports a paint a frame or two after it
        if (ready()) answer();
      }
      const panel = document.getElementById(t.panel);
      const line = panel.querySelector('.ptk-prime-check');
      const rows = (new Function('return ' + t.results))();
      const g = await new Promise(res => {                      // one refresh of this screen
        const a = []; let last = 0;
        requestAnimationFrame(function f(x) { if (last) a.push(x - last); last = x; a.length < 40 ? requestAnimationFrame(f) : res(a.sort((x, y) => x - y)[10]); });
      });
      const reading = t.reading && document.getElementById(t.reading);
      return {
        finished: done(), refresh: g, n: rows.length,
        shown: rows.map(r => r.primeShown || null),
        state: line && line.getAttribute('data-prime-check'), text: line && line.textContent,
        lines: panel.querySelectorAll('.ptk-prime-check').length,
        underTitle: !!line && !!line.previousElementSibling && line.previousElementSibling.tagName === 'H2',
        reading: reading ? reading.textContent.replace(/\s+/g, ' ') : '',
        saved: window.__rows.map(r => ({ asked: r.prime_duration, soa: r.soa, ms: r.prime_actual_ms }))
      };
    }, task, PIXEL, breakIt || null);
  }

  const whole = n => n === undefined || n === null || Number.isInteger(n);
  for (const [name, task] of Object.entries(TASKS)) {
    console.log('\n[' + name + ']');
    const p = await open();
    const asked = task.asked || await p.evaluate(() => Affective.timing.primeDuration);
    const r = await play(p, task);
    ok('the run reaches its results', r.finished, JSON.stringify({ n: r.n, state: r.state }));
    if (task.trials) ok('it has ' + task.trials + ' trials', r.n === task.trials, String(r.n));
    const seen = r.shown.filter(s => s && s.byBrowser && s.ms > 0);
    // A stutter of the computer can cost a prime its frames for real; the page must then say so.
    const lost = r.shown.filter(s => s && s.byBrowser && s.ms === 0).length;
    ok('the browser reports the prime of every trial (' + seen.length + ' seen, ' + lost + ' lost, of ' + r.n + ')',
       r.n > 0 && seen.length + lost === r.n && lost <= 2, JSON.stringify(r.shown.slice(0, 4)));
    const mean = seen.reduce((a, s) => a + s.ms, 0) / (seen.length || 1);
    ok('on the screen for about the time asked (' + mean.toFixed(1) + ' of ' + asked + ' ms, one refresh is ' + r.refresh.toFixed(1) + ')',
       Math.abs(mean - asked) <= r.refresh * 0.75 + 4);
    const far = seen.filter(s => Math.abs(s.ms - asked) > r.refresh * 1.5 + 5).length;
    ok('hardly a trial is more than a frame away (' + far + ')', far <= Math.max(1, r.n * 0.1));
    ok('one line under the title says so', r.lines === 1 && r.underTitle && r.state === (lost ? 'partial' : 'passed') &&
       (!lost || r.text.includes((r.n - lost) + ' of ' + r.n)), r.lines + ' ' + r.state + ' ' + r.text);
    ok('the saved rows carry the measured time', r.saved.length >= r.n && r.saved.every(s => typeof s.ms === 'number') &&
       r.saved.filter(s => s.ms === 0).length === lost, JSON.stringify(r.saved.slice(0, 2)));
    ok('and what was asked, in whole milliseconds', r.saved.every(s => s.asked === asked && whole(s.soa)), JSON.stringify(r.saved[0]));
    ok('no page error', p.errors.length === 0, p.errors[0]);
    await p.close();
  }

  // A prime that nobody can see. An invisible element is never painted, so the browser reports what follows
  // the prime and not the prime - exactly what happens when a page is too slow to paint it.
  const HIDE = `const real = PTK.brief; PTK.brief = function (mod, overlay) { const had = mod._brief; const b = real(mod, overlay);
    if (!had) { const show = b.show; b.show = function (o) { return show.call(b, Object.assign({}, o, { draw: () => {
      const el = o.draw(); if (el) el.style.visibility = 'hidden'; return el; } })); }; } return b; };
    [window.NumberPriming, window.MaskedLexical, window.AMP, window.Semantic, window.Affective].forEach(m => {
      if (!m || !m._brief) return; const b = m._brief, show = b.show; b.show = function (o) { return show.call(b, Object.assign({}, o, { draw: () => {
        const el = o.draw(); if (el) el.style.visibility = 'hidden'; return el; } })); }; });`;
  for (const name of ['number priming (43 ms)', 'masked repetition (50 ms)', 'AMP, emoji primes (75 ms)', 'semantic, target straight after the prime',
                      'affective', 'the engine: a design with a 50 ms prime and no blank']) {
    console.log('\n[' + name + ': a prime that cannot be seen]');
    const p = await open();
    const r = await play(p, TASKS[name], HIDE);
    ok('the run reaches its results', r.finished);
    ok('no prime is counted as shown', r.shown.every(s => s && s.byBrowser && s.ms === 0), JSON.stringify(r.shown.slice(0, 3)));
    ok('the line says failed', r.state === 'failed', r.state + ' ' + r.text);
    if (TASKS[name].reading) ok('the difference is not interpreted', /says nothing about priming/.test(r.reading), r.reading.slice(0, 160));
    ok('the saved rows say 0 ms', r.saved.length > 0 && r.saved.every(s => s.ms === 0), JSON.stringify(r.saved[0]));
    await p.close();
  }

  console.log('\n[closing in the middle]');
  {
    const p = await open();
    const r = await p.evaluate(async () => {
      Object.assign(Semantic.timing, { fixation: 30, primeDuration: 400, soa: 450 });
      Semantic.open(); Semantic.start();
      await new Promise(res => setTimeout(res, 200));           // the prime is on the screen now
      const during = document.getElementById('semantic-stimulus').textContent;
      Semantic.close();
      await new Promise(res => setTimeout(res, 900));
      return { during, awaiting: Semantic.state.awaitingResponse, results: Semantic.state.results.length,
               after: document.getElementById('semantic-stimulus').textContent };
    });
    ok('the prime was on the page before the close', /^[A-Z]+$/.test(r.during), r.during);
    ok('no target comes after it', r.after === r.during && r.awaiting === false && r.results === 0, JSON.stringify(r));
    await p.close();
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('HARNESS ERROR', e); process.exit(2); });
