// The five classics taught beside priming: false memory (DRM), decision framing, levels of processing,
// serial position and anchoring (js/classic_kit_fab.js and the five files built with it).
//
// WHAT THIS GUARDS (2026-12-28)
//   material   no missing word stands in a list, the two framings of a problem add up, no two words of the
//              recall pool can be taken for each other
//   draws      every condition gets its share in every run, and chance decides who gets what
//   numbers    a participant who answers in a known way gets the effect that follows from it
//   storage    one row for an answer, with columns that the live table has
//   silence    the setup screen does not say what is measured; the results do
//   the rest   double clicks, keys, closing in the middle, the builder, participant links, files, phones
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/classic_experiments.test.js
const puppeteer = require('puppeteer');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
const CLASSICS = [
  ['false-memory', 'FalseMemory'], ['framing', 'DecisionFraming'], ['levels-of-processing', 'LevelsOfProcessing'],
  ['serial-position', 'SerialPosition'], ['anchoring', 'Anchoring']
];
// the columns of experiment_results in the live project, 2026-12-28
const COLUMNS = ('experiment_id participant_id trial_number language ink_color word_meaning congruent response correct rt ' +
  'experimenter_email user_experiment_id external_id prime_type prime_id prime_label target prime_word target_word target_type ' +
  'condition timeout soa prime correct_response priming_mode prime_duration reference_number').split(' ');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  <<' + extra + '>>' : '')); }
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new', args: ['--allow-file-access-from-files', '--disable-background-timer-throttling',
                            '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
  });

  async function open(address, width) {
    const p = await browser.newPage();
    p.errors = [];
    p.on('pageerror', e => p.errors.push(String(e)));
    await p.setRequestInterception(true);
    p.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.abort()));
    if (width) await p.setViewport({ width, height: 800 });
    await p.evaluateOnNewDocument(() => { window.__PTBX_NO_TELEMETRY = true; window.__said = []; window.alert = m => window.__said.push(m); });
    await p.goto(address, { waitUntil: 'load' });
    await p.evaluate(() => {
      window.__saved = [];
      PTA.saveToSupabase = row => window.__saved.push(row);
      window.until = (test, ms) => new Promise((yes, no) => {
        const t0 = performance.now();
        (function look() {
          if (test()) return yes(true);
          if (performance.now() - t0 > (ms || 15000)) return no(new Error('waited too long: ' + test));
          setTimeout(look, 4);
        })();
      });
    });
    return p;
  }

  const page = await open(INDEX);

  // ---------------------------------------------------------------- the menu
  console.log('\n[the menu, the chooser and the links]');
  {
    const r = await page.evaluate(classics => {
      const sel = Array.from(document.getElementById('experimentSelect').options).map(o => o.value);
      showExperimentSelector();
      const modal = document.getElementById('experiment-selector-modal');
      const out = { inMenu: classics.every(c => sel.includes(c[0])), inCatalog: classics.every(c => experimentCatalog().some(e => e.type === c[0])),
                    count: modal.textContent.includes(experimentCatalog().length + ' experiments available'), menu: sel.length - 1, catalog: experimentCatalog().length,
                    title: (modal.textContent.match(/Classics taught beside priming/g) || []).length };
      closeExperimentSelector();
      return out;
    }, CLASSICS);
    ok('all five are in the menu and in the chooser', r.inMenu && r.inCatalog && r.menu === r.catalog, JSON.stringify(r));
    ok('the chooser counts them and sets them apart once', r.count && r.title === 1);
  }
  for (const [key, name] of CLASSICS) {
    const p = await open(INDEX + '?open=' + key);
    const r = await p.evaluate((key, name) => {
      const setup = document.getElementById(key + '-setup'), spec = window[name].spec();
      return { shown: document.getElementById(key + '-overlay').style.display === 'block' && setup.getClientRects().length > 0, text: setup.textContent,
               name: spec.name, cover: spec.coverName, a: spec.abcd, params: document.getElementById(key + '-params').textContent };
    }, key, name);
    ok(key + ': ?open= shows its setup screen under the neutral name', r.shown && r.text.includes(r.cover) && !r.text.includes(r.name), r.text.slice(0, 80));
    ok(key + ': nothing on the setup screen says what is measured', !/ABCD|baseline|association|modulation/i.test(r.text) &&
       !Object.values(r.a).some(v => r.text.includes(v)) && r.text.includes('explained with your results') && r.params.length > 5);
    ok(key + ': no page error', p.errors.length === 0, p.errors.join(' | '));
    await p.close();
  }

  // ---------------------------------------------------------------- material
  console.log('\n[material]');
  {
    const r = await page.evaluate(() => {
      const out = {};
      const lists = FalseMemory.data.lists.map(l => FalseMemory.wordsOf(l)), missing = FalseMemory.data.lists.map(l => l.missing);
      const all = lists.flat().concat(missing).map(w => w.toLowerCase());
      out.drm = [lists.length, lists.every(l => l.length === 12), new Set(all).size === all.length].join();
      out.framing = DecisionFraming.data.problems.map(p => {
        const n = Number(p.number), saved = DecisionFraming.plans(p, 'saved'), lost = DecisionFraming.plans(p, 'lost');
        const first = t => Number(t.match(/\d+/)[0]);
        return n % 3 === 0 && first(saved.sure) + first(lost.sure) === n && first(saved.sure) * 3 === n &&
               /1 in 3 chance that all/.test(saved.risky) && /1 in 3 chance that none/.test(lost.risky) && !/undefined|NaN/.test(JSON.stringify([saved, lost]));
      });
      out.example = [DecisionFraming.plans(DecisionFraming.data.problems[0], 'saved').sure, DecisionFraming.plans(DecisionFraming.data.problems[0], 'lost').sure];
      out.comma = DecisionFraming.plans({ number: '1,200', things: 'jobs', saved: 'be kept', lost: 'be lost' }, 'saved').sure;
      const L = LevelsOfProcessing.data.words, words = L.map(w => w.word), cues = L.flatMap(w => [w.rhyme, w.meaning]);
      out.levels = [L.length, new Set(words).size === L.length, !cues.some(c => words.includes(c)), L.every(w => Object.values(w).every(v => v && v.trim())),
                    L.every(w => w.rhyme !== w.noRhyme && w.meaning !== w.noMeaning)].join();
      const pool = SerialPosition.data.words;
      out.pool = [pool.length >= 48, new Set(pool).size === pool.length,
                  pool.every((w, i) => SerialPosition.meant(w, pool) === i && SerialPosition.meant(w, pool.filter(x => x !== w)) === -1)].join();
      out.close = [];
      pool.forEach((a, i) => pool.slice(i + 1).forEach(b => { if (SerialPosition.distance(a, b) < 2) out.close.push(a + '/' + b); }));
      out.spelling = [['kichen', 'kitchen'], ['tunnle', 'tunnel'], ['umbrela', 'umbrella'], ['Apples', 'apple'], ['lamb', 'lamp'], ['cat', null], ['', null], ['window.', 'window']]
        .map(([typed, want]) => { const i = SerialPosition.meant(typed, pool); return (i === -1 ? null : pool[i]) === want ? '' : typed + '>' + (pool[i] || null); }).filter(Boolean);
      const q = Anchoring.data.questions;
      out.anchoring = [q.length, q.every(x => Number(x.answer) >= 0 && Number(x.answer) <= 100), q.every(x => /percentage/.test(x.question) && x.question.endsWith('?')), Anchoring.data.numbers.join('/')].join();
      return out;
    });
    ok('false memory: 12 lists of 12, no word twice and no missing word in any list', r.drm === '12,true,true', r.drm);
    ok('framing: in every problem the two wordings say the same', r.framing.length === 6 && r.framing.every(Boolean), JSON.stringify(r.framing));
    ok('framing: the disease problem reads as in the article', r.example.join('|') === '200 of the 600 people will be saved.|400 of the 600 people will die.', r.example.join('|'));
    ok('framing: a number written with a comma is understood', r.comma === '400 of the 1200 jobs will be kept.', r.comma);
    ok('levels: 64 words, none twice, none used as a clue, no empty box', r.levels === '64,true,true,true,true', r.levels);
    ok('serial position: enough words, and each is recognized only as itself', r.pool === 'true,true,true' && !r.close.length, r.pool + ' ' + r.close.join());
    ok('serial position: spelling mistakes are forgiven, other words are not', !r.spelling.length, r.spelling.join());
    ok('anchoring: 8 percentages with a true answer, numbers 10 and 65', r.anchoring === '8,true,true,10/65', r.anchoring);
  }

  // ---------------------------------------------------------------- draws
  console.log('\n[what chance decides, over 300 runs]');
  {
    const r = await page.evaluate(() => {
      const count = (o, k) => { o[k] = (o[k] || 0) + 1; }, out = { bad: [], drm: {}, firstFrame: {}, letters: {}, sums: {}, high: {} };
      const quiet = m => { m.ensureOverlay(); m.init(); m.show = function (s) { this.state.phase = s; }; m._after = () => 0; };
      [FalseMemory, DecisionFraming, LevelsOfProcessing, SerialPosition, Anchoring].forEach(quiet);
      const is = (cond, what) => { if (!cond && out.bad.indexOf(what) === -1) out.bad.push(what); };
      for (let i = 0; i < 300; i++) {
        FalseMemory.start();
        let s = FalseMemory.state, t = s.test;
        is(s.lists.length === 6 && t.length === 48 && new Set(t.map(x => x.word)).size === 48, 'drm: 6 lists, 48 different words');
        is(t.filter(x => x.kind === 'missing word').length === 12 && t.filter(x => x.kind === 'missing word' && x.listShown).length === 6, 'drm: 6 + 6 missing words');
        is(t.filter(x => x.kind === 'list word' && x.listShown).length === 18, 'drm: 18 words that were shown');
        is(t.filter(x => x.place).every(x => [1, 8, 10].includes(x.place)), 'drm: places 1, 8 and 10');
        s.lists.forEach(l => count(out.drm, l.missing));
        DecisionFraming.start();
        t = DecisionFraming.state.trials;
        is(t.length === 6 && t[0].problem === DecisionFraming.data.problems[0] && new Set(t.map(x => x.problem)).size === 6, 'framing: every problem once, the disease first');
        is(t.filter(x => x.frame === 'saved').length === 3 && t.filter(x => x.sureFirst).length === 3, 'framing: half and half');
        count(out.firstFrame, t[0].frame);
        LevelsOfProcessing.start();
        s = LevelsOfProcessing.state;
        ['letters', 'sound', 'meaning', 'yourself'].forEach(k => {
          const of = s.asked.filter(x => x.kind === k);
          is(of.length === 8, 'levels: 8 words for ' + k);
          if (k !== 'yourself') is(of.filter(x => x.question.right).length === 4, 'levels: 4 yes for ' + k);
          is(of.filter(x => x.capitals).length === 4, 'levels: 4 in capitals for ' + k);
        });
        is(s.asked.every(x => x.kind !== 'letters' || x.capitals === x.question.right), 'levels: the letters question asks about what is there');
        is(s.test.length === 64 && s.test.filter(x => x.kind === 'new').length === 32 && new Set(s.test.map(x => x.word)).size === 64, 'levels: 32 old and 32 new');
        s.asked.filter(x => x.kind === 'letters').forEach(x => count(out.letters, x.word));
        SerialPosition.start();
        s = SerialPosition.state;
        const w = s.lists.flatMap(l => l.words);
        is(s.lists.length === 4 && w.length === 48 && new Set(w).size === 48, 'serial: 4 lists of 12, no word twice');
        is(s.lists.filter(l => l.sums).length === 2, 'serial: sums in two lists');
        count(out.sums, s.lists.map(l => (l.sums ? 'S' : '-')).join(''));
        Anchoring.start();
        t = Anchoring.state.trials;
        is(t.length === 8 && t.filter(x => x.high).length === 4 && t.every(x => x.number === (x.high ? 65 : 10)), 'anchoring: 4 low and 4 high');
        t.filter(x => x.high).forEach(x => count(out.high, x.question));
      }
      const range = o => { const v = Object.values(o); return [v.length, Math.min(...v), Math.max(...v)]; };
      return { bad: out.bad, drm: range(out.drm), first: range(out.firstFrame), letters: range(out.letters), sums: range(out.sums), high: range(out.high) };
    });
    ok('every run has its full share of every condition', r.bad.length === 0, r.bad.join(' | '));
    ok('false memory: every list is shown in about half of the runs', r.drm[0] === 12 && r.drm[1] > 110 && r.drm[2] < 190, r.drm.join());
    ok('framing: the first problem comes in both wordings', r.first[0] === 2 && r.first[1] > 110, r.first.join());
    ok('levels: every word meets every fate', r.letters[0] === 64 && r.letters[1] > 12 && r.letters[2] < 70, r.letters.join());
    ok('serial position: all six orders of the sums occur', r.sums[0] === 6 && r.sums[1] > 25, r.sums.join());
    ok('anchoring: every question comes after both numbers', r.high[0] === 8 && r.high[1] > 110 && r.high[2] < 190, r.high.join());
  }

  // ---------------------------------------------------------------- whole runs, answers known in advance
  console.log('\n[whole runs with known answers]');
  const bars = key => Array.from(document.querySelectorAll('#' + key + '-results-body .ptk-bars b')).map(b => b.textContent);
  async function run(key, name, play) {
    const p = await open(INDEX + '?open=' + key);
    await p.addScriptTag({ content: 'window.bars = ' + bars.toString() });
    const r = await p.evaluate(play);
    const after = await p.evaluate((key, name) => {
      const m = window[name], t = m.table();
      return {
        results: document.getElementById(key + '-results').getClientRects().length > 0, bars: bars(key),
        reading: document.getElementById(key + '-interpretation').textContent, body: document.getElementById(key + '-results-body').textContent,
        explained: document.getElementById(key + '-explained').textContent, saved: window.__saved, n: m.state.results.length,
        table: t.rows.every(x => x.length === t.headers.length), rows: t.rows.length, spec: { name: m.spec().name, source: m.spec().source, D: m.spec().abcd.D }
      };
    }, key, name);
    ok(key + ': the run reaches its results without an error', after.results && p.errors.length === 0, p.errors.join(' | '));
    ok(key + ': the results say what was measured and by whom', [after.spec.name, after.spec.source, after.spec.D, 'Is this priming?'].every(t => after.explained.includes(t)));
    const unknown = Array.from(new Set(after.saved.flatMap(Object.keys))).filter(c => !COLUMNS.includes(c));
    ok(key + ': one saved row for an answer, numbered, only with columns of the table', after.saved.length === after.n && after.rows === after.n && after.table &&
       after.saved.every((x, i) => x.trial_number === i + 1) && !unknown.length, after.saved.length + ' saved, ' + after.n + ' answers, unknown: ' + unknown.join());
    ok(key + ': whole numbers where the table wants them', after.saved.every(x => ['reference_number', 'prime_duration', 'soa'].every(c => x[c] == null || Number.isInteger(x[c]))));
    return { p, r, after };
  }

  {
    const { p, after } = await run('false-memory', 'FalseMemory', async () => {
      const M = FalseMemory;
      M.timing = { word_ms: 6, gap_ms: 2, iti_ms: 2 };
      M.start();
      window.__seen = [];
      const word = document.getElementById('false-memory-word');
      new MutationObserver(() => { if (word.textContent) window.__seen.push(word.textContent); }).observe(word, { childList: true, characterData: true, subtree: true });
      while (M.state.phase !== 'bridge') { await until(() => M.state.phase === 'ready' || M.state.phase === 'bridge'); if (M.state.phase === 'ready') M.showList(); await new Promise(r => setTimeout(r, 5)); }
      M.beginTest();
      while (M.state.phase === 'test') {
        await until(() => !M._locked || M.state.phase !== 'test');
        if (M.state.phase !== 'test') break;
        const it = M.state.test[M.state.at];
        M.answer(it.listShown ? 4 : 1); M.answer(1);                  // the second one must not count
      }
    });
    ok('false-memory: 100, 100, 0, 0 percent and an effect of 100 points', after.bars.join() === '100%,100%,0%,0%' && /is 100 percentage points, in the direction/.test(after.reading), after.bars.join() + after.reading);
    const d = await p.evaluate(() => ({ seen: window.__seen.length, right: FalseMemory.state.lists.flatMap(l => FalseMemory.wordsOf(l)).join() === window.__seen.join(),
                                        lures: FalseMemory.data.lists.some(l => window.__seen.includes(l.missing)), body: document.getElementById('false-memory-results-body').textContent }));
    ok('false-memory: 72 words were on the screen in their order, and no missing word', d.seen === 72 && d.right && !d.lures, d.seen + ' ' + d.right);
    ok('false-memory: the missing words that were believed are named', /You called these words shown: (\w+, ){5}\w+\. None of them was in the lists you read, and you were sure about 6 of them/.test(d.body), d.body.slice(-220));
    const s = after.saved.filter(x => x.target_type === 'missing word' && x.congruent);
    ok('false-memory: a believed missing word is saved as a wrong answer', s.length === 6 && s.every(x => x.correct === false && x.response === '4' && x.correct_response === 'not shown' && x.condition === 'list shown'));
    await p.close();
  }
  {
    const { p, after } = await run('framing', 'DecisionFraming', async () => {
      const M = DecisionFraming;
      M.timing = { iti_ms: 2 };
      M.start();
      while (M.state.phase === 'choice') {
        await until(() => !M._locked || M.state.phase !== 'choice');
        if (M.state.phase !== 'choice') break;
        const t = M.state.trials[M.state.at], want = t.frame === 'saved' ? 'sure' : 'risky', texts = M.plans(t.problem, t.frame);
        const b = Array.from(document.querySelectorAll('.framing-plan')).filter(x => x.textContent.includes(texts[want]))[0];
        b.click(); b.click();
      }
    });
    ok('framing: 3 of 3 and 0 of 3, an effect of 100 points', after.bars.join() === '3 of 3,0 of 3' && /is 100 percentage points, in the direction/.test(after.reading), after.bars.join() + after.reading);
    ok('framing: the click was taken for the plan that was written on it', after.saved.every(x => x.response === (x.condition === 'saved' ? 'sure' : 'risky')) && after.saved.length === 6);
    await p.close();
  }
  {
    const { p, r, after } = await run('levels-of-processing', 'LevelsOfProcessing', async () => {
      const M = LevelsOfProcessing;
      M.timing = { question_ms: 4, iti_ms: 2 };
      M.start();
      const early = M._locked && document.getElementById('levels-of-processing-word').textContent === '';
      let shownRight = true;
      while (M.state.phase === 'questions') {
        await until(() => !M._locked || M.state.phase !== 'questions');
        if (M.state.phase !== 'questions') break;
        const q = M.state.asked[M.state.at], text = document.getElementById('levels-of-processing-word').textContent;
        if (text !== (q.capitals ? q.word.toUpperCase() : q.word.toLowerCase())) shownRight = false;
        M.answer(q.question.right === null ? true : q.question.right); M.answer(false);
      }
      M.beginTest();
      while (M.state.phase === 'test') {
        await until(() => !M._locked || M.state.phase !== 'test');
        if (M.state.phase !== 'test') break;
        const k = M.state.test[M.state.at].kind;
        M.answer(k === 'meaning' || k === 'yourself');
      }
      return { early, shownRight };
    });
    ok('levels: the question stands before the word, and the word is written as the question needs it', r.early && r.shownRight);
    ok('levels: 0, 0, 100, 100, 0 percent and an effect of 100 points', after.bars.join() === '0%,0%,100%,100%,0%' && /is 100 percentage points, in the direction/.test(after.reading), after.bars.join() + after.reading);
    ok('levels: every old word carries its first question, answer and time', after.saved.filter(x => x.target_type === 'seen').length === 32 &&
       after.saved.every(x => x.target_type === 'new' ? x.prime === null && x.prime_label === null : x.prime && /^(yes|no)$/.test(x.prime_label) && x.prime_duration >= 0));
    ok('levels: right answers of the first part are counted', /you answered 100% correctly/.test(after.body), after.body.slice(-160));
    await p.close();
  }
  {
    const { p, after } = await run('serial-position', 'SerialPosition', async () => {
      const M = SerialPosition;
      M.timing = { word_ms: 4, gap_ms: 1, sums_ms: 60, recall_ms: 20000 };
      M.start();
      window.__sums = [];
      while (M.state.phase !== 'results') {
        await until(() => ['ready', 'sums', 'recall', 'results'].includes(M.state.phase));
        if (M.state.phase === 'ready') { M.showList(); await until(() => M.state.phase !== 'list'); }
        if (M.state.phase === 'sums') {
          const [a, b, c] = document.getElementById('serial-position-sum').textContent.match(/\d+/g).map(Number);
          window.__sums.push(M.state.sumIsRight === (a + b === c));
          M.answerSum(a + b === c);
          await until(() => M.state.phase !== 'sums');
        }
        if (M.state.phase === 'recall') {
          const l = M.now(), input = document.getElementById('serial-position-input');
          const wrong = w => w.slice(0, 1) + w.slice(2, 3) + w.slice(1, 2) + w.slice(3);       // two neighbours swapped
          const words = l.words.slice(0, 4).concat(l.sums ? [] : l.words.slice(8));
          words.slice(0, 2).forEach(w => { input.value = wrong(w); M.add(); });
          input.value = words.slice(2, 4).join(', '); M.add();                                 // two at once
          words.slice(4).forEach(w => { input.value = w.toUpperCase(); M.add(); });
          input.value = 'zzzzzz'; M.add();
          input.value = words[2];                                                              // again, and never sent
          M.endRecall(); M.endRecall();
        }
      }
    });
    ok('serial-position: first and last words 100, middle 0; after the sums only the first', after.bars.join() === '100%,0%,100%,100%,0%,0%', after.bars.join());
    ok('serial-position: an effect of 100 points', /is 100 percentage points, in the direction/.test(after.reading), after.reading);
    const own = after.saved.filter(x => x.target_type === 'word of the list'), other = after.saved.filter(x => x.target_type !== 'word of the list');
    ok('serial-position: a row for each of the 48 words with its place, and one for each word that was not there', own.length === 48 && other.length === 4 &&
       own.every(x => x.reference_number >= 1 && x.reference_number <= 12) && other.every(x => x.response === 'zzzzzz' && x.correct === false && x.target === null), own.length + ' ' + other.length);
    ok('serial-position: recalled words keep what was written and when', own.filter(x => x.correct).length === 24 && own.every(x => x.correct ? x.response && x.rt >= 0 : x.response === null && x.rt === null));
    ok('serial-position: a sum is right when it says so', await p.evaluate(() => window.__sums.length === 2 && window.__sums.every(Boolean)));
    await p.close();
  }
  {
    const { p, r, after } = await run('anchoring', 'Anchoring', async () => {
      const M = Anchoring, input = () => document.getElementById('anchoring-input');
      M.timing = { draw_ms: 100, iti_ms: 2 };
      M.start();
      const refused = [];
      while (M.state.phase === 'question') {
        await until(() => M.state.step === 'compare' || M.state.phase !== 'question');
        if (M.state.phase !== 'question') break;
        const t = M.state.trials[M.state.at], shown = document.getElementById('anchoring-number').textContent;
        if (shown !== String(t.number)) refused.push('number on the screen ' + shown);
        M.compare(t.high ? 'less' : 'more'); M.compare('more');
        if (M.state.at === 0) for (const v of ['', 'abc', '120', '-5']) {
          input().value = v; M.estimate();
          if (M.state.results.length || !document.getElementById('anchoring-message').textContent) refused.push('accepted ' + v);
        }
        input().value = M.state.at === 1 ? t.number + '%' : String(t.number); M.estimate(); M.estimate();
      }
      return refused;
    });
    ok('anchoring: only a number from 0 to 100 is taken', r.length === 0, r.join());
    ok('anchoring: means 10 and 65, an effect of 55 points', after.bars.join() === '10%,65%' && /is 55 percentage points, in the direction/.test(after.reading), after.bars.join() + after.reading);
    ok('anchoring: the true percentages stand beside the estimates', ['28%', '32%', '51%', '69%', '12%', '59%', '20%', '41%'].every(v => after.body.includes(v)));
    ok('anchoring: the comparison is saved with the estimate', after.saved.every(x => x.prime_label === (x.prime === '65' ? 'less' : 'more') && x.response === x.prime && x.correct_response));
    await p.close();
  }

  // ---------------------------------------------------------------- keys, closing, time that runs out
  console.log('\n[keys, closing in the middle, time that runs out]');
  {
    const p = await open(INDEX + '?open=false-memory');
    await p.evaluate(() => { FalseMemory.timing = { word_ms: 2, gap_ms: 1, iti_ms: 5 }; FalseMemory.start(); });
    await p.keyboard.press('4');
    await p.evaluate(async () => {
      const M = FalseMemory;
      while (M.state.phase !== 'bridge') { await until(() => M.state.phase === 'ready' || M.state.phase === 'bridge'); if (M.state.phase === 'ready') M.showList(); await new Promise(r => setTimeout(r, 5)); }
    });
    await p.keyboard.press('4');
    ok('keys do nothing before the test', await p.evaluate(() => FalseMemory.state.results.length) === 0);
    await p.evaluate(() => FalseMemory.beginTest());
    await p.keyboard.press('4');
    await p.evaluate(() => until(() => !FalseMemory._locked));
    await p.keyboard.press('1');
    ok('in the test the keys 1 to 4 answer', await p.evaluate(() => FalseMemory.state.results.map(x => x.answer).join()) === '4,1');
    await p.evaluate(() => FalseMemory.close());
    await p.keyboard.press('2');
    await new Promise(r => setTimeout(r, 60));
    ok('after closing no key and no timer goes on', await p.evaluate(() => FalseMemory.state.results.length === 2 && FalseMemory.state.phase === 'setup' && !FalseMemory._timers.length &&
       document.getElementById('false-memory-overlay').style.display === 'none'));
    // the answer keys of a closed task belong to the page again
    await p.evaluate(() => { const i = document.createElement('input'); i.id = 'free-box'; i.style.cssText = 'position:fixed;top:0;left:0;z-index:9999'; document.body.appendChild(i); i.focus(); });
    await p.keyboard.type('1234y');
    ok('after closing the answer keys can be typed again', await p.evaluate(() => document.getElementById('free-box').value) === '1234y');
    await p.evaluate(() => document.getElementById('free-box').remove());
    await p.evaluate(() => { LevelsOfProcessing.open(); LevelsOfProcessing.timing = { question_ms: 1, iti_ms: 1 }; LevelsOfProcessing.start(); return until(() => !LevelsOfProcessing._locked); });
    await p.keyboard.press('y');
    await p.evaluate(() => until(() => LevelsOfProcessing.state.at === 1 && !LevelsOfProcessing._locked));
    await p.keyboard.press('n');
    ok('levels: Y and N answer', await p.evaluate(() => LevelsOfProcessing.state.asked.slice(0, 2).map(x => x.answer).join()) === 'true,false');
    await p.evaluate(() => LevelsOfProcessing.close());
    const time = await p.evaluate(async () => {
      const M = SerialPosition;
      M.open(); M.timing = { word_ms: 1, gap_ms: 1, sums_ms: 5, recall_ms: 80 }; M.start();
      M.showList();
      await until(() => M.state.phase === 'recall');
      const l = M.now(), t0 = performance.now();
      document.getElementById('serial-position-input').value = l.words[0];
      await until(() => M.state.phase !== 'recall');
      return { ms: performance.now() - t0, first: M.state.results[0].recalled, others: M.state.results.slice(1).some(x => x.recalled), next: M.state.phase, at: M.state.at };
    });
    ok('serial-position: when the time is over the word in the box still counts and the next list comes', time.first && !time.others && time.next === 'ready' && time.at === 1 && time.ms > 50 && time.ms < 400, JSON.stringify(time));
    ok('no page error', p.errors.length === 0, p.errors.join(' | '));
    await p.close();
  }

  // ---------------------------------------------------------------- the builder and participant links
  console.log('\n[the builder and the link for participants]');
  const CHANGE = {
    'false-memory': ['lists', 0, 'missing', 'moon'], framing: ['problems', 0, 'things', 'sailors'], 'levels-of-processing': ['words', 0, 'word', 'sunny'],
    'serial-position': ['words', 0, null, 'button'], anchoring: ['questions', 0, 'answer', '33']
  };
  for (const [key, name] of CLASSICS) {
    const p = await open(INDEX + '?edit=' + key);
    const link = await p.evaluate(async (key, name, change) => {
      const [group, row, field, value] = change, M = window[name];
      const builder = document.getElementById('ptk-builder-' + key);
      if (!builder) return { error: 'no builder' };
      const old = field ? M.data[group][row][field] : M.data[group][row];
      const box = Array.from(builder.querySelectorAll('input[type=text]')).filter(i => i.value === old)[0];
      // the names above the columns: as many as boxes in a row, and each above its own box
      const names = Array.from(builder.querySelectorAll('.ptk-box-names')).map(n => {
        const boxes = Array.from(n.nextElementSibling.querySelectorAll('input')), above = Array.from(n.children).slice(0, boxes.length);
        return n.children.length === boxes.length + 1 && above.every((a, i) => a.textContent === boxes[i].getAttribute('aria-label') &&
          Math.abs(a.getBoundingClientRect().left - boxes[i].getBoundingClientRect().left) < 4);
      });
      box.value = value; box.dispatchEvent(new Event('input'));
      const set = (label, v) => { const i = Array.from(builder.querySelectorAll('label')).filter(l => l.textContent === label)[0].parentElement.querySelector('input'); i.value = v; i.dispatchEvent(new Event('input')); };
      set('Your email', 'nobody@example.org'); set('Experiment ID', 'classic_test');
      let made = null;
      const real = PTK.showLinkModal; PTK.showLinkModal = l => { made = l; };
      Array.from(builder.querySelectorAll('button')).filter(b => /Generate participant link/.test(b.textContent))[0].click();
      PTK.showLinkModal = real;
      const report = builder.textContent.length;
      Array.from(builder.querySelectorAll('button')).filter(b => /Check this design/.test(b.textContent))[0].click();
      return { made, checked: builder.textContent.length > report, said: window.__said, names };
    }, key, name, CHANGE[key]);
    ok(key + ': ?edit= opens the builder, a change is taken and a link is made', !!link.made && link.checked, JSON.stringify(link).slice(0, 200));
    const several = { 'false-memory': 1, framing: 1, 'levels-of-processing': 1, 'serial-position': 0, anchoring: 1 }[key];
    ok(key + ': the names of the boxes stand above their columns', link.names && link.names.length === several && link.names.every(Boolean), JSON.stringify(link.names));
    ok(key + ': no page error in the builder', p.errors.length === 0, p.errors.join(' | '));
    await p.close();
    if (!link.made) continue;
    const q = await open(INDEX + '?' + link.made.split('?')[1]);
    const r = await q.evaluate((key, name, change) => {
      const [group, row, field, value] = change, M = window[name];
      M.start();
      const out = { value: (field ? M.data[group][row][field] : M.data[group][row]) === value, mode: M.isParticipantMode, email: M.experimenterEmail,
                    overlay: document.getElementById(key + '-overlay').style.display === 'block' };
      M.record({}, { target: 'x' });
      out.saved = window.__saved[0].experimenter_email === 'nobody@example.org' && window.__saved[0].user_experiment_id === 'classic_test';
      M.close();
      out.thanks = /Thank You/.test(document.body.lastElementChild.textContent) || /Thank You/.test(document.body.textContent);
      return out;
    }, key, name, CHANGE[key]);
    ok(key + ': the participant gets the changed material, the rows carry the owner, and there is a thank you', r.value && r.mode && r.overlay && r.saved && r.thanks, JSON.stringify(r));
    await q.close();
  }
  {
    // a link that somebody else wrote: markup in it must stay text
    const p = await open(INDEX);
    const link = await p.evaluate(() => PTK.buildLink('framing', { template: 'framing', stimuli: { problems: [0, 1].map(() =>
      ({ story: '<img src=x onerror="window.__hit=1">', number: '3', things: '<b id=evil>x</b>', saved: 'be saved', lost: 'die' })) } }));
    await p.close();
    const q = await open(INDEX + '?' + link.split('?')[1]);
    const r = await q.evaluate(async () => { DecisionFraming.start(); await new Promise(r => setTimeout(r, 50)); return { taken: DecisionFraming.data.problems.length === 2, hit: !!window.__hit, evil: !!document.getElementById('evil') || !!document.querySelector('#framing-overlay img') }; });
    ok('a link with markup in its words brings no markup into the page', r.taken && !r.hit && !r.evil, JSON.stringify(r));
    await q.close();
  }
  // the kit takes < and > out of a link; words that somebody types into the builder keep them, and must stay text
  for (const [key, name] of CLASSICS) {
    const p = await open(INDEX);
    const r = await p.evaluate(async (key, name) => {
      const M = window[name], overlay = () => document.getElementById(key + '-overlay');
      const mark = s => String(s).split(/,\s*/).map(w => '<typed-x>' + w + '</typed-x>').join(', ');
      const group = { 'false-memory': 'lists', framing: 'problems', anchoring: 'questions' }[key] || 'words';
      M.data[group] = M.data[group].map(x => typeof x === 'string' ? mark(x) :
        Object.fromEntries(Object.entries(x).map(([k, v]) => [k, /^(number|answer)$/.test(k) ? v : mark(v)])));
      let made = 0, asText = false;
      const look = () => {
        if (document.querySelector('typed-x')) made++;
        if (overlay() && overlay().textContent.toLowerCase().includes('<typed-x>')) asText = true;
      };
      new MutationObserver(look).observe(document.body, { childList: true, subtree: true, characterData: true });
      Object.keys(M.timing).forEach(k => { M.timing[k] = k === 'recall_ms' ? 60000 : 2; });
      M.open(); M.start();
      const t0 = performance.now();
      while (M.state.phase !== 'results' && performance.now() - t0 < 15000) {
        const phase = M.state.phase, input = document.getElementById(key + '-input');
        if (phase === 'ready') M.showList();
        else if (phase === 'bridge') M.beginTest();
        else if (phase === 'sums') M.answerSum(true);
        else if (phase === 'recall') { input.value = M.now().words[0]; M.add(); input.value = '<typed-x>mine</typed-x>'; M.add(); M.endRecall(); }
        else if (!M._locked && key === 'framing') document.querySelector('.framing-plan').click();
        else if (!M._locked && key === 'false-memory' && phase === 'test') M.answer(4);
        else if (!M._locked && key === 'levels-of-processing') M.answer(true);
        else if (key === 'anchoring' && M.state.step === 'compare') M.compare('more');
        else if (key === 'anchoring' && M.state.step === 'estimate') { input.value = '50'; M.estimate(); }
        await new Promise(r => setTimeout(r, 2));
      }
      look();
      return { phase: M.state.phase, made, asText, reading: document.getElementById(key + '-interpretation').textContent };
    }, key, name);
    ok(key + ': markup that is typed into the material stays text to the end of the run', r.phase === 'results' && r.asText && r.made === 0, JSON.stringify(r));
    ok(key + ': the reading does not call this effect small', r.reading.length > 60 && !/effects are small|reversals are common/.test(r.reading), r.reading);
    await p.close();
  }

  // ---------------------------------------------------------------- phones
  console.log('\n[a phone, 390 pixels wide]');
  for (const [key, name] of CLASSICS) {
    const p = await open(INDEX + '?open=' + key, 390);
    const wide = await p.evaluate(async (key, name) => {
      const M = window[name], out = [], ov = document.getElementById(key + '-overlay');
      M.start();
      M._after = () => 0;
      for (const s of M._screens) {
        if (s === 'results') continue;
        M.show(s);
        if (ov.scrollWidth > ov.clientWidth + 1) out.push(s + ' ' + ov.scrollWidth);
      }
      return out;
    }, key, name);
    ok(key + ': no screen is wider than the phone', wide.length === 0, wide.join());
    await p.close();
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log('\n' + pass + ' passed, ' + (fail + 1) + ' failed'); process.exit(1); });
