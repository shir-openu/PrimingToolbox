// The page "Community": one press is one vote, a message is saved without any number of the browser, and nothing that a
// stranger writes is shown to others before it was read.
//
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/community.test.js
const puppeteer = require('puppeteer');

const ROOT = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}
const nap = ms => new Promise(f => setTimeout(f, ms));
// two published messages, one with an answer, and something that wants to be a program
const PUBLISHED = { votes: { 'Flanker task': 12, 'Ebbinghaus illusion': 3 }, messages: [
  { id: 'a1', at: '2027-01-02', who: 'teacher', about: 'question', text: 'Can I use it in Spanish? <img src=x onerror="window.hacked=1">', answers: [{ at: '2027-01-03', name: 'Shir Sivroni', text: 'Yes, write your own words.' }] },
  { id: 'a2', at: '2027-01-01', who: 'student', about: 'idea', text: 'A dark and a light look', answers: [] }] };

async function open(browser, link, size, published) {
  const p = await browser.newPage(); p.errors = [];
  p.on('pageerror', e => p.errors.push(String(e))); p.on('dialog', d => d.accept());
  if (size) await p.setViewport({ width: size[0], height: size[1] });
  await p.setRequestInterception(true);
  p.on('request', r => {
    if (/messages\.json/.test(r.url())) return published ? r.respond({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(published) }) : r.abort();
    return /^(file|data|blob):/.test(r.url()) ? r.continue() : r.abort();
  });
  await p.goto(ROOT + link, { waitUntil: 'load' }); await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'load' }); await nap(300);      // as somebody who was never here
  await p.evaluate(() => {
    window.__rows = []; window.__works = true;
    PTA.supabase = { rpc: () => Promise.resolve({ data: false, error: null }), from: table => ({ insert: async row => { window.__rows.push([table, row]); return { error: window.__works ? null : { message: 'no way' } }; } }) };
  });
  return p;
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--allow-file-access-from-files'] });
  try {
    console.log('\n=== what everybody sees ===');
    let p = await open(browser, 'community.html', [1280, 900], PUBLISHED);
    let r = await p.evaluate(() => ({ votes: [...document.querySelectorAll('.cm-vote')].map(b => b.textContent), heads: [...document.querySelectorAll('.cm-head')].map(x => x.textContent), texts: [...document.querySelectorAll('.cm-text')].map(x => x.textContent), images: document.querySelectorAll('.cm-list img').length, hacked: window.hacked }));
    ok('the votes with their numbers, also for an experiment that somebody added', r.votes.length === 9 && r.votes[0] === 'Flanker task12' && r.votes[8] === 'Ebbinghaus illusion3' && r.votes[1] === 'Simon task', JSON.stringify(r.votes));
    ok('the messages with who, when and what about, never a name of a visitor', r.heads[0] === 'a teacher, 2 January 2027 \u00b7 A question' && r.heads[1] === 'Shir Sivroni, 3 January 2027', JSON.stringify(r.heads));
    ok('a text stays a text, never a program', r.images === 0 && r.hacked === undefined && /<img src=x/.test(r.texts[0]), r.texts[0]);

    console.log('\n=== one press is one vote ===');
    r = await p.evaluate(async () => {
      const b = () => [...document.querySelectorAll('.cm-vote')].find(x => x.textContent.startsWith('Simon task')), note = () => document.querySelector('#community .fb-state').textContent, wait = ms => new Promise(f => setTimeout(f, ms));
      __works = false; b().click(); await wait(60); const lost = [note(), b().className, localStorage.getItem('ptbx_votes_community')];
      __works = true; b().click(); await wait(60); b().click(); await wait(60); return { lost, note: note(), rows: __rows.length, row: __rows[1][1], table: __rows[1][0], pressed: b().getAttribute('aria-pressed') };
    });
    ok('when it does not arrive it says so and the vote is open again', /could not be sent/.test(r.lost[0]) && !/cm-mine/.test(r.lost[1]) && r.lost[2] === '[]', JSON.stringify(r.lost));
    ok('a vote is one row, and the second press sends nothing', r.rows === 2 && r.pressed === 'true' && /vote arrived/.test(r.note) && r.table === 'platform_events' && JSON.stringify(r.row.payload) === '{"kind":"vote","vote":"Simon task","where":"community"}', JSON.stringify(r));
    ok('with no number of the browser or the visit, and no address', r.row.event_type === 'feedback' && r.row.experimenter_key === 'feedback' && /^fb_/.test(r.row.session_id) && r.row.experimenter_email === null, JSON.stringify(r.row));

    console.log('\n=== a message ===');
    r = await p.evaluate(async () => {
      const wait = ms => new Promise(f => setTimeout(f, ms)), form = document.querySelector('.cm-write'), t = form.querySelector('textarea'), send = () => form.querySelector('button[type=submit]').click(), state = () => form.querySelector('.fb-state').textContent, out = {}; __rows.length = 0;
      send(); await wait(30); out.empty = [state(), __rows.length]; t.value = 'write to me: a.b@example.org'; send(); await wait(30); out.mail = [state(), __rows.length];
      form.querySelector('input[value=question]').click(); form.querySelector('input[value=researcher]').click(); t.value = '  How do I add a mask?  '; __works = false; send(); await wait(60); out.lost = [state(), t.value];
      __works = true; send(); await wait(60); out.sent = state(); out.row = __rows[1][1].payload; out.rows = __rows.length; out.mine = document.querySelector('.cm-waits').innerText.replace(/\s+/g, ' ');
      t.value = 'one more'; send(); await wait(30); out.fast = [state(), __rows.length];
      localStorage.removeItem('ptbx_mine_community_at'); form.querySelector('.cm-trap').value = 'http://buy.example'; t.value = 'buy this'; send(); await wait(60); out.robot = __rows.length; form.querySelector('.cm-trap').value = '';
      return out;
    });
    ok('empty: nothing is sent', /write something/.test(r.empty[0]) && r.empty[1] === 0, JSON.stringify(r.empty));
    ok('with an e-mail address: nothing is sent, and it says why', /leave out the e-mail/.test(r.mail[0]) && r.mail[1] === 0, JSON.stringify(r.mail));
    ok('when it does not arrive the words stay', /could not be sent/.test(r.lost[0]) && /mask/.test(r.lost[1]), JSON.stringify(r.lost));
    ok('a message is one row', r.rows === 2 && JSON.stringify(r.row) === '{"kind":"message","text":"How do I add a mask?","about":"question","who":"researcher","where":"community"}', JSON.stringify(r.row));
    ok('the writer sees it at once, marked as not public yet', /after we have read it/.test(r.sent) && /How do I add a mask\?/.test(r.mine) && /Only you see it/.test(r.mine), r.mine);
    ok('one message a minute', /a minute/.test(r.fast[0]) && r.fast[1] === 2, JSON.stringify(r.fast));
    ok('a program that fills in every place sends nothing', r.robot === 2, String(r.robot));

    console.log('\n=== an answer and a report ===');
    r = await p.evaluate(async () => {
      const wait = ms => new Promise(f => setTimeout(f, ms)), one = () => [...document.querySelectorAll('.cm-one:not(.cm-waits)')][0]; localStorage.removeItem('ptbx_mine_community_at'); __rows.length = 0;
      const press = (box, word) => [...box.querySelectorAll('.cm-do button')].find(b => b.textContent === word).click();
      press(one(), 'Answer'); await wait(30); const f = one().querySelector('.cm-write'); f.querySelector('textarea').value = 'I did it in Spanish, it works.'; f.querySelector('button[type=submit]').click(); await wait(80); const waits = one().querySelector('.cm-answer.cm-waits').innerText;
      const b = [...one().querySelectorAll('.cm-do button')].find(x => x.textContent === 'Report'); b.click(); await wait(60); return { rows: __rows.map(x => x[1].payload), waits, report: b.textContent };
    });
    ok('an answer carries the number of its message', JSON.stringify(r.rows[0]) === '{"kind":"answer","text":"I did it in Spanish, it works.","to":"a1","where":"community"}' && /only you see it/.test(r.waits), JSON.stringify(r));
    ok('a report carries it too', JSON.stringify(r.rows[1]) === '{"kind":"report","to":"a1","where":"community"}' && /Reported/.test(r.report), JSON.stringify(r.rows[1]));
    ok('no script errors', p.errors.length === 0, p.errors.join(' | ')); await p.close();

    console.log('\n=== alone, on a phone, and with save=off ===');
    p = await open(browser, 'community.html', [390, 844]); r = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth, votes: document.querySelectorAll('.cm-vote').length, empty: document.querySelector('.cm-list').innerText }));
    ok('without the file of messages the page still works, and nothing is wider than a phone', r.wide <= 390 && r.votes === 8 && /Nobody has written yet/.test(r.empty), JSON.stringify(r)); await p.close();
    p = await open(browser, 'community.html?save=off'); r = await p.evaluate(async () => { const f = document.querySelector('.cm-write'); f.querySelector('textarea').value = 'hello there'; f.querySelector('button[type=submit]').click(); await new Promise(x => setTimeout(x, 60)); return [f.querySelector('.fb-state').textContent, __rows.length]; });
    ok('with save=off nothing is sent, and it says so', /save=off/.test(r[0]) && r[1] === 0, JSON.stringify(r)); await p.close();
    for (const n of ['index.html', 'index_fab.html']) { p = await open(browser, n); r = await p.evaluate(() => { try { return String(showCommunity).includes("'community.html'"); } catch (e) { return String(e); } }); ok('the square of ' + n + ' opens the page', r === true, String(r)); await p.close(); }
  } finally { await browser.close(); }
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e); process.exit(1); });
