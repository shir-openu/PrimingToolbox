/* Danit's opening words: the platform has come up, and she says hello in the place where her picture stands.
 *
 * NEW FILE, 2026-12-31. The living Danit would have to load 300 MB before her first word, so the greeting is a short film with her
 * voice. Her small picture grows, speaks with the words beside it, and becomes the small picture again; her blue button stays
 * below her all the time. js/danit_fab.js decides on which pages she may be, and calls this file.
 *
 * WHEN    once each time the front page is opened, when the introduction does not run (it has its own opening words):
 *         "first" in a new tab, "again" when this tab has met her before. A visitor who goes back and forth between the pages
 *         of the platform hears "again" once.
 *         She begins at once; whether she can come to this computer is known a little later. Where she cannot there is no blue
 *         button, and she says only the welcome.
 * VOICE   at once where the browser allows it. Most browsers let a page speak only after a click or a key: there her lips and the
 *         written words begin, and the first press on an empty place of the page gives her voice.
 * QUIET   at once when the visitor presses anything that does something, at the Escape key, when an experiment opens. Never for a
 *         program that tests the site, never for visitors who asked their computer for less motion.
 */
(function () {
  'use strict';

  if (window.__PTBX_INTRO || !document.getElementById('experimentOverlay')) return;

  /* Danit's films and the time of every word in them, written by TOOLS/put_hello_times.py from the lists that came with them.
     length: the end of the film. alone: where it ends when she cannot come (0: she says nothing then). blue: when she speaks of the button */
  const FILMS = /*SAY*/{
    "first": {"film": "intro/danit_hello_1.webm", "length": 10.7, "alone": 4.83, "blue": 5.44, "words": [["Hi,", 0.64], ["I'm", 0.86], ["Danit.", 1.04], ["Welcome", 2.37], ["to", 2.92], ["PrimingToolbox.", 3.02], ["Press", 5.44], ["the", 5.82], ["blue", 5.94], ["button,", 6.24], ["and", 6.96], ["we", 7.07], ["can", 7.17], ["talk", 7.29], ["about", 7.51], ["anything", 7.76], ["you", 8.16], ["see", 8.34], ["here.", 8.54]]},
    "again": {"film": "intro/danit_hello_2.webm", "length": 7.11, "alone": 0, "blue": 3.87, "words": [["Hi", 0.64], ["again.", 0.89], ["I'm", 2.14], ["right", 2.39], ["here.", 2.64], ["Press", 3.87], ["the", 4.19], ["blue", 4.29], ["button,", 4.51], ["and", 5.17], ["we", 5.26], ["can", 5.39], ["talk.", 5.59]]}
  }/*END*/;

  const SITE = document.currentScript.src.replace(/js\/danit_hello_fab\.js.*$/, '');
  const MET = 'ptbx_danit_met', INTRO = 'ptbx_intro_seen';   // in this tab only: 1 she has said hello, 2 also "again"
  const DOES_SOMETHING = 'a, button, input, select, textarea, label, summary, [onclick], [role=button], .module-card, .abcd-sidebar';
  const LATE = 6000;                                         // later than this the page is no longer "just opened"
  const DOWN = 'translateY(155px)', BUTTON_ONLY = 'inset(137px 0 0 0)';       // her own picture makes room: only its button is seen, below the film

  let opened = -1e9, kind = '', her = '', chosen = false, speaking = null, again = null, early = null;

  const make = (tag, name, where) => { const e = document.createElement(tag); if (name) e.className = name; where.appendChild(e); return e; };
  function kept(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function keep(key, value) { try { sessionStorage.setItem(key, value); } catch (e) { } }

  function which() {
    if (chosen || navigator.webdriver || matchMedia('(prefers-reduced-motion: reduce)').matches) return '';
    if (kept('danit_here') === '1') return '';               // the living Danit comes back to her place and speaks for herself
    if (window.PrimingIntro && (PrimingIntro.hasRun() || PrimingIntro.isRunning())) return '';
    const way = performance.getEntriesByType('navigation')[0] || {};
    const inside = way.type === 'back_forward' || (way.type !== 'reload' && document.referrer.indexOf(SITE) === 0);
    const met = Math.max(Number(kept(MET)) || 0, kept(INTRO) && !/[?&]utm_source=youtube/.test(location.search) ? 1 : 0);
    return inside && met > 1 ? '' : met ? 'again' : 'first';
  }

  function reel(F) {
    const film = document.createElement('video');
    film.playsInline = true;
    film.preload = 'auto';
    film.setAttribute('aria-label', 'Danit, an AI guide, says hello');
    film.src = SITE + F.film;
    return film;
  }

  /** The front page is open and seen, and she may be here. */
  function open() {
    opened = performance.now();
    kind = which();
    if (kind) early = reel(FILMS[kind]);
    begin();
  }

  function begin() {
    if (!kind || speaking) return;
    const F = FILMS[kind];
    if (!F.alone && !her) return;                            // all she would say needs her button: first it must be known that she can come
    if ((F.alone || her === 'picture') && performance.now() - opened < LATE && which() === kind) {
      keep(MET, kind === 'first' ? 1 : 2);
      speak(F);
    }
    kind = '';
    early = null;
  }

  /** How it is with her: 'picture' (she can come), 'stands' (she lives and speaks for herself) or 'gone' (not on this computer). */
  function heard(state) {
    her = state;
    if (state === 'stands') { kind = ''; early = again = null; return stop(); }
    begin();
    if (speaking) speaking.know();
  }

  function speak(F) {
    const box = make('div', 'hello small' + (her === 'picture' ? '' : ' new'), document.body), film = box.appendChild(early || reel(F)), ring = make('div', 'hello-ring', box);
    const say = make('div', 'hello-say', box), line = make('p', '', say), loud = make('button', 'hello-loud', say);
    let words = F.words.map(w => { const e = make('span', '', line); e.textContent = w[0]; line.append(' '); return [e, w[1]]; });
    const S = speaking = { box, film, end: F.length, raf: 0, timer: 0, host: null };
    let shown = false, held = 0;
    loud.type = 'button';
    loud.textContent = 'Click to hear Danit';
    loud.hidden = true;

    const set = (what, value) => S.host.style.setProperty(what, value, 'important');
    S.know = () => {
      if (her === 'gone') {                                  // nothing about a button that is not there
        S.end = F.alone;
        words = words.filter(w => w[1] < F.alone || w[0].remove());
      }
      if (her !== 'picture' || S.host) return;
      S.host = document.querySelector('[data-danit-place]');
      if (!S.host) return;
      set('clip-path', BUTTON_ONLY);
      if (!shown) return;                                    // it moves down together with the film that grows
      set('transform', DOWN);
      set('opacity', '0');
      void S.host.offsetWidth;
      set('transition', 'opacity .3s');
      set('opacity', '1');
    };
    function move(where) {
      if (!S.host) return;
      set('transition', 'transform .45s ease-in-out');
      set('transform', where);
    }
    function show() {                                        // only when she really moves: until then her picture stands as ever
      if (speaking !== S || shown) return;
      void box.offsetWidth;
      box.classList.remove('small', 'new');
      move(DOWN);
      shown = true;
      S.raf = requestAnimationFrame(frame);
    }
    function frame() {
      if (speaking !== S) return;
      const t = film.currentTime;
      words.forEach(w => w[0].classList.toggle('said', w[1] <= t + .04));
      ring.classList.toggle('on', !!(S.host && F.blue && t >= F.blue));
      if (!her && t >= F.alone) {                            // the next words need her button: she waits for it, with her mouth closed
        held = held || performance.now();
        film.pause();
        if (performance.now() - held > 5000) return finish();
      } else if (held) {
        held = 0;
        film.play().catch(() => { });
      }
      if (t >= S.end || film.ended) return finish();
      S.raf = requestAnimationFrame(frame);
    }
    function finish() {                                      // the small picture again
      film.pause();
      box.classList.add('small');
      if (!S.host) box.classList.add('new');
      move('none');
      if (film.muted) again = { until: performance.now() + 15000, speak: () => speak(F) };     // nobody has heard her yet
      S.timer = setTimeout(stop, 460);
    }

    S.voice = () => {
      film.muted = false;
      loud.hidden = true;
      film.currentTime = 0;
      film.play().catch(() => {                              // a finger that has only touched: its click, a moment later, is allowed
        if (speaking !== S) return;
        film.muted = true;
        loud.hidden = false;
        film.play().catch(() => { });
      });
    };
    S.muted = () => film.muted && !loud.hidden;
    S.know();
    box.addEventListener('click', () => { if (S.muted()) S.voice(); });          // the button, her words or herself
    film.addEventListener('error', () => { if (speaking === S) stop(); });
    film.play().catch(e => {
      if (speaking !== S || !e || e.name !== 'NotAllowedError') throw e;
      film.muted = true;
      loud.hidden = false;
      return film.play();
    }).then(show).catch(() => { if (speaking === S) stop(); });
    S.timer = setTimeout(() => { if (speaking === S && !shown) stop(); }, 6000);
  }

  function stop() {
    const S = speaking;
    if (!S) return;
    speaking = null;
    cancelAnimationFrame(S.raf);
    clearTimeout(S.timer);
    S.film.pause();
    S.film.removeAttribute('src');
    S.box.remove();
    if (S.host) ['transition', 'transform', 'clip-path', 'opacity'].forEach(p => S.host.style.removeProperty(p));
  }

  /* what the visitor does: a press that does something ends her words, any other press gives her voice when the browser waited for it */
  function pressed(e) {
    if (!e.isTrusted) return;
    if (e.type === 'keydown' && /^(Tab|Shift|Control|Alt|AltGraph|Meta|CapsLock)$/.test(e.key)) return;
    const on = e.target instanceof Element ? e.target : document.body;
    if (e.type === 'keydown' && e.key === 'Escape') { again = null; return stop(); }
    if (on.closest('[data-danit-place], .hello')) return;    // her own buttons, her words and herself
    if (on.closest(DOES_SOMETHING)) { chosen = true; again = null; return stop(); }
    if (speaking) { if (speaking.muted()) speaking.voice(); return; }
    if (again && performance.now() < again.until && !document.querySelector('.intro')) { const once = again; again = null; once.speak(); }
  }
  ['pointerdown', 'click', 'keydown'].forEach(k => document.addEventListener(k, pressed, true));
  document.addEventListener('visibilitychange', () => {
    if (!speaking) return;
    if (document.hidden) speaking.film.pause(); else speaking.film.play().catch(() => { });
  });

  window.DanitHello = { open, heard, stop: () => { her = kind = ''; again = null; stop(); }, isSpeaking: () => !!speaking, _state: () => speaking, _films: FILMS };
})();
