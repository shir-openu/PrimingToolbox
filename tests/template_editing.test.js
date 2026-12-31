// PREVIOUS VERSIONS ON GITHUB, newest first.
// Before the full set of editors opened on index, 2026-12-30
// https://github.com/shir-openu/PrimingToolbox/blob/16182f7/tests/template_editing.test.js
//
// Can a user change a template and adjust it into their own experiment?
//
// Every catalog family has a mounted editor. The default Stroop editor also
// transfers edited materials into the experiment used for preview.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/template_editing.test.js
const puppeteer = require('puppeteer');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

// every paradigm, with the global its builder hangs off
const ALL = [
  ['stroop', 'Stroop'], ['semantic', 'Semantic'], ['number-priming', 'NumberPriming'],
  ['subliminal', 'Subliminal'], ['amp', 'AMP'], ['evaluative', 'EvaluativeConditioning'],
  ['affective', 'Affective'], ['social', 'Social'], ['negative', 'NegativePriming'],
  ['masked', 'MaskedLexical'], ['syntactic', 'SyntacticPriming'], ['repetition', 'RepetitionPriming'],
  ['goal', 'GoalPriming'], ['moral', 'MoralPriming'], ['money', 'MoneyPriming'],
  ['advertising', 'AdvertisingPriming'], ['false-memory', 'FalseMemory'], ['framing', 'DecisionFraming'],
  ['levels-of-processing', 'LevelsOfProcessing'], ['serial-position', 'SerialPosition'], ['anchoring', 'Anchoring']
];

async function offlinePage(browser) {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', r => r.url().startsWith('file:') && r.method() === 'GET' ? r.continue() : r.abort());
  await page.evaluateOnNewDocument(() => { window.__PTBX_NO_TELEMETRY = true; });
  return page;
}

async function checkEditors(browser) {
  console.log('\n[every paradigm opens a builder without throwing]');
  for (const [key, global] of ALL) {
    const page = await offlinePage(browser);
    await page.goto(INDEX, { waitUntil: 'load' });
    const r = await page.evaluate(g => {
      const m = window[g];
      if (!m) return { noModule: true };
      if (typeof m.openBuilder !== 'function') return { noBuilder: true };
      // an alert() from a guarded builder must not hang the test
      window.alert = function () {};
      let threw = null;
      try { m.openBuilder(); } catch (e) { threw = e.message; }
      const root = document.querySelector('.template-builder-overlay.active, .ptk-builder-overlay');
      const fields = root ? root.querySelectorAll('input,select,textarea').length : 0;
      return { threw, fields };
    }, global);

    ok(key + ': the module exists', !r.noModule);
    ok(key + ': it has a Template Builder', !r.noBuilder);
    ok(key + ': opening it does not throw', !r.threw, r.threw || '');
    ok(key + ': its editor contains input fields', r.fields > 0, String(r.fields));
    await page.close();
  }

  console.log('\n[a Stroop edit reaches the Preview, not just the link]');
  {
    const page = await offlinePage(browser);
    await page.goto(INDEX, { waitUntil: 'load' });
    const r = await page.evaluate(() => {
      const S = window.Stroop;
      // edit the template the way the builder table does
      S.builderStimuli = [
        { id: 'red', color: '#123456', wordLang1: 'CRIMSON', wordLang2: 'ARGAMAN', key: 'Q' },
        { id: 'green', color: '#654321', wordLang1: 'EMERALD', wordLang2: 'BAREKET', key: 'W' }
      ];
      const l1 = document.getElementById('builder-lang1');
      const l2 = document.getElementById('builder-lang2');
      if (l1) l1.value = 'en';
      if (l2) l2.value = 'he';
      S.closeBuilder = function () {};
      S.open = function () {};                  // stop before the overlay
      S.previewFromBuilder();
      return {
        colours: Object.keys(S.data.colors),
        redHex: S.data.colors.red ? S.data.colors.red.hex : null,
        redKey: S.data.colors.red ? S.data.colors.red.keys[0] : null,
        wordEn: S.data.words.en ? S.data.words.en.red : null,
        wordHe: S.data.words.he ? S.data.words.he.red : null
      };
    });
    ok('the edited colour reaches the experiment', r.redHex === '#123456', String(r.redHex));
    ok('the edited response key reaches it', r.redKey === 'q', String(r.redKey));
    ok('the edited English word reaches it', r.wordEn === 'CRIMSON', String(r.wordEn));
    ok('the edited Hebrew word reaches it', r.wordHe === 'ARGAMAN', String(r.wordHe));
    ok('only the edited stimuli are used', r.colours.length === 2, r.colours.join(','));
    await page.close();
  }

  console.log('\n[?edit= links straight to a builder]');
  {
    // Shir asked for links she could follow to see where a user changes a
    // template. There were none: a builder took three clicks through the
    // chooser and had no URL. index.html?edit=<type> now opens one directly.
    for (const key of ['stroop', 'semantic', 'subliminal', 'amp', 'number-priming', 'goal', 'masked']) {
      const page = await offlinePage(browser);
      const errs = [];
      page.on('pageerror', e => errs.push(e.message));
      await page.evaluateOnNewDocument(() => { window.alert = function () {}; });
      await page.goto(INDEX + '?edit=' + key, { waitUntil: 'load' });
      const r = await page.evaluate(() => ({
        fields: document.querySelector('.template-builder-overlay.active, .ptk-builder-overlay')?.querySelectorAll('input,select,textarea').length || 0,
        sel: (document.getElementById('experimentSelect') || {}).value
      }));
      ok('?edit=' + key + ' opens an editable builder', r.fields > 0 && r.sel === key,
         'fields=' + r.fields + ' selected=' + r.sel);
      if (key === 'amp') {
        const carriesIdSetting = await page.evaluate(() => {
          document.getElementById('amp-require-external-id').checked = true;
          document.querySelector('#amp-builder-overlay .btn-preview').click();
          return AMP.state.openedFromBuilder && AMP.requireExternalId;
        });
        ok('AMP Preview carries its recruitment ID setting', carriesIdSetting);
      }
      ok('?edit=' + key + ': no page error', errs.length === 0, errs.join(' | '));
      await page.close();
    }

    const page = await offlinePage(browser);
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(INDEX + '?edit=not-a-real-experiment', { waitUntil: 'load' });
    await new Promise(r => setTimeout(r, 600));
    const opened = await page.evaluate(() => !!document.querySelector('[id^="ptk-builder"]'));
    ok('an unknown ?edit= type opens nothing', opened === false);
    ok('unknown type: no page error', errs.length === 0, errs.join(' | '));
    await page.close();
  }
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new',
    args: ['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND','--allow-file-access-from-files', '--disable-background-timer-throttling',
           '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
  });

  try {
    await checkEditors(browser);
  } finally { await browser.close(); }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
