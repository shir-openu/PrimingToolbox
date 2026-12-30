// Stroop in one language, by the menu, by ?open=stroop&languages=en, by the builder's preview and by its link.
//
// WHAT THIS GUARDS (2026-12-28). The demo compared two languages and refused to run in one, so a class
// where everybody speaks English, which is the class that wants the textbook Stroop effect, could not use it.
// And choosing another language in the builder left the words of the old one in the table and in the experiment.
//
// Nothing is sent anywhere: the database, the counter and the relay are blocked.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/stroop_one_language.test.js
const puppeteer = require('puppeteer');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

async function open(browser, address) {
  const p = await browser.newPage();
  await p.setRequestInterception(true);
  p.on('request', r => /supabase\.(co|in)|workers\.dev|beacon\.js/.test(r.url()) ? r.abort() : r.continue());
  p.errors = [];
  p.on('pageerror', e => p.errors.push(String(e)));
  await p.evaluateOnNewDocument(() => {
    window.alert = m => { window.__alert = m; };
    window.__PTBX_NO_TELEMETRY = true;
  });
  await p.goto(address, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 400));
  return p;
}

// What a participant sees before pressing Start
const setup = p => p.evaluate(() => ({
  open: document.getElementById('stroop-overlay').classList.contains('active'),
  title: document.querySelector('#stroop-setup h2').textContent,
  below: document.querySelector('#stroop-setup .subtitle').textContent,
  menus: [document.getElementById('language1').value, document.getElementById('language2').value]
}));

// The whole run, pressed as a person would, with the pauses cut out
const run = (p, wrong = 0) => p.evaluate(async wrong => {
  const S = Stroop, saved = [];
  S._after = f => setTimeout(f, 0);
  PTA.saveToSupabase = row => saved.push(row);
  S.start();
  const seen = [];
  for (let i = 0; i < 4000 && !document.getElementById('stroop-results').classList.contains('active'); i++) {
    if (S.state.awaitingResponse) {
      const t = S.state.trials[S.state.currentTrial];
      seen.push(document.getElementById('stroop-stimulus').textContent.trim());
      await new Promise(r => setTimeout(r, t.congruent ? 2 : 9));
      const other = Object.keys(S.data.colors).find(c => c !== t.inkColor);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: S.data.colors[seen.length <= wrong ? other : t.inkColor].keys[0], bubbles: true }));
    }
    await new Promise(r => setTimeout(r, 1));
  }
  const count = (rows, f) => rows.reduce((o, r) => { const k = f(r); o[k] = (o[k] || 0) + 1; return o; }, {});
  const shown = id => getComputedStyle(document.getElementById(id).closest('.result-card')).display !== 'none';
  const text = id => document.getElementById(id).textContent;
  const T = S.state.trials;
  const mean = c => PTA.meanRT(S.state.results.filter(r => r.correct && r.congruent === c));
  return {
    alert: window.__alert || null,
    trials: T.length, answered: S.state.results.length, languages: count(T, t => t.language),
    congruent: T.filter(t => t.congruent).length, inks: count(T, t => t.inkColor),
    otherWords: count(T.filter(t => !t.congruent), t => t.wordMeaning), words: Array.from(new Set(seen)).sort(),
    headline: document.getElementById('dominant-language').previousElementSibling.textContent,
    big: text('dominant-language'), says: text('dominance-explanation'),
    names: [text('lang1-name'), text('lang2-name')], values: [text('lang1-rt'), text('lang2-rt')],
    cards: ['lang1-rt', 'lang2-rt', 'stroop-effect1', 'stroop-effect2'].map(shown),
    means: [mean(true), mean(false)], saved: count(saved, r => r.experiment_id)
  };
}, wrong);
const even = (o, n) => Object.values(o).length === 4 && Object.values(o).every(v => v === n);

function checkOneLanguage(r, code, name) {
  ok(name + ': 48 trials, all answered, all in one language', r.trials === 48 && r.answered === 48 && r.languages[code] === 48, JSON.stringify(r.languages) + r.alert);
  ok(name + ': half of them with another word, every ink and every word equally often',
     r.congruent === 24 && even(r.inks, 12) && even(r.otherWords, 6), JSON.stringify([r.congruent, r.inks, r.otherWords]));
  ok(name + ': the result is the two averages and their difference',
     r.headline === 'Stroop Effect' && r.big === (r.means[1] - r.means[0]) + ' ms' &&
     r.values.join() === r.means.join() && r.cards.join() === 'true,true,false,false', JSON.stringify([r.headline, r.big, r.values, r.means, r.cards]));
  ok(name + ': no word about dominance or a second language', !/dominan|language/i.test(r.says + r.headline + r.names.join()), r.says);
  ok(name + ': saved under its own name', r.saved['stroop_lang_' + code] === 48, JSON.stringify(r.saved));
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new',
    args: ['--allow-file-access-from-files', '--disable-background-timer-throttling',
           '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
  });

  console.log('\n=== a link for a class ===');
  {
    const p = await open(browser, INDEX + '?open=stroop&languages=en');
    const s = await setup(p);
    ok('it opens on the task, in English only', s.open && s.menus.join() === 'en,none' && s.title === 'Stroop Test' && !/language/i.test(s.below), JSON.stringify(s));
    const r = await run(p);
    checkOneLanguage(r, 'en', 'English');
    ok('the four English words were shown', r.words.join() === 'BLUE,GREEN,RED,YELLOW', r.words.join());
    ok('the words say who was slower', /slower when the word named another color/.test(r.says), r.says);
    ok('and that there were no mistakes', /No mistakes in 48 trials\.$/.test(r.says), r.says);
    const q = await open(browser, INDEX + '?open=stroop&languages=en');
    const w = await run(q, 11);
    ok('eleven mistakes are counted, and are not in the averages', /11 mistakes in 48 trials\.$/.test(w.says) && w.values.join() === w.means.join(), w.says);
    await q.close();

    await p.evaluate(() => { document.getElementById('language2').value = 'he'; document.getElementById('language2').onchange(); });
    const back = await setup(p), two = await run(p);
    ok('choosing a second language brings the comparison back',
       /Dominance/.test(back.title) && two.languages.en === 24 && two.languages.he === 24 && two.headline === 'Language Dominance' &&
       two.cards.join() === 'true,true,true,true' && two.names.join() === 'English,Hebrew', JSON.stringify([back.title, two.languages, two.headline, two.cards, two.names]));
    ok('two languages: the mistakes are counted too', /No mistakes in 48 trials\.$/.test(two.says), two.says);
    ok('no script errors', p.errors.length === 0, p.errors.join(' | '));
    await p.close();
  }

  console.log('\n=== the other addresses ===');
  for (const [address, menus] of [['?open=stroop', 'en,he'], ['?open=stroop&languages=en,es', 'en,es'],
                                  ['?open=stroop&languages=he', 'he,none'], ['?open=stroop&languages=klingon', 'en,none']]) {
    const p = await open(browser, INDEX + address);
    const s = await setup(p);
    ok(address + ' -> ' + menus, s.open && s.menus.join() === menus, JSON.stringify(s));
    await p.close();
  }

  console.log('\n=== the builder ===');
  {
    const p = await open(browser, INDEX);
    const r = await p.evaluate(() => {
      const S = Stroop, pick = (id, v) => { const m = document.getElementById(id); m.value = v; m.onchange(); };
      const words = f => S.builderStimuli.map(s => s[f]);
      S.openBuilder();
      const out = { first: words('wordLang1'), hebrew: words('wordLang2').every(w => /[\u0590-\u05FF]/.test(w)) };
      S.updateStimulus(0, 'wordLang2', 'ROSSO');
      pick('builder-lang2', 'es');
      out.spanish = words('wordLang2');
      pick('builder-lang2', 'none');
      pick('builder-lang1', 'fr');
      out.french = words('wordLang1');
      out.table = document.getElementById('builder-lang1') && Array.from(document.querySelectorAll('#stroop-builder input[type=text], .builder-overlay input[type=text]')).map(i => i.value);
      return out;
    });
    ok('it starts in English and Hebrew', r.first.join() === 'RED,GREEN,BLUE,YELLOW' && r.hebrew, JSON.stringify(r.first));
    ok('another language brings its own words, and a word somebody typed stays', r.spanish.join() === 'ROSSO,VERDE,AZUL,AMARILLO', r.spanish.join());
    ok('the first language too', r.french.join() === 'ROUGE,VERT,BLEU,JAUNE', r.french.join());

    await p.evaluate(() => Stroop.previewFromBuilder());
    await new Promise(r => setTimeout(r, 200));
    const s = await setup(p);
    ok('the preview is in one language', s.open && s.menus.join() === 'fr,none' && s.title === 'Stroop Test', JSON.stringify(s));
    const run1 = await run(p);
    checkOneLanguage(run1, 'fr', 'preview');
    ok('with the words of the table', run1.words.join() === 'BLEU,JAUNE,ROUGE,VERT', run1.words.join());

    const link = await p.evaluate(() => {
      const set = (ids, v) => ids.forEach(id => { const e = document.getElementById(id); if (e) e.value = v; });
      set(['stroopExperimenterEmail', 'experimenterEmail'], 'lab@example.org');
      set(['stroopExperimentId', 'userExperimentId'], 'exp_1');
      Stroop.generateLink();
      const shown = Array.from(document.querySelectorAll('input, textarea')).map(e => e.value).concat(document.body.innerText)
        .map(t => (/\?exp=[A-Za-z0-9+/=%]+/.exec(t) || [])[0]).filter(Boolean);
      return shown[0] || null;
    });
    ok('the builder makes a link', !!link, 'no link found on the page');
    await p.close();
    if (link) {
      const q = await open(browser, INDEX + link);
      const a = await setup(q);
      ok('the link opens in one language', a.open && a.menus.join() === 'fr,none', JSON.stringify(a));
      const r2 = await run(q);
      checkOneLanguage(r2, 'fr', 'link');
      await q.close();
    }
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });

