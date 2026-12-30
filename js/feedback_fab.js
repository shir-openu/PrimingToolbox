/* "What should we improve?" - one short form for everybody who uses the site.
 *
 * NEW FILE, 2026-12-30. A place to say what did not work, what is missing, which well-known experiments people would
 * like to find here, and whether the timeline does what they expect. Until now the only way was a GitHub issue, which
 * needs an account.
 *
 * WHERE   feedback.html              the whole form; every page has a link to it at the bottom
 *         a results screen           a line under the buttons; the form opens beside the results
 *         when the results or a builder close      the first question opens in a corner by itself, once in a browser
 * NEVER   on a run, in a link to a researcher's experiment, because it could disturb the study, or with save=off
 *
 * An answer is one row of the type 'feedback' in platform_events. It gets no number of the browser and none of the
 * visit (js/core_fab.js), so it cannot be connected to a run, to a visit or to an address typed in a builder.
 */
(function () {
  'use strict';

  var ASKED = 'ptbx_feedback_asked';                       // in the browser: the form has opened by itself once
  var SITE = 'https://shir-openu.github.io/PrimingToolbox/';
  var OPENED_WITH = location.search;                       // the closing screen of a participant tidies the address

  var QUESTIONS = [
    { name: 'worked', ask: 'Did everything work?',
      pick: [['yes', 'Yes'], ['no', 'Something did not work']],
      more: { on: 'no', name: 'what_happened', ask: 'What happened, and in which experiment?' } },
    { name: 'missing', ask: 'Which experiment would you like to find here?', many: true,
      pick: ['Flanker task', 'Simon task', 'Posner cueing', 'Implicit Association Test', 'Mental rotation', 'Visual search',
        'Change blindness', 'Attentional blink'].map(function (n) { return [n, n]; }),
      more: { name: 'missing_other', ask: 'Another one' } },
    { name: 'built', ask: 'Did you build or change an experiment here, for example on the timeline?',
      pick: [['no', 'No'], ['easy', 'Yes, it was easy'], ['hard', 'Yes, but it was hard or did not work']],
      more: { on: 'hard', name: 'built_text', ask: 'What was hard, or what should it do?' } },
    { name: 'who', ask: 'You are',
      pick: [['teacher', 'A teacher'], ['student', 'A student'], ['researcher', 'A researcher'], ['other', 'Somebody else']],
      more: { on: 'teacher', name: 'class_text', ask: 'What would you need, to use it in your class?' } },
    { name: 'found', ask: 'How did you find this site?',
      pick: [['person', 'A teacher or a colleague'], ['search', 'A search engine'], ['chat', 'An AI chat'],
        ['social', 'Social media'], ['other', 'Another way']] },
    { name: 'wish', ask: 'What else would you like to have here?', more: { name: 'wish' } }
  ];

  /** An element. Text is always text, never HTML. */
  function el(tag, attrs, inside) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    [].concat(inside == null ? [] : inside).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  function question(q) {
    var set = el('fieldset', { 'data-q': q.name }, el('legend', {}, q.ask));
    if (q.pick) {
      set.appendChild(el('div', { 'class': 'fb-picks' }, q.pick.map(function (p) {
        return el('label', {}, [el('input', { type: q.many ? 'checkbox' : 'radio', name: q.name, value: p[0] }), el('span', {}, p[1])]);
      })));
    }
    if (q.more) {
      var box = el('textarea', { name: q.more.name, rows: 2, maxlength: 1000 });
      var more = q.more.ask ? el('label', { 'class': 'fb-more' }, [q.more.ask, box]) : el('div', { 'class': 'fb-more' }, box);
      if (!q.more.ask) box.setAttribute('aria-label', q.ask);
      if (q.more.on) {                                     // only after the answer that it belongs to
        var show = function () {
          var on = set.querySelector('input:checked');
          more.hidden = box.disabled = !on || on.value !== q.more.on;
        };
        set.addEventListener('change', show);
        show();
      }
      set.appendChild(more);
    }
    return set;
  }

  /** What was answered, without the empty places. */
  function read(form) {
    var said = {};
    new FormData(form).forEach(function (v, k) {
      v = String(v).trim();
      if (v) said[k] = k === 'missing' ? (said[k] || []).concat(v) : v;
    });
    return said;
  }

  /** It opens by itself only for somebody who has not seen it yet. */
  function remember() {
    try { localStorage.setItem(ASKED, new Date().toISOString().slice(0, 10)); } catch (e) { /* no memory, or no room in it */ }
  }
  function asked(ifUnknown) {
    try { return !!localStorage.getItem(ASKED); } catch (e) { return ifUnknown; }
  }

  function thanks(host, said) {
    var link = el('input', { type: 'text', readonly: '', value: SITE + (said.who === 'teacher' ? 'teach/' : '') + '?utm_source=colleague', 'aria-label': 'Link to the site' });
    var copy = el('button', { type: 'button', 'class': 'btn' }, 'Copy');
    copy.addEventListener('click', function () {
      function done() { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy'; }, 1500); }
      function byHand() { link.select(); if (document.execCommand('copy')) done(); else copy.textContent = 'Press Ctrl+C'; }
      if (navigator.clipboard) navigator.clipboard.writeText(link.value).then(done, byHand); else byHand();
    });
    host.textContent = '';
    host.appendChild(el('div', { 'class': 'fb-thanks', role: 'status' }, [
      el('p', { 'class': 'fb-big' }, 'Thank you, it arrived.'),
      el('p', {}, 'Do you know somebody who could use the site? Send them this link:'),
      el('div', { 'class': 'fb-share' }, [link, copy])
    ]));
  }

  /**
   * Build the form.
   * @param {HTMLElement} host
   * @param {Object} [opts]
   * @param {string} [opts.from]    the page that the person came from; 'timeline' and 'builder' put their question first
   * @param {string} [opts.after]   the experiment that was just finished
   * @param {boolean} [opts.short]  only the first question, until it is answered
   */
  function build(host, opts) {
    opts = opts || {};
    var list = QUESTIONS.slice();
    if (/timeline|builder/.test(opts.from || '')) list.unshift(list.splice(2, 1)[0]);
    var send = el('button', { type: 'submit', 'class': 'btn' }, 'Send');
    var state = el('p', { 'class': 'fb-state', role: 'status' });
    var form = el('form', { 'class': 'fb-form' + (opts.short ? ' fb-short' : '') }, list.map(question).concat([
      el('p', { 'class': 'fb-note' }, 'Every question is optional, and you can write in any language. Please write no names and no e-mail addresses. ' +
        'Only Shir Sivroni, who runs the site, reads the answers.'),
      el('div', { 'class': 'fb-end' }, [send, state]),
      el('button', { type: 'button', 'class': 'fb-all' }, 'All the questions')
    ]));
    function whole() { form.classList.remove('fb-short'); }
    form.addEventListener('change', whole);
    form.querySelector('.fb-all').addEventListener('click', whole);
    function sending(on) {                                 // while it is on its way nobody can write into it
      form.querySelectorAll('fieldset, .fb-end button').forEach(function (e) { e.disabled = on; });
      form.fbSending = on;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var said = read(form);
      if (!Object.keys(said).length) { state.textContent = 'Please answer at least one question.'; return; }
      if (opts.from) said.from = String(opts.from).slice(0, 40);
      if (opts.after) said.after = String(opts.after).slice(0, 40);
      sending(true);
      state.textContent = 'Sending...';
      var slow = setTimeout(function () { state.textContent = 'Still sending. The connection is slow.'; }, 8000);      // no second try: it would arrive twice
      PTA.logEvent('feedback', said).then(function (arrived) {
        clearTimeout(slow);
        if (arrived) { remember(); thanks(host, said); return; }
        sending(false);
        state.textContent = PTA.savingIsOff() ? 'This link saves nothing (save=off), so the form cannot be sent from it.' : 'It could not be sent. Please try again.';
      });
    });
    host.appendChild(form);
    return form;
  }

  /* ---- beside an experiment (index.html) ---------------------------------------------------------------- */

  var OVERLAYS = '[id$="-overlay"], [id$="Overlay"], .ptk-builder-overlay';
  var BUILDERS = '[id$="-builder-overlay"], #templateBuilderOverlay, .ptk-builder-overlay';
  var RESULTS = '#experimentResults, [id$="-results"]';

  /** The screen of this kind that is open now. */
  function open(kind) {
    return [].filter.call(document.querySelectorAll(kind), function (e) { return e.getClientRects().length > 0; })[0] || null;
  }

  function closeCard() {
    var c = document.getElementById('fb-card');
    if (c) c.remove();
  }

  function answered(card) {
    var form = card && card.querySelector('form');
    return !!form && (form.fbSending || Object.keys(read(form)).length > 0);
  }

  function openCard(opts) {
    var before = document.activeElement;
    if (answered(document.getElementById('fb-card'))) return;                        // it is open, and something is written in it
    closeCard();
    remember();
    var close = el('button', { type: 'button', 'class': 'fb-close', 'aria-label': 'Close' }, '\u00d7');
    var body = el('div', {});
    var card = el('section', { id: 'fb-card', 'aria-label': 'What should we improve?' }, [close, el('h2', {}, 'What should we improve?'), body]);
    close.addEventListener('click', function () { closeCard(); if (before && before.isConnected) before.focus(); });
    ['keydown', 'keyup'].forEach(function (k) { card.addEventListener(k, function (e) { e.stopPropagation(); }); });     // the experiments listen to the keyboard
    document.body.appendChild(card);
    var form = build(body, opts);
    if (!opts.short) form.querySelector('input').focus({ preventScroll: true });
  }

  /** Not for a participant of somebody's experiment (index.html sets the flag), and not with save=off. */
  function allowed() {
    return !PTA.participantLink && !/[?&]config=/.test(OPENED_WITH) && !PTA.savingIsOff();
  }

  /** The form opens by itself, small, once in a browser. The answers of the experiment go first. */
  var waiting = null;
  function offer(opts) {
    if (asked(true) || !allowed() || PTA._notDownloaded.length) return;
    if (PTA._onTheWay.size || PTA._failedTrials.length) { waiting = setTimeout(offer, 2000, opts); return; }
    remember();
    if (asked(false)) openCard(opts);                      // a browser that cannot remember would ask every time
  }

  function about(results) {
    return results.id === 'experimentResults' ? document.getElementById('experimentTitle').textContent.trim() : results.id.replace(/-results$/, '');
  }

  function invite(results) {
    if (results.querySelector('.fb-invite')) return;
    var button = el('button', { type: 'button' }, 'What should we improve? Tell us in one minute');
    button.addEventListener('click', function () { openCard({ after: about(results) }); });
    var close = [].filter.call(results.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'Close'; }).pop();
    var line = el('p', { 'class': 'fb-invite' }, button);
    if (close && close.parentNode !== results) close.parentNode.insertAdjacentElement('afterend', line);
    else results.appendChild(line);
  }

  var used = null;                                         // what the person did here: the results of a run, or a builder
  function look() {
    var results = open(RESULTS), over = open(OVERLAYS), card = document.getElementById('fb-card');
    if (results && allowed()) invite(results);
    if (card) {                                            // never on a run. What was answered in it waits for the results
      card.hidden = !!over && !results;
      if (card.hidden && !answered(card)) card.remove();
    }
    if (results) used = { short: true, after: about(results) };
    else if (open(BUILDERS)) used = { short: true, from: 'builder' };
    if (over) clearTimeout(waiting);                       // no timer of the form may end in a run
    if (over || !used) return;
    waiting = setTimeout(offer, 600, used);
    used = null;
  }

  // Nothing runs while an experiment runs: the screens are looked at only when one of them opens or closes
  if (document.getElementById('experimentOverlay')) {
    var watcher = new MutationObserver(look);
    var follow = function () {                             // most experiments add their screens when they open
      document.querySelectorAll(OVERLAYS + ', ' + RESULTS).forEach(function (e) { watcher.observe(e, { attributes: true, attributeFilter: ['class', 'style'] }); });
      look();
    };
    follow();
    new MutationObserver(follow).observe(document.body, { childList: true });
    window.addEventListener('load', function () {          // index.html knows by now whose link it is
      if (!allowed()) document.querySelectorAll('.fb-link').forEach(function (e) { e.hidden = true; });
    });
  }

  window.Feedback = { build: build, open: openCard, close: closeCard, questions: QUESTIONS };
})();
