// The ten lessons: teach/pack.html, the short addresses go/1 to go/10 on the slides, ?aim=later, and what a results screen may say about one run.
//
// WHAT THIS GUARDS (2027-01-01). The slides and worksheets of the ten lessons are printed and cannot be corrected afterwards: every short
// address in them has to lead to its experiment for good, and "?save=off" behind it has to arrive. A class that is told the aim before
// the run answers differently, so with ?aim=later no start screen may say it, and the results screen has to. And one person's run is not
// proof of an effect, so the sentences about it may not say so.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/lesson_pack.test.js
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { fileURLToPath } = require('url');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
const ROOT = INDEX.replace('index.html', ''), DIR = path.dirname(fileURLToPath(INDEX));
const file = name => fs.readFileSync(path.join(DIR, name), 'utf8');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  <<' + String(extra).slice(0, 300) + '>>' : '')); }
}
const wait = ms => new Promise(r => setTimeout(r, ms));

async function open(browser, address, width) {
  const p = await browser.newPage();
  p.errors = []; p.sent = 0;
  p.on('pageerror', e => p.errors.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => { if (/supabase\.(co|in)/.test(r.url())) p.sent++; /^(file|data|blob|about):/.test(r.url()) ? r.continue() : r.abort(); });
  await p.setViewport({ width: width || 1366, height: 850 });
  await p.evaluateOnNewDocument(() => { window.__PTBX_NO_TELEMETRY = true; window.alert = () => {}; });
  await p.goto(address, { waitUntil: 'load' }); await wait(450);
  return p;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new', args: ['--allow-file-access-from-files'], protocolTimeout: 25000
  });
  try {
    console.log('\n--- the short addresses on the slides ---');
    const GO = { 1: 'open=false-memory', 2: 'open=serial-position', 3: 'open=levels-of-processing', 4: 'open=framing', 5: 'open=anchoring',
      6: 'open=evaluative&aim=later', 7: 'open=affective&aim=later', 8: 'open=social&aim=later', 9: 'build/from-scratch.html?', 10: 'questionnaires/ipip-mini.html?' };
    await Promise.all(Object.entries(GO).map(async ([n, where]) => {
      const p = await open(browser, ROOT + 'go/' + n + '/index.html?save=off'), to = await p.evaluate(() => location.href);
      ok('go/' + n + ' leads to ' + where, to.includes(where) && to.includes('utm_source=lesson_pack') && to.endsWith('&save=off') && p.errors.length === 0, to + ' ' + p.errors);
      ok('go/' + n + ' is not for search engines', /<meta name="robots" content="noindex">/.test(file('go/' + n + '/index.html')));
      if (+n <= 8) ok('go/' + n + ': nothing is saved with save=off, and the introduction does not begin', await p.evaluate(() => PTA.savingIsOff() && !document.body.classList.contains('intro-on')) && p.sent === 0);
      await p.close();
    }));

    console.log('\n--- ?aim=later: the aim comes with the results ---');
    const TELLS = /priming|conditioning|attitude|valence|stereotype|association|unconscious|facilitat|inhibit/i;
    const AIM = { evaluative: 'EvaluativeConditioning', affective: 'Affective', social: 'Social', negative: 'NegativePriming', masked: 'MaskedLexical', syntactic: 'SyntacticPriming', repetition: 'RepetitionPriming' };
    await Promise.all(Object.entries(AIM).map(async ([key, name]) => {
      const p = await open(browser, INDEX + '?open=' + key + '&aim=later&save=off');
      const seen = await p.evaluate(k => { const b = document.getElementById(k + '-setup'); return b && b.offsetParent ? b.innerText : ''; }, key);
      ok(key + ': the start screen is there and does not say the aim', seen.length > 80 && !TELLS.test(seen) && /explained with your results/.test(seen), (seen.match(TELLS) || [''])[0] + ' | ' + seen.slice(0, 160));
      const r = await p.evaluate((k, n) => { let threw = ''; try { window[n].showResults(); } catch (e) { threw = e.message; } const b = document.querySelectorAll('#' + k + '-results .aim-explained'); return { threw, n: b.length, text: b.length ? b[0].textContent : '' }; }, key, name);
      if (!r.threw) ok(key + ': the results say what was measured, once', r.n === 1 && TELLS.test(r.text), JSON.stringify(r).slice(0, 200));
      const q = await open(browser, INDEX + '?open=' + key + '&save=off'), plain = await q.evaluate(k => document.getElementById(k + '-setup').innerText, key);
      ok(key + ': without the word in the address the start screen names the experiment as before', /priming|conditioning/i.test(plain) && !/explained with your results/.test(plain), plain.slice(0, 120));
      ok(key + ': no page errors', p.errors.length + q.errors.length === 0, p.errors.concat(q.errors)[0]);
      await p.close(); await q.close();
    }));

    console.log('\n--- one run is not proof ---');
    const home = await open(browser, INDEX + '?intro=0');
    const said = await home.evaluate(() => {
      const out = [], put = (w, f) => { try { out.push([w, f()]); } catch (e) { out.push([w, 'THREW ' + e.message]); } };
      for (const d of [-60, -11, -1, 0, 1, 11, 31, 51, 120]) {
        put('semantic ' + d, () => Semantic.generateExplanation(600, 600 + d, d)); put('number ' + d, () => NumberPriming.generateExplanation(d, 95));
        put('amp ' + d, () => AMP.generateInterpretation(d, null, null)); put('evaluative ' + d, () => EvaluativeConditioning.generateExplanation(4 + d / 40, 4, d / 40));
      }
      return out;
    });
    ok('every sentence speaks of this run and of a group', said.every(([, t]) => /^In this run/.test(t) && /average of a group/.test(t)), said.find(([, t]) => !/^In this run/.test(t) || !/average of a group/.test(t)));
    ok('no sentence claims proof', said.every(([, t]) => !/significant|robust|strong|demonstrat|confirm|prove/i.test(t)), said.find(([, t]) => /significant|robust|strong|demonstrat|confirm|prove/i.test(t)));
    await home.close();

    console.log('\n--- the page of the ten lessons ---');
    const p = await open(browser, ROOT + 'teach/pack.html');
    const d = await p.evaluate(() => ({
      local: [...document.querySelectorAll('a[href], img[src], link[rel=stylesheet]')].map(a => a.getAttribute('href') || a.getAttribute('src')).filter(h => !/^(https?:|#|mailto:)/.test(h)),
      shop: [...document.querySelectorAll('a[href*="gumroad"]')].map(a => a.href), buy: [...document.querySelectorAll('a[href*="gumroad"]')].map(a => a.textContent), about: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent),
      rows: document.querySelectorAll('.teach-table tbody tr').length, picture: document.querySelector('.pack-picture').naturalWidth, starts: [...document.querySelectorAll('.teach-table a')].map(a => a.getAttribute('href')), waves: document.querySelectorAll('.animated-background svg.wave').length, text: document.body.innerText
    }));
    ok('every link and picture of the site is there', d.local.every(h => fs.existsSync(path.join(DIR, 'teach', h.split(/[?#]/)[0]))), d.local.find(h => !fs.existsSync(path.join(DIR, 'teach', h.split(/[?#]/)[0]))));
    ok('ten lessons, each opens the experiment of its short address', d.rows === 10 && d.starts.length === 10 && d.starts.every((h, i) => h.includes(GO[i + 1].replace(/\?$/, ''))), d.starts);
    ok('the button leads to the shop, and the price is the same everywhere', d.shop.length === 2 && d.shop.every(h => h === 'https://shirsivron.gumroad.com/l/ten-psychology-lessons?wanted=true') && d.buy.every(t => t === 'Get all ten, 5 dollars') && d.about.offers.price === '5.00' && d.about.offers.priceCurrency === 'USD', d.shop.concat(d.buy));
    ok('it says what stays free, and whose trade marks are not ours', /stay free/.test(d.text) && /College Board/.test(d.text) && /International Baccalaureate/.test(d.text));
    ok('the picture and the waves are there', d.picture === 1280 && d.waves === 3, d.picture + ' ' + d.waves);
    ok('the background is the one of the other pages', (h => h(file('teach/pack.html')) === h(file('teach/index.html')))(h => h.slice(h.indexOf('<div class="animated-background">'), h.indexOf('<main')).replace(/\s+/g, ' ').trim()));
    ok('no page errors', p.errors.length === 0, p.errors[0]);
    await p.setViewport({ width: 390, height: 800 }); await wait(200);
    ok('it fits a narrow phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.close();
    const zip = fs.readFileSync(path.join(DIR, 'teach/pack/Free_lesson_False_memory.zip')), names = zip.toString('latin1');
    ok('the free lesson has all its files', ['_slides.pptx', '_worksheet.docx', '_worksheet.pdf', '_teacher_guide.docx', '_teacher_guide.pdf', 'Class_results.xlsx'].every(n => names.includes(n)));
    ok('only the free lesson is on the site', !/Serial_position|Anchoring|Decision_framing/.test(names) && fs.readdirSync(path.join(DIR, 'teach/pack')).every(f => /False_memory|ten_lessons\.png|thumbnail\.png/.test(f)), fs.readdirSync(path.join(DIR, 'teach/pack')));
    ok('the page for teachers, the site map and the plain text lead to it', /href="pack\.html"/.test(file('teach/index.html')) && /teach\/pack\.html/.test(file('sitemap.xml')) && /teach\/pack\.html/.test(file('llms.txt')));

    console.log('\n--- what is not part of the free licence ---');
    ok('the licence says that Danit is not in it', /NOT covered by the licence above: Danit/.test(file('LICENSE')) && /Danit/.test(file('README.md')));
    for (const f of ['js/danit_fab.js', 'js/danit_hello_fab.js', 'js/intro_fab.js', 'js/page_hands_fab.js', 'css/intro.css']) {
      const t = file(f); ok(f + ' says so itself', /^\/\* \(c\) 2026-2027 Shir Sivroni\. All rights reserved/.test(t) && t.split('\n').length < 5, t.slice(0, 80));
    }
  } catch (e) { fail++; console.log('  FAIL the run broke: ' + e.message); }
  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
