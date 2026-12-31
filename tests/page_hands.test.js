// Exercise the public loader API on the actual pages, using only local GETs in a disposable browser.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const puppeteer = require('puppeteer');
const site = 'D:/Dropbox/Research/PRIMING_TOOLBOX';
const base = pathToFileURL(path.join(site, 'index.html')).href;
const script = fs.readFileSync(path.join(site, 'js/page_hands_fab.js'), 'utf8');
const globals = {
  stroop: 'Stroop',
  semantic: 'Semantic',
  'number-priming': 'NumberPriming',
  subliminal: 'Subliminal',
  amp: 'AMP',
  evaluative: 'EvaluativeConditioning',
  affective: 'Affective',
  social: 'Social',
  negative: 'NegativePriming',
  masked: 'MaskedLexical',
  syntactic: 'SyntacticPriming',
  repetition: 'RepetitionPriming',
  goal: 'GoalPriming',
  moral: 'MoralPriming',
  money: 'MoneyPriming',
  advertising: 'AdvertisingPriming',
  'false-memory': 'FalseMemory',
  framing: 'DecisionFraming',
  'levels-of-processing': 'LevelsOfProcessing',
  'serial-position': 'SerialPosition',
  anchoring: 'Anchoring'
};
const legacy = {
  stroop: {
    'builder-lang1': 'lang1',
    'builder-lang2': 'lang2',
    'builder-trials': 'trialsPerCondition',
    'builder-fixation': 'fixation',
    'builder-title': 'title',
    'builder-feedback': 'showFeedback'
  },
  semantic: {
    'semantic-builder-fixation': 'timing.fixation',
    'semantic-builder-prime-duration': 'timing.primeDuration',
    'semantic-builder-soa': 'timing.soa',
    'semantic-builder-feedback': 'showFeedback',
    'semantic-builder-trials': 'trialsPerCondition'
  },
  'number-priming': {
    'builder-np-mode': 'mode',
    'builder-np-reference': 'referenceNumber',
    'builder-np-prime-duration': 'primeDuration',
    'builder-np-trials': 'trialsPerCondition',
    'builder-np-forward-mask': 'forwardMaskDuration',
    'builder-np-backward-mask': 'backwardMaskDuration',
    'builder-np-show-feedback': 'showFeedback'
  },
  subliminal: {
    'builder-prime-duration': 'timing.prime',
    'builder-forward-mask': 'timing.forwardMask',
    'builder-backward-mask': 'timing.backwardMask',
    'builder-awareness-check': 'awarenessCheck'
  },
  amp: {
    'amp-builder-fixation': 'timing.fixation',
    'amp-builder-prime': 'timing.prime',
    'amp-builder-isi': 'timing.isi',
    'amp-builder-target': 'timing.target',
    'amp-builder-trials': 'trials.perCondition'
  },
  evaluative: {
    'builder-pairings': 'pairingsPerCS',
    'builder-cs-duration': 'csDuration',
    'builder-iti': 'iti',
    'builder-rating-scale': 'ratingScale'
  }
};
let pass = 0,
  fail = 0;
const metrics = {
  scriptBytes: Buffer.byteLength(script),
  settings: 0,
  lists: 0,
  maxMs: 0,
  examples: [],
  byPage: {}
};
function ok(name, condition, detail = '') {
  if (condition) pass++;
  else {
    fail++;
    console.log('FAIL ' + name + ' ' + JSON.stringify(detail));
  }
}
function harness() {
  const report = {
    checks: 0,
    failures: [],
    sets: 0,
    lists: 0,
    entries: 0,
    chars: 0,
    look: 0,
    ms: 0,
    examples: []
  };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const assert = (name, good, detail) => {
    report.checks++;
    if (!good) report.failures.push([name, detail]);
  };
  function timed(fn) {
    const t = performance.now();
    const end = (v) => {
      const d = performance.now() - t;
      report.ms = Math.max(report.ms, d);
      assert('call under 1.5 seconds', d < 1500, Math.round(d));
      return v;
    };
    const r = fn();
    return r && typeof r.then === 'function' ? r.then(end) : end(r);
  }
  const can = () => timed(() => PageHands.can());
  const look = () => timed(() => PageHands.look());
  const act = (name, args) => timed(() => PageHands.do(name, args));
  const undo = () => timed(() => PageHands.undo());
  function inspect() {
    const menu = can(),
      raw = look(),
      seen = JSON.parse(raw),
      size = JSON.stringify(menu).length;
    report.entries = Math.max(report.entries, menu.length);
    report.chars = Math.max(report.chars, size);
    report.look = Math.max(report.look, raw.length);
    assert('JSON budgets', menu.length <= 40 && size <= 5000 && raw.length <= 1000, [
      menu.length,
      size,
      raw.length
    ]);
    assert('one entry per action', new Set(menu.map((e) => e.name)).size === menu.length);
    for (const e of menu) {
      assert(
        'action shape ' + e.name,
        eq(Object.keys(e).sort(), ['args', 'name', 'what']) &&
          /^[a-z][a-z_0-9]*$/.test(e.name) &&
          !!e.what &&
          !/[\r\n]/.test(e.what) &&
          typeof e.args === 'object'
      );
      for (const s of Object.values(e.args))
        assert(
          'argument shape ' + e.name,
          ['string', 'number', 'boolean'].includes(s.type) &&
            (Array.isArray(s.one_of)
              ? s.one_of.length > 0 && s.one_of.every((x) => typeof x === s.type)
              : typeof s.max === 'number' &&
                (s.type !== 'number' || (typeof s.min === 'number' && s.min <= s.max))),
          s
        );
      assert(
        'only permitted commands',
        !/(email|experiment_id|recruit|external_id|connect|generate|download|clear|copy|feedback_form|close|preview|get_data)/i.test(
          e.name
        ),
        e.name
      );
    }
    return { menu, seen };
  }
  const controls = (root) => [...root.querySelectorAll('input:not([type=hidden]),select,textarea')];
  const raw = (e) => (e.type === 'checkbox' ? e.checked : e.value);
  const snapshot = (root) => controls(root).map((e) => [e.tagName, e.type, raw(e)]);
  function sample(e, s) {
    if (e.id === 'builder-lang1') return 'fr';
    if (e.id === 'builder-lang2') return 'none';
    if (e.type === 'checkbox') return !e.checked;
    if (e.tagName === 'SELECT') {
      const o = [...e.options].find((x) => !x.disabled && x.value !== e.value);
      return s.type === 'number' ? Number(o.value) : o.value;
    }
    if (s.type === 'number') {
      const v = Number(e.value),
        step = Number(e.step) || 1;
      if (s.min === 0 && v !== 0) return 0;
      return v + step <= s.max ? v + step : v - step;
    }
    return 'Local change';
  }
  function valueIn(el, r) {
    return typeof r === 'boolean' ? el.checked : String(el.value);
  }
  async function setEach(menu, items, container) {
    const actions = menu.filter((e) => e.name.startsWith('set_')),
      expected = {};
    assert('all settings enumerated', actions.length === items.length, [
      actions.map((a) => a.name),
      items.map((i) => i.prop)
    ]);
    for (let n = 0; n < Math.min(actions.length, items.length); n++) {
      const a = actions[n],
        item = items[n],
        el = item.el(),
        v = sample(el, a.args.value),
        before = snapshot(container);
      const r = await act(a.name, { value: v });
      assert(
        'setting edits its real input ' + a.name,
        r.ok && valueIn(item.el(), v) === (typeof v === 'boolean' ? v : String(v)),
        [v, r, item.el().value]
      );
      const back = await undo();
      assert('setting undo ' + a.name, back.ok && eq(before, snapshot(container)), back);
      const redone = await act(a.name, { value: v });
      assert('setting redo ' + a.name, redone.ok, redone);
      if (['set_fixation_duration', 'set_experiment_title'].includes(a.name) && report.examples.length < 2)
        report.examples.push({ entry: a, args: { value: v }, result: r });
      expected[item.prop] = v;
      report.sets++;
    }
    return expected;
  }
  async function rows(menu, root) {
    const add = menu.find((a) => a.name === 'add_row');
    if (!add) return;
    const names = add.args.list?.one_of || [null];
    for (const name of names) {
      const list = name === null ? {} : { list: name },
        before = snapshot(root);
      const a = await act('add_row', list);
      assert('native add ' + name, a.ok && a.after === a.before + 1, a);
      if (!a.ok) continue;
      const actual = JSON.parse(look()).materials;
      const key = name || Object.keys(actual)[0];
      assert('complete count ' + key, actual[key]?.count === a.after, actual);
      const change = can().find((e) => e.name === 'change_row');
      const cols = Object.keys(change.args).filter((k) => k !== 'list' && k !== 'row');
      let changed;
      for (const col of cols) {
        const rule = change.args[col];
        if (rule.type !== 'string' || rule.one_of) continue;
        const v = col === 'color' || col === 'ink' ? '#123456' : rule.max === 1 ? 'Q' : 'QX';
        changed = await act('change_row', { ...list, row: 1, [col]: v });
        if (changed.ok) break;
      }
      assert('native row edit ' + key, changed?.ok, changed);
      if (changed?.ok) {
        const back = await undo();
        assert('native row edit undo ' + key, back.ok, back);
      }
      const afterAdd = snapshot(root),
        rm = await act('remove_row', { ...list, row: 1 });
      assert('native removal ' + key, rm.ok && rm.after === rm.before - 1, rm);
      if (rm.ok) {
        const u = await undo();
        assert('restore removed row and its position ' + key, u.ok && eq(snapshot(root), afterAdd), u);
      }
      const u = await undo();
      assert('undo add and exact table ' + key, u.ok && eq(snapshot(root), before), u);
      report.lists++;
    }
  }
  function privateInput(root) {
    const email = controls(root).find((e) => e.type === 'email' || e.placeholder?.includes('@'));
    if (!email) return;
    email.value = 'private@example.invalid';
    const sid = controls(root)[controls(root).indexOf(email) + 1];
    sid.value = 'PRIVATE-STUDY-9328';
    const out = look() + JSON.stringify(can());
    assert('no identity in observations', !out.includes(email.value) && !out.includes(sid.value));
  }
  async function running() {
    assert('can refuses during run', can().length === 0);
    const l = JSON.parse(look());
    assert('look refuses during run', l.run === true && l.problem === 'A run is going on.', l);
    for (const result of [await act('go_to', { place: 'front' }), await undo()])
      assert('action refuses during run', !result.ok && result.why === 'A run is going on.', result);
  }
  window.testHands = {
    report,
    eq,
    assert,
    can,
    look,
    act,
    undo,
    inspect,
    controls,
    raw,
    snapshot,
    sample,
    setEach,
    rows,
    privateInput,
    running
  };
}

async function template({ key, modName, map }) {
  const h = testHands,
    opened = await h.act('open_template', { experiment: key });
  h.assert('open actual editor', opened.ok, opened);
  if (!opened.ok) return h.report;
  const root = document.querySelector('.template-builder-overlay.active,.ptk-builder-overlay'),
    m = window[modName];
  h.privateInput(root);
  const { menu } = h.inspect();
  const sec = menu.find((e) => e.name === 'open_section');
  if (sec) {
    const v = sec.args.section.one_of.at(-1),
      r = await h.act('open_section', { section: v });
    h.assert('open section', r.ok && r.after === v, r);
    await h.undo();
  }
  let items = [];
  if (map) {
    items = h
      .controls(root)
      .filter((e) => map[e.id])
      .map((e) => ({ el: () => document.getElementById(e.id), prop: map[e.id] }));
  } else {
    const s = m.spec(),
      nums = [...root.querySelectorAll('input[type=number]')];
    const props = (s.timingFields || []).map((f) => 'timing.' + f.key);
    if (s.practice) props.push('practiceTrials');
    if (s.repetitions) props.push(s.repetitions.prop);
    items = props.map((prop, i) => ({ prop, el: () => nums[i] }));
  }
  await h.rows(menu, root);
  let expected = await h.setEach(menu, items, root);
  h.inspect();
  const dirty = await h.act('go_to', { place: 'front' });
  h.assert('edits block navigation', !dirty.ok && /edits/.test(dirty.why), dirty);
  const button = [...root.querySelectorAll('button')].find((b) =>
    /^(Preview it|Preview Experiment)$/.test(b.textContent.trim())
  );
  button.click();
  m.start();
  for (const [path, v] of Object.entries(expected)) {
    let actual;
    if (key === 'stroop') actual = path === 'lang1' || path === 'lang2' ? m.state[path] : m.runSettings[path];
    else if (key === 'number-priming') actual = m.builderSettings[path];
    else if (key === 'evaluative') actual = m.params[path];
    else if (key === 'subliminal' && path === 'awarenessCheck')
      actual = m.state.trials.some((t) => t.trialType === 'awareness');
    else actual = path.split('.').reduce((o, k) => o?.[k], key === 'amp' ? m.config : m);
    const want = path === 'showFeedback' && typeof v === 'string' ? v === 'yes' : v;
    h.assert('Preview/Start reads ' + path, String(actual) === String(want), [actual, want]);
  }
  await h.running();
  return h.report;
}

async function build(key) {
  const h = testHands,
    root = document.getElementById('sb-root'),
    timeline = key === 'build_on_timeline';
  const { menu } = h.inspect();
  h.privateInput(root);
  if (!timeline) {
    const original = h.snapshot(root),
      fill = await h.act('fill_worked_example', {});
    h.assert('native eight-row example', fill.ok && fill.after === 8, fill);
    const old = await h.undo();
    h.assert('restore example inputs', old.ok && h.eq(original, h.snapshot(root)), old);
    const check = await h.act('check_design', {});
    h.assert(
      'page design check speaks',
      check.ok &&
        check.after.length > 0 &&
        check.after.length <= 500 &&
        document.getElementById('sb-msg').textContent.startsWith(check.after.slice(0, 25)),
      check
    );
    await h.undo();
    const r = await h.act('change_row', { list: 'trials', row: 1, target: 'Authored' });
    h.assert(
      'worked example protects authored rows',
      r.ok &&
        !h.can().some((a) => a.name === 'fill_worked_example') &&
        !(await h.act('fill_worked_example', {})).ok
    );
    await h.undo();
  }
  await h.rows(menu, root);
  const timings = [
    'fixation_ms',
    'prime_duration_ms',
    'ISI_ms',
    'target_duration_ms',
    'response_window_ms',
    'ITI_ms'
  ];
  const props = [
    'name',
    'description',
    'instructions',
    'trials.repetitions',
    'baseline',
    'trials.randomize',
    'feedback.show'
  ];
  if (!timeline) props.push(...timings.map((k) => 'presentation.' + k), 'presentation.mode');
  props.push(
    'abcd.A',
    'abcd.A_multiple',
    'abcd.B',
    'abcd.C',
    'abcd.D',
    'abcd.association',
    'abcd.secondariness',
    'abcd.modulation',
    'abcd.notes'
  );
  if (timeline) props.push(...timings.map((k) => 'presentation.' + k));
  function nodes() {
    const first = root.querySelector('.sb-sec');
    const result = h.controls(root).filter((e) => !first.contains(e) && !e.closest('#sb-keys,#sb-rows'));
    if (timeline) result.push(...document.querySelectorAll('#tl-editor-fab input[data-key]'));
    return result;
  }
  const items = props.map((prop, i) => ({ prop, el: () => nodes()[i] })),
    values = await h.setEach(menu, items, document.body);
  const cfg = ScratchBuilder.buildConfig();
  // This is the configuration serialized by the participant link.
  for (const [prop, v] of Object.entries(values)) {
    let actual = prop.split('.').reduce((o, k) => o?.[k], cfg);
    if (prop === 'abcd.A') actual = actual?.join('\n');
    h.assert('participant configuration reads ' + prop, String(actual) === String(v), [actual, v]);
  }
  h.inspect();
  if (!timeline) {
    const title = menu.find((e) => e.name === 'set_experiment_title');
    const boxed = 'private@example.invalid PRIVATE-STUDY-9328';
    const r = await h.act(title.name, { value: boxed });
    h.assert(
      'copied identity stays private in returned text',
      r.ok &&
        !JSON.stringify(r).includes('PRIVATE-STUDY-9328') &&
        !h.look().includes('private@example.invalid') &&
        !JSON.stringify(h.can()).includes('PRIVATE-STUDY-9328')
    );
    for (const e of h
      .can()
      .filter(
        (a) =>
          a.name.startsWith('set_') &&
          a.args.value.type === 'string' &&
          a.args.value.max &&
          !a.args.value.one_of
      )) {
      if (!e.name.includes('baseline'))
        await h.act(e.name, {
          value: '"\\'.repeat(Math.ceil(e.args.value.max / 2)).slice(0, e.args.value.max)
        });
    }
    h.inspect();
  }
  return h.report;
}

async function boundaries() {
  const h = testHands,
    front = h.inspect().menu;
  h.assert(
    '21 template destinations',
    front.find((e) => e.name === 'open_template').args.experiment.one_of.length === 21
  );
  h.assert(
    '24 navigation destinations',
    front.find((e) => e.name === 'go_to').args.place.one_of.length === 24
  );
  const open = await h.act('open_template', { experiment: 'stroop' });
  const u = await h.undo();
  h.assert(
    'undo closes only the pristine editor',
    open.ok && u.ok && !document.querySelector('.template-builder-overlay.active')
  );
  await h.act('open_template', { experiment: 'stroop' });
  const root = document.querySelector('.template-builder-overlay.active'),
    menu = h.can();
  const title = menu.find((e) => e.name === 'set_experiment_title'),
    fix = menu.find((e) => e.name === 'set_fixation_duration');
  const original = h.snapshot(root),
    take = (name) => menu.find((e) => e.name === name);
  for (const [n, args] of [
    ['close_builder', {}],
    ['generate_link', {}],
    ['set_email', { value: 'nobody' }],
    ['set_experiment_id', { value: 'id' }],
    ['preview', {}],
    [fix.name, { value: '500' }],
    [fix.name, { value: 199 }],
    [fix.name, { value: 2001 }],
    [fix.name, { value: NaN }],
    [fix.name, { value: true }],
    [fix.name, {}],
    [fix.name, { value: 600, unused: true }],
    [title.name, { value: 'Z'.repeat(121) }],
    [title.name, { value: '<b>plain</b>' }],
    ['remove_row', { row: 0 }],
    ['change_row', { row: 1, unknown: 'X' }],
    ['add_row', { row: 1 }],
    ['go_to', { place: 'outside' }],
    ['open_section', { section: 'missing' }]
  ]) {
    const r = await h.act(n, args);
    h.assert(
      'invalid command refused ' + n,
      !r.ok && typeof r.why === 'string' && h.eq(original, h.snapshot(root)),
      r
    );
  }
  const target = document.getElementById('builder-title'),
    other = document.getElementById('builder-fixation');
  const remove = menu.find((e) => e.name === 'remove_row'),
    removal = await h.act('remove_row', { row: 4 });
  h.assert('native removal example', removal.ok, removal);
  await h.undo();
  await h.act('open_section', { section: 'params' });
  other.focus();
  const r = await h.act(title.name, { value: 'My session' });
  h.assert('editing does not move keyboard focus', r.ok && document.activeElement === other);
  const seen = h.look();
  h.assert('visitor text is marked', seen.includes('typed:My session'));
  target.value = 'visitor';
  target.dispatchEvent(new Event('input', { bubbles: true }));
  const conflict = await h.undo();
  h.assert('undo keeps a later visitor edit', !conflict.ok && target.value === 'visitor', conflict);
  const seq = await Promise.all([h.act(fix.name, { value: 600 }), h.act(fix.name, { value: 900 }), h.undo()]);
  h.assert(
    'calls execute in submission order',
    seq[0].after === 600 && seq[1].before === 600 && seq[1].after === 900 && seq[2].after === 600,
    seq
  );
  const fieldResult = await h.act(fix.name, { value: 700 });
  target.value = 'another edit';
  target.dispatchEvent(new Event('change', { bubbles: true }));
  const unrelated = await h.undo();
  h.assert(
    'other visitor edits survive undo',
    fieldResult.ok && unrelated.ok && other.value === '600' && target.value === 'another edit',
    unrelated
  );
  for (let i = 0; i < 23; i++) await h.act(fix.name, { value: 700 + i });
  for (let i = 0; i < 20; i++) h.assert('retained undo step', (await h.undo()).ok);
  h.assert('twenty-step undo bound', !(await h.undo()).ok);
  PTA.participantLink = true;
  h.assert(
    'protected participant page exposes no controls',
    h.can().length === 0 && !(await h.act(fix.name, { value: 500 })).ok
  );
  PTA.participantLink = false;
  h.report.examples = [
    { entry: fix, args: { value: 600 }, result: seq[0] },
    { entry: title, args: { value: 'My session' }, result: r },
    { entry: remove, args: { row: 4 }, result: removal }
  ];
  return h.report;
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
  async function page(url, beforeLoad) {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage();
    let sent = 0;
    await p.setRequestInterception(true);
    p.on('request', (r) => (r.method() === 'GET' && r.url().startsWith('file:') ? r.continue() : r.abort()));
    p.on('response', (r) => {
      if (!r.url().startsWith('file:')) sent++;
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('dialog', (d) => {
      errors.push('unexpected dialog ' + d.message());
      return d.dismiss();
    });
    await p.evaluateOnNewDocument(() => {
      window.__PTBX_NO_TELEMETRY = true;
      const put = Storage.prototype.setItem;
      window.storageWrites = [];
      Storage.prototype.setItem = function (k, v) {
        window.storageWrites.push(k);
        return put.call(this, k, v);
      };
    });
    await p.goto(url, { waitUntil: 'load' });
    if (beforeLoad) await p.evaluate(beforeLoad);
    await p.evaluate(() => {
      window.beforeHandsStorage = storageWrites.length;
      if (window.PTA) {
        PTA.logEvent = () => {};
        PTA.saveAllResults = async () => ({});
        PTA.saveToSupabase = async () => true;
      }
    });
    const footprint = () =>
      p.evaluate(() => ({
        keys: storageWrites.slice(),
        value: document.querySelector('#experimentSelect')?.value,
        active: document.activeElement.tagName,
        forms: [...document.querySelectorAll('input,select,textarea')].map((e) => [e.value, e.checked])
      }));
    const before = await footprint();
    await p.addScriptTag({ content: script });
    const after = await footprint();
    ok('loading is inert ' + url.split('/').pop(), JSON.stringify(before) === JSON.stringify(after));
    await p.evaluate(harness);
    return { ctx, p, errors, sent: () => sent };
  }
  function record(key, o) {
    pass += o.checks - o.failures.length;
    fail += o.failures.length;
    for (const r of o.failures) console.log('FAIL ' + key + ' ' + JSON.stringify(r).slice(0, 800));
    metrics.settings += o.sets;
    metrics.lists += o.lists;
    metrics.maxMs = Math.max(metrics.maxMs, Math.ceil(o.ms));
    metrics.byPage[key] = {
      entries: o.entries,
      can: o.chars,
      look: o.look,
      settings: o.sets,
      lists: o.lists
    };
    if (key === 'boundaries') metrics.examples = o.examples;
    console.log(
      key +
        ' ' +
        o.checks +
        ' checks, ' +
        o.failures.length +
        ' failures; ' +
        o.entries +
        ' entries, ' +
        o.chars +
        ' / ' +
        o.look +
        ' characters'
    );
  }
  async function run(key, url, fn, arg) {
    let scene;
    try {
      scene = await page(url);
      const o = await scene.p.evaluate(fn, arg);
      record(key, o);
      const keys = await scene.p.evaluate(() => [
        ...new Set(window.storageWrites.slice(window.beforeHandsStorage))
      ]);
      const normal =
        key === 'build_from_scratch'
          ? ['ptbx_scratch_draft_fab']
          : key === 'build_on_timeline'
            ? ['ptbx_scratch_draft_fab', 'ptbx_trial_plan_fab']
            : [];
      ok(
        key + ' only native storage keys',
        keys.every((k) => normal.includes(k)),
        keys
      );
      ok(key + ' no remote responses or page errors', !scene.sent() && !scene.errors.length, scene.errors);
    } catch (e) {
      ok(key + ' completed', false, e.message);
    } finally {
      if (scene) await scene.ctx.close();
    }
  }
  try {
    await run('boundaries', base, boundaries);
    for (const [key, name] of Object.entries(globals))
      await run(key, base, template, { key, modName: name, map: legacy[key] });
    for (const [key, file] of [
      ['build_from_scratch', 'from-scratch'],
      ['build_on_timeline', 'timeline']
    ])
      await run(key, new URL('build/' + file + '.html', base).href, build, key);
    const late = await page(base + '?edit=stroop', () => {
      const el = document.getElementById('builder-fixation');
      el.value = '725';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    try {
      ok(
        'late attachment recognizes an edited HTML default',
        await late.p.evaluate(
          async () =>
            JSON.parse(PageHands.look()).changed.fixation_duration === 'typed:725' &&
            !(await PageHands.do('go_to', { place: 'front' })).ok
        )
      );
    } finally {
      await late.ctx.close();
    }
    const cancel = await page(base);
    try {
      ok(
        'a visitor edit in the departure interval keeps the page',
        await cancel.p.evaluate(async () => {
          await PageHands.do('open_template', { experiment: 'stroop' });
          const r = await PageHands.do('go_to', { place: 'build_from_scratch' });
          const el = document.getElementById('builder-title');
          el.value = 'Just typed';
          el.dispatchEvent(new Event('input', { bubbles: true }));
          await new Promise((done) => setTimeout(done, 380));
          return r.ok && location.pathname.endsWith('index.html') && el.value === 'Just typed';
        })
      );
    } finally {
      await cancel.ctx.close();
    }
    const payload = encodeURIComponent(
      Buffer.from(JSON.stringify({ template: 'stroop-language', lang1: 'en', lang2: 'none' })).toString(
        'base64'
      )
    );
    const participant = await page(base + '?exp=' + payload);
    try {
      ok(
        'actual participant link refuses all edits',
        await participant.p.evaluate(
          async () =>
            !!PTA.participantLink &&
            !PageHands.can().length &&
            !(await PageHands.do('open_template', { experiment: 'amp' })).ok &&
            !(await PageHands.undo()).ok
        )
      );
    } finally {
      await participant.ctx.close();
    }
    const scene = await page(new URL('build/from-scratch.html', base).href);
    try {
      const nav = scene.p.waitForNavigation({ waitUntil: 'load', timeout: 4000 });
      const reply = await scene.p.evaluate(async () => {
        const start = performance.now(),
          r = await PageHands.do('go_to', { place: 'subliminal' }),
          elapsed = performance.now() - start;
        return [r, elapsed, location.pathname, await PageHands.undo()];
      });
      ok(
        'navigation acknowledges on original page',
        reply[0].ok && reply[1] < 300 && reply[2].endsWith('/build/from-scratch.html') && !reply[3].ok,
        reply
      );
      await nav;
      ok(
        'real destination opens specified template',
        scene.p.url().endsWith('index.html?edit=subliminal') &&
          !!(await scene.p.$('#subliminal-builder-overlay.active'))
      );
    } finally {
      await scene.ctx.close();
    }
    const files = fs.readdirSync(path.join(site, 'teach')).filter((f) => f.endsWith('.html'));
    const t = await page(new URL('teach/' + files[0], base).href);
    try {
      ok(
        'teach page is read only',
        await t.p.evaluate(
          async () => PageHands.can().length === 0 && !(await PageHands.do('go_to', { place: 'front' })).ok
        )
      );
    } finally {
      await t.ctx.close();
    }
  } finally {
    await browser.close();
  }
}
main()
  .catch((e) => ok('test completion', false, e.message))
  .finally(() => {
    console.log('METRICS ' + JSON.stringify(metrics));
    console.log(pass + ' passed, ' + fail + ' failed');
    process.exitCode = fail ? 1 : 0;
  });
