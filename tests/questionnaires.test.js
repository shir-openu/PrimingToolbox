// PREVIOUS VERSION ON GITHUB: https://github.com/shir-openu/PrimingToolbox/blob/before-waves-2027-01-01/tests/questionnaires.test.js
// The library of questionnaires: every questionnaire can be found, filled in and scored as its authors say, nothing is sent,
// and no text stands here that its owner does not allow.
//
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/questionnaires.test.js
const puppeteer = require('puppeteer'), fs = require('fs'), path = require('path');

const ROOT = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/', FOLDER = path.join(require('url').fileURLToPath(ROOT), 'questionnaires', 'data');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + String(extra).slice(0, 600) + '>>' : '')); }
}
const nap = ms => new Promise(f => setTimeout(f, ms)), json = f => JSON.parse(fs.readFileSync(path.join(FOLDER, f), 'utf8'));

console.log('\n=== the data ===');
const index = json('index.json'), bank = json('bank.json').items, full = index.list.filter(r => r.kind !== 'scale' && !r.link), links = index.list.filter(r => r.link), scales = index.list.filter(r => r.kind === 'scale');
ok('hundreds of questionnaires, all with a topic of the list', index.list.length > 250 && index.list.every(r => r.t.length && r.t.every(t => index.topics.some(x => x[0] === t))), index.list.length);
ok('every name stands once', new Set(index.list.map(r => r.id)).size === index.list.length);
const bad = [];
for (const r of full) {
  const q = json('q/' + r.id + '.json'), N = q.items.map(i => i.n), scored = new Set(q.scales.flatMap(s => s.items));
  if (!q.items.length || new Set(N).size !== N.length || q.items.some(i => !i.text || !(i.options || q.options || []).length)) bad.push(r.id + ': an item without text, number or answers');
  if (!q.scales.length || q.scales.some(s => s.items.some(n => !N.includes(n)))) bad.push(r.id + ': a scale without its items');
  for (const i of q.items) { if (i.scored === false && scored.has(i.n)) bad.push(r.id + ': item ' + i.n + ' is not scored and stands in a scale'); const o = i.options || q.options; if (o.some((x, k) => k && typeof x[1] !== 'number')) bad.push(r.id + ': answers without numbers'); }
  for (const s of q.scales) {            // the smallest and the largest result that can come out are the ones that are written
    const ends = s.items.map(n => { const i = q.items.find(x => x.n === n), v = (i.options || q.options).map(x => x[1]); return [Math.min(...v), Math.max(...v)]; }), lo = ends.reduce((a, e) => a + e[0], 0), hi = ends.reduce((a, e) => a + e[1], 0), k = (s.how === 'mean' ? 1 / s.items.length : 1) * (s.times || 1);
    if (Math.abs(lo * k - s.min) > .011 || Math.abs(hi * k - s.max) > .011) bad.push(r.id + ': ' + s.name + ' ' + s.min + '-' + s.max + ', counted ' + lo * k + '-' + hi * k);
  }
  for (const b of q.bands || []) if (b.from > b.to) bad.push(r.id + ': bands');
  if (!q.licence || !'AB'.includes(q.licence.class) || !q.licence.quote || !/^https?:/.test(q.licence.url) || !q.credit || q.licence.class === 'B' && !q.licence.conditions) bad.push(r.id + ': the permission is not complete');
}
ok('every questionnaire is complete: texts, answers, scales with their smallest and largest result, permission of the owner', !bad.length, bad.join('; '));
ok('what its owner does not allow stands here only as a link', links.every(r => /^https?:/.test(r.link) && r.why && !fs.existsSync(path.join(FOLDER, 'q', r.id + '.json'))) && links.length > 2, links.map(r => r.id).join());
const page = r => fs.readFileSync(path.join(FOLDER, '..', r.id + '.html'), 'utf8'), plainText = h => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '\n').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), noPage = full.filter(r => { const h = page(r), t = plainText(h), q = json('q/' + r.id + '.json'); return !h.includes('/questionnaires/' + r.id + '.html">') || !h.includes('data-id="' + r.id + '"') || q.items.some(i => !t.includes(i.text)) || q.scales.some(x => !t.includes(x.name)) || (q.bands || []).some(b => !t.includes(b.word)); });
ok('every one of them has a page of its own, with all its questions and its key for whoever reads without a program', !noPage.length, noPage.map(r => r.id).join());
const front = fs.readFileSync(path.join(FOLDER, '..', 'index.html'), 'utf8'); ok('the first page holds them all as plain links', full.every(r => front.includes('<a href="' + r.id + '.html">')) && links.every(r => front.includes('href="' + r.link.replace(/&/g, '&amp;') + '"')));
{ // the waves of the front page lie behind every page (Shir, 2027-01-01: "very important")
  const site = path.join(FOLDER, '..', '..'), waves = h => { const a = h.indexOf('<div class="animated-background">'), b = h.indexOf('<main'); return a < 0 ? '' : h.slice(a, b).replace(/\s+/g, ' ').trim(); };
  const here = fs.readdirSync(path.join(FOLDER, '..')).filter(f => /\.html$/.test(f)).map(f => 'questionnaires/' + f).concat('community.html'), model = waves(fs.readFileSync(path.join(site, 'teach/index.html'), 'utf8'));
  const without = here.filter(f => waves(fs.readFileSync(path.join(site, f), 'utf8')) !== model);
  ok('the waves of the front page lie behind every page', (model.match(/class="wave /g) || []).length === 3 && here.length > 30 && !without.length, without.join());
}
ok('no word of our own notes stands in the files of the site', full.every(r => !/SOURCES|CHECK|manager|_note/.test(fs.readFileSync(path.join(FOLDER, 'q', r.id + '.json'), 'utf8').replace(/Be an office manager/g, ''))));
ok('every public scale has its items in the pool', scales.every(r => r.v.every(v => { const s = json('ipip/' + v[0] + '.json')[v[1]]; return s && s.i.length === v[2] && s.i.every(x => bank[x >> 1]); })));
ok('the page is light: what comes with it is under 130 KB', fs.statSync(path.join(FOLDER, 'index.json')).size < 130000, fs.statSync(path.join(FOLDER, 'index.json')).size);

async function open(browser, link, size) {
  const p = await browser.newPage(); p.errors = []; p.out = [];
  p.on('pageerror', e => p.errors.push(String(e))); p.on('dialog', d => d.accept()); if (size) await p.setViewport({ width: size[0], height: size[1] });
  await p.setRequestInterception(true); p.on('request', r => { if (/^(file|data|blob):/.test(r.url())) return r.continue(); p.out.push(r.url()); r.abort(); });
  await p.goto(ROOT + 'questionnaires/' + link, { waitUntil: 'load' }); await nap(350); return p;
}
const search = (p, w) => p.evaluate(async w => { const i = document.getElementById('qs-ask'); i.value = w; i.dispatchEvent(new Event('input')); await new Promise(f => setTimeout(f, 330)); return [...document.querySelectorAll('.qs-card b')].map(b => b.textContent); }, w);
const answer = (p, pick) => p.evaluate(async pick => { const F = [...document.querySelectorAll('.qs-item')]; F.forEach((f, i) => { const o = f.querySelectorAll('input'), k = pick === 'last' ? o.length - 1 : pick === 'first' ? 0 : pick[i]; if (o[0].type === 'range') { o[0].value = pick === 'last' ? o[0].max : o[0].min; o[0].dispatchEvent(new Event('input')); } else o[k].click(); }); document.querySelector('.qs-form button[type=submit]').click(); await new Promise(f => setTimeout(f, 120)); return [...document.querySelectorAll('.qs-score')].map(s => [s.querySelector('b').textContent, s.querySelector('.qs-x').textContent, (s.querySelector('.qs-band') || {}).textContent]); }, pick);

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--allow-file-access-from-files'] });
  try {
    console.log('\n=== search ===');
    let p = await open(browser, 'index.html', [1280, 900]);
    for (const [w, first] of [['anxiety', /GAD-7/], ['self esteem', /Rosenberg|Self-Esteem/], ['rosenberg', /Rosenberg/], ['alcohol', /AUDIT/], ['depression', /PHQ-9/], ['HADS', /Hospital Anxiety/], ['beck', /Beck/], ['big five', /Big Five|TIPI/], ['PHQ', /PHQ-9/]]) { const L = await search(p, w); ok('"' + w + '" finds the right one first', L.length && first.test(L[0]), L.slice(0, 4).join(' | ')); }
    const top = await search(p, ''); ok('the page begins with questionnaires that can be filled in here', /PHQ-9/.test(top[0]) && await p.evaluate(() => ![...document.querySelectorAll('.qs-card')].slice(0, 20).some(c => /at its owner/.test(c.textContent))), top.slice(0, 3).join(' | '));
    ok('the cards take the place of the plain list, and lead to the pages', await p.evaluate(() => document.querySelectorAll('.qs-card').length === 24 && !document.querySelector('#qs-list ul') && /\/phq9\.html$/.test([...document.querySelectorAll('.qs-card')].find(c => /PHQ-9/.test(c.textContent)).href)));
    ok('a word that is nowhere gives no cards and a way to tell us', !(await search(p, 'xyzzy')).length && /tell us what is missing/.test(await p.evaluate(() => document.getElementById('qs-count').textContent)));
    await search(p, ''); const r = await p.evaluate(async () => { const set = async (i, v) => { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event('change')); await new Promise(f => setTimeout(f, 150)); return document.getElementById('qs-count').textContent; }; return { all: document.getElementById('qs-count').textContent, clinic: await set('qs-use', 'clinic'), five: await set('qs-most', '5') }; });
    ok('the choices make the list shorter', parseInt(r.all) > parseInt(r.clinic) && parseInt(r.clinic) >= parseInt(r.five || '0'), JSON.stringify(r));
    ok('nothing left the computer except the counter of visits', p.out.every(u => /beacon\.js/.test(u)), p.out.join(' ')); ok('no script errors', !p.errors.length, p.errors.join(' | ')); await p.close();

    /* the public network is slow: what somebody types before the list arrives must not be lost (found on the live page, 2027-01-01) */
    p = await browser.newPage(); await p.setRequestInterception(true); p.on('request', r => { const u = r.url(); if (/^https?:/.test(u)) return r.abort(); if (/data\/index\.json/.test(u)) return void setTimeout(() => r.continue(), 700); r.continue(); });
    await p.goto(ROOT + 'questionnaires/index.html', { waitUntil: 'domcontentloaded' }); await p.evaluate(() => { document.getElementById('qs-ask').value = 'anxiety'; });
    const early2 = await p.evaluate(async () => { const before = document.getElementById('qs-count').textContent; await new Promise(f => setTimeout(f, 1500)); return [before, document.getElementById('qs-ask').value, document.getElementById('qs-count').textContent, document.querySelector('.qs-card b').textContent]; });
    ok('a word typed before the list arrives stays, and is searched', early2[0] === '' && early2[1] === 'anxiety' && /GAD-7/.test(early2[3]) && !/388/.test(early2[2]), JSON.stringify(early2)); await p.close();

    console.log('\n=== filling in and scoring ===');
    p = await open(browser, 'index.html?q=phq9');
    const early = await p.evaluate(async () => { document.querySelector('.qs-form button[type=submit]').click(); await new Promise(f => setTimeout(f, 60)); return [document.querySelector('.qs-left').textContent, document.querySelector('.qs-result').hidden]; });
    ok('with open questions there is no result', /still open/.test(early[0]) && early[1] === true, early.join());
    let s = await answer(p, [1, 1, 1, 1, 1, 1, 1, 0, 0, 0]); ok('PHQ-9: seven times "several days" is 7, mild', s[0][1] === '7' && /mild/.test(s[0][2]), JSON.stringify(s));
    ok('no word about a helpline without a reason', !(await p.evaluate(() => !!document.querySelector('.qs-alert'))));
    s = await answer(p, 'last'); ok('PHQ-9: the largest is 27, severe; the tenth question does not count', s[0][1] === '27' && /severe/.test(s[0][2]), JSON.stringify(s));
    ok('who marks thoughts of hurting oneself gets a helpline at once', await p.evaluate(() => /findahelpline\.com/.test((document.querySelector('.qs-alert a') || {}).href)));
    const csv = await p.evaluate(async () => { let t = ''; const U = URL.createObjectURL; URL.createObjectURL = b => { b.text().then(x => { t = x; }); return U.call(URL, b); }; [...document.querySelectorAll('.qs-result button')].find(b => b.textContent === 'Download the answers').click(); await new Promise(f => setTimeout(f, 100)); return t; });
    ok('the file holds every question with its answer, and the score', csv.split('\r\n').length === 12 && /"score","[^"]+","[^"]*severe[^"]*","27"/.test(csv), csv.slice(-200)); await p.close();
    p = await open(browser, 'index.html?q=rses'); s = await answer(p, 'first'); const s2 = await answer(p, 'last'); ok('Rosenberg: half of the items are reversed, so the same answer everywhere is the middle', s[0][1] === s2[0][1] && +s[0][1] > 0, JSON.stringify([s, s2])); await p.close();
    for (const [id, pick, want] of [['sus', 'last', '50'], ['sus', [4, 0, 4, 0, 4, 0, 4, 0, 4, 0], '100'], ['who5', 'first', '25,100'], ['nasatlx', 'last', '100'], ['asrs6', 'last', '6'], ['audit', 'last', '40'], ['gds15', 'first', '10'], ['k10', 'first', '40,24'], ['scssf', 'last', '3,5,1,5,1,5,1'], ['mspss', 'last', '7,7,7,7'], ['mspss', [0, 0, 6, 6, 0, 3, 3, 6, 3, 0, 6, 3], '4,7,4,1']]) { p = await open(browser, 'index.html?q=' + id); s = await answer(p, pick); ok(id + ': scored as its authors say, ' + want, s.map(x => x[1]).join() === want, JSON.stringify(s)); await p.close(); }
    p = await open(browser, 'index.html?q=phq15'); const w4 = await p.evaluate(async () => { [...document.querySelectorAll('.qs-item')].forEach((f, i) => { if (i !== 3) f.querySelectorAll('input')[1].click(); }); document.querySelector('.qs-form button[type=submit]').click(); await new Promise(f => setTimeout(f, 120)); return (document.querySelector('.qs-x') || {}).textContent; }); ok('the question for women only may stay open', w4 === '14', w4); await p.close();
    const words = (p, pick) => answer(p, pick).then(() => p.evaluate(() => [...document.querySelectorAll('.qs-score')].map(r => r.textContent)));
    for (const [pick, want] of [[[2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1], /2\.92.*low support/], [[2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2], /3.*moderate support/], [[4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5], /5\.08.*high support/]]) { p = await open(browser, 'mspss.html'); const w = await words(p, pick); ok('an average just beside the border gets a word: ' + want.source, want.test(w.find(x => /Total/.test(x)) || ''), JSON.stringify(w)); await p.close(); }
    p = await open(browser, 'index.html?q=nasatlx'); const t0 = await p.evaluate(() => { document.querySelector('.qs-form button[type=submit]').click(); return [document.querySelector('.qs-left').textContent, document.querySelector('.qs-result').hidden]; }); ok('a line that nobody touched is an open question', /6 questions are still open/.test(t0[0]) && t0[1], t0.join()); await p.close();
    p = await open(browser, 'index.html?q=ipip-bfm50'); s = await answer(p, 'last'); ok('Big Five, 50 items: five results, each between 10 and 50', s.length === 5 && s.every(x => +x[1] >= 10 && +x[1] <= 50) && s[0][0] === 'Extraversion' && s[0][1] === '30', JSON.stringify(s)); await p.close();
    for (const r of full) { p = await open(browser, r.id + '.html'); const a = await answer(p, 'last'), b = json('q/' + r.id + '.json'), fine = a.length === b.scales.length && a.every((x, i) => +x[1] >= b.scales[i].min - .011 && +x[1] <= b.scales[i].max + .011) && !p.errors.length; if (!fine) ok(r.id + ' can be filled in', false, JSON.stringify(a) + p.errors.join()); await p.close(); } ok('all ' + full.length + ' questionnaires can be filled in to the end', true);

    console.log('\n=== a link for participants, and a card that is only a link ===');
    p = await open(browser, 'index.html?q=gad7&for=participant&result=off'); await answer(p, 'last'); const g = await p.evaluate(() => ({ text: document.querySelector('.qs-result').innerText, title: document.querySelector('#qs-one h1').textContent, bar: document.querySelector('.teach-bar').getClientRects().length })); ok('the participant sees no score, no name of the test and no way out', !/from 0 to/.test(g.text) && g.title === 'Questionnaire' && !g.bar, JSON.stringify(g)); await p.close();
    p = await open(browser, 'index.html?q=' + links[0].id); const l = await p.evaluate(() => ({ items: document.querySelectorAll('.qs-item').length, a: document.querySelector('#qs-one a.btn').href, free: document.querySelectorAll('.qs-cards .qs-card').length })); ok('it leads to the owner and offers free ones on the same topic', !l.items && l.a === links[0].link && l.free > 0, JSON.stringify(l)); await p.close();

    console.log('\n=== make your own ===');
    p = await open(browser, 'make.html'); const u = await p.evaluate(async () => { const wait = ms => new Promise(f => setTimeout(f, ms)), $ = i => document.getElementById(i), set = (i, v, t) => { $(i).value = v; $(i).dispatchEvent(new Event(t || 'input')); }; navigator.clipboard.writeText = async () => {};
      const off = $('mk-copy').disabled; set('mk-title', 'How do you learn?'); set('mk-topic', 'thinking', 'change'); $('mk-scale').value = [...$('mk-scale').options].find(o => o.text === 'Curiosity').value; $('mk-many').value = '4'; $('mk-add').click(); await wait(250); set('mk-own', 'I read before the lesson.\n(-) I leave everything to the last day. <b>x</b>'); set('mk-answers', 'agree7', 'change'); await wait(300); $('mk-copy').click(); await wait(200); return { off, link: window.madeLink, seen: document.querySelectorAll('#mk-see .qs-item').length }; });
    ok('nothing can be copied before there is a question; then it shows all six', u.off && u.seen === 6 && /#m=/.test(u.link), JSON.stringify(u)); await p.close();
    p = await open(browser, u.link.slice(u.link.indexOf('index.html'))); s = await answer(p, 'last'); const m = await p.evaluate(() => ({ h: document.querySelector('#qs-one h1').textContent, t: [...document.querySelectorAll('legend')].map(x => x.textContent), b: document.querySelectorAll('legend b').length, say: document.querySelector('.qs-say').textContent, o: document.querySelectorAll('.qs-item')[0].querySelectorAll('input').length }));
    ok('the link alone holds the whole questionnaire: name, words, answers, reversed questions', m.h === 'How do you learn?' && m.t.length === 6 && m.o === 7 && m.b === 0 && m.t.some(t => /<b>x<\/b>/.test(t)) && s.length === 2 && s[0][1] === '16' && s[1][1] === '8', JSON.stringify([m, s])); await p.close();
    p = await open(browser, 'index.html#m=broken'); ok('a broken link says so', /not complete/.test(await p.evaluate(() => document.querySelector('#qs-one h1').textContent)) && !p.errors.length, p.errors.join()); await p.close();
    for (const a of ['index.html', 'index.html?q=phq9', 'make.html']) { p = await open(browser, a, [390, 844]); ok('on a phone nothing is wider than the window: ' + a, await p.evaluate(() => document.documentElement.scrollWidth) <= 390); await p.close(); }
  } finally { await browser.close(); }
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e); process.exit(1); });
