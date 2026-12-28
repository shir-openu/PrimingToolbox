// The results screen says whether the prime was really on the screen.
//
// WHAT THIS GUARDS (2026-12-28). A run whose prime never reached the screen looks
// exactly like a run in which the prime had no effect: two means, close to each
// other. Nobody in front of the screen can tell the two apart - a masked prime is
// not supposed to be seen in the first place. So the results screen carries a
// line, above the numbers, in every run:
//
//     Prime check: passed. The prime was on the screen in all 24 trials, for about 33 ms (measured by the browser).
//     Prime check: failed. The prime did not appear in 20 of 24 trials, so this run cannot show ...
//
// and when it failed, the text under the numbers does not interpret the difference.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/prime_check_line.test.js
const puppeteer = require('puppeteer');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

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
    await p.evaluateOnNewDocument(() => {
      window.alert = function () {};
      window.__PTBX_NO_TELEMETRY = true;
    });
    await p.goto(INDEX, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 400));
    return p;
  }

  // One whole run, from the Start button's own function to the results screen, with the short
  // waits shortened (never the prime). `breakIt` can take the prime away in the page.
  async function run(p, breakIt) {
    return p.evaluate(async (breakSrc) => {
      const S = window.Subliminal;
      S.open();
      await new Promise(r => setTimeout(r, 700));
      Object.assign(S.timing, { fixation: 40, forwardMask: 40, backwardMask: 60, feedback: 10 });
      if (breakSrc) (new Function('S', breakSrc))(S);
      S.start();
      const panel = document.getElementById('subliminal-results');
      const until = performance.now() + 60000;
      while (!panel.classList.contains('active') && performance.now() < until) {
        if (S.state.awaitingResponse) {
          const t = S.state.trials[S.state.currentTrial];
          S.handleResponse(S.state.currentTrialIsAwareness ? 'n' : (t.targetType === 'word' ? 'arrowright' : 'arrowleft'));
        }
        await new Promise(r => setTimeout(r, 5));
      }
      const lines = panel.querySelectorAll('.ptk-prime-check');
      const line = lines[0];
      const effect = document.getElementById('subliminal-priming-effect');
      return {
        finished: panel.classList.contains('active'),
        trials: S.state.trials.length,
        rows: S.state.results.map(r => r.primeActualMs),
        lines: lines.length,
        text: line ? line.textContent : null,
        state: line ? line.getAttribute('data-prime-check') : null,
        visible: line ? line.getBoundingClientRect().height > 0 : false,
        above: line ? !!(line.compareDocumentPosition(effect) & Node.DOCUMENT_POSITION_FOLLOWING) : false,
        reading: document.getElementById('subliminal-explanation').textContent,
        painted: (PerformanceObserver.supportedEntryTypes || []).indexOf('element') !== -1
      };
    }, breakIt || '');
  }

  console.log('\n[a whole run: the line is there, above the numbers, and says passed]');
  {
    const p = await open();
    const r = await run(p);
    ok('the run reached its results', r.finished);
    ok('there is one line', r.lines === 1, String(r.lines));
    ok('it is visible', r.visible);
    ok('it stands above the numbers', r.above);
    ok('it says passed', r.state === 'passed' && /^Prime check: passed\./.test(r.text), r.text);
    ok('it speaks about every trial of the run', r.text.indexOf('all ' + r.trials + ' trials') !== -1, r.text);
    ok('it names the measured time', /for about \d+ ms/.test(r.text), r.text);
    ok('and says who measured it', r.painted ? /measured by the browser/.test(r.text) : /screen frames/.test(r.text), r.text);
    const ms = Number((/for about (\d+) ms/.exec(r.text) || [])[1]);
    const mean = r.rows.reduce((a, b) => a + b, 0) / r.rows.length;
    ok('the time is the mean of the saved rows', Math.abs(ms - mean) < 3, ms + ' vs ' + mean.toFixed(1));
    ok('the difference is interpreted as before', /priming effect/.test(r.reading) && !/did not appear/.test(r.reading), r.reading.slice(0, 90));
    console.log('     ' + r.text);
    const again = await run(p);
    ok('a second run writes over the same line', again.finished && again.lines === 1, String(again.lines));
    await p.close();
  }

  console.log('\n[the prime never reaches the screen: the run says so and is not interpreted]');
  {
    const p = await open();
    // the fault of the versions before 2026-12-28: the mask replaces the prime before it was painted
    const r = await run(p, `
      const real = S.showPrime;
      S.showPrime = function (trial) {
        const mask = S.showBackwardMask;
        real.call(S, trial);
        requestAnimationFrame(function () {
          S._primeRun++;                       // the real prime stops waiting
          trial.primeActualMs = 33.3;          // what the old code wrote in every row
          mask.call(S, trial);
        });
      };`);
    ok('the run reached its results', r.finished);
    if (r.painted) {
      ok('every row is saved as 0 ms', r.rows.length > 0 && r.rows.every(ms => ms === 0), r.rows.slice(0, 6).join(','));
      ok('the line says failed', r.state === 'failed' && /^Prime check: failed\./.test(r.text), r.text);
      ok('with the number of trials', r.text.indexOf(r.trials + ' of ' + r.trials) !== -1, r.text);
      ok('and what to do about it', /run it again/.test(r.text), r.text);
      ok('the difference is not interpreted', /says nothing about priming/.test(r.reading), r.reading.slice(0, 120));
      ok('no sentence claims a masking or priming result', !/masking was effective|semantic processing/.test(r.reading), r.reading.slice(0, 200));
    }
    console.log('     ' + r.text);
    await p.close();
  }

  console.log('\n[the wording for every case]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const of = (n, ms, byBrowser) => Array.from({ length: n }, () => ({ ms: ms, byBrowser: byBrowser }));
      const id = 'subliminal-results';
      return {
        one: PTK.primeCheck(id, of(23, 33.3, true).concat(of(1, 0, true)), 33),
        three: PTK.primeCheck(id, of(21, 33.3, true).concat(of(3, 0, true)), 33),
        clock: PTK.primeCheck(id, of(24, 33.4, false), 33),
        long: PTK.primeCheck(id, of(24, 50, true), 33),
        nothing: PTK.primeCheck(id, of(24, null, false), 33),
        empty: PTK.primeCheck(id, [], 33),
        nowhere: PTK.primeCheck('no-such-panel', of(4, 33, true), 33)
      };
    });
    ok('one missing of 24: said, and still usable', r.one.ok === true && /23 of 24/.test(r.one.text) && /In 1 trial it did not appear/.test(r.one.text), r.one.text);
    ok('three missing of 24: failed', r.three.ok === false && /3 of 24/.test(r.three.text), r.three.text);
    ok('a browser that reports no paints: counted in frames, and said', r.clock.ok === true && /counted in screen frames/.test(r.clock.text), r.clock.text);
    ok('a time far from the setting: both are named', /about 50 ms \(33 ms asked\)/.test(r.long.text), r.long.text);
    ok('a time near the setting: only the measured one', !/asked/.test(r.one.text), r.one.text);
    ok('nothing measured: said, and neither passed nor failed', r.nothing.ok === null && /no record/.test(r.nothing.text), r.nothing.text);
    ok('no trials: neither passed nor failed', r.empty.ok === null);
    ok('no panel on the page: no error', r.nowhere.ok === true);
    await p.close();
  }

  console.log('\n[nothing of the results is cut off on a small screen]');
  // The overlay is fixed and does not scroll, so a panel taller than the window lost its title at the
  // top and its buttons at the bottom. 1366 x 630 is what a school laptop leaves inside the browser.
  for (const [w, h] of [[1366, 630], [412, 915], [360, 640]]) {
    const p = await open();
    await p.setViewport({ width: w, height: h });
    const r = await p.evaluate(() => {
      const S = window.Subliminal;
      S.open();
      S.saveResults = function () {};
      S.state.trials = Array.from({ length: 24 }, (_, i) => ({ paintKey: String(i), frameMs: 16.7 }));
      S.state.paint = {};
      for (let i = 0; i < 24; i++) S.state.paint[i] = { prime: 100, mask: 133 };
      S.state.results = [];
      document.getElementById('subliminal-setup').style.display = 'none';
      S.showResults();
      const panel = document.getElementById('subliminal-results');
      const top = el => Math.round(el.getBoundingClientRect().top);
      const buttons = panel.querySelectorAll('button');
      const last = buttons[buttons.length - 1];
      panel.scrollTop = 0;
      const title = top(panel.querySelector('h2'));
      const line = top(panel.querySelector('.ptk-prime-check'));
      panel.scrollTop = panel.scrollHeight;
      return { title: title, line: line, close: Math.round(last.getBoundingClientRect().bottom), height: window.innerHeight };
    });
    ok(w + ' x ' + h + ': the title and the line are on the screen', r.title >= 0 && r.line > r.title && r.line < r.height, JSON.stringify(r));
    ok(w + ' x ' + h + ': the last button can be reached', r.close <= r.height, JSON.stringify(r));
    await p.close();
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
