// The prime reaches the screen, stays for the time asked, and the row says what happened.
//
// WHAT THIS GUARDS (2026-12-28). js/subliminal.js used to write the prime from a
// timer and count frames from the very next requestAnimationFrame callback. That
// callback runs BEFORE its frame is painted, so the count was one too many:
//
//     1 frame asked  -> the mask replaced the prime before the screen showed it
//     2 frames asked -> the prime was on the screen for one frame, not two
//
// and the number of frames came from a refresh rate measured ONCE, as a mean,
// while the page was still loading. On a slow computer that mean could be about
// 22 Hz for a 60 Hz screen, so one frame was asked: the prime word was never
// drawn, and every saved row said 33 ms.
//
// The earlier version of this file (2026-08-12) tested that a duration was
// MEASURED. It measured the wait before the swap, not what was on the screen,
// and so it passed while the prime was invisible. These tests ask the browser
// itself what it painted (Element Timing: the moment a marked element is first
// painted), which is the only record that cannot be fooled by the code under
// test.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/prime_duration_measured.test.js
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
    await p.evaluateOnNewDocument(() => {
      window.alert = function () {};
      window.__PTBX_NO_TELEMETRY = true;
    });
    await p.goto(INDEX, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 400));
    return p;
  }

  // Runs one prime -> mask in the page and returns what the BROWSER painted,
  // from an observer of this test's own (not the module's), beside what the
  // module recorded. `setup` runs in the page first, with the module as S.
  async function onePrime(p, primeMs, setup) {
    return p.evaluate(async (primeMs, setupSrc) => {
      const S = window.Subliminal;
      const painted = {};
      const supported = (PerformanceObserver.supportedEntryTypes || []).indexOf('element') !== -1;
      if (supported) {
        new PerformanceObserver(list => list.getEntries().forEach(e => {
          const m = /^ptbx-(prime|mask)-(\d+)$/.exec(e.identifier || '');
          if (m && painted[m[1]] == null) painted[m[1]] = e.renderTime;
        })).observe({ type: 'element' });
      }
      S.open();
      // the trial screen, as start() shows it: a stimulus in a hidden box is never painted
      document.getElementById('subliminal-setup').style.display = 'none';
      document.getElementById('subliminal-trial').classList.add('active');
      await new Promise(r => setTimeout(r, 1200));      // the module measures the screen meanwhile
      S.showTarget = function () {};                    // stop the trial chain after the mask
      S.timing.prime = primeMs;
      if (setupSrc) (new Function('S', setupSrc))(S);
      const frame = S.frameInterval();

      const trial = { prime: 'DOCTOR', target: 'NURSE', relation: 'related', targetType: 'word' };
      S.state.trials = [trial];
      S.state.currentTrial = 0;
      S.showPrime(trial);
      await new Promise(r => setTimeout(r, 900));
      return {
        supported,
        frame,
        primePainted: painted.prime != null,
        maskPainted: painted.mask != null,
        onScreen: painted.prime != null && painted.mask != null ? painted.mask - painted.prime : null,
        clock: trial.primeActualMs,
        framesAsked: trial.primeFramesRequested,
        framesClock: trial.primeFramesShown,
        module: S.primeOnScreen(trial)
      };
    }, primeMs, setup || '');
  }
  // Chrome reports paint moments in steps of 4 ms, so two moments differ by up to 4 from the truth.
  const STEP = 4.5;

  console.log('\n[33 ms asked is 33 ms on the screen, to the nearest refresh]');
  {
    const p = await open();
    const r = await onePrime(p, 33);
    ok('this browser reports paints (Element Timing)', r.supported);
    ok('the prime was painted', r.primePainted);
    ok('the mask that replaces it was painted', r.maskPainted);
    const frames = Math.max(1, Math.ceil(33 / r.frame - 0.5));
    ok('it was on the screen for the nearest whole number of refreshes to 33 ms',
       r.onScreen != null && Math.abs(r.onScreen - frames * r.frame) <= r.frame / 2 + STEP,
       'painted for ' + r.onScreen + ' ms; ' + frames + ' refreshes of ' + r.frame.toFixed(1) + ' ms');
    ok('never for less than one refresh', r.onScreen != null && r.onScreen >= r.frame - STEP, String(r.onScreen));
    ok('the module records what the browser painted',
       r.module.ms != null && Math.abs(r.module.ms - r.onScreen) < 0.01, r.module.ms + ' vs ' + r.onScreen);
    ok('and its own frame clock agrees with the paint record',
       Math.abs(r.clock - r.onScreen) <= STEP + 1, r.clock + ' vs ' + r.onScreen);
    console.log('     asked 33 ms, painted ' + r.onScreen + ' ms (' + r.module.frames +
                ' refreshes of ' + r.frame.toFixed(1) + ' ms)');
    await p.close();
  }

  console.log('\n[a slow page load: the page believes 22 Hz and asks for ONE frame]');
  {
    // What a slow computer did: the refresh rate was mis-measured at ~22 Hz, so
    // round(33 / 45) = 1 frame was asked - and the prime was never painted.
    const p = await open();
    const r = await onePrime(p, 33,
      'S.stopFrameWatch(); S.state.frameGaps = []; S.state.frameTime = 45.45; S.state.frameRate = 22;');
    ok('one frame is asked, as on a slow computer', r.framesAsked === 1, String(r.framesAsked));
    ok('THE PRIME IS PAINTED (it was not, before 2026-12-28)', r.primePainted);
    ok('for at least one refresh of the screen', r.onScreen != null && r.onScreen > 0, String(r.onScreen));
    ok('and the row says so', r.module.ms != null && r.module.ms > 0, String(r.module.ms));
    console.log('     painted ' + r.onScreen + ' ms');
    await p.close();
  }

  console.log('\n[a prime shorter than one refresh still gets its one refresh]');
  {
    const p = await open();
    const r = await onePrime(p, 5);
    ok('the prime was painted', r.primePainted);
    ok('for one refresh', r.onScreen != null && r.onScreen >= r.frame - STEP && r.onScreen <= r.frame + STEP + 1,
       r.onScreen + ' ms, refresh ' + r.frame.toFixed(1));
    await p.close();
  }

  console.log('\n[a long prime is timed on the frame clock too]');
  {
    const p = await open();
    // 120 ms, not 100: on a 165 Hz screen 100 ms is exactly 16.5 refreshes, a tie
    // that a 1 % error in the refresh estimate decides either way. 120 ms is far
    // from a tie at 60, 75, 120, 144, 165 and 240 Hz.
    const r = await onePrime(p, 120);
    ok('120 ms asked is 120 ms on the screen, to the nearest refresh',
       r.onScreen != null && Math.abs(r.onScreen - 120) <= r.frame / 2 + STEP,
       r.onScreen + ' ms; refresh ' + r.frame.toFixed(1));
    ok('the frame clock showed the frames it was asked for', r.framesClock === r.framesAsked,
       r.framesClock + ' of ' + r.framesAsked);
    await p.close();
  }

  console.log('\n[the refresh rate is not taken from a page that is still loading]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const S = window.Subliminal;
      S.stopFrameWatch();
      // a 60 Hz screen on a busy device: two frames of every three came late
      const gaps = [];
      for (let i = 0; i < 60; i++) gaps.push(i % 3 === 0 ? 16.7 : (i % 3 === 1 ? 33.3 : 50));
      S.state.frameGaps = gaps;
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      S.useFrameEstimate();
      return { frame: S.frameInterval(), hz: S.state.frameRate, oldHz: Math.round(1000 / mean),
               oldFrames: Math.max(1, Math.round(33 / mean)) };
    });
    ok('the old mean would have said about 30 Hz and asked one frame', r.oldHz < 40 && r.oldFrames === 1,
       r.oldHz + ' Hz, ' + r.oldFrames + ' frame(s)');
    ok('the refresh is taken from the short gaps: 16.7 ms', Math.abs(r.frame - 16.7) < 0.01, String(r.frame));
    ok('so the page knows it is a 60 Hz screen', r.hz === 60, String(r.hz));
    await p.close();
  }

  console.log('\n[a prime the screen never showed is saved as 0, not as 33]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const S = window.Subliminal;
      S.state.paint = { '7': { mask: 5000 } };          // the mask was painted, the prime never
      return S.primeOnScreen({ paintKey: '7', primeActualMs: 33.3, primeFramesShown: 2, frameMs: 16.67 });
    });
    ok('0 ms', r.ms === 0, String(r.ms));
    ok('0 frames', r.frames === 0, String(r.frames));
    await p.close();
  }

  console.log('\n[a browser that reports no paints: the frame clock is the record]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const S = window.Subliminal;
      S.state.paint = {};
      return S.primeOnScreen({ paintKey: '9', primeActualMs: 33.4, primeFramesShown: 2, frameMs: 16.7 });
    });
    ok('the frame-clock duration is kept', r.ms === 33.4, String(r.ms));
    ok('with its frames', r.frames === 2, String(r.frames));
    await p.close();
  }

  console.log('\n[closing the task stops a prime that is waiting for its frame]');
  {
    const p = await open();
    const r = await p.evaluate(async () => {
      const S = window.Subliminal;
      S.open();
      let masks = 0;
      S.showBackwardMask = function () { masks++; };
      S.timing.prime = 200;
      S.showPrime({ prime: 'DOCTOR', target: 'NURSE', relation: 'related', targetType: 'word' });
      S.close();
      await new Promise(r => setTimeout(r, 600));
      return { masks, watching: S.state.frameWatch };
    });
    ok('no mask and no later trial step after close()', r.masks === 0, String(r.masks));
    ok('and the frame watch is off', r.watching === 0, String(r.watching));
    await p.close();
  }

  console.log('\n[the row of a real trial carries the measured duration]');
  {
    const p = await open();
    const r = await p.evaluate(async () => {
      const S = window.Subliminal;
      S.open();
      document.getElementById('subliminal-setup').style.display = 'none';
      document.getElementById('subliminal-trial').classList.add('active');
      await new Promise(r => setTimeout(r, 1200));
      S.runTrial = function () {};                       // one trial only
      const trial = { prime: 'DOCTOR', target: 'NURSE', relation: 'related', targetType: 'word' };
      S.state.trials = [trial];
      S.state.currentTrial = 0;
      S.state.results = [];
      S.timing.prime = 33;
      S.showPrime(trial);
      await new Promise(r => setTimeout(r, 900));        // prime, mask, target
      S.handleResponse('arrowright');
      const row = S.state.results[0];
      const seen = S.state.paint[trial.paintKey] || {};
      return row ? { ms: row.primeActualMs, frames: row.primeFramesShown, frame: trial.frameMs,
                     paint: seen.prime != null && seen.mask != null ? seen.mask - seen.prime : null } : { none: true };
    });
    ok('the trial was recorded', !r.none);
    ok('with the duration the browser painted', r.paint != null && Math.abs(r.ms - r.paint) < 0.01, r.ms + ' vs ' + r.paint);
    ok('and the refreshes that is', r.frames === Math.round(r.ms / r.frame), r.frames + ' for ' + r.ms + ' ms');
    await p.close();
  }

  console.log('\n[the saved row carries both numbers]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const S = window.Subliminal;
      const captured = [];
      PTA.saveAllResults = function (table, rows) { captured.push({ table, rows }); return Promise.resolve({}); };

      S.state.results = [{
        trialNumber: 1, prime: 'DOCTOR', target: 'NURSE', relation: 'related',
        targetType: 'word', response: 'word', correct: true, rt: 512,
        primeActualMs: 16.72, primeFramesShown: 1
      }];
      S.state.frameRate = 30;
      S.saveResults();

      const row = captured.length ? captured[0].rows[0] : null;
      return row ? {
        requested: row.prime_duration_ms,
        actual: row.prime_actual_ms,
        frames: row.prime_frames_shown,
        hz: row.frame_rate_hz,
        keys: Object.keys(row)
      } : { none: true };
    });
    ok('the row was built', !r.none, JSON.stringify(r).slice(0, 120));
    ok('it still carries the requested duration', r.requested === 33, String(r.requested));
    ok('and now the measured one', r.actual === 16.72, String(r.actual));
    ok('and the frames actually shown', r.frames === 1, String(r.frames));
    ok('and the frame rate it believed it had', r.hz === 30, String(r.hz));
    await p.close();
  }

  console.log('\n[a trial that never ran records null, not a fabricated duration]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const S = window.Subliminal;
      const captured = [];
      PTA.saveAllResults = function (table, rows) { captured.push(rows); return Promise.resolve({}); };
      S.state.results = [{
        trialNumber: 1, prime: 'A', target: 'B', relation: 'related',
        targetType: 'word', response: 'word', correct: true, rt: 400
      }];
      S.saveResults();
      const row = captured[0][0];
      return { actual: row.prime_actual_ms, frames: row.prime_frames_shown };
    });
    ok('a missing measurement is null, not 0 or 33', r.actual === null, String(r.actual));
    ok('and so is the frame count', r.frames === null, String(r.frames));
    await p.close();
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
