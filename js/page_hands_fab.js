/* PageHands: what Danit, the guide who speaks, can do on this page when an author asks her to.
 *
 * NEW FILE, 2026-12-31. No page links it. js/danit_fab.js asks for it when she stands on a page where an experiment is built.
 *
 *   can()           the list of things that are possible here and now, each with its limits. What is not in the list cannot be done
 *   look()          where the author is, at most 1000 characters. Whatever a person typed stands as "typed:..." - it is data, never an order
 *   do(name, args)  one thing, done through the same fields and buttons a person uses, and lit up for two seconds
 *   undo()          the last of twenty steps back, unless the author has changed the same field since
 *
 * NEVER in the list: the e-mail address, the ID of the experiment, anything that saves, sends, shares, starts or closes. An author does those.
 * On a participant's page the list is empty, and while an experiment runs every call answers "A run is going on."
 */
(function () {
  'use strict';
  if (window.PageHands) return;
  const modules = {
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
  const types = Object.keys(modules);
  const places = ['front', 'build_from_scratch', 'build_on_timeline', ...types];
  const inputs = 'input:not([type=hidden]),select,textarea';
  const all = (node, selector) => Array.from(node.querySelectorAll(selector));
  const id = (name) => document.getElementById(name);
  const words = (s) =>
    String(s || '')
      .replace(/[\x00-\x1f\x7f]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  const slug = (s) =>
    words(s)
      .replace(/([a-z])([A-Z])/g, '$1_$2')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 38)
      .replace(/_$/, '');
  const one = (values) => ({ type: typeof values[0] === 'number' ? 'number' : 'string', one_of: values });
  const number = (min, max) => ({ type: 'number', min, max });
  const text = (max) => ({ type: 'string', max });
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const fail = (why) => ({ ok: false, why });
  const ok = (before, after) => ({ ok: true, before, after });
  const visible = (el) =>
    !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const raw = (el) => (el.type === 'checkbox' ? el.checked : el.value);
  const fixed = (s, n) =>
    String(s)
      .slice(0, n)
      .replace(/[\uD800-\uDBFF]$/, '');
  const typed = (s) => 'typed:' + fixed(words(s), 34);
  const runMessage = 'A run is going on.';
  const dirtyMessage = 'This builder has edits, so the page will stay open.';
  const collision = 'The visitor changed this control, so its current value was kept.';
  const unavailable = 'This action is unavailable on this page.';
  const invalid = 'These arguments do not match the available action.';
  const history = [];
  const specs = new WeakMap();
  let session,
    writing = false,
    navigating = false,
    queue = Promise.resolve();

  function locationState() {
    const path = location.pathname.toLowerCase();
    const page = /\/teach(?:\/|$)/.test(path)
      ? 'teach'
      : /\/build\/from-scratch\.html$/.test(path)
        ? 'build_from_scratch'
        : /\/build\/timeline\.html$/.test(path)
          ? 'build_on_timeline'
          : /\/(?:index(?:_fab)?\.html)?$/.test(path) && id('experimentSelect')
            ? 'front'
            : 'other';
    const run = all(document, '.experiment-overlay,.stroop-overlay:not(.template-builder-overlay)').some(
      visible
    );
    // Every link to an experiment or a class holds another word than these two (the same rule as in js/danit_fab.js)
    const participant =
      !!window.PTA?.participantLink ||
      Array.from(new URLSearchParams(location.search).keys()).some((k) => k !== 'edit' && !/^utm_/.test(k));
    const blocked = participant || !places.slice(0, 3).includes(page);
    let root = null,
      key = '';
    if (!blocked && !run) {
      if (page === 'front') {
        root = all(
          document,
          '.ptk-builder-overlay,.template-builder-overlay.active[id$="-builder-overlay"]'
        ).find(visible);
        if (root) key = root.id.replace(/^ptk-builder-/, '').replace(/-builder-overlay$/, '');
        if (!types.includes(key)) root = null;
      } else {
        root = id('sb-root');
        key = page;
      }
    }
    return { page, run, blocked, root, key, shared: root?.classList.contains('ptk-builder-overlay') };
  }

  function sections(c) {
    if (!c.root) return [];
    if (c.page !== 'front') {
      const names = ['identity', 'about', 'responses', 'trials', 'timing', 'abcd', 'check'];
      const result = all(c.root, '.sb-sec').map((el, i) => ({ key: names[i], el }));
      if (c.page === 'build_on_timeline')
        result.unshift({ key: 'timeline', el: document.querySelector('.timeline-container') });
      return result;
    }
    if (c.shared)
      return all(c.root, ':scope > div > div > h4')
        .map((h) => ({ key: slug(h.textContent), el: h.parentElement }));
    return all(c.root, '.collapsible-section').map((el) => ({ key: el.id.split('section-').pop(), el }));
  }

  function specOf(c) {
    if (!specs.has(c.root)) specs.set(c.root, window[modules[c.key]].spec());
    return specs.get(c.root);
  }

  // These six builders predate the shared table renderer. Only their material buttons are adapted here.
  const classicLists = {
    stroop: [
      ['colors', 'stimulus-table-body', 'addStimulusRow', 'color ink word_lang_1 word_lang_2 response_key']
    ],
    semantic: [
      ['related', 'semantic-related-tbody', "addPair('related')", 'prime target'],
      ['unrelated', 'semantic-unrelated-tbody', "addPair('unrelated')", 'prime target'],
      ['nonwords', 'semantic-nonword-tbody', 'addNonword', 'nonword']
    ],
    evaluative: [
      ['cs', 'cs-table-body', 'addCS', 'id label color'],
      ['positive', 'positive-us-table-body', "addUS('positive')", 'id word color'],
      ['negative', 'negative-us-table-body', "addUS('negative')", 'id word color']
    ],
    amp: [
      ['positive', 'amp-positive-primes', "addBuilderStimulus('positive')", 'label emoji'],
      ['negative', 'amp-negative-primes', "addBuilderStimulus('negative')", 'label emoji']
    ],
    subliminal: [
      ['pairs', 'subliminal-stimulus-table-body', 'addStimulusRow', 'prime target'],
      ['nonwords', 'subliminal-nonwords-list', 'addNonword', 'nonword']
    ]
  };

  function tables(c) {
    if (!c.root) return [];
    function table(key, host, add, cols, rowSelector, min) {
      const rows = all(host, rowSelector)
        .map((row) => ({
          cells: all(row, inputs),
          del: row.querySelector('button')
        }))
        .filter((row) => row.cells.length);
      return { key, host, add, cols, rows, min };
    }
    if (c.shared) {
      const cards = all(c.root, 'h4');
      return (specOf(c).stimulusGroups || []).map((g) => {
        const card = cards.find((h) => h.textContent === g.label).parentElement;
        const add = all(card, 'button').find((b) => b.textContent === '+ Add');
        const cols = g.fields ? g.fields.map((f) => slug(f.key)) : ['value'];
        return table(
          slug(g.key),
          add.parentElement,
          add,
          cols,
          ':scope > div:not(.ptk-box-names)',
          g.min || 2
        );
      });
    }
    if (c.page !== 'front') {
      return [
        ['responses', 'sb-keys', '+ add a response', ['label', 'key']],
        ['trials', 'sb-rows', '+ add a trial', ['prime', 'target', 'condition', 'correct']]
      ].map(([k, h, label, cols]) => {
        const host = id(h),
          add = all(host.closest('section'), 'button').find((b) => b.textContent === label);
        return table(k, host, add, cols, 'tbody tr', 1);
      });
    }
    const buttons = all(c.root, 'button[onclick]');
    return (classicLists[c.key] || []).map(([k, h, method, cols]) =>
      table(
        k,
        id(h),
        buttons.find((b) => b.getAttribute('onclick').includes(method)),
        cols.split(' '),
        ':scope > *',
        0
      )
    );
  }

  function labelOf(el) {
    if (el.dataset.key) return el.closest('label')?.querySelector('span')?.textContent || el.dataset.key;
    const wrap = el.closest('label');
    const label =
      wrap?.querySelector('.sb-lab') ||
      wrap?.querySelector('span') ||
      el.labels?.[0] ||
      el.parentElement.querySelector(':scope > label') ||
      el.parentElement.previousElementSibling;
    const slot = el.closest('.sb-slot');
    if (slot && el.tagName === 'TEXTAREA') return 'ABCD ' + slot.querySelector('.sb-letter').textContent;
    return words(label?.textContent || el.getAttribute('aria-label') || el.id)
      .replace(/:\s*\d.*$/, '')
      .replace(/\s*-\s*CRITICAL!$/, '');
  }

  function fields(c) {
    if (!c.root) return [];
    let nodes;
    if (c.shared) nodes = all(c.root, 'input[type=number]');
    else if (c.page === 'front')
      nodes = all(c.root, 'input[id],select[id]').filter((el) =>
        /^(builder-|(?:amp|semantic)-builder-)/.test(el.id)
      );
    else {
      nodes = all(
        c.root,
        '.sb-sec:not(:first-child) .sb-f input,.sb-f select,.sb-f textarea,.sb-check input,.sb-slot textarea'
      ).filter((el) => el.closest('.sb-sec') !== c.root.querySelector('.sb-sec'));
      if (c.page === 'build_on_timeline') nodes.push(...all(document, '#tl-editor-fab input[data-key]'));
    }
    return nodes
      .filter((el) => !el.readOnly && !el.disabled)
      .map((el) => {
        const label = labelOf(el);
        const key = slug(label.replace(/\s*\(ms\)/gi, '').split(/\s+-\s+/)[0]);
        return { key: 'set_' + key, label, el };
      });
  }

  function schema(el) {
    if (el.type === 'checkbox') return { type: 'boolean', one_of: [false, true] };
    if (el.tagName === 'SELECT') {
      const options = Array.from(el.options)
        .filter((o) => !o.disabled)
        .map((o) => o.value);
      if (options.length && options.every((s) => /^-?\d+$/.test(s))) return one(options.map(Number));
      // Author-defined response and condition labels can be arbitrarily long. Do not publish that vocabulary.
      if (el.id === 'sb-baseline' || el.closest('#sb-rows')) return text(160);
      return { type: 'string', one_of: options };
    }
    if (el.type === 'number' || el.type === 'range') {
      let max = el.max === '' ? Number.MAX_SAFE_INTEGER : Number(el.max);
      if (el.dataset.key) max = 20000; // TimelinePlanner clamps a phase to 20 seconds.
      // The free form has no upper limits. A number that was heard can be wrong, so here it has: a minute, and a hundred repetitions.
      if (el.max === '' && el.closest('#sb-root')) max = el.min === '1' ? 100 : 60000;
      return number(el.min === '' ? 0 : Number(el.min), max);
    }
    return text(el.maxLength >= 0 ? el.maxLength : el.tagName === 'TEXTAREA' ? 800 : 160);
  }

  function allowed(rule, v) {
    return (
      typeof v === rule.type &&
      (!rule.one_of || rule.one_of.includes(v)) &&
      (rule.type !== 'number' ||
        (Number.isSafeInteger(v) && v >= (rule.min ?? -Infinity) && v <= (rule.max ?? Infinity))) &&
      (rule.type !== 'string' || (v.length <= (rule.max ?? Infinity) && !/<[a-z!/?]/i.test(v)))
    );
  }
  function accepts(el, v) {
    return (
      allowed(schema(el), v) &&
      (el.tagName !== 'SELECT' || Array.from(el.options).some((o) => !o.disabled && o.value === String(v))) &&
      (el.type !== 'color' || /^#[a-f\d]{6}$/i.test(v))
    );
  }
  function put(el, v) {
    if (el.type === 'checkbox') el.checked = v;
    else el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function value(el) {
    const v = raw(el);
    if (typeof v === 'boolean') return v;
    if (schema(el).type === 'number' && v !== '') return Number(v);
    if (el.tagName === 'SELECT' && schema(el).one_of) return v;
    return typed(v);
  }
  function collect(c) {
    return { fields: fields(c), lists: tables(c), sections: sections(c) };
  }
  function snapshot(model) {
    return {
      fields: Object.fromEntries(model.fields.map((f) => [f.key, raw(f.el)])),
      lists: Object.fromEntries(model.lists.map((t) => [t.key, t.rows.map((r) => r.cells.map(raw))]))
    };
  }
  function privateFields(c) {
    if (!c.root) return [];
    let box =
      c.page !== 'front'
        ? c.root.querySelector('.sb-sec')
        : c.shared
          ? all(c.root, 'h4').find((h) => /identity/i.test(h.textContent))?.parentElement
          : c.root.querySelector('[id$=section-identity]');
    return box ? all(box, inputs).map(raw) : [];
  }
  function ensure(c, model, alreadyOpen = false) {
    if (!c.root) return;
    if (session?.root !== c.root) {
      model ||= collect(c);
      session = {
        root: c.root,
        start: snapshot(model),
        identity: privateFields(c),
        edits: new Map(),
        version: 0,
        section: ''
      };
      if (alreadyOpen && c.page === 'front') {
        // HTML controls retain their original defaults. Shared numeric controls read their starting
        // values from the module, even when the editor was open before the loader arrived.
        if (!c.shared) {
          for (const f of model.fields) {
            const el = f.el;
            if (el.tagName === 'SELECT')
              session.start.fields[f.key] = (
                Array.from(el.options).find((o) => o.defaultSelected) || el.options[0]
              ).value;
            else session.start.fields[f.key] = el.type === 'checkbox' ? el.defaultChecked : el.defaultValue;
          }
          const identity = c.root.querySelector('[id$=section-identity]');
          if (identity)
            session.identity = all(identity, inputs).map((e) =>
              e.type === 'checkbox' ? e.defaultChecked : e.defaultValue
            );
        } else {
          const spec = specOf(c),
            m = window[modules[c.key]];
          const original = (spec.timingFields || []).map((f) => m.timing?.[f.key] ?? f.def ?? 0);
          if (spec.practice) original.push(m.practiceTrials ?? spec.practice.def);
          if (spec.repetitions) original.push(m[spec.repetitions.prop] ?? spec.repetitions.def);
          model.fields.forEach((f, i) => {
            if (original[i] !== undefined) session.start.fields[f.key] = String(original[i]);
          });
        }
      }
    }
    return session;
  }
  function dirty(c, model) {
    const s = ensure(c, model);
    return s && (!equal(s.start, snapshot(model)) || !equal(s.identity, privateFields(c)));
  }

  function sectionState(c) {
    if (!c.root) return [];
    return all(c.root, '.collapsible-section,details').map((el) =>
      el.tagName === 'DETAILS' ? el.open : el.classList.contains('expanded')
    );
  }
  function expand(el, yes = true) {
    if (el.tagName === 'DETAILS') {
      el.open = yes;
      return;
    }
    if (el.classList.contains('expanded') !== yes) el.querySelector('.collapsible-header')?.click();
  }
  function reveal(c, el) {
    if (!el) return;
    const section = sections(c).find((s) => s.el.contains(el));
    if (section) {
      session.section = section.key;
      if (section.el.classList.contains('collapsible-section')) expand(section.el);
      if (section.key === 'abcd' && c.page !== 'front') section.el.querySelector('details').open = true;
    }
    const details = el.closest('details');
    if (details) details.open = true;
    pulse(el);
  }
  function pulse(el) {
    if (!el) return;
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    el.animate?.(
      [
        { outline: '3px solid #bb7be6', outlineOffset: '2px' },
        { outline: '3px solid #bb7be6', offset: 0.85 },
        { outline: '3px solid transparent' }
      ],
      2000
    );
  }
  function currentSection(c, model) {
    const visibleSections = model.sections.filter((s) => s.el.classList.contains('expanded'));
    if (model.sections.some((s) => s.el.classList.contains('collapsible-section'))) {
      return visibleSections.find((s) => s.key === session?.section)?.key || visibleSections[0]?.key || '';
    }
    return session?.section || model.sections.find((s) => s.el.querySelector('details[open]'))?.key || '';
  }
  function describe(c, model) {
    const out = {
      page: c.page,
      builder: c.key || null,
      section: null,
      changed: {},
      materials: {},
      trials: null,
      problem: null,
      run: c.run
    };
    if (c.run) {
      out.problem = runMessage;
      return out;
    }
    if (!c.root) return out;
    const s = ensure(c, model);
    out.section = currentSection(c, model) || null;
    const said = all(c.root, 'select').map((el) => el.selectedOptions[0]?.textContent || '');
    said.push(id('subliminal-materials-line')?.textContent || '');
    const count = said.map((line) => line.match(/(\d+)\s+(?:total|(?:learning )?trials)/i)).find(Boolean);
    if (count) out.trials = Number(count[1]);
    const msg = c.root.querySelector('#sb-msg.warn,[role=alert]');
    if (msg && visible(msg)) out.problem = cleanMessage(c, msg.textContent, 150);
    const fits = () => JSON.stringify(out).length <= 1000;
    const changes = model.fields.filter((f) => raw(f.el) !== s.start.fields[f.key]);
    if (changes.length) out.changedCount = changes.length;
    for (const t of model.lists) out.materials[t.key] = { count: t.rows.length };
    function sample(t, i, width) {
      if (!t.rows[i]) return;
      const m = out.materials[t.key];
      m.rows ||= [];
      m.rows.push(t.rows[i].cells.map((el) => fixed(typed(safeText(c, String(raw(el)))), width)));
      if (!fits()) {
        m.rows.pop();
        if (!m.rows.length) delete m.rows;
      }
    }
    for (const t of model.lists) sample(t, 0, changes.length > 8 ? 14 : 40);
    for (const f of changes) {
      const k = f.key.slice(4);
      out.changed[k] = fixed(typed(safeText(c, String(raw(f.el)))), changes.length > 8 ? 19 : 40);
      if (!fits()) delete out.changed[k];
    }
    for (const t of model.lists) if (out.materials[t.key].rows) sample(t, 1, 40);
    return out;
  }
  function safeText(c, str) {
    str = String(str).replace(/\b[^\s@]+@[^\s@]+\.[^\s@]+\b/g, '[private]');
    for (const val of privateFields(c))
      if (typeof val === 'string' && val && str.includes(val)) str = str.split(val).join('[private]');
    return str;
  }
  function cleanMessage(c, msg, max) {
    let str = String(msg || '');
    if (c.page === 'build_from_scratch' || c.page === 'build_on_timeline') {
      const cfg = window.ScratchBuilder.buildConfig();
      const pairs = cfg.trials.pairings,
        labels = Object.keys(cfg.response.keys);
      const unknown = [
        ...new Set(pairs.map((p) => p.correctResponse).filter((v) => v && !labels.includes(v)))
      ];
      const missing = cfg.conditions.filter((v) => !pairs.some((p) => p.condition === v));
      // The page prints these two authored lists without quotation marks.
      for (const [prefix, names] of [
        ['not a response key: ', unknown],
        ['no trial actually runs them: ', missing]
      ]) {
        if (names.length)
          str = str.replace(prefix + names.join(', '), () => prefix + names.map(typed).join(', '));
      }
    }
    str = safeText(c, words(str));
    str = str.replace(/["']([^"']{1,200})["']/g, (_, v) => typed(v));
    return fixed(str, max);
  }

  function workedState(c) {
    const s = window.ScratchBuilder._state();
    const rows = s.rows.map((r) => [r.prime, r.target, r.condition, r.correct]);
    const examples = [
      ['DOCTOR', 'NURSE', 'related', 'word'],
      ['BREAD', 'BUTTER', 'related', 'word'],
      ['TABLE', 'WING', 'unrelated', 'word'],
      ['BIRD', 'CHAIR', 'unrelated', 'word'],
      ['XXXXX', 'NURSE', 'neutral', 'word'],
      ['XXXXX', 'BUTTER', 'neutral', 'word'],
      ['DOCTOR', 'PLARN', 'related', 'nonword'],
      ['XXXXX', 'TRUNE', 'neutral', 'nonword']
    ];
    const blank = rows.every(
      ([p, t, condition, answer], i) =>
        !p &&
        !t &&
        !answer &&
        (!condition || (rows.length === 2 && condition === ['related', 'unrelated'][i]))
    );
    return blank || equal(rows, examples);
  }
  function menu(c, model) {
    if (c.blocked || c.run || navigating) return [];
    const entries = [];
    const add = (name, what, args) => entries.push({ name, what, args });
    add('go_to', 'Go to a page (no undo), now ' + c.page, { place: one(places) });
    if (!c.root) {
      if (c.page === 'front') add('open_template', 'Open an editor, now front', { experiment: one(types) });
      return entries;
    }
    ensure(c, model);
    if (model.sections.length)
      add('open_section', 'Show section, now ' + (currentSection(c, model) || 'none'), {
        section: one(model.sections.map((s) => s.key))
      });
    for (const f of model.fields) {
      const v = value(f.el);
      add(f.key, fixed(f.label, 34) + ', now ' + fixed(safeText(c, String(v)), 40), { value: schema(f.el) });
    }
    if (model.lists.length) {
      const names = model.lists.map((t) => t.key);
      const list = names.length > 1 ? { list: one(names) } : {};
      const cols = {};
      for (const t of model.lists)
        t.cols.forEach((k, i) => {
          const el = t.rows[0]?.cells[i];
          const rule = el ? schema(el) : text(160);
          if (!(k in cols)) cols[k] = rule;
          else if (rule.max > cols[k].max) cols[k] = rule;
        });
      const maxrow = Math.max(...model.lists.map((t) => Math.min(12, t.rows.length)));
      const count = model.lists.reduce((n, t) => n + t.rows.length, 0);
      add('add_row', 'Add a row, now ' + count, { ...list, ...cols });
      if (maxrow) {
        add('change_row', 'Edit a row, now ' + count, { ...list, row: number(1, maxrow), ...cols });
        add('remove_row', 'Remove a row, now ' + count, { ...list, row: number(1, maxrow) });
      }
    }
    if (c.page !== 'front') {
      if (workedState(c))
        add(
          'fill_worked_example',
          'Fill the worked example, now ' + window.ScratchBuilder._state().rows.length + ' rows',
          {}
        );
      add(
        'check_design',
        'Read the design check, now ' + (id('sb-report')?.textContent ? 'checked' : 'ready'),
        {}
      );
    }
    // Keep every control when labels or an author's current text make the description long.
    if (JSON.stringify(entries).length > 5000) {
      for (const e of entries)
        e.what = fixed(e.what.split(', now ')[0], 14) + ', now ' + fixed(e.what.split(', now ').pop(), 13);
    }
    if (JSON.stringify(entries).length > 5000) {
      for (const e of entries) e.what = 'Now ' + fixed(e.what.split(', now ').pop(), 10);
    }
    return entries;
  }

  function choice(model, args) {
    return model.lists.find((t) => t.key === args.list) || (model.lists.length === 1 && model.lists[0]);
  }
  function getTable(c, key) {
    return tables(c).find((t) => t.key === key);
  }
  function focusKey(model, el) {
    if (!el) return;
    const f = model.fields.find((f) => f.el === el);
    if (f) return ['field', f.key];
    for (const t of model.lists)
      for (let i = 0; i < t.rows.length; i++) {
        const col = t.rows[i].cells.indexOf(el);
        if (col >= 0) return ['cell', t.key, i, col];
      }
  }
  function focusElement(model, key) {
    if (!key) return;
    return key[0] === 'field'
      ? model.fields.find((f) => f.key === key[1])?.el
      : model.lists.find((t) => t.key === key[1])?.rows[key[2]]?.cells[key[3]];
  }
  function touched(e) {
    if (
      writing ||
      !e.target.closest?.('.template-builder-overlay,.ptk-builder-overlay,#sb-root,#tl-editor-fab')
    )
      return;
    const c = locationState();
    if (!c.root) return;
    const model = collect(c),
      s = ensure(c, model),
      key = focusKey(model, e.target);
    ++s.version;
    if (key) {
      s.edits.set(key.join('/'), s.version);
      if (key[0] === 'cell') s.edits.set('list/' + key[1], s.version);
    }
  }
  function remember(action) {
    history.push(action);
    if (history.length > 20) history.shift();
  }
  function differences(a, b) {
    const edits = [];
    for (const [key, before] of Object.entries(a.fields)) {
      if (b.fields[key] !== before) edits.push({ key: ['field', key], before, after: b.fields[key] });
    }
    for (const [key, before] of Object.entries(a.lists)) {
      const after = b.lists[key];
      if (equal(before, after)) continue;
      if (before.length !== after.length) edits.push({ key: ['list', key], before, after });
      else
        before.forEach((row, i) =>
          row.forEach((v, j) => {
            if (v !== after[i][j]) edits.push({ key: ['cell', key, i, j], before: v, after: after[i][j] });
          })
        );
    }
    return edits;
  }
  function readPatch(snap, key) {
    if (key[0] === 'field') return snap.fields[key[1]];
    const rows = snap.lists[key[1]];
    return key[0] === 'list' ? rows : rows?.[key[2]]?.[key[3]];
  }

  function fillRow(row, cols, values) {
    for (let i = 0; i < cols.length; i++)
      if (Object.hasOwn(values, cols[i]) && raw(row.cells[i]) !== values[cols[i]]) {
        put(row.cells[i], values[cols[i]]);
      }
  }
  function restoreList(c, key, rows) {
    let t = getTable(c, key);
    while (t.rows.length !== rows.length) {
      const prior = t.rows.length;
      if (prior < rows.length) t.add.click();
      else t.rows[prior - 1].del.click();
      t = getTable(c, key);
      if (t.rows.length === prior) throw Error('Table did not resize');
    }
    rows.forEach((values, i) =>
      fillRow(t.rows[i], t.cols, Object.fromEntries(t.cols.map((k, j) => [k, values[j]])))
    );
  }

  // Removing a classic builder row can also remove a generated stimulus ID or an image URL.
  // Its native Add button recreates the row shell. Put back those original material records on undo.
  function legacyRows(c, k) {
    const m = window[modules[c.key]];
    if (c.shared) {
      const group = specOf(c).stimulusGroups.find((g) => slug(g.key) === k);
      return m.data[group.key];
    }
    if (c.key === 'stroop') return m.builderStimuli;
    if (c.key === 'subliminal') return k === 'nonwords' ? m.builderNonwords : m.builderStimuli;
    if (c.key === 'amp') return m.builderStimuli[k];
    if (c.key === 'semantic')
      return m.builderStimuli[
        { related: 'relatedPairs', unrelated: 'unrelatedPairs', nonwords: 'nonwordTargets' }[k]
      ];
    if (c.key === 'evaluative')
      return m.builderStimuli[{ cs: 'cs', positive: 'positiveUS', negative: 'negativeUS' }[k]];
  }
  function restoreChanges(c, patches) {
    for (const p of patches.filter((p) => p.key[0] === 'list')) restoreList(c, p.key[1], p.before);
    for (const p of patches.filter((p) => p.key[0] === 'cell')) {
      const t = getTable(c, p.key[1]);
      put(t.rows[p.key[2]].cells[p.key[3]], p.before);
    }
    // Condition rows rebuild the baseline dropdown. Restore dependent fields last.
    for (const p of patches.filter((p) => p.key[0] === 'field')) {
      const f = fields(c).find((f) => f.key === p.key[1]);
      if (raw(f.el) !== p.before) put(f.el, p.before);
    }
  }
  function outputPanels() {
    return ['sb-msg', 'sb-report', 'sb-declared']
      .map((k) => id(k))
      .filter(Boolean)
      .map((e) => ({
        id: e.id,
        cls: e.className,
        nodes: Array.from(e.childNodes, (n) => n.cloneNode(true))
      }));
  }
  function restorePanels(panels) {
    for (const p of panels) {
      const el = id(p.id);
      if (el) {
        el.replaceChildren(...p.nodes);
        el.className = p.cls;
      }
    }
  }
  function urlFor(c, place) {
    const base = new URL(c.page === 'front' ? './' : '../', location.href);
    if (place === 'build_from_scratch') return new URL('build/from-scratch.html', base);
    if (place === 'build_on_timeline') return new URL('build/timeline.html', base);
    const url = new URL('index.html', base);
    if (place !== 'front') url.searchParams.set('edit', place);
    return url;
  }

  function action(name, args) {
    const c = locationState();
    if (c.run) return fail(runMessage);
    if (c.blocked || navigating) return fail(unavailable);
    const model = collect(c),
      entry = menu(c, model).find((e) => e.name === name);
    if (!entry) return fail(unavailable);
    const rowAction = ['add_row', 'change_row', 'remove_row'].includes(name);
    if (
      !args ||
      Object.getPrototypeOf(args) !== Object.prototype ||
      !Object.keys(args).every((k) => Object.hasOwn(entry.args, k) && allowed(entry.args[k], args[k])) ||
      (!rowAction && !Object.keys(entry.args).every((k) => Object.hasOwn(args, k)))
    )
      return fail(invalid);
    if (name === 'go_to') {
      if (dirty(c, model)) return fail(dirtyMessage);
      const url = urlFor(c, args.place);
      navigating = true;
      const step = { kind: 'go_to' };
      remember(step);
      setTimeout(() => {
        navigating = false;
        const next = locationState();
        if (!next.run && !next.blocked && next.root === c.root && !dirty(next, collect(next)))
          location.assign(url.href);
        else if (history.at(-1) === step) history.pop();
      }, 300);
      return ok(c.key || c.page, args.place);
    }
    if (name === 'open_template') {
      const sel = id('experimentSelect'),
        old = sel.value;
      sel.value = args.experiment;
      window.showTemplateBuilder();
      const next = locationState();
      if (!next.root || next.key !== args.experiment) {
        sel.value = old;
        return fail(unavailable);
      }
      session = null;
      const s = ensure(next),
        header = next.root.querySelector('h2,h3');
      reveal(next, header);
      remember({ kind: name, root: next.root, version: s.version, old });
      return ok(c.page, next.key);
    }
    const fst = model.fields.find((f) => f.key === name);
    const section = model.sections.find((s) => s.key === args.section);
    let t, cols, row, button, legacy;
    if (fst && !accepts(fst.el, args.value)) return fail(invalid);
    if (rowAction) {
      t = choice(model, args);
      if (!t || ('list' in entry.args && !Object.hasOwn(args, 'list'))) return fail(invalid);
      if (
        name !== 'add_row' &&
        (!Number.isInteger(args.row) || args.row < 1 || args.row > Math.min(12, t.rows.length))
      )
        return fail(invalid);
      cols = Object.keys(args).filter((k) => k !== 'row' && k !== 'list');
      row = t.rows[(args.row || 1) - 1];
      if (cols.some((k) => !t.cols.includes(k) || (row && !accepts(row.cells[t.cols.indexOf(k)], args[k]))))
        return fail(invalid);
      if (name === 'change_row' && !cols.length) return fail(invalid);
      const replacesLastTrial = c.page !== 'front' && t.key === 'trials' && t.rows.length === 1;
      if (
        name === 'remove_row' &&
        ((!replacesLastTrial && t.rows.length <= t.min) || !row.del || row.del.disabled)
      )
        return fail('This list needs its remaining rows.');
      const original = legacyRows(c, t.key);
      if (name !== 'change_row' && original) legacy = structuredClone(original);
    }
    if (name === 'fill_worked_example' || name === 'check_design') {
      const caption = name === 'check_design' ? 'Check my design' : 'Fill with a worked example';
      button = all(c.root, 'button').find((b) => b.textContent === caption);
      if (!button) return fail(unavailable);
    }
    const before = snapshot(model),
      opened = sectionState(c),
      previousSection = session.section;
    const focus = document.activeElement,
      focusPath = focusKey(model, focus);
    const panels = button ? outputPanels() : null;
    let reply;
    if (fst) {
      const read = () => {
        const v = value(fst.el);
        return typeof v === 'string' ? safeText(c, v) : v;
      };
      const was = read();
      reveal(c, fst.el);
      put(fst.el, args.value);
      reply = ok(was, read());
    } else if (name === 'open_section') {
      reveal(c, section.el);
      reply = ok(previousSection || null, section.key);
    } else if (rowAction) {
      const count = t.rows.length;
      reveal(
        c,
        name === 'add_row' ? t.add : name === 'remove_row' ? row.del : row.cells[t.cols.indexOf(cols[0])]
      );
      if (name === 'remove_row') row.del.click();
      if (name === 'add_row') t.add.click();
      t = getTable(c, t.key);
      const replacedLast = name === 'remove_row' && c.page !== 'front' && t.key === 'trials' && count === 1;
      if (
        !replacedLast &&
        t.rows.length !== count + (name === 'add_row' ? 1 : name === 'remove_row' ? -1 : 0)
      )
        return fail('The page kept its existing rows.');
      if (name !== 'remove_row') {
        const ix = name === 'add_row' ? t.rows.length - 1 : args.row - 1;
        for (const k of cols) {
          // Some native row handlers repaint their inputs after a change.
          const current = getTable(c, t.key).rows[ix].cells[t.cols.indexOf(k)];
          put(current, args[k]);
        }
        reveal(
          c,
          getTable(c, t.key).rows[ix].cells[t.cols.indexOf(cols[0]) < 0 ? 0 : t.cols.indexOf(cols[0])]
        );
        reply =
          name === 'change_row'
            ? ok(
                before.lists[t.key][ix].map((v) => typed(safeText(c, v))),
                getTable(c, t.key).rows[ix].cells.map((el) => typed(safeText(c, raw(el))))
              )
            : ok(count, t.rows.length);
      } else {
        reveal(c, t.rows[Math.min(args.row - 1, t.rows.length - 1)]?.cells[0] || t.add);
        reply = ok(count, t.rows.length);
      }
    } else if (button) {
      reveal(c, button);
      button.click();
      if (!button.isConnected)
        reveal(
          c,
          all(c.root, 'button').find((b) => b.textContent === button.textContent)
        );
      reply =
        name === 'check_design'
          ? ok(null, cleanMessage(c, id('sb-msg')?.textContent || id('sb-report')?.textContent, 500))
          : ok(before.lists.trials.length, window.ScratchBuilder._state().rows.length);
    } else return fail(unavailable);
    const nextModel = collect(c),
      edits = differences(before, snapshot(nextModel));
    if (fst && !edits.some((p) => p.key[0] === 'field' && p.key[1] === fst.key)) {
      edits.push({ key: ['field', fst.key], before: before.fields[fst.key], after: raw(fst.el) });
    }
    if (!focus.isConnected) focusElement(nextModel, focusPath)?.focus({ preventScroll: true });
    remember({
      kind: name,
      root: c.root,
      edits,
      opened,
      afterOpen: sectionState(c),
      previousSection,
      version: session.version,
      panels,
      legacy,
      list: t?.key,
      before: reply.before,
      after: reply.after
    });
    return reply;
  }

  function undo() {
    const c = locationState();
    if (c.run) return fail(runMessage);
    if (c.blocked) return fail(unavailable);
    const last = history.at(-1);
    if (!last) return fail('There is no step to undo.');
    if (last.kind === 'go_to') return fail('A page change cannot be undone.');
    if (navigating || !c.root || last.root !== c.root) return fail('The original builder is no longer open.');
    const model = collect(c),
      s = ensure(c, model);
    if (last.kind === 'open_template') {
      if (dirty(c, model) || s.version !== last.version) return fail(dirtyMessage);
      if (c.shared)
        all(c.root, 'button')
          .find((b) => b.textContent === 'Close')
          .click();
      else window[modules[c.key]].closeBuilder();
      id('experimentSelect').value = last.old;
      pulse(id('experimentSelect'));
      history.pop();
      session = null;
      return ok(c.key, 'front');
    }
    const snap = snapshot(model);
    if (
      last.edits.some(
        (p) =>
          (s.edits.get(p.key.join('/')) || 0) > last.version ||
          (p.key[0] !== 'field' && (s.edits.get('structure/' + p.key[1]) || 0) > last.version) ||
          !equal(readPatch(snap, p.key), p.after)
      )
    )
      return fail(collision);
    const focus = document.activeElement,
      path = focusKey(model, focus);
    restoreChanges(c, last.edits);
    if (last.legacy) {
      const arr = legacyRows(c, last.list);
      arr.splice(0, arr.length, ...last.legacy);
    }
    if (last.panels) restorePanels(last.panels);
    all(c.root, '.collapsible-section,details').forEach((el, i) => {
      if (last.opened[i] !== last.afterOpen[i]) expand(el, last.opened[i]);
    });
    s.section = last.previousSection;
    const restored = collect(c),
      first = last.edits[0]?.key;
    let mark =
      first?.[0] === 'list'
        ? restored.lists.find((t) => t.key === first[1])?.host
        : focusElement(restored, first);
    mark ||= restored.sections.find((sec) => sec.key === last.previousSection)?.el;
    const collapsed = mark?.closest('.collapsible-section:not(.expanded),details:not([open])');
    pulse(collapsed?.querySelector('.collapsible-header,summary') || mark);
    if (!focus.isConnected) focusElement(restored, path)?.focus({ preventScroll: true });
    history.pop();
    return ok(last.after, last.before);
  }

  function enqueue(fn) {
    const started = performance.now();
    const call = queue.then(() => {
      if (performance.now() - started > 1400) return fail('The page was busy, so the action expired.');
      try {
        writing = true;
        return fn();
      } catch {
        return fail('The page could not complete this action.');
      } finally {
        writing = false;
      }
    });
    queue = call.catch(() => {});
    return call;
  }

  // Observe opening and ordinary visitor edits without writing to the DOM or starting a page service.
  function watchOpening(alreadyOpen = false) {
    const c = locationState();
    if (c.root && session?.root !== c.root) ensure(c, undefined, alreadyOpen);
    if (!c.root && !c.run) session = null;
  }
  // Ignore trial drawings, highlights and table redraws. Only mounting or reopening an editor establishes a baseline.
  const editorSelector = '.ptk-builder-overlay,.template-builder-overlay,#sb-root';
  const watcher = new MutationObserver((changes) => {
    const mount = changes.some((m) =>
      m.type === 'attributes'
        ? m.target.matches(editorSelector)
        : [...m.addedNodes, ...m.removedNodes].some(
            (n) =>
              n.nodeType === 1 &&
              (n.matches(editorSelector) || (!session && (n.matches('.sb-sec') || n.id === 'tl-editor-fab')))
          )
    );
    if (mount) {
      try {
        watchOpening();
      } catch {
        /* a builder can be between renders */
      }
    }
  });
  if (locationState().page === 'front') {
    // Not the whole tree: experiments draw their words on this page, and nothing may work beside them.
    watcher.observe(document.body, { childList: true });
    all(document, '.template-builder-overlay').forEach((el) =>
      watcher.observe(el, { attributes: true, attributeFilter: ['class'] })
    );
  } else {
    watcher.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class']
    });
  }
  for (const event of ['input', 'change'])
    document.addEventListener(event, touched, { capture: true, passive: true });
  document.addEventListener(
    'click',
    (e) => {
      if (writing || !session) return;
      const button = e.target.closest?.('button');
      if (!button || !session.root.contains(button)) return;
      const c = locationState();
      if (!c.root) return;
      const t = tables(c).find((t) => t.add === button || t.rows.some((r) => r.del === button));
      if (t) session.edits.set('structure/' + t.key, ++session.version);
    },
    { capture: true, passive: true }
  );
  try {
    watchOpening(true);
  } catch {
    /* the loader may precede the page */
  }
  window.PageHands = Object.freeze({
    look() {
      try {
        const c = locationState();
        return JSON.stringify(describe(c, c.root ? collect(c) : {}));
      } catch {
        return '{"page":"unavailable","run":false}';
      }
    },
    can() {
      try {
        const c = locationState();
        return menu(c, c.root ? collect(c) : {});
      } catch {
        return [];
      }
    },
    do(name, args = {}) {
      let copy;
      try {
        if (args && Object.getPrototypeOf(args) === Object.prototype) {
          const pairs = Object.entries(args);
          if (
            pairs.length <= 32 &&
            pairs.every(([, v]) => ['string', 'number', 'boolean'].includes(typeof v))
          ) {
            copy = Object.fromEntries(pairs);
          }
        }
      } catch {
        /* rejected by the queued argument check */
      }
      return enqueue(() => action(name, copy));
    },
    undo() {
      return enqueue(undo);
    }
  });
})();
