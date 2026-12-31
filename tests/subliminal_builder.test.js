// First version, 2026-12-30. Check masked-word timing, materials and balance on index.html.
const puppeteer = require('puppeteer');
const path = require('path');
const { pathToFileURL } = require('url');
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
async function runState(p) {
  return p.evaluate(() => {
    const s = Subliminal;
    // Start normally and inspect the generated block before the first fixation finishes.
    s.start();
    const counts = (kind) =>
      s.state.trials
        .filter((t) => t.relation === kind)
        .map((t) => t.target)
        .sort();
    return {
      timing: [s.timing.prime, s.timing.forwardMask, s.timing.backwardMask, s.timing.fixation],
      related: counts('related'),
      unrelated: counts('unrelated'),
      nonwords: counts('nonword'),
      awareness: counts('awareness').length,
      own: s.state.trials.some(
        (t) =>
          t.relation === 'unrelated' &&
          s.builderStimuli.some((r) => r.prime === t.prime && r.target === t.target)
      )
    };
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
    const p = await browser.newPage(),
      errors = [];
    await p.setRequestInterception(true);
    p.on('request', (r) => (r.url().startsWith('file:') && r.method() === 'GET' ? r.continue() : r.abort()));
    p.on('pageerror', (e) => errors.push(e.message));
    await p.evaluateOnNewDocument(() => {
      window.__PTBX_NO_TELEMETRY = true;
      window.alert = (m) => {
        window.testMessage = m;
      };
    });
    const go = (url) => p.goto(url, { waitUntil: 'load' });
    await go(INDEX + '?edit=subliminal');
    const present = await p.$('#subliminal-builder-overlay.active');
    ok('direct edit opens the real builder', !!present);
    if (present) {
      const shape = await p.evaluate(() => {
        const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
        const b = document.querySelector('#subliminal-builder-overlay');
        const txt = b.textContent.replace(/\s+/g, ' ');
        return {
          unique: new Set(ids).size === ids.length,
          sections: b.querySelectorAll('.collapsible-section').length,
          note: /33 ms.{0,55}(two|2).{0,40}60/i.test(txt),
          awareness: /yes.{0,8}no|Y.{0,6}N\b/i.test(txt),
          actions: ['Preview Experiment', 'Generate Shareable Link', 'Test Connection'].every((t) =>
            [...b.querySelectorAll('button')].some((e) => e.textContent.trim() === t)
          )
        };
      });
      ok(
        'unique IDs and familiar builder controls',
        shape.unique && shape.sections >= 3 && shape.actions,
        shape
      );
      ok(
        'frame quantization and the actual awareness question are explained',
        shape.note && shape.awareness,
        shape
      );
      const connection = await p.evaluate(() => {
        const section = document.getElementById('subliminal-section-data');
        const header = section.querySelector('button');
        const content = section.querySelector('.collapsible-content');
        const setup = document.getElementById('subliminal-connection-status');
        const before = setup.textContent;
        let target;
        PTA.paintConnectionStatus = (el, status) => {
          target = el.id;
          status.textContent = 'Checked offline';
        };
        header.click();
        const expanded = header.getAttribute('aria-expanded') === 'true' && !content.inert;
        section.querySelector('.btn-test-connection').click();
        header.click();
        return (
          expanded &&
          content.inert &&
          header.getAttribute('aria-expanded') === 'false' &&
          target === 'subliminal-builder-connection-status' &&
          before === setup.textContent
        );
      });
      ok('connection test reports in the builder and the section opens and closes', connection);
      for (const enabled of [true, false]) {
        for (const route of ['preview', 'link']) {
          await go(INDEX + '?edit=subliminal');
          const link = await p.evaluate(
            ({ enabled, route }) => {
              const b = document.getElementById('subliminal-builder-overlay'),
                s = Subliminal;
              s.removeStimulusRow(3);
              s.addNonword();
              const set = (el, val) => {
                el.value = val;
                el.dispatchEvent(new Event('change', { bubbles: true }));
              };
              ['FIRST', 'SECOND', 'THIRD'].forEach((word, i) => {
                const cells = b
                  .querySelectorAll('#subliminal-stimulus-table-body tr')
                  [i].querySelectorAll('input');
                set(cells[0], 'CUE' + i);
                set(cells[1], word);
              });
              ['NAX', 'NEX', 'NIX', 'NOX', 'NUX'].forEach((word, i) =>
                set(b.querySelectorAll('#subliminal-nonwords-list input')[i], word)
              );
              // Reading on each action must work without an input event from a slider.
              document.getElementById('builder-prime-duration').value = 50;
              document.getElementById('builder-forward-mask').value = 750;
              document.getElementById('builder-backward-mask').value = 175;
              document.getElementById('builder-awareness-check').checked = enabled;
              document.getElementById('subliminalExperimenterEmail').value = 'test@example.invalid';
              document.getElementById('subliminalExperimentId').value = 'local-test';
              if (route === 'preview') {
                b.querySelector('.btn-preview').click();
                return;
              }
              b.querySelector('.btn-generate').click();
              return document.querySelector('#subliminal-link-modal input').value;
            },
            { enabled, route }
          );
          if (route === 'link') await go(link);
          const r = await runState(p),
            who = route + ' awareness=' + enabled;
          ok(who + ' timings survive Start', r.timing.join() === '50,750,175,500', r.timing);
          ok(
            who + ' every target once in each condition per repetition',
            r.related.join() === 'FIRST,FIRST,SECOND,SECOND,THIRD,THIRD' &&
              r.related.join() === r.unrelated.join() &&
              !r.own,
            r
          );
          ok(
            who + ' every supplied nonword is used',
            r.nonwords.join() === 'NAX,NAX,NEX,NEX,NIX,NIX,NOX,NOX,NUX,NUX',
            r.nonwords
          );
          ok(who + ' expected awareness trial count', r.awareness === (enabled ? 2 : 0), r.awareness);
          if (route === 'preview' && enabled) {
            await p.evaluate(() => {
              Subliminal.close();
              Subliminal.closeBuilder();
              Subliminal.open();
            });
            const demo = await runState(p);
            ok(
              'a subsequent front run uses its original materials, timing and checks',
              demo.timing.join() === '33,500,100,500' &&
                demo.awareness === 0 &&
                demo.related.join() === 'BUTTER,BUTTER,CHAIR,CHAIR,NURSE,NURSE,QUEEN,QUEEN',
              demo
            );
          }
        }
      }
      await go(INDEX + '?edit=subliminal');
      const refused = await p.evaluate(() => {
        const s = Subliminal;
        s.builderStimuli[0].target = '';
        document.getElementById('subliminalExperimenterEmail').value = 'test@example.invalid';
        document.getElementById('subliminalExperimentId').value = 'invalid';
        s.previewFromBuilder();
        const preview = window.testMessage;
        window.testMessage = '';
        s.generateLink();
        return {
          preview,
          share: window.testMessage,
          editor: document.getElementById('subliminal-builder-overlay').classList.contains('active'),
          link: !!document.getElementById('subliminal-link-modal')
        };
      });
      ok(
        'an incomplete row explains the refusal on both actions and keeps edits',
        refused.preview && refused.share && refused.editor && !refused.link,
        refused
      );
    }
    const base = { template: 'subliminal-priming' };

    // the answers of the awareness checks: to the table and to the files, in the order they were given
    for (const enabled of [true, false]) {
      await go(fromConfig({ ...base, awarenessCheck: enabled, experimenterEmail: 'test@example.invalid', userExperimentId: 'local-test' }));
      const got = await p.evaluate(async () => {
        const s = Subliminal;
        let saved = null, file = null;
        PTA.saveAllResults = (table, rows) => { saved = { table, rows }; return Promise.resolve({ error: null }); };
        URL.createObjectURL = (blob) => { file = blob; return '#'; };
        s.start();
        const kinds = s.state.trials.map((t) => t.relation);
        s.state.trials.forEach((t, i) => {
          s._clearTimers();
          s.state.currentTrial = i;
          t.primeActualMs = 33; t.primeFramesShown = 2;
          s.showTarget(t);
          s.handleResponse(t.trialType === 'awareness' ? (i % 2 ? 'y' : 'n') : 'arrowright');
        });
        s._clearTimers();
        s.showResults();
        s.exportCSV();
        const csv = (await file.text()).trim().split('\n').slice(1);
        return { kinds, rows: saved.rows, table: saved.table, csv };
      });
      const checks = got.rows.filter((r) => r.relation === 'awareness');
      ok('awareness=' + enabled + ': one row for every trial, in order', got.table === 'subliminal_results' &&
        got.rows.map((r) => r.relation).join() === got.kinds.join() &&
        got.rows.every((r, i) => r.trial_number === i + 1), got.rows.length);
      ok('awareness=' + enabled + ': the checks are saved as yes or no, never as right or wrong', checks.length === (enabled ? 2 : 0) &&
        checks.every((r) => r.response === ((r.trial_number - 1) % 2 ? 'yes' : 'no') && r.correct === null && r.prime && r.prime_actual_ms === 33), checks);
      ok('awareness=' + enabled + ': the file has the same rows', got.csv.length === got.rows.length &&
        got.csv.filter((l) => /awareness/.test(l)).length === checks.length, got.csv.length);
    }

    // what the materials make is said under them, and too few nonwords are named
    await go(INDEX + '?edit=subliminal');
    const lines = await p.evaluate(() => {
      const say = () => document.getElementById('subliminal-materials-line')?.textContent || '';
      const first = say();
      Subliminal.addStimulusRow(); Subliminal.addStimulusRow(); Subliminal.addStimulusRow();
      const more = say();
      Subliminal.removeNonword(0);
      return { first, more, fewer: say() };
    });
    ok('the number of trials is said and follows the table',
      lines.first === 'This makes 24 trials: 16 end with a word and 8 with a nonword.' && /36 trials: 28 .* 8 /.test(lines.more) && /Add nonwords/.test(lines.more) && /34 trials/.test(lines.fewer), lines);
    await go(
      fromConfig({
        ...base,
        timing: { prime: 9999, forwardMask: '400', backwardMask: -1, fixation: 20000 },
        awarenessCheck: 'yes'
      })
    );
    const bounded = await runState(p);
    ok(
      'bad link timing falls back to defaults and a string cannot enable awareness',
      bounded.timing.join() === '33,500,100,500' && !bounded.awareness,
      bounded
    );
    await go(fromConfig({ ...base, timing: { prime: 17, forwardMask: 100, backwardMask: 50, fixation: 0 } }));
    ok(
      'valid lower bounds including zero fixation survive Start',
      (await runState(p)).timing.join() === '17,100,50,0'
    );
    await go(
      fromConfig({ ...base, timing: { prime: 67, forwardMask: 1000, backwardMask: 500, fixation: 10000 } })
    );
    ok('valid upper bounds survive Start', (await runState(p)).timing.join() === '67,1000,500,10000');
    for (const cfg of [
      { stimuli: [{ prime: 'ONE', target: 'ONLY' }] },
      { nonwords: [] },
      {
        stimuli: [
          { prime: 'X', target: 'A' },
          { prime: 'X', target: 'B' }
        ]
      },
      { nonwords: [null] },
      { nonwords: [' nurse '] },
      {
        stimuli: [
          { prime: 'CUE1', target: 'WORD' },
          { prime: 'CUE2', target: ' word ' }
        ]
      }
    ]) {
      await go(fromConfig({ ...base, ...cfg }));
      const reject = await p.evaluate(() => ({
        message: window.testMessage,
        opened: document.getElementById('subliminal-overlay').classList.contains('active')
      }));
      ok(
        'unusable linked materials are refused with an explanation',
        !reject.opened && !!reject.message,
        reject
      );
    }
    await go(
      fromConfig({
        ...base,
        stimuli: ['A', 'A', 'B', 'C'].map((prime, i) => ({ prime, target: 'WORD' + i })),
        nonwords: ['NUX']
      })
    );
    const repeated = await runState(p);
    ok(
      'a repeated prime that permits a balanced assignment can run',
      !repeated.own &&
        repeated.related.length === 8 &&
        repeated.related.join() === repeated.unrelated.join() &&
        repeated.nonwords.length === 2,
      repeated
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
