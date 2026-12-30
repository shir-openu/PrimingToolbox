// The front page can be read on a phone, and nothing lies on top of its footer.
//
// WHAT THIS GUARDS (2026-12-30). The sidebar stood beside the cards at every width, so on a phone the title and
// the link for teachers began outside the screen. The timeline was pinned to the bottom of the window, on top of
// the footer, so the page about saved data could not be reached from there - on a desktop either.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/front_page_on_a_phone.test.js
const puppeteer = require('puppeteer');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

async function open(browser, width, height) {
  const p = await browser.newPage();
  await p.setRequestInterception(true);
  p.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.abort()));
  await p.setViewport({ width, height });
  await p.evaluateOnNewDocument(() => { window.__PTBX_NO_TELEMETRY = true; window.alert = () => {}; });
  await p.goto(INDEX, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 400));
  return p;
}

const look = p => p.evaluate(async () => {
  const box = q => { const r = document.querySelector(q).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
  const first = { h1: box('h1'), teachers: box('.main a[href="teach/index.html"]'), strip: box('.timeline-container'), card: box('.module-card') };
  const wide = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  window.scrollTo(0, document.documentElement.scrollHeight);
  await new Promise(r => setTimeout(r, 200));
  const links = Array.from(document.querySelectorAll('.site-footer a')).map(a => {
    const r = a.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === a;
  });
  const strip = box('.timeline-container'), last = Array.from(document.querySelectorAll('.module-card, .abcd-sidebar'))
    .map(c => c.getBoundingClientRect().bottom).sort((a, b) => b - a)[0];
  return { first, wide, links, covered: last > strip.top + 1, h: innerHeight };
});

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new', args: ['--allow-file-access-from-files']
  });

  for (const [w, h] of [[360, 740], [390, 844], [768, 1024], [1280, 720], [1920, 1080]]) {
    const p = await open(browser, w, h), r = await look(p), f = r.first, size = w + ' x ' + h;
    console.log('\n=== ' + size + ' ===');
    ok(size + ': the title, the link for teachers and the first card are inside the window',
       [f.h1, f.teachers, f.card].every(b => b.left >= 0 && b.right <= w + 1) && f.teachers.bottom < h, JSON.stringify(f));
    ok(size + ': the page is not wider than the window', r.wide <= w, String(r.wide));
    ok(size + ': the links of the footer can be pressed', r.links.length === 3 && r.links.every(Boolean), r.links.join());
    ok(size + ': at the end of the page the timeline covers no card', !r.covered);
    if (w > 760) ok(size + ': the timeline is at the bottom of the window from the start', Math.abs(f.strip.bottom - h) <= 1, JSON.stringify(f.strip));
    else ok(size + ': the timeline does not cover half of a phone', f.strip.top >= h, JSON.stringify(f.strip));
    await p.close();
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
