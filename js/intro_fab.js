/* The introduction: somebody enters the platform, and Danit shows it. Every button glows while she explains it, and she
 * goes for a moment into those that open something.
 *
 * PREVIOUS VERSION ON GITHUB: https://github.com/shir-openu/PrimingToolbox/blob/c42e6bb/js/intro_fab.js (her voice came only from its own button)
 * BEFORE THAT: https://github.com/shir-openu/PrimingToolbox/blob/c779391/js/intro_fab.js (the last line of her greeting was
 *     cut off in a low window when the browser wanted a click before it gave her a voice)
 *
 * NEW FILE, 2026-12-31. The idea, the glow, the purple pointer and the button "Replay intro" come from the Direction Field
 * (https://shir-openu.github.io/direction_field/), whose page shows itself in the same way.
 *
 * THE CLOCK   is the film of Danit, intro/danit_tour.webm. SAY holds the time of every word in it, plan() says what happens
 *             at which word, and everything that is drawn depends only on that time. When her film waits, all of it waits.
 * THE PAGES   that open are the real ones, in a frame. A script in front of them lets nothing out: no answer, no count,
 *             nothing in the memory of the browser.
 * BY ITSELF   once in a visit, on the plain front page and in a wide window. Never on a link to an experiment, to a class or
 *             to a builder, never when the visitor has already begun, never for a program that tests the site.
 * IT ENDS     at a click, at the Escape key or at "Skip". A click on a button of the page also opens that button.
 * HER VOICE   most browsers wait for a click before a page may speak: then the first click on an empty place, or any key, gives it.
 */
(function () {
  'use strict';

  if (window.__PTBX_INTRO) return;                           // a page inside the introduction does not introduce itself

  /* times of Danit's film, written by TOOLS/put_intro_times.py from the list of words that came with it */
  const SAY = /*SAY*/[
    {"id": "t1", "from": 1.44, "to": 7.36, "words": [["Hi,", 1.44], ["I'm", 1.67], ["Danit.", 1.84], ["Welcome", 3.17], ["to", 3.71], ["PrimingToolbox.", 3.81], ["Let", 5.71], ["me", 5.89], ["show", 6.07], ["you", 6.26], ["around.", 6.42]]},
    {"id": "t2", "from": 8.27, "to": 14.09, "words": [["Be", 8.27], ["a", 8.49], ["participant,", 8.56], ["and", 9.52], ["feel", 9.66], ["it", 9.87], ["yourself.", 9.94], ["Press", 11.44], ["the", 11.77], ["color", 11.87], ["of", 12.19], ["the", 12.27], ["ink,", 12.44], ["not", 12.96], ["the", 13.12], ["word.", 13.21]]},
    {"id": "t3", "from": 16.29, "to": 19.11, "words": [["Or", 16.29], ["try", 16.57], ["any", 16.96], ["of", 17.24], ["the", 17.32], ["twenty-one", 17.41], ["experiments.", 17.89]]},
    {"id": "t4", "from": 20.41, "to": 28.31, "words": [["To", 20.41], ["make", 20.57], ["one", 20.79], ["your", 20.96], ["own,", 21.11], ["open", 21.74], ["the", 22.07], ["Template", 22.16], ["Builder.", 22.57], ["Change", 23.94], ["the", 24.39], ["words", 24.54], ["and", 25.07], ["the", 25.16], ["timing,", 25.29], ["and", 26.11], ["send", 26.27], ["the", 26.49], ["link", 26.59], ["to", 26.86], ["your", 26.94], ["participants.", 27.07]]},
    {"id": "t5", "from": 29.54, "to": 33.03, "words": [["Build", 29.54], ["from", 29.86], ["scratch,", 30.09], ["and", 30.86], ["the", 30.96], ["experiment", 31.07], ["is", 31.66], ["all", 31.84], ["yours.", 32.06]]},
    {"id": "t6", "from": 34.14, "to": 37.71, "words": [["Or", 34.14], ["build", 34.44], ["it", 34.69], ["with", 34.79], ["the", 34.89], ["timeline.", 34.99], ["Just", 36.47], ["drag.", 36.79]]},
    {"id": "t7", "from": 39.94, "to": 43.56, "words": [["Get", 39.94], ["My", 40.14], ["Data", 40.31], ["brings", 40.69], ["your", 40.91], ["results", 41.04], ["back,", 41.49], ["ready", 42.14], ["for", 42.39], ["Excel.", 42.52]]},
    {"id": "t8", "from": 44.66, "to": 48.34, "words": [["The", 44.66], ["ABCD", 44.89], ["framework", 45.77], ["tells", 46.29], ["you", 46.56], ["what", 46.69], ["counts", 46.87], ["as", 47.19], ["priming.", 47.34]]},
    {"id": "t9", "from": 49.64, "to": 53.36, "words": [["Questions", 49.64], ["and", 50.19], ["ideas?", 50.31], ["The", 51.74], ["community", 51.89], ["is", 52.39], ["here.", 52.54]]},
    {"id": "t10", "from": 54.27, "to": 57.59, "words": [["And", 54.27], ["teachers,", 54.47], ["four", 55.34], ["lessons", 55.59], ["are", 56.04], ["ready", 56.14], ["for", 56.39], ["your", 56.49], ["class.", 56.62]]},
    {"id": "t11", "from": 59.29, "to": 64.58, "words": [["It's", 59.29], ["all", 59.47], ["free,", 59.72], ["right", 60.37], ["here", 60.64], ["in", 60.84], ["your", 60.91], ["browser.", 61.04], ["So,", 62.52], ["where", 63.09], ["do", 63.22], ["you", 63.31], ["want", 63.39], ["to", 63.54], ["start?", 63.64]]}
  ]/*END*/;
  const LENGTH = /*LENGTH*/67.6/*END*/;

  const SITE = document.currentScript.src.replace(/js\/intro_fab\.js.*$/, '');
  const FILM = SITE + 'intro/danit_tour.webm';
  const SEEN = 'ptbx_intro_seen';
  const NARROW = 1000, LOW = 540;

  const BUTTONS = {
    danit:       ['Danit, your AI guide', '#c4b5fd', '.main h1'],
    welcome:     ['PrimingToolbox', '#c4b5fd', '.main h1'],
    participant: ['Be a Participant', '#61a3ed', '.module-card[onclick*="showBeParticipant"]'],
    tryit:       ['Try an Experiment', '#ea5cd5', '.module-card[onclick*="showTryExperiment"]'],
    choose:      ['Template Builder', '#ff9b1e', '#experimentSelect'],
    template:    ['Template Builder', '#ff9b1e', '.module-card[onclick*="showTemplateBuilder"]'],
    scratch:     ['Build From Scratch', '#bb7be6', '.module-card[onclick*="showBuildFromScratch"]'],
    timeline:    ['Build With The Timeline', '#2fd4c4', '#card-build-timeline'],
    data:        ['Get My Data', '#39d461', '.module-card[onclick*="showGetData"]'],
    abcd:        ['The ABCD Framework', '#ff4db8', '.abcd-sidebar'],
    community:   ['Community', '#e38b82', '.module-card[onclick*="showCommunity"]'],
    improve:     ['What should we improve?', '#35d6d6', '.main .fb-link a'],
    teachers:    ['For teachers', '#35d6d6', '.main a[href="teach/index.html"]']
  };
  const CARDS = ['participant', 'community', 'tryit', 'abcd', 'template', 'data', 'scratch', 'timeline'];

  /* what stands in front of every page that opens: it may be looked at, and nothing leaves it or stays behind */
  const LOCK = 'window.__PTBX_INTRO = window.__PTBX_NO_TELEMETRY = true;' +
    'window.fetch = function () { return new Promise(function () {}); };' +
    'navigator.sendBeacon = function () { return true; };' +
    'XMLHttpRequest.prototype.send = function () {};' +
    'Storage.prototype.setItem = Storage.prototype.removeItem = Storage.prototype.clear = function () {};' +
    'window.alert = function () {}; window.confirm = function () { return true; }; window.open = function () { return null; };';

  const element = q => document.querySelector(q);
  const mix = (a, b, p) => a + (b - a) * p;
  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
  const middle = r => [r.x + r.w / 2, r.y + r.h / 2];

  let running = null, shown = false;

  function make(kind, name, where) {
    const e = document.createElement(kind);
    if (name) e.className = name;
    where.appendChild(e);
    return e;
  }

  /* ------------------------------------------------------------------ the introduction itself */

  function start() {
    if (running || !SAY.length) return;
    shown = true;

    const layout = element('.layout'), menu = element('#experimentSelect');
    const before = { x: window.scrollX, y: window.scrollY, chosen: menu.value, focus: document.activeElement };
    const asleep = [layout, element('.timeline-container'), element('.site-footer')].filter(Boolean);
    const root = make('div', 'intro', document.body);
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Introduction to PrimingToolbox');
    root.tabIndex = -1;

    const dim = make('div', 'intro-dim', root), hole = make('div', 'intro-hole', root);
    const glows = {};
    Object.keys(BUTTONS).forEach(k => { glows[k] = make('div', 'intro-glow', root); glows[k].style.color = BUTTONS[k][1]; });
    const wins = make('div', 'intro-wins', root), ring = make('div', 'intro-ring', root);
    const side = make('div', 'intro-side', root), figure = make('div', 'intro-figure', side), film = make('video', '', figure);
    const loud = make('button', 'intro-loud', side), name = make('div', 'intro-name', side), text = make('div', 'intro-say', side);
    const line = make('div', 'intro-line', root), skip = make('button', 'intro-skip', root);
    const pointer = make('div', 'intro-pointer', root), ripple = make('div', 'intro-ripple', root);
    pointer.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 1 L4 17 L9 13 L14 21 L17 19 L12 11 L18 11 Z"/></svg>';
    loud.type = skip.type = 'button';
    loud.textContent = 'Click to hear Danit';
    loud.hidden = true;
    skip.textContent = 'Skip';
    film.playsInline = true;
    film.preload = 'auto';
    film.setAttribute('aria-label', 'Danit, an AI guide');

    const I = running = { root, film, side, wins, pages: [], at: [innerWidth * .4, innerHeight * .7], raf: 0, time: 0 };
    let W, H, column, area, more = 0;                        // more: the height of the button for her voice, while it is there

    function measure() {
      W = innerWidth; H = innerHeight;
      column = Math.max(250, Math.min(380, W * .19));
      area = { x: 18, y: 18, w: W - column - 48, h: H - 36 };
      const low = [element(BUTTONS.timeline[2]), element(BUTTONS.template[2])];
      for (const width of [1240, 1300, 1370, 1450, 1540, 1660]) {   // as large as possible, with all the cards in the window
        const scale = (W - column - 24) / width;
        layout.style.setProperty('--intro-width', width + 'px');
        layout.style.setProperty('--intro-scale', scale.toFixed(4));
        layout.style.setProperty('--intro-height', Math.ceil(H / scale) + 'px');
        if (low.every(e => !e || e.getBoundingClientRect().bottom < H - 24)) break;
      }
      side.style.width = column + 'px';
      side.style.fontSize = (column * .069).toFixed(1) + 'px';
      I.pages.forEach(size);
    }

    /* ---- the pages that open ---- */
    function size(w) {
      w.k = area.w / w.width;
      w.height = Math.ceil(area.h / w.k);
      Object.assign(w.box.style, { width: area.w + 'px', height: area.h + 'px' });
      Object.assign(w.frame.style, { width: w.width + 'px', height: w.height + 'px' });
      look(w);
    }
    function look(w) {                                       // as near as w.near says, and never past the edge of the page
      const n = w.near || { z: 1, x: 0, y: 0 }, k = w.k * n.z;
      const place = (goal, all, room) => Math.max(room - all * k, Math.min(0, room / 2 - goal * k));
      w.left = place(n.x, w.width, area.w);
      w.top = place(n.y, w.height, area.h);
      w.frame.style.transform = 'translate(' + w.left + 'px,' + w.top + 'px) scale(' + k + ')';
    }

    function page(address, width) {
      const w = { address, width, box: make('div', 'intro-win', wins), ready: false };
      w.frame = make('iframe', '', w.box);
      w.frame.tabIndex = -1;
      w.frame.title = 'A page of PrimingToolbox, shown by the introduction';
      I.pages.push(w);
      size(w);
      return w;
    }

    function load(w) {
      if (w.asked) return;
      w.asked = true;
      const ask = new XMLHttpRequest();
      ask.open('GET', SITE + w.address);
      ask.responseType = 'document';
      ask.onload = () => {
        const d = ask.response;
        if (!d || running !== I) return;
        d.querySelectorAll('script[src*="beacon.js"]').forEach(e => e.remove());
        const lock = d.createElement('script'), base = d.createElement('base');
        lock.textContent = LOCK;
        base.href = SITE + w.address;
        d.head.prepend(base, lock);
        w.frame.onload = () => { w.ready = true; w.inner = w.frame.contentWindow; w.doc = w.frame.contentDocument; };
        w.frame.srcdoc = '<!DOCTYPE html>' + d.documentElement.outerHTML;
      };
      ask.send();
    }

    /* ---- where things are ---- */
    function where(key) {
      const e = element(BUTTONS[key][2]);
      if (!e) return { x: W * .3, y: H * .4, w: 10, h: 10 };
      let r = e.getBoundingClientRect();
      if (e.matches('h1')) { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); }
      const more = e.matches('a, select, h1') ? 7 : 0;
      return { x: r.left - more, y: r.top - more, w: r.width + 2 * more, h: r.height + 2 * more };
    }
    function inside(w, e) {                                  // an element of an opened page, in the measure of the window
      const f = w.box.getBoundingClientRect(), r = e.getBoundingClientRect(), s = f.width / area.w, k = s * w.k * (w.near ? w.near.z : 1);
      return { x: f.left + w.left * s + r.left * k, y: f.top + w.top * s + r.top * k, w: r.width * k, h: r.height * k };
    }

    /* ---- the plan: what happens at which word ---- */
    const acts = [], spots = [], lights = [], names = [];
    const said = id => SAY.find(x => x.id === id);
    const at = (id, word, n) => {
      const same = said(id).words.filter(w => w[0].toLowerCase().replace(/[^a-z0-9]/g, '') === word);
      return (same[n || 0] || same[0] || [0, said(id).from])[1];
    };
    const once = (from, run, w) => acts.push({ from, run, w });
    const during = (from, to, draw, w) => acts.push({ from, to: Math.max(to, from + .02), draw, w });

    function spot(from, key) { spots.push({ from, key }); names.push({ from, key }); }
    function light(from, to, key) { lights.push({ from, to, key }); }
    function go(from, to, place, w) {                        // the pointer goes to a place that may itself be moving
      let begin = null;
      during(from, to, p => {
        const goal = place();
        if (!goal) return;
        begin = begin || I.at.slice();
        I.at = [mix(begin[0], goal[0], ease(p)), mix(begin[1], goal[1], ease(p))];
      }, w);
    }
    function click(from) {
      during(from, from + .45, p => {
        ripple.style.transform = 'translate(' + I.at[0] + 'px,' + I.at[1] + 'px) scale(' + mix(.25, 1.5, p) + ')';
        ripple.style.opacity = p < 1 ? 1 - p : 0;
        pointer.style.setProperty('--press', p < .4 ? .84 : 1);
      });
    }
    function open(w, key, from, prepare) {
      once(from, () => {
        w.box.style.color = BUTTONS[key][1];
        w.box.style.zIndex = 2;
        w.near = null;
        look(w);
        w.from = where(key);
        w.box.style.visibility = 'visible';
      });
      if (prepare) once(from, () => prepare(w), w);
      during(from, from + .5, p => put(w, ease(p)));
    }
    function close(w, from) {
      during(from, from + .35, p => {
        put(w, 1 - ease(p));
        if (p === 1) w.box.style.visibility = 'hidden';
      });
    }
    function put(w, p) {
      const s = mix(w.from.w / area.w, 1, p);
      w.box.style.transform = 'translate(' + mix(w.from.x, area.x, p) + 'px,' + mix(w.from.y, area.y, p) + 'px) scale(' + s + ')';
      w.box.style.opacity = Math.min(1, p * 3);
    }
    function show(from, to, w, find) {                       // something inside an opened page glows
      during(from, to, p => {
        const e = find();
        if (!e || p === 1) { ring.style.opacity = 0; return; }
        const r = inside(w, e), x = Math.max(area.x + 5, r.x - 6), y = Math.max(area.y + 5, r.y - 6);
        ring.style.color = w.box.style.color;
        ring.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        ring.style.width = Math.max(0, Math.min(area.x + area.w - 5, r.x + r.w + 6) - x) + 'px';
        ring.style.height = Math.max(0, Math.min(area.y + area.h - 5, r.y + r.h + 6) - y) + 'px';
        ring.style.opacity = Math.min(1, p * 8);
      }, w);
    }
    function near(from, to, w, z, find, left) {              // the opened page comes nearer to one place in it, to its middle or to its left end
      let old = null;
      during(from, to, p => {
        const e = z > 1 ? find() : null;
        if (z > 1 && !e) return;
        old = old || w.near || { z: 1, x: w.width / 2, y: w.height / 2 };
        const r = e && e.getBoundingClientRect(), x = e ? r.left + (left ? 0 : r.width / 2) : old.x, y = e ? r.top + r.height / 2 : old.y;
        w.near = { z: mix(old.z, z, ease(p)), x: mix(old.x, x, ease(p)), y: mix(old.y, y, ease(p)) };
        look(w);
      }, w);
    }
    function type(from, to, w, find, word) {
      during(from, to, p => {
        const e = find();
        if (!e) return;
        const now = word.slice(0, Math.round(p * word.length));
        if (e.value !== now) { e.value = now; e.dispatchEvent(new w.inner.Event('input', { bubbles: true })); }
        if (p === 1) e.dispatchEvent(new w.inner.Event('change', { bubbles: true }));
      }, w);
    }
    function scroll(from, to, w, scroller, goal) {
      let begin = null;
      during(from, to, p => {
        const e = scroller();
        if (!e) return;
        if (begin === null) begin = e.scrollTop;
        e.scrollTop = mix(begin, goal(e), ease(p));
      }, w);
    }

    document.body.classList.add('intro-on');
    measure();
    const desk = page('index.html', 980), scratch = page('build/from-scratch.html', 1080), timeline = page('build/timeline.html', 940);
    const theory = page('article/abcd-framework.html', 1080), lessons = page('teach/index.html', 1000), lesson = page('teach/stroop.html', 1000), form = page('feedback.html', 940);
    const root_ = w => w.doc.scrollingElement;
    const inPage = (w, q) => () => w.doc.querySelector(q);
    const topOf = (w, q, gap) => e => {                      // how far to scroll until q stands at the top
      const g = w.doc.querySelector(q);
      return g ? e.scrollTop + g.getBoundingClientRect().top - (e === root_(w) ? 0 : e.getBoundingClientRect().top) - (gap || 20) : e.scrollTop;
    };

    const fly = at('t1', 'let') - .15;                       // from the middle of the window to her corner
    const every = SAY.map(x => x.id);
    const next = id => { const n = said(every[every.indexOf(id) + 1]); return n ? n.from : LENGTH; };

    names.push({ from: 0, key: 'danit' }, { from: at('t1', 'welcome') - .1, key: 'welcome' });
    once(0, () => load(desk));
    CARDS.forEach((k, i) => light(fly + .45 + i * .16, fly + 1.35 + i * .16, k));
    [scratch, timeline, theory, form, lessons, lesson].forEach((w, i) => once(said('t2').from + 1.6 + i * 1.7, () => load(w)));

    /* 2. a participant: two answers in the Stroop task */
    {
      const a = said('t2').from, z = next('t2'), first = at('t2', 'ink') + .2;
      const key = n => () => { const e = desk.doc.querySelectorAll('#stroop-keys-container .key-hint')[n]; return e && middle(inside(desk, e)); };
      const press = n => () => { const e = desk.doc.querySelectorAll('#stroop-keys-container .key-hint')[n]; if (e) e.click(); };
      spot(a - .2, 'participant');
      go(a - .1, a + .6, () => middle(where('participant')));
      click(a + .65);
      open(desk, 'participant', a + .72, w => {
        const S = w.inner.Stroop, T = (word, ink) => ({ language: 'en', inkColor: ink, wordMeaning: word, congruent: word === ink });
        S.setLanguages('en');
        S.open({ fixation: 380 });
        S.generateTrials = () => ['red blue', 'green yellow', 'blue red', 'yellow green', 'red green', 'blue yellow'].map(x => T(...x.split(' ')));
        S.start();
      });
      go(first - .75, first - .08, key(2), desk);
      click(first);
      once(first, press(2), desk);
      const more = z - .45 > first + 3 ? [3, 0] : [3];         // yellow, then red when there is time for it
      more.forEach((n, i) => {
        const now = first + 1.4 * (i + 1);
        go(now - .85, now - .1, key(n), desk);
        click(now);
        once(now, press(n), desk);
      });
      close(desk, z - .45);
    }

    /* 3. all the experiments */
    {
      const a = said('t3').from, z = next('t3');
      spot(a - .1, 'tryit');
      go(a - .1, a + .5, () => middle(where('tryit')));
      click(a + .55);
      open(desk, 'tryit', a + .62, w => { w.inner.Stroop.close(); w.inner.showExperimentSelector(); });
      scroll(a + 1.25, z - .55, desk, inPage(desk, '#experiment-selector-scroll'), e => e.scrollHeight - e.clientHeight);
      near(a + 1.2, a + 1.9, desk, 1.35, inPage(desk, '#experiment-selector-scroll'));
      close(desk, z - .4);
    }

    /* 4. the Template Builder: other words, other times, a link */
    {
      const a = said('t4').from, z = next('t4'), press = at('t4', 'template') + .1, words = at('t4', 'change'), times = at('t4', 'timing'), send = at('t4', 'send');
      const builder = inPage(desk, '#semantic-builder-overlay');
      const cell = n => () => desk.doc.querySelectorAll('#semantic-related-tbody input')[n];
      const delay = inPage(desk, '#semantic-builder-soa');
      spot(a - .15, 'choose');
      go(a - .05, a + .65, () => { const r = where('choose'); return [r.x + r.w * .8, r.y + r.h * .55]; });
      click(a + .7);
      once(a + .8, () => { menu.value = 'semantic'; });
      spot(at('t4', 'open') - .1, 'template');
      go(at('t4', 'open') - .05, press - .08, () => middle(where('template')));
      click(press);
      open(desk, 'template', press + .07, w => {
        w.inner.closeExperimentSelector();
        w.inner.Semantic.openBuilder();
        ['semantic-section-identity', 'semantic-section-stimuli'].forEach(k => w.inner.toggleSection(k));
      });
      scroll(press + .35, press + .95, desk, builder, topOf(desk, '#semantic-section-stimuli'));
      go(words - .45, words + .05, () => { const e = cell(0)(); return e && [inside(desk, e).x + inside(desk, e).w * .72, middle(inside(desk, e))[1]]; }, desk);
      near(words - .4, words + .1, desk, 1.3, cell(0), true);
      click(words + .05);
      show(words + .05, times - .25, desk, cell(0));
      type(words + .15, words + .75, desk, cell(0), 'COFFEE');
      type(words + .8, Math.min(times - .3, words + 1.2), desk, cell(1), 'TEA');
      once(times - .35, w => desk.inner.toggleSection('semantic-section-params'), desk);
      scroll(times - .3, times + .25, desk, builder, topOf(desk, '#semantic-section-params'));
      near(times - .3, times + .3, desk, 1.55, delay);
      go(times - .2, times + .4, () => { const e = delay(); return e && middle(inside(desk, e)); }, desk);
      show(times + .3, send + .1, desk, delay);
      during(times + .4, times + .85, p => { const e = delay(); if (e) e.value = 250 + 50 * Math.round(p * 5); }, desk);
      once(send + .15, () => {
        const S = desk.inner.Semantic, link = S.showLinkModal;
        S.showLinkModal = address => link.call(S, address.replace(/^about:srcdoc/, SITE + 'index.html'));
        desk.doc.getElementById('semanticExperimenterEmail').value = 'you@university.edu';
        desk.doc.getElementById('semanticExperimentId').value = 'my_first_study';
        S.generateLink();
      }, desk);
      near(send + .2, send + .75, desk, 1.75, inPage(desk, '#semantic-link-modal input'));
      show(at('t4', 'link'), z - .5, desk, inPage(desk, '#semantic-link-modal input'));
      go(at('t4', 'link') - .1, at('t4', 'link') + .5, () => { const e = desk.doc.querySelector('#semantic-link-modal button'); return e && middle(inside(desk, e)); }, desk);
      click(at('t4', 'link') + .55);
      close(desk, z - .4);
    }

    /* 5. from an empty page */
    {
      const a = said('t5').from, z = next('t5');
      spot(a - .1, 'scratch');
      go(a - .1, a + .45, () => middle(where('scratch')));
      click(a + .5);
      open(scratch, 'scratch', a + .57);
      scroll(a + 1.25, z - .5, scratch, () => root_(scratch), e => Math.min(e.scrollHeight - e.clientHeight, 2300));
      close(scratch, z - .4);
    }

    /* 6. the timeline: two blocks are drawn longer and shorter */
    {
      const a = said('t6').from, z = next('t6'), pull = at('t6', 'just') - .15;
      const grip = n => timeline.doc.querySelectorAll('.timeline-handle')[n];
      let hold = null;
      const send = (kind, x, target) => target.dispatchEvent(new timeline.inner.PointerEvent(kind, { clientX: x, clientY: hold.y, pointerId: 7, button: 0, buttons: 1, bubbles: true }));
      const drag = (from, to, n, far) => {
        during(from, to, p => {
          if (!hold) {
            const r = grip(n).getBoundingClientRect();
            hold = { x: r.left + r.width / 2, y: r.top + r.height * .6 };
            send('pointerdown', hold.x, grip(n));
          }
          send('pointermove', hold.x + far * ease(p), grip(n));
          I.at = middle(inside(timeline, grip(n)));
          if (p === 1) { send('pointerup', hold.x + far, grip(n)); hold = null; }
        }, timeline);
      };
      spot(a - .1, 'timeline');
      go(a - .1, a + .5, () => middle(where('timeline')));
      click(a + .55);
      open(timeline, 'timeline', a + .62, w => { root_(w).scrollTop = Math.max(0, w.doc.querySelector('.timeline-container').getBoundingClientRect().top - 110); });
      go(pull - .5, pull, () => middle(inside(timeline, grip(1))), timeline);
      near(pull - .45, pull + .05, timeline, 1.5, () => grip(1));
      drag(pull + .05, pull + .95, 1, 140);
      near(pull + 1, pull + 1.5, timeline, 1.5, () => grip(4));
      go(pull + 1.1, pull + 1.5, () => middle(inside(timeline, grip(4))), timeline);
      drag(pull + 1.52, Math.max(pull + 2.1, z - .55), 4, -150);
      close(timeline, z - .4);
    }

    /* 7. the results */
    {
      const a = said('t7').from, z = next('t7'), ask = Math.max(at('t7', 'results') - .1, a + 1.6), sheet = at('t7', 'excel') - .1;
      const button = inPage(desk, '#getDataOverlay .btn');
      spot(a - .1, 'data');
      go(a - .1, a + .4, () => middle(where('data')));
      click(a + .45);
      open(desk, 'data', a + .52, w => {
        const link = w.doc.getElementById('semantic-link-modal');
        if (link) link.remove();
        w.inner.Semantic.closeBuilder();
        w.inner.showGetData();
        let n = 0;                                           // an example: the one lesson of 48 trials in the first table
        w.inner.PTA.fetchExperimenterData = () => Promise.resolve({ data: n++ ? [] : new Array(48).fill({}), error: null });
      });
      type(a + .7, a + 1.1, desk, inPage(desk, '#dataEmail'), 'you@university.edu');
      type(a + 1.1, a + 1.45, desk, inPage(desk, '#dataExperimentId'), 'my_first_study');
      go(ask - .55, ask - .05, () => { const e = button(); return e && middle(inside(desk, e)); }, desk);
      click(ask);
      once(ask, () => desk.inner.fetchMyData(), desk);
      scroll(ask + .1, ask + .6, desk, inPage(desk, '#getDataOverlay'), e => e.scrollHeight - e.clientHeight);
      near(sheet - .5, sheet + .05, desk, 1.27, inPage(desk, '#dataResultsContainer'), true);
      show(sheet, z - .5, desk, () => desk.doc.querySelectorAll('#dataResultsContainer .btn-export')[1]);
      close(desk, z - .4);
    }

    /* 8. the idea behind it */
    {
      const a = said('t8').from, z = next('t8');
      spot(a - .1, 'abcd');
      go(a - .1, a + .45, () => middle(where('abcd')));
      click(a + .5);
      open(theory, 'abcd', a + .57);
      scroll(a + 1.4, a + 2.4, theory, () => root_(theory), topOf(theory, '.art-figure', 60));
      near(a + 1.7, a + 2.6, theory, 1.3, inPage(theory, '.art-figure img'));
      close(theory, z - .4);
    }

    /* 9. where to write to us */
    {
      const a = said('t9').from, here = at('t9', 'the') - .1;
      spot(a - .1, 'improve');
      go(a - .1, a + .4, () => middle(where('improve')));
      click(a + .45);
      open(form, 'improve', a + .5);
      close(form, here - .4);
      spot(here - .1, 'community');
      go(here - .15, here + .5, () => middle(where('community')));
    }

    /* 10. the lessons */
    {
      const a = said('t10').from, z = next('t10'), enter = at('t10', 'lessons') + .35;
      const first = inPage(lessons, '.teach-card');
      spot(a - .1, 'teachers');
      go(a - .1, a + .5, () => middle(where('teachers')));
      click(a + .55);
      open(lessons, 'teachers', a + .62);
      go(enter - .6, enter - .05, () => { const e = first(); return e && middle(inside(lessons, e)); }, lessons);
      show(enter - .5, enter + .25, lessons, first);
      click(enter);
      once(enter + .1, () => {
        lesson.from = where('teachers');
        lesson.box.style.color = BUTTONS.teachers[1];
        lesson.box.style.zIndex = 3;
        put(lesson, 1);
        lesson.box.style.visibility = 'visible';
      }, lesson);
      during(enter + .1, enter + .4, p => { lesson.box.style.opacity = p; });
      near(enter + .45, enter + 1.05, lesson, 1.35, inPage(lesson, '.btn, button'));
      show(enter + .7, z - .5, lesson, inPage(lesson, '.btn, button'));
      once(z - .42, () => { lessons.box.style.visibility = 'hidden'; });
      close(lesson, z - .4);
    }

    /* 11. all of them, and the choice is the visitor's */
    {
      const a = said('t11').from, ask = at('t11', 'where') - .1;
      spot(a - .15, 'welcome');
      CARDS.concat('teachers').forEach((k, i) => light(a + .1 + i * .17, a + 1.1 + i * .17, k));
      CARDS.concat('teachers').forEach(k => light(ask, LENGTH + 1, k));
      during(ask - .3, ask, p => { pointer.style.opacity = 1 - p; });
      once(LENGTH - .15, () => stop());
    }
    acts.sort((a, b) => a.from - b.from);

    /* ---- one picture ---- */
    let caption = null;
    function draw(t) {
      acts.forEach(a => {
        if (a.over || t < a.from) return;
        if (a.w && !a.w.ready) { if (t > a.from + 1.5 && t > (a.to || 0)) a.over = true; return; }     // the page is not here yet
        if (a.run) { a.over = true; try { a.run(a.w); } catch (e) { console.warn('intro:', e); } return; }
        const p = part(t, a.from, a.to);
        try { a.draw(p, t); } catch (e) { a.over = true; console.warn('intro:', e); }
        if (p === 1) a.over = true;
      });
      if (running !== I) return;

      // her place: large in the middle, then in the upper right corner; she never stands quite still
      const big = 1 - ease(part(t, fly, fly + .95)), high = column * 1.44 + more;
      const S = Math.min(1.8, (H - 30) / high), s = mix(1, S, big);
      const left = big * (W - 10 - (W / 2 + column * S / 2)), down = big * ((H - high * S) / 2 - 6);
      side.style.transform = 'translate(' + -left + 'px,' + down + 'px) scale(' + s + ')';
      figure.style.transform = 'translateY(' + (Math.sin(t * 1.7) * column * .014) + 'px) rotate(' + (Math.sin(t * 1.1) * .45) + 'deg)';
      side.style.opacity = part(t, 0, .4);

      // the button that is being explained stands in the light
      let i = -1;
      while (i + 1 < spots.length && spots[i + 1].from <= t) i++;
      dim.style.opacity = i < 0 ? mix(.3, .92, big) * part(t, 0, .4) : 0;
      if (i >= 0) {
        const now = where(spots[i].key), old = i ? where(spots[i - 1].key) : { x: 0, y: 0, w: W, h: H }, p = ease(part(t, spots[i].from, spots[i].from + .45));
        const r = { x: mix(old.x, now.x, p), y: mix(old.y, now.y, p), w: mix(old.w, now.w, p), h: mix(old.h, now.h, p) };
        const last = spots[i].key === 'welcome' ? 1 - part(t, spots[i].from, spots[i].from + .5) : 1;
        Object.assign(hole.style, { transform: 'translate(' + r.x + 'px,' + r.y + 'px)', width: r.w + 'px', height: r.h + 'px', opacity: last });
      }
      Object.keys(glows).forEach(k => {
        let o = 0;
        lights.forEach(l => { if (l.key === k && t >= l.from && t < l.to) o = Math.max(o, Math.min(part(t, l.from, l.from + .25), 1 - part(t, l.to - .35, l.to)) * beat(t - l.from)); });
        if (i >= 0 && spots[i].key === k && k !== 'welcome') o = Math.max(o, part(t, spots[i].from + .1, spots[i].from + .4) * beat(t - spots[i].from));
        if (k === 'welcome' && t < fly) o = part(t, at('t1', 'welcome') - .1, at('t1', 'welcome') + .3) * beat(t);
        const g = glows[k];
        if (o) { const r = where(k); Object.assign(g.style, { transform: 'translate(' + r.x + 'px,' + r.y + 'px)', width: r.w + 'px', height: r.h + 'px' }); }
        g.style.opacity = o;
      });

      // her words, one after the other
      let n = SAY.findIndex((x, j) => t < (SAY[j + 1] ? SAY[j + 1].from - .25 : 1e9));
      if (n < 0) n = SAY.length - 1;
      if (caption !== n) {
        caption = n;
        text.textContent = '';
        SAY[n].words.forEach(w => { const e = make('span', '', text); e.textContent = w[0]; text.append(' '); });
      }
      [].forEach.call(text.children, (e, j) => e.classList.toggle('said', SAY[n].words[j][1] <= t + .04));
      let k = names[0];
      names.forEach(x => { if (x.from <= t) k = x; });
      if (name.textContent !== BUTTONS[k.key][0]) name.textContent = BUTTONS[k.key][0];
      name.style.color = BUTTONS[k.key][1];

      pointer.style.transform = 'translate(' + I.at[0] + 'px,' + I.at[1] + 'px) scale(var(--press, 1))';
      if (t < fly + .6) pointer.style.opacity = 0; else if (t < at('t11', 'where') - .4) pointer.style.opacity = part(t, fly + .6, fly + 1);
      line.style.transform = 'scaleX(' + part(t, 0, LENGTH) + ')';
      I.time = t;
    }
    const beat = t => .68 + .32 * Math.cos(t * 2 * Math.PI / .95);

    /* ---- the clock: her film, smoothed between its pictures ---- */
    let zero = null, alone = null;
    function clock(now) {
      if (window.__introClock) return window.__introClock();
      if (alone !== null) return (now - alone) / 1000;       // her film did not come: the page goes on without her
      const v = film.currentTime;
      if (film.paused || film.readyState < 3 || zero === null) { zero = now - v * 1000; return Math.max(I.time, v); }
      const guess = (now - zero) / 1000, off = v - guess;
      zero = Math.abs(off) > .3 ? now - v * 1000 : zero - off * 60;
      return Math.max(I.time, (now - zero) / 1000);
    }
    function frame(now) {
      if (running !== I) return;
      draw(clock(now));
      if (running === I) I.raf = requestAnimationFrame(frame);
    }

    function hush() {                                        // most browsers let a page speak only after a click
      film.muted = true;
      loud.hidden = false;
      more = loud.offsetHeight + 8;
      return film.play();
    }
    loud.addEventListener('click', e => {
      e.stopPropagation();
      film.muted = false;
      loud.hidden = true;
      more = 0;
      if (I.time < said('t2').from - .5) { film.currentTime = 0; I.time = 0; zero = null; }     // nothing has happened yet: she begins again
      film.play().catch(() => { });
    });
    figure.addEventListener('click', e => { e.stopPropagation(); if (!loud.hidden) loud.click(); });
    skip.addEventListener('click', e => { e.stopPropagation(); stop(); });
    root.addEventListener('click', e => {                    // a click into the page: the visitor has chosen
      const open = I.pages.some(w => w.box.contains(e.target)), now = spots.filter(x => x.from <= I.time).pop();
      let under = open && now && element(BUTTONS[now.key][2]);
      if (!open) {                                           // looked up while the page still stands as it was seen
        root.style.pointerEvents = 'none';
        asleep.forEach(x => { x.inert = false; });
        under = document.elementFromPoint(e.clientX, e.clientY);
      }
      const wanted = under && under.closest('.module-card, .abcd-sidebar, .main a[href]');
      if (!wanted && !loud.hidden) {                         // the browser waited for a click: this is it
        root.style.pointerEvents = '';
        asleep.forEach(x => { x.inert = true; });
        return loud.click();
      }
      stop();
      if (wanted) wanted.click();
    });
    const keys = e => {
      if (e.key === 'Escape') { e.preventDefault(); stop(); }
      else if (!loud.hidden && e.target !== loud && e.target !== skip && !/^(Tab|Shift|Control|Alt|AltGraph|Meta|CapsLock)$/.test(e.key)) loud.click();
    };
    let rolled = 0;
    const wheel = e => { e.preventDefault(); rolled += Math.abs(e.deltaY); if (rolled > 350) stop(); };     // the page stays at its top
    const away = () => { if (document.hidden) film.pause(); else if (!film.ended) film.play().catch(() => { }); };
    document.addEventListener('keydown', keys, true);
    document.addEventListener('visibilitychange', away);
    root.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('resize', measure);

    I.end = () => {
      cancelAnimationFrame(I.raf);
      document.removeEventListener('keydown', keys, true);
      document.removeEventListener('visibilitychange', away);
      window.removeEventListener('resize', measure);
      film.pause();
      film.removeAttribute('src');
      root.remove();
      asleep.forEach(e => { e.inert = false; });
      document.body.classList.add('intro-over');             // at once, not in the third of a second that the cards take for a change
      document.body.classList.remove('intro-on');
      ['--intro-width', '--intro-scale', '--intro-height'].forEach(p => layout.style.removeProperty(p));
      if (!layout.getAttribute('style')) layout.removeAttribute('style');
      void layout.offsetHeight;
      document.body.classList.remove('intro-over');
      menu.value = before.chosen;
      window.scrollTo(before.x, before.y);
      if (before.focus && before.focus !== document.body && before.focus.focus) before.focus.focus({ preventScroll: true });
    };

    asleep.forEach(e => { e.inert = true; });
    window.scrollTo(0, 0);
    root.focus({ preventScroll: true });
    draw(0);

    film.addEventListener('loadeddata', () => {              // Safari does not know the transparency: there she stands in a frame
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 8;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(film, 0, 0, 40, 40, 0, 0, 8, 8);
        if (g.getImageData(0, 0, 1, 1).data[3] > 250) figure.classList.add('boxed');
      } catch (e) { }
    });
    film.addEventListener('error', () => { if (running === I && alone === null) { figure.hidden = true; loud.hidden = true; more = 0; alone = performance.now() - I.time * 1000; } });
    film.src = FILM;
    if (window.__introClock) { film.muted = true; film.pause(); }
    else film.play().catch(() => hush().catch(() => { }));
    I.raf = requestAnimationFrame(frame);
    I.draw = draw;
  }

  function stop() {
    const I = running;
    if (!I) return;
    running = null;
    I.end();
    seen();
    const again = element('#replay-intro');
    if (again) {
      again.classList.remove('intro-blink');
      void again.offsetWidth;
      again.classList.add('intro-blink');
    }
  }

  /* ------------------------------------------------------------------ when it begins by itself */

  function seen(ask) {
    try {
      if (ask) return sessionStorage.getItem(SEEN) === '1';
      sessionStorage.setItem(SEEN, '1');
    } catch (e) { return !!ask; }
  }

  let begun = false;
  const begin = e => { if (e.isTrusted) begun = true; };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(k => document.addEventListener(k, begin, { capture: true, passive: true }));

  function may() {
    const words = new URLSearchParams(location.search), asked = words.get('intro') === '1';
    if (window.PTA && PTA.participantLink) return false;
    if (![...words.keys()].every(w => /^(intro|utm_\w+|gclid|gbraid|wbraid|gad_\w+|fbclid|msclkid)$/.test(w))) return false;
    if (innerWidth < NARROW || innerHeight < LOW) return false;
    if (asked) return true;
    if (/^youtube/.test(words.get('utm_source') || '')) { seen(false); return false; }     // the film there is this introduction: just seen
    return !begun && !seen(true) && !document.hidden && window === window.top && !navigator.webdriver &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  window.addEventListener('load', () => {
    const again = element('#replay-intro');
    if (again) again.addEventListener('click', start);
    const come = () => setTimeout(() => { if (may()) start(); }, 700);
    come();
    if (document.hidden) document.addEventListener('visibilitychange', come, { once: true });
  });

  window.PrimingIntro = { start, stop, isRunning: () => !!running, hasRun: () => shown, _state: () => running };
})();
