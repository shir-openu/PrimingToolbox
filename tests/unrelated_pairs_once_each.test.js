// The control trials of the masked ("subliminal") task did not use every target.
//
// Subliminal.createPairsFromBuilder makes the UNRELATED pairs by giving each
// prime the target of another pair. Until 2026-12-28 it shuffled the targets
// and, where a prime drew its own target, gave it its neighbour's instead - a
// target the neighbour then used as well. Enumerated over the 24 orders of the
// four built-in targets:
//
//     10 orders -> every target once
//     12 orders -> one target twice, one not at all
//      2 orders -> two targets twice, two not at all
//
// Why it matters. A target that is shown more often is answered faster and more
// accurately. A run in which BUTTER is the unrelated target twice shows BUTTER six
// times, four of them as a control trial, and a target that is missing from the
// control trials is seen only twice, both times as a related trial. So the
// control trials were easier for a reason that has nothing to do with priming.
//
// Nothing here needs the screen: the checks call the pair builder and the trial
// builder directly.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/unrelated_pairs_once_each.test.js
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
  const p = await browser.newPage();
  await p.setCacheEnabled(false);
  await p.evaluateOnNewDocument(() => {
    window.alert = function () {};
    window.__PTBX_NO_TELEMETRY = true;
  });
  await p.goto(INDEX, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));

  // One description of a set of pairs, used by every section below.
  const audit = (builds) => p.evaluate((builds) => {
    const S = window.Subliminal;
    const targets = S.builderStimuli.map(s => s.target);
    const own = {};
    S.builderStimuli.forEach(s => { own[s.prime] = s.target; });
    let repeated = 0, missing = 0, ownTarget = 0, wrongCount = 0;
    const firstPrime = S.builderStimuli[0].prime, firstGets = {};
    for (let i = 0; i < builds; i++) {
      const unrelated = S.createPairsFromBuilder().filter(x => x.relation === 'unrelated');
      if (unrelated.length !== targets.length) wrongCount++;
      const seen = {};
      unrelated.forEach(u => {
        seen[u.target] = (seen[u.target] || 0) + 1;
        if (own[u.prime] === u.target) ownTarget++;
        if (u.prime === firstPrime) firstGets[u.target] = (firstGets[u.target] || 0) + 1;
      });
      if (targets.some(t => (seen[t] || 0) > 1)) repeated++;
      if (targets.some(t => !seen[t])) missing++;
    }
    return { builds, pairs: targets.length, repeated, missing, ownTarget, wrongCount, firstGets };
  }, builds);

  console.log('\n[every target comes once among the unrelated pairs]');
  {
    const r = await audit(2000);
    ok('one unrelated pair for each prime', r.wrongCount === 0, String(r.wrongCount));
    ok('no target is used twice (it was, in 14 of every 24 builds)', r.repeated === 0,
       r.repeated + ' of ' + r.builds + ' builds');
    ok('no target is left out', r.missing === 0, r.missing + ' of ' + r.builds + ' builds');
    ok('no prime gets its own target', r.ownTarget === 0, String(r.ownTarget));
    const shares = Object.keys(r.firstGets).map(k => r.firstGets[k] / r.builds);
    ok('the first prime meets each of the three other targets',
       Object.keys(r.firstGets).length === r.pairs - 1, JSON.stringify(r.firstGets));
    ok('and about equally often (each between 27% and 40%)',
       shares.every(x => x > 0.27 && x < 0.40), JSON.stringify(r.firstGets));
    console.log('     targets of the first prime over ' + r.builds + ' builds: ' + JSON.stringify(r.firstGets));
  }

  console.log('\n[the same holds for other numbers of pairs]');
  {
    const sets = {
      2: [['CAT', 'DOG'], ['SALT', 'PEPPER']],
      3: [['CAT', 'DOG'], ['SALT', 'PEPPER'], ['HOT', 'COLD']],
      6: [['CAT', 'DOG'], ['SALT', 'PEPPER'], ['HOT', 'COLD'], ['DAY', 'NIGHT'], ['LOCK', 'KEY'], ['SHOE', 'SOCK']]
    };
    const original = await p.evaluate(() => JSON.parse(JSON.stringify(window.Subliminal.builderStimuli)));
    for (const n of Object.keys(sets)) {
      await p.evaluate((list) => {
        window.Subliminal.builderStimuli = list.map(x => ({ prime: x[0], target: x[1], relation: 'related' }));
      }, sets[n]);
      const r = await audit(600);
      ok(n + ' pairs: every target once, never the own one',
         r.repeated === 0 && r.missing === 0 && r.ownTarget === 0 && r.wrongCount === 0,
         JSON.stringify(r));
    }
    await p.evaluate((list) => { window.Subliminal.builderStimuli = list; }, original);
  }

  console.log('\n[so a whole run shows every word target equally often in both conditions]');
  {
    const r = await p.evaluate(() => {
      const S = window.Subliminal;
      let uneven = 0, runs = 200, perTarget = null, total = 0;
      for (let i = 0; i < runs; i++) {
        const trials = S.generateTrials().filter(t => t.trialType === 'main');
        total = trials.length;
        const count = {};
        trials.forEach(t => {
          if (t.relation === 'nonword') return;
          count[t.target] = count[t.target] || { related: 0, unrelated: 0 };
          count[t.target][t.relation]++;
        });
        const values = Object.keys(count).map(k => count[k]);
        if (values.some(c => c.related !== c.unrelated)) uneven++;
        perTarget = values[0];
      }
      return { runs, uneven, perTarget, total };
    });
    ok('the trial builder still makes a run', r.total > 0, String(r.total));
    ok('each target: as many unrelated trials as related ones, in every run',
       r.uneven === 0, r.uneven + ' of ' + r.runs + ' runs uneven');
    console.log('     a run has ' + r.total + ' trials; one target: ' + JSON.stringify(r.perTarget));
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
