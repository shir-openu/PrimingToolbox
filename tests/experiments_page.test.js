// The page with all experiments (experiments.html) and its plain-text twin (llms.txt) say what the site really has.
//
// WHAT THIS GUARDS (2027-01-01). People ask an AI chat or a search engine for an experiment, and these two files answer. An experiment
// that is added, renamed or removed would leave them wrong in silence. So their lists are compared with the chooser of the front page, the
// numbers in their sentences with the experiments themselves, every link of this site with a file, and the page with a narrow phone.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/experiments_page.test.js
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { fileURLToPath } = require('url');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
const ROOT = INDEX.replace('index.html', '');
const WEB = 'https://shir-openu.github.io/PrimingToolbox/';
const file = name => fs.readFileSync(path.join(path.dirname(fileURLToPath(INDEX)), name), 'utf8');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}
const same = (a, b) => [...a].sort().join() === [...b].sort().join();

async function open(browser, address, width) {
  const p = await browser.newPage();
  p.errors = [];
  p.on('pageerror', e => p.errors.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => /supabase\.(co|in)|workers\.dev|vercel\.app|beacon\.js/.test(r.url()) ? r.abort() : r.continue());
  if (width) await p.setViewport({ width, height: 800 });
  await p.evaluateOnNewDocument(() => { window.__PTBX_NO_TELEMETRY = true; window.alert = () => {}; });
  await p.goto(address, { waitUntil: 'load' });
  return p;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new', args: ['--allow-file-access-from-files'], protocolTimeout: 25000
  });
  try {
    const site = await open(browser, INDEX);
    await new Promise(r => setTimeout(r, 500));
    const real = await site.evaluate(() => {
      Stroop.state.lang1 = 'en'; Stroop.state.lang2 = 'none';
      return {
        types: [...document.getElementById('experimentSelect').options].map(o => o.value).filter(Boolean),
        chooser: experimentCatalog().map(e => e.type),
        stroop: Stroop.generateTrials().length,
        masked: MaskedLexical.timing.prime_ms,
        about: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)),
        text: document.querySelector('link[rel=alternate][href="llms.txt"]') !== null
      };
    });
    ok('the chooser and the list of types agree', same(real.types, real.chooser), real.types.length + ' / ' + real.chooser.length);
    ok('the front page says in its head what the site is, once', real.about.length === 1 && real.about[0].isAccessibleForFree === true && real.about[0].url === WEB);
    ok('the front page points to the plain text', real.text);

    const page = await open(browser, ROOT + 'experiments.html');
    const P = await page.evaluate(() => ({
      links: [...document.querySelectorAll('main a')].map(a => a.getAttribute('href')),
      title: document.querySelector('h1').textContent,
      words: document.querySelector('main').innerText,
      data: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)
    }));
    const opened = P.links.filter(h => h.startsWith('index.html?open=')).map(h => h.split('=')[1]);
    ok('every experiment is on the page, and nothing else', same(opened, real.types), opened.length + ' of ' + real.types.length);
    ok('the title gives their number', P.title.startsWith(real.types.length + ' '), P.title);
    const list = P.data['@graph'].find(x => x['@type'] === 'ItemList');
    ok('the list for machines has the same experiments', list.numberOfItems === real.types.length && same(list.itemListElement.map(x => x.url.split('?open=')[1]), real.types));
    ok('the questions for machines are the questions of the page', P.data['@graph'].find(x => x['@type'] === 'FAQPage').mainEntity.every(q => P.words.includes(q.name)));
    ok('the number of Stroop trials is right', P.words.includes(real.stroop + ' trials'), String(real.stroop));
    ok('a twentieth of a second is the time of the hidden word', Math.abs(real.masked - 50) <= 5, String(real.masked));
    const lost = P.links.filter(h => !/^https?:/.test(h)).map(h => h.split(/[?#]/)[0]).filter(h => h && !fs.existsSync(path.join(path.dirname(fileURLToPath(INDEX)), h)));
    ok('every link of the page leads to a file', lost.length === 0, lost.join());
    ok('no error on the page', page.errors.length === 0, page.errors.join(' | '));

    const text = file('llms.txt');
    ok('the plain text has the same experiments', same([...text.matchAll(/\?open=([a-z-]+)\)/g)].map(m => m[1]), real.types));
    const gone = [...text.matchAll(/\((https:\/\/shir-openu\.github\.io\/PrimingToolbox\/[^)]*)\)/g)].map(m => m[1].slice(WEB.length).split(/[?#]/)[0])
      .filter(h => h && !fs.existsSync(path.join(path.dirname(fileURLToPath(INDEX)), h.endsWith('/') ? h + 'index.html' : h)));
    ok('every link of the plain text leads to a file', gone.length === 0, gone.join());
    ok('the site map has the page', file('sitemap.xml').includes(WEB + 'experiments.html'));

    const phone = await open(browser, ROOT + 'experiments.html', 375);
    const wide = await phone.evaluate(() => document.documentElement.scrollWidth);
    ok('nothing sticks out on a phone', wide <= 375, String(wide));
  } finally { await browser.close(); }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERROR ' + e); process.exit(1); });
