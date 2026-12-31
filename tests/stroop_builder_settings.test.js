// First version, 2026-12-30. Drive the actual builder, participant links and scheduler offline.
const puppeteer = require('puppeteer');
const { pathToFileURL } = require('url');
const path = require('path');
const INDEX = pathToFileURL(
  path.join(process.env.PTBX_BUILDER_TEST_SITE || 'D:/Dropbox/Research/PRIMING_TOOLBOX', 'index.html')
).href;
let pass = 0,
  fail = 0;
function ok(name, value, actual) {
  if (value) {
    pass++;
    console.log('  ok   ' + name);
  } else {
    fail++;
    console.log('  FAIL ' + name + '  ' + JSON.stringify(actual));
  }
}
function fromConfig(config) {
  return INDEX + '?exp=' + encodeURIComponent(Buffer.from(JSON.stringify(config)).toString('base64'));
}
async function observeRun(p) {
  return p.evaluate(() => {
    const s = Stroop,
      callbacks = [],
      delays = [];
    s._after = (callback, ms) => {
      callbacks.push(callback);
      delays.push(ms);
    };
    const heading = document.querySelector('#stroop-setup h2');
    const out = { title: heading.textContent, elementsInTitle: heading.children.length };
    s.start();
    out.count = s.state.trials.length;
    const cells = {};
    for (const t of s.state.trials) {
      const k = [t.language, t.inkColor, t.congruent].join('|');
      cells[k] = (cells[k] || 0) + 1;
    }
    out.reps = [...new Set(Object.values(cells))];
    out.fixation = delays[0];
    out.answers = [];
    const stimulus = document.getElementById('stroop-stimulus');
    for (const correct of [true, false]) {
      callbacks.shift()();
      const trial = s.state.trials[s.state.currentTrial];
      const ink = correct ? trial.inkColor : Object.keys(s.data.colors).find((k) => k !== trial.inkColor);
      const before = delays.length;
      s.handleResponse(s.data.colors[ink].keys[0]);
      out.answers.push({
        text: stimulus.textContent,
        next: delays.slice(before),
        scored: s.state.results.at(-1).correct
      });
      if (/Correct|Incorrect/.test(stimulus.textContent)) callbacks.shift()();
    }
    return out;
  });
}
async function main() {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: [
      '--allow-file-access-from-files',
      '--disable-background-networking',
      '--no-proxy-server',
      '--host-resolver-rules=MAP * ~NOTFOUND'
    ]
  });
  try {
    const p = await browser.newPage();
    await p.setRequestInterception(true);
    p.on('request', (r) => (r.url().startsWith('file:') && r.method() === 'GET' ? r.continue() : r.abort()));
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.evaluateOnNewDocument(() => {
      window.__PTBX_NO_TELEMETRY = true;
      window.alert = (m) => {
        window.lastAlert = m;
      };
    });
    const go = (url) => p.goto(url, { waitUntil: 'load' });
    await go(INDEX + '?edit=stroop');
    const menu = await p.evaluate(() => {
      const texts = () => [...document.getElementById('builder-trials').options].map((o) => o.textContent);
      const original = texts();
      Stroop.addStimulusRow();
      const five = texts();
      Stroop.removeStimulusRow(4);
      return { original, five, restored: texts() };
    });
    ok(
      'four and five colors have their real totals; removing a row restores them',
      [48, 80, 160].every(
        (n, i) => menu.original[i].includes(String(n)) && menu.restored[i] === menu.original[i]
      ) && [60, 100, 200].every((n, i) => menu.five[i].includes(String(n))),
      menu
    );
    const title = 'Class <b>morning</b>';
    for (const [lang, n, total] of [
      ['none', 5, 80],
      ['he', 10, 160]
    ]) {
      for (const route of ['preview', 'link']) {
        await go(INDEX + '?edit=stroop');
        const link = await p.evaluate(
          ({ lang, n, title, route }) => {
            const set = (id, value) => {
              const e = document.getElementById(id);
              e.value = value;
              e.dispatchEvent(new Event('change', { bubbles: true }));
            };
            set('builder-lang2', lang);
            set('builder-trials', String(n));
            set('builder-fixation', '735');
            set('builder-feedback', 'no');
            set('builder-title', title);
            set('stroopExperimenterEmail', 'test@example.invalid');
            set('stroopExperimentId', 'local-test');
            if (route === 'preview') {
              document.querySelector('#stroop-builder-overlay .btn-preview').click();
              return;
            }
            document.querySelector('#stroop-builder-overlay .btn-generate').click();
            return document.querySelector('#stroop-link-modal input').value;
          },
          { lang, n, title, route }
        );
        if (route === 'link') await go(link);
        const r = await observeRun(p),
          label = lang + ' ' + route + ' ';
        ok(label + 'custom title is literal text', r.title === title && !r.elementsInTitle, r.title);
        ok(
          label + 'count and cell balance',
          r.count === total && r.reps.length === 1 && r.reps[0] === n * (lang === 'none' ? 2 : 1),
          [r.count, r.reps]
        );
        ok(label + 'actual fixation delay', r.fixation === 735, r.fixation);
        ok(
          label + 'correct and incorrect are scored and immediately advance to fixation',
          r.answers.every(
            (a, i) => a.scored === (i === 0) && a.text.trim() === '+' && a.next.join() === '735'
          ),
          r.answers
        );
      }
    }
    await go(INDEX + '?edit=stroop');
    const edges = await p.evaluate(() => {
      const fix = document.getElementById('builder-fixation'),
        s = document.getElementById('builder-title');
      const seen = [];
      for (const f of [-5, 9000]) {
        fix.value = f;
        fix.dispatchEvent(new Event('change', { bubbles: true }));
        seen.push(fix.value);
      }
      s.value = 'X'.repeat(140);
      Stroop.previewFromBuilder();
      const title = document.querySelector('#stroop-setup h2').textContent;
      Stroop.close();
      Stroop.closeBuilder();
      Stroop.open();
      return { seen, title, front: document.querySelector('#stroop-setup h2').textContent };
    });
    ok('field shows the two limits', edges.seen.join() === '200,2000', edges.seen);
    ok(
      'preview limits long titles and a plain front run resets the title',
      edges.title === 'X'.repeat(120) && edges.front === 'Stroop Language Dominance Test',
      edges.front
    );
    const base = { template: 'stroop-language', lang1: 'en', lang2: 'none' };
    for (const value of [undefined, 0, 10000, -1, 10001, '650', null]) {
      await go(fromConfig({ ...base, fixation: value }));
      const r = await observeRun(p),
        expected = value === 0 || value === 10000 ? value : 500;
      ok(
        'link fixation ' + JSON.stringify(value) + ' and historical defaults',
        r.fixation === expected &&
          r.title === 'Stroop Test' &&
          r.count === 48 &&
          r.answers.map((a) => a.text).join() === 'Correct,Incorrect',
        [r.fixation, r.title, r.count]
      );
    }
    await go(fromConfig({ ...base, title: 'T'.repeat(140), trialsPerCondition: 999 }));
    const limited = await observeRun(p);
    ok(
      'link bounds the title and rejects an unsupported repetition count',
      limited.title.length === 120 && limited.count === 48,
      [limited.title.length, limited.count]
    );
    await go(fromConfig({ ...base, title: 'A'.repeat(119) + '\u{1F642}' }));
    const heading = await p.$eval('#stroop-setup h2', (el) => el.textContent);
    ok('title limit keeps the last character whole', heading === 'A'.repeat(119), heading.length);
    await go(INDEX + '?open=stroop');
    const plain = await observeRun(p);
    ok(
      'unchanged two-language front run',
      plain.count === 48 &&
        plain.reps.join() === '3' &&
        plain.fixation === 500 &&
        plain.answers[0].next.join() === '300' &&
        plain.title === 'Stroop Language Dominance Test',
      plain
    );
    ok('no page errors', !errors.length, errors);
  } finally {
    await browser.close();
  }
}
main()
  .catch((e) => {
    fail++;
    console.error(e);
  })
  .finally(() => {
    console.log(pass + ' passed, ' + fail + ' failed');
    process.exitCode = fail ? 1 : 0;
  });
