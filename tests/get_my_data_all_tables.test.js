// "Get My Data" gives a researcher all the rows of the experiment, and only theirs.
//
// WHAT THIS GUARDS
//   2026-08-12  It asked experiment_results and nothing else, so whoever ran evaluative conditioning or
//               subliminal priming was told "Found 0 trials from your experiment".
//   2026-12-28  It stopped after the first 1000 rows without a word: the database gives no more to one
//               question. It read the tables directly, and so could any stranger with the page's public
//               key; now it calls a function that wants the e-mail address AND the experiment ID
//               (sql/close_results_to_strangers.sql), and falls back to the tables where that file has
//               not been run. And the connection test, like the check for a participant who took part
//               already, asked for a column that does not exist: every builder said "data would NOT be
//               saved" while it was being saved, and no second participation was ever recognised.
//
// Every request to the database is answered here, so this never touches the real one.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/get_my_data_all_tables.test.js
const puppeteer = require('puppeteer');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

// The client sends apikey/authorization headers, so the browser sends a CORS preflight first. Answering
// that OPTIONS without CORS headers fails it, and the real request never leaves.
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-expose-headers': 'content-range'
};
const AT_MOST = 1000;                                            // as the real one

// answers: { table: { rows } or { status, message } }; closed: the SQL file has been run
async function open(browser, answers, closed, address) {
  const p = await browser.newPage();
  p.asked = [];
  await p.setCacheEnabled(false);
  await p.setRequestInterception(true);
  p.on('request', req => {
    const url = new URL(req.url());
    const m = url.pathname.match(/\/rest\/v1\/(rpc\/)?([a-z_]+)$/);
    if (!m) return /supabase\.(co|in)|workers\.dev|beacon\.js/.test(req.url()) ? req.abort() : req.continue();
    if (req.method() === 'OPTIONS') return req.respond({ status: 204, headers: CORS, body: '' });
    const send = (status, body) => req.respond({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
    p.asked.push((m[1] ? 'function ' : req.method() + ' ') + m[2] + ' ' + (url.searchParams.get('select') || ''));
    const sent = m[1] ? JSON.parse(req.postData() || '{}') : {};
    if (m[1] && !closed) {
      return send(404, { code: 'PGRST202', message: 'Could not find the function public.' + m[2] + ' in the schema cache' });
    }
    if (req.method() === 'POST' && !m[1]) return send(201, []);
    if (m[2] === 'ptbx_already_took_part') return send(200, sent.p_external === 'P1');
    if (!m[1] && /(^|,)id(,|$)/.test(url.searchParams.get('select') || '')) {
      return send(400, { code: '42703', message: 'column ' + m[2] + '.id does not exist' });
    }
    const a = answers[m[1] ? sent.p_table : m[2]] || {};
    if (a.status) return send(a.status, { message: a.message || 'denied' });
    if (!m[1] && closed) return send(401, { code: '42501', message: 'permission denied for table ' + m[2] });
    let rows = a.rows || [];
    const who = m[1] ? sent.p_email : (url.searchParams.get('experimenter_email') || '').replace('eq.', '');
    if (who && who !== 'lab@example.org') rows = [];
    if (url.searchParams.get('external_id')) rows = rows.filter(r => 'eq.' + r.external_id === url.searchParams.get('external_id'));
    const from = parseInt(url.searchParams.get('offset') || '0', 10);
    const many = Math.min(AT_MOST, parseInt(url.searchParams.get('limit') || String(AT_MOST), 10));
    send(200, rows.slice(from, from + many));
  });
  await p.evaluateOnNewDocument(() => {
    window.alert = function (m) { window.__alert = m; };
    window.__PTBX_NO_TELEMETRY = true;
  });
  await p.goto(INDEX + (address || ''), { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 500));
  return p;
}

async function run(browser, answers, closed, email) {
  const p = await open(browser, answers, closed);
  p.asked.length = 0;
  const out = await p.evaluate(async (email) => {
    document.getElementById('dataEmail').value = email;
    document.getElementById('dataExperimentId').value = 'exp_1';
    await fetchMyData();
    await new Promise(r => setTimeout(r, 200));
    // BARE identifier, not window.retrievedData: a top-level `let` creates no property on window
    const got = (typeof retrievedData !== 'undefined' && retrievedData) ? retrievedData : [];
    return {
      message: (document.getElementById('dataResultsMessage') || {}).textContent || '',
      shown: (document.getElementById('dataResultsContainer') || {}).style.display,
      rows: got.length,
      different: new Set(got.map(r => r.source_table + r.participant_id + '/' + r.trial_number)).size,
      sources: Array.from(new Set(got.map(r => r.source_table))),
      alert: window.__alert || null
    };
  }, email || 'lab@example.org');
  out.asked = p.asked.slice();
  await p.close();
  return out;
}

const many = n => Array.from({ length: n }, (_, i) => ({ participant_id: 'p' + (i / 110 | 0), trial_number: i % 110 + 1 }));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new',
    args: ['--allow-file-access-from-files', '--disable-background-timer-throttling',
           '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
  });

  for (const closed of [false, true]) {
    console.log('\n=== ' + (closed ? 'the tables are closed to strangers' : 'before the tables are closed') + ' ===');
    {
      const r = await run(browser, {
        experiment_results: { rows: [] },
        ec_results: { rows: [{ participant_id: 'a', rating: 6 }, { participant_id: 'b', rating: 3 }] },
        subliminal_results: { rows: [] }
      }, closed);
      ok('data that lives in ec_results is found', r.rows === 2 && /Found 2 trials/.test(r.message), r.rows + ' ' + r.message.slice(0, 90));
      ok('each row says which table it came from', r.sources.join() === 'ec_results', r.sources.join());
      ok('the results panel is opened', r.shown === 'block', String(r.shown));
      ok('nothing is said about tables that cannot be read', !/cannot read/i.test(r.message), r.message.slice(0, 160));
    }
    {
      const r = await run(browser, {
        experiment_results: { rows: many(2310) },
        ec_results: { rows: [{ participant_id: 'z', trial_number: 1 }] },
        subliminal_results: { rows: many(1000) }
      }, closed);
      ok('all the rows arrive, not the first thousand (' + r.rows + ' of 3311)', r.rows === 3311 && r.different === 3311, r.rows + ' ' + r.different);
      ok('from all three tables', r.sources.length === 3, r.sources.join());
      if (closed) ok('and no table is read directly', !r.asked.some(a => /^GET/.test(a)), r.asked.join(' | '));
    }
    {
      const r = await run(browser, { experiment_results: { rows: many(5) } }, closed, 'Lab@example.org');
      ok('with another address there is nothing, and the reason to check is given',
         r.rows === 0 && /Found 0 trials/.test(r.message) && /exactly/.test(r.message), r.rows + ' ' + r.message.slice(0, 160));
    }
    {
      const r = await run(browser, {
        experiment_results: { rows: [{ participant_id: 'x' }, { participant_id: 'y' }] },
        ec_results: { status: 403, message: 'permission denied for table ec_results' },
        subliminal_results: { rows: [] }
      }, closed);
      ok('one table failing does not lose the others', r.rows === 2 && /could not read/i.test(r.message) && /permission denied/i.test(r.message), r.message.slice(0, 220));
      ok('and it is not raised as a fatal alert', !r.alert, String(r.alert));
    }
    {
      const bad = { status: 500, message: 'server exploded' };
      const r = await run(browser, { experiment_results: bad, ec_results: bad, subliminal_results: bad }, closed);
      ok('an alert is raised when nothing could be read', !!r.alert && r.shown !== 'block', String(r.alert));
    }
    {
      const p = await open(browser, { experiment_results: { rows: [{ participant_id: 'x', external_id: 'P1' }] } }, closed);
      const r = await p.evaluate(async () => {
        const out = {};
        out.again = await PTA.checkDuplicateParticipation('experiment_results', 'exp_1', 'P1');
        out.fresh = await PTA.checkDuplicateParticipation('experiment_results', 'exp_1', 'P2');
        out.answers = await PTA.testSupabase();
        const a = document.createElement('div'), b = document.createElement('div');
        await PTA.paintConnectionStatus(a, a);
        PTK.testConnection(b);
        for (let i = 0; i < 100 && /Testing/.test(b.textContent); i++) await new Promise(r => setTimeout(r, 20));
        out.core = a.textContent; out.kit = b.textContent;
        return out;
      });
      ok('a participant ID that took part is recognised', r.again.isDuplicate === true, JSON.stringify(r.again));
      ok('a new one may start', r.fresh.isDuplicate === false, JSON.stringify(r.fresh));
      ok('the connection test says connected when the database answers', r.answers === true && /^Connected/.test(r.core) && /^Connected/.test(r.kit), r.core + ' | ' + r.kit);
      await p.close();
    }
  }

  console.log('\n=== the connection test, when the database refuses ===');
  {
    const p = await open(browser, { experiment_results: { status: 503, message: 'paused' } }, false);
    const r = await p.evaluate(async () => {
      const b = document.createElement('div');
      PTK.testConnection(b);
      for (let i = 0; i < 100 && /Testing/.test(b.textContent); i++) await new Promise(r => setTimeout(r, 20));
      return [await PTA.testSupabase(), b.textContent];
    });
    ok('it still says so', r[0] === false && /failed|error/i.test(r[1]), r.join(' '));
    await p.close();
  }

  console.log('\n=== save=off ===');
  for (const [address, sends] of [['?save=off', false], ['', true]]) {
    const p = await open(browser, {}, false, address);
    p.asked.length = 0;
    const r = await p.evaluate(async () => {
      window.__PTBX_ALLOW_TELEMETRY = true;                      // as in a person's browser; every request is answered here
      const E = EvaluativeConditioning;
      E.state.learningResults = [{ trialNumber: 1, csId: 'a', csLabel: 'A', usId: 'u', usContent: 'x', usValence: 'positive' }];
      E.state.testResults = [{ trialNumber: 1, csId: 'a', csLabel: 'A', usValence: 'positive', rating: 5, rt: 900 }];
      const out = await PTA.saveAllResults('experiment_results', [{ participant_id: 'p', trial_number: 1 }]);
      PTA.saveToSupabase({ participant_id: 'p', trial_number: 2 });
      await PTA.saveTrialResult('experiment_results', { participant_id: 'p', trial_number: 6 });
      PTA.logEvent('session_start', { page: 'index' });
      await E.saveResults();
      await new Promise(r => setTimeout(r, 400));
      // and where the database library could not be loaded at all
      const real = PTA.supabase;
      PTA.supabase = null;
      const lost = await PTA.saveAllResults('experiment_results', [{ participant_id: 'p', trial_number: 3 }]);
      PTA.saveToSupabase({ participant_id: 'p', trial_number: 4 });
      PTA.flushFailedTrials();
      PTA.rescueUnsavedResults([{ participant_id: 'p', trial_number: 5 }], {});
      PTA.supabase = real;
      const kept = Object.keys(localStorage).filter(k => /^ptbx_unsaved/.test(k)).length;
      const panel = !!document.getElementById('pta-unsaved-panel');
      Object.keys(localStorage).filter(k => /^ptbx_unsaved/.test(k)).forEach(k => localStorage.removeItem(k));
      return { off: PTA.savingIsOff(), blocked: !!out.blocked, lost: lost.error, kept, panel };
    });
    const posts = p.asked.filter(a => /^POST/.test(a));
    if (sends) ok('an ordinary address saves the answers (' + posts.length + ' requests)', !r.off && posts.length >= 5, p.asked.join(' | '));
    else ok('with save=off nothing at all is sent', r.off && r.blocked && posts.length === 0, p.asked.join(' | '));
    if (sends) ok('answers that cannot be sent are kept in the browser, and the page says so', r.kept > 0 && r.panel, JSON.stringify(r));
    else ok('with save=off nothing is kept in the browser either, also without the database library', r.kept === 0 && !r.panel && /save=off/.test(r.lost), JSON.stringify(r));
    await p.close();
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
