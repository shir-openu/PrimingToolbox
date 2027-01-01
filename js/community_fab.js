/* A place to ask, suggest and answer, without an account and without names.
 *
 * NEW FILE, January 2027. Used by community.html here, and by the page of wishes on the landing page of the site's author.
 *
 * What somebody writes is one row of the type 'feedback' in platform_events (js/core_fab.js gives it no number of the browser and
 * none of the visit). It is not public yet: it is read first, and then TOOLS/publish_messages.py writes it into messages.json,
 * which this page shows to everybody. So nothing that a stranger writes can appear here by itself.
 *
 *   Community.build(host, { where, data, votes: {ask, list}, about: [[value, word]...], empty })
 */
(function () {
  'use strict';

  var WHO = [['teacher', 'A teacher'], ['student', 'A student'], ['researcher', 'A researcher'], ['clinician', 'A clinician'], ['other', 'Somebody else']];
  var WORD = { teacher: 'a teacher', student: 'a student', researcher: 'a researcher', clinician: 'a clinician', other: 'a visitor' };
  var MINUTE = 60000;

  /** An element. Text is always text, never HTML. */
  function el(tag, attrs, inside) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (typeof attrs[k] === 'function') e.addEventListener(k, attrs[k]); else e.setAttribute(k, attrs[k]); });
    [].concat(inside == null ? [] : inside).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function picks(name, list) {
    return el('div', { 'class': 'fb-picks' }, list.map(function (p) { return el('label', {}, [el('input', { type: 'radio', name: name, value: p[0] }), el('span', {}, p[1])]); }));
  }
  function kept(key, value) {
    try { if (value === undefined) return JSON.parse(localStorage.getItem(key) || 'null'); localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* no memory in this browser */ }
    return null;
  }
  function day(iso) { var d = new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }

  function build(host, opts) {
    var VOTED = 'ptbx_votes_' + opts.where.replace(/\W/g, '_'), MINE = 'ptbx_mine_' + opts.where.replace(/\W/g, '_');
    var send = function (said) { said.where = opts.where; return PTA.logEvent('feedback', said); };
    var data = { messages: [], votes: {} };

    /* ---- one press is one vote ---- */
    var voted = kept(VOTED) || [], chips = el('div', { 'class': 'cm-votes' });
    function drawVotes() {
      chips.textContent = '';
      opts.votes.list.concat(Object.keys(data.votes).filter(function (v) { return opts.votes.list.indexOf(v) < 0; })).forEach(function (v) {
        var mine = voted.indexOf(v) >= 0, n = data.votes[v] || 0;
        var b = el('button', { type: 'button', 'class': 'cm-vote' + (mine ? ' cm-mine' : ''), 'aria-pressed': String(mine) }, [v].concat(n ? [el('b', {}, String(n))] : []));
        b.addEventListener('click', function () {
          if (voted.indexOf(v) >= 0) return;
          voted.push(v); kept(VOTED, voted); drawVotes(); note.textContent = 'Your vote is on its way.';
          send({ kind: 'vote', vote: v }).then(function (ok) {
            if (!ok) { voted = voted.filter(function (x) { return x !== v; }); kept(VOTED, voted); drawVotes(); }
            note.textContent = ok ? 'Thank you, your vote arrived.' : 'It could not be sent. Please try again.';
          });
        });
        chips.appendChild(b);
      });
    }
    var note = el('p', { 'class': 'fb-state', role: 'status' });

    /* ---- a box to write in: a message, or an answer to one ---- */
    function writer(kind, to) {
      var text = el('textarea', { name: 'text', rows: kind === 'message' ? 4 : 2, maxlength: 1000, dir: 'auto', 'aria-label': kind === 'message' ? 'Your message' : 'Your answer' });
      var trap = el('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true', 'class': 'cm-trap' });      // people do not see it; programs that fill in everything do
      var state = el('p', { 'class': 'fb-state', role: 'status' }), press = el('button', { type: 'submit', 'class': 'btn btn-primary' }, 'Send');
      var id = Math.random().toString(36).slice(2, 7);
      var form = el('form', { 'class': 'cm-write' }, (kind === 'message' ? [el('p', { 'class': 'cm-ask' }, 'It is about'), picks('about_' + id, opts.about)] : [])
        .concat([text, trap, el('p', { 'class': 'cm-ask' }, 'You are'), picks('who_' + id, WHO), el('p', { 'class': 'fb-note' }, 'Everybody will be able to read it. Please write no names and no addresses.'), el('div', { 'class': 'fb-end' }, [press, state])]));
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var about = form.querySelector('input[name="about_' + id + '"]:checked'), who = form.querySelector('input[name="who_' + id + '"]:checked'), t = text.value.trim(), last = kept(MINE + '_at') || 0;
        if (t.length < 3) { state.textContent = 'Please write something.'; text.focus(); return; }
        if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(t)) { state.textContent = 'Please leave out the e-mail address: everybody can read this.'; return; }
        if (Date.now() - last < MINUTE) { state.textContent = 'One message a minute, please.'; return; }
        var said = { kind: kind, text: t }; if (about) said.about = about.value; if (who) said.who = who.value; if (to) said.to = to;
        if (trap.value) { done(said); return; }
        press.disabled = text.disabled = true; state.textContent = 'Sending...';
        send(said).then(function (ok) {
          press.disabled = text.disabled = false;
          if (ok) { kept(MINE + '_at', Date.now()); done(said); } else state.textContent = PTA.savingIsOff() ? 'This link saves nothing (save=off).' : 'It could not be sent. Please try again.';
        });
      });
      function done(said) {
        var mine = kept(MINE) || []; mine.push(Object.assign({ at: new Date().toISOString().slice(0, 10) }, said)); kept(MINE, mine.slice(-20));
        text.value = ''; state.textContent = 'Thank you, it arrived. Everybody will see it after we have read it, usually within a day.'; drawMessages();
      }
      return form;
    }

    /* ---- what was written: published messages, and those of this browser that still wait ---- */
    var list = el('div', { 'class': 'cm-list' });
    function one(m, waits) {
      var about = (opts.about.filter(function (a) { return a[0] === m.about; })[0] || [])[1];
      var head = el('p', { 'class': 'cm-head' }, [m.name || WORD[m.who] || 'a visitor', m.at ? ', ' + day(m.at) : ''].join('') + (about ? ' \u00b7 ' + about : ''));
      var box = el('article', { 'class': 'cm-one' + (waits ? ' cm-waits' : '') }, [head, el('p', { 'class': 'cm-text', dir: 'auto' }, m.text)]);
      if (waits) { box.appendChild(el('p', { 'class': 'cm-head' }, 'Only you see it until we have read it.')); return box; }
      (m.answers || []).forEach(function (a) { box.appendChild(el('div', { 'class': 'cm-answer' }, [el('p', { 'class': 'cm-head' }, (a.name || WORD[a.who] || 'a visitor') + (a.at ? ', ' + day(a.at) : '')), el('p', { 'class': 'cm-text', dir: 'auto' }, a.text)])); });
      (kept(MINE) || []).forEach(function (a) { if (a.to === m.id && !(m.answers || []).some(function (x) { return x.text === a.text; })) box.appendChild(el('div', { 'class': 'cm-answer cm-waits' }, [el('p', { 'class': 'cm-head' }, 'you, only you see it until we have read it'), el('p', { 'class': 'cm-text', dir: 'auto' }, a.text)])); });
      var place = el('div', {});
      box.appendChild(el('p', { 'class': 'cm-do' }, [
        el('button', { type: 'button', click: function () { if (place.firstChild) { place.textContent = ''; return; } place.appendChild(writer('answer', m.id)); place.querySelector('textarea').focus(); } }, 'Answer'),
        el('button', { type: 'button', click: function (e) { var b = e.currentTarget; b.disabled = true; send({ kind: 'report', to: m.id }).then(function (ok) { b.textContent = ok ? 'Reported, thank you' : 'Report'; b.disabled = ok; }); } }, 'Report')]));
      box.appendChild(place);
      return box;
    }
    function drawMessages() {
      list.textContent = '';
      var public_ = data.messages, mine = (kept(MINE) || []).filter(function (m) { return m.kind === 'message' && !public_.some(function (x) { return x.text === m.text; }); });
      mine.reverse().forEach(function (m) { list.appendChild(one(m, true)); });
      public_.forEach(function (m) { list.appendChild(one(m)); });
      if (!list.firstChild) list.appendChild(el('p', { 'class': 'fb-note' }, opts.empty || 'Nobody has written yet. Be the first.'));
    }

    host.appendChild(el('section', {}, [el('h2', {}, opts.votes.ask), chips, note]));
    host.appendChild(el('section', {}, [el('h2', {}, opts.write || 'Write to everybody'), writer('message')]));
    host.appendChild(el('section', {}, [el('h2', {}, 'What people wrote'), list]));
    drawVotes(); drawMessages();

    /* XMLHttpRequest: a page opened from a folder may not fetch its neighbours. The day in the address: no old copy from the memory of the browser */
    var r = new XMLHttpRequest(); r.open('GET', opts.data + '?d=' + new Date().toISOString().slice(0, 13));
    r.onload = function () { try { var d = JSON.parse(r.responseText); data = { messages: d.messages || [], votes: d.votes || {} }; } catch (e) { return; } drawVotes(); drawMessages(); };
    r.onerror = function () { /* the page works without them */ };
    r.send();
  }

  window.Community = { build: build };
})();
