// PREVIOUS VERSION ON GITHUB: https://github.com/shir-openu/PrimingToolbox/blob/before-waves-2027-01-01/tests/class_pages.test.js
// The pages for teachers (teach/) say what the experiments really do.
//
// WHAT THIS GUARDS (2026-12-28). A lesson page tells a teacher how many trials there are, which keys to press
// and which two numbers to copy from the results screen. When an experiment is changed, the page goes wrong in
// silence and thirty students look for a number that is not there. So every such statement is compared here
// with the experiment itself. Also: every link leads somewhere, the class link can be asked to save nothing,
// the worksheet prints alone, and nothing sticks out on a phone.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/class_pages.test.js
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { fileURLToPath } = require('url');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
const ROOT = INDEX.replace('index.html', '');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

async function open(browser, address, width) {
  const p = await browser.newPage();
  p.errors = [];
  p.outside = [];
  p.on('pageerror', e => p.errors.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => {
    if (/^(file|data|blob):/.test(r.url())) return r.continue();
    p.outside.push(new URL(r.url()).hostname + new URL(r.url()).pathname);
    if (/supabase\.(co|in)|workers\.dev|beacon\.js/.test(r.url())) return r.abort();
    r.continue();
  });
  if (width) await p.setViewport({ width, height: 800 });
  await p.evaluateOnNewDocument(() => { window.__PTBX_NO_TELEMETRY = true; window.alert = () => {}; });
  await p.goto(address, { waitUntil: 'load' });
  return p;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new', args: ['--allow-file-access-from-files']
  });

  // ---- the experiments as they are
  const site = await open(browser, INDEX);
  await new Promise(r => setTimeout(r, 500));
  const real = await site.evaluate(() => {
    const out = {};
    Stroop.state.lang1 = 'en'; Stroop.state.lang2 = 'none';
    out.stroop = { trials: Stroop.generateTrials().length, keys: Object.values(Stroop.data.colors).map(c => c.keys[0].toUpperCase()).sort().join('') };
    out.semantic = { trials: Semantic.generateTrials().length, prime: Semantic.timing.primeDuration, keys: Object.values(Semantic.responseKeys).join(),
                     words: [Semantic.data.relatedPairs, Semantic.data.unrelatedPairs].map(l => l.map(p => p.target).sort().join()),
                     lock: Semantic.data.unrelatedPairs.some(p => p.prime === 'LOCK' && p.target === 'NURSE'),
                     doctor: Semantic.data.relatedPairs.some(p => p.prime === 'DOCTOR' && p.target === 'NURSE') };
    const M = MaskedLexical;
    out.masked = { trials: M.buildTrials(false).length, practice: M.practiceTrials, prime: M.timing.prime_ms, keys: M.responseKeys.word + M.responseKeys.nonword,
                   each: M.buildTrials(false).filter(t => t.condition === 'repetition').length, words: M.data.words.join(), passes: M.spec().repetitions.max,
                   range: M.spec().timingFields.filter(f => f.key === 'prime_ms').map(f => f.min + '-' + f.max).join() };
    const R = RepetitionPriming;
    R.buildLists();
    out.fragments = { rated: R.state.studyList.length, tested: R.state.testList.length, elephant: R.data.items.some(i => i.fragment === 'E _ E _ H A N T') };
    return out;
  });
  const source = fs.readdirSync(path.join(fileURLToPath(ROOT), 'js')).filter(f => /\.js$/.test(f) && !/OLD/.test(f))
    .map(f => fs.readFileSync(path.join(fileURLToPath(ROOT), 'js', f), 'utf8')).join('\n') + fs.readFileSync(fileURLToPath(INDEX), 'utf8');
  await site.close();

  const T = {};
  const pages = ['teach/index.html', 'teach/stroop.html', 'teach/semantic-priming.html', 'teach/masked-priming.html', 'teach/word-fragments.html', 'what-is-saved.html'];
  const links = new Set();
  for (const name of pages) {
    console.log('\n=== ' + name + ' ===');
    for (const width of [1200, 390]) {
      const p = await open(browser, ROOT + name, width);
      const r = await p.evaluate(() => ({
        text: document.querySelector('main').innerText + Array.from(document.querySelectorAll('details p')).map(e => e.textContent).join(' '),
        wide: document.documentElement.scrollWidth - window.innerWidth,
        out: Array.from(document.querySelectorAll('main *')).filter(e => e.getBoundingClientRect().right > window.innerWidth + 1).length,
        links: Array.from(document.querySelectorAll('a[href]')).map(a => a.href),
        title: document.title, desc: (document.querySelector('meta[name=description]') || {}).content || '',
        canonical: (document.querySelector('link[rel=canonical]') || {}).href, h1: document.querySelectorAll('h1').length,
        data: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@type']
      }));
      ok('nothing sticks out at ' + width + ' px', r.wide <= 0 && r.out === 0, r.wide + ' ' + r.out);
      if (width === 1200) {
        T[name] = r.text;
        r.links.forEach(l => links.add(l));
        ok('it can be found: a title, a description, one heading, its own address',
           r.title.length > 20 && r.desc.length > 60 && r.h1 === 1 && r.canonical.endsWith(name.replace('index.html', '')) && !!r.data, JSON.stringify([r.title, r.canonical]));
        ok('no script errors, and nothing is loaded from elsewhere but the counter', p.errors.length === 0 && p.outside.every(o => /\/beacon\.js$/.test(o)), p.errors.concat(p.outside).join(' | '));
      }
      await p.close();
    }
  }

  console.log('\n=== every link leads somewhere ===');
  for (const l of links) {
    if (!/^file:/.test(l)) continue;
    const u = new URL(l), file = fileURLToPath(u.origin === 'null' ? u.href.split(/[?#]/)[0] : u.href);
    let there = fs.existsSync(file);
    if (there && u.hash) there = fs.readFileSync(file, 'utf8').includes('id="' + u.hash.slice(1) + '"');
    const type = u.searchParams.get('open') || u.searchParams.get('edit');
    if (there && type) there = fs.readFileSync(file, 'utf8').includes('<option value="' + type + '"');
    ok(path.basename(file) + u.search + u.hash, there);
  }

  console.log('\n=== what the pages say, and what the experiments do ===');
  const s = T['teach/stroop.html'], m = T['teach/semantic-priming.html'], k = T['teach/masked-priming.html'], w = T['teach/word-fragments.html'];
  const quoted = (text, list) => list.every(q => text.includes(q) && source.includes(q));
  ok('Stroop: the number of trials (' + real.stroop.trials + ') and the keys', s.includes(real.stroop.trials + ' trials') && real.stroop.keys === 'BGRY' && /R, G, B or Y/.test(s), JSON.stringify(real.stroop));
  ok('Stroop: the names on the results screen and in the builder', quoted(s, ['Word matches the ink', 'Word names another color']) && /<option value="none">None/.test(source) && /choose "None"/.test(s));
  ok('word pairs: ' + real.semantic.trials + ' trials, a fifth of a second, the arrow keys',
     m.includes(real.semantic.trials + ' trials') && real.semantic.prime === 200 && /fifth of a second/.test(m) && real.semantic.keys === 'arrowright,arrowleft' && /right arrow for a word, left arrow for a nonword/.test(m), JSON.stringify(real.semantic.keys));
  ok('word pairs: the two examples are in the list, and the same words are answered in both conditions', real.semantic.lock && real.semantic.doctor && real.semantic.words[0] === real.semantic.words[1]);
  ok('word pairs: the names on the results screen', quoted(m, ['Related Pairs', 'Unrelated Pairs', 'Prime check']));
  ok('masked: ' + real.masked.trials + ' trials after ' + real.masked.practice + ', ' + real.masked.prime + ' ms, J and F, six trials in each average',
     k.includes(real.masked.trials + ' trials after ' + real.masked.practice + ' for practice') && real.masked.prime === 50 && /twentieth of a second/.test(k) &&
     real.masked.keys === 'JF' && /J for a word, F for a nonword/.test(k) && real.masked.each === 6 && /rests on six trials/.test(k), JSON.stringify(real.masked));
  ok('masked: the words of the example, the builder\'s range and its passes', /TABLE/.test(real.masked.words) && /RIVER/.test(real.masked.words) && real.masked.range === '10-500' && real.masked.passes === 5 && /up to five times/.test(k), JSON.stringify(real.masked));
  ok('masked: the names on the results screen', quoted(k, ['repetition prime', 'unrelated prime', 'Prime check', 'Passes through the item set']));
  ok('fragments: ' + real.fragments.rated + ' words rated, ' + real.fragments.tested + ' completed, and the example', w.includes(real.fragments.rated + ' words to rate, ' + real.fragments.tested + ' fragments') && real.fragments.elephant, JSON.stringify(real.fragments));
  ok('fragments: the names on the results screen', quoted(w, ['studied words', 'never seen']) && /this is NOT priming/.test(source));

  console.log('\n=== the link for the class, and the worksheet ===');
  for (const name of pages.slice(1, 5)) {
    const p = await open(browser, ROOT + name);
    const r = await p.evaluate(() => {
      const box = document.getElementById('class-link'), off = document.getElementById('save-off'), run = document.querySelector('.teach-run a.btn');
      const before = [box.value, run.getAttribute('href')];
      off.click();
      const starts = Array.from(document.querySelectorAll('a[href*="?open="]')).map(a => a.getAttribute('href'));
      return { before, after: [box.value, run.getAttribute('href')], starts, all: starts.every(h => /&save=off$/.test(h)) };
    });
    ok(name + ': the link opens this experiment, and with the box ticked it saves nothing',
       r.before[0] === 'https://shir-openu.github.io/PrimingToolbox/' + r.before[1].replace('../index.html', '') &&
       r.after[0] === r.before[0] + '&save=off' && r.after[1] === r.before[1] + '&save=off', JSON.stringify(r));
    ok(name + ': the box counts for every link that starts an experiment (' + r.starts.length + ')', r.all, r.starts.join(' '));
    const said = await p.evaluate(async () => {
      const button = document.getElementById('copy-link'), out = [];
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) }, configurable: true });
      for (const works of [false, true]) {
        document.execCommand = () => works;
        button.click();
        await new Promise(r => setTimeout(r, 50));
        out.push(button.textContent);
      }
      return out;
    });
    ok(name + ': "Copied" is said only when it was copied', said.join() === 'Press Ctrl+C,Copied', said.join());
    await p.emulateMediaType('print');
    const seen = await p.evaluate(() => {
      const shown = q => Array.from(document.querySelectorAll(q)).filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').length;
      const all = [shown('.sheet'), shown('.teach > h2'), shown('.no-print'), shown('footer')];
      document.body.classList.add('only-sheet');
      return { all, alone: [shown('.sheet'), shown('.teach > h2'), shown('.teach > p')] };
    });
    ok(name + ': an ordinary print has the lesson, the button prints the worksheet alone', seen.all.join() .replace(/^1,[1-9]\d*,0,0$/, 'yes') === 'yes' && seen.alone.join() === '1,0,0', JSON.stringify(seen));
    const pdf = await p.pdf({ format: 'A4', margin: { top: '15mm', bottom: '15mm', left: '15mm', right: '15mm' } });
    const n = (Buffer.from(pdf).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    ok(name + ': the worksheet is one page of paper', n === 1, String(n));
    await p.close();
  }

  console.log('\n=== a text for other teachers ===');
  {
    const p = await open(browser, ROOT + 'teach/index.html', 1200);
    const r = await p.evaluate(async () => {
      const got = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async x => { got.push(x); } }, configurable: true });
      const t = document.getElementById('tell-text'), c = document.getElementById('tell-copy'), m = document.getElementById('tell-mail'); t.value += ' My own words.'; c.click(); await new Promise(f => setTimeout(f, 100));
      m.addEventListener('click', e => e.preventDefault()); m.click(); return { got, said: c.textContent, mail: decodeURIComponent(m.href), text: t.value };
    });
    ok('the text carries the link of the page with its mark, and a teacher may change it', /teach\/\?utm_source=teacher_share/.test(r.text) && r.got.join() === r.text && r.said === 'Copied', JSON.stringify(r).slice(0, 300));
    ok('the e-mail opens with the same text and without an address', r.mail.startsWith('mailto:?subject=') && r.mail.includes('My own words.'), r.mail.slice(0, 120));
    ok('no script errors', p.errors.length === 0, p.errors.join()); await p.close();
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
