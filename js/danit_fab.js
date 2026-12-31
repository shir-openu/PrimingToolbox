/* Danit, the guide who speaks: on which pages she may stand, and when she has to be gone.
 *
 * NEW FILE, 2026-12-31. Whoever comes to look or to build can talk with her. This file is only the doorkeeper: it asks for her
 * script, makes room for her and takes her away. Everything else of hers comes from her own folder on this site.
 *
 * WHERE   the front page and its Template Builders, build/from-scratch.html and build/timeline.html: in the upper right corner
 * NEVER   while the introduction runs (js/intro_fab.js), which shows her in the same corner
 *         when the address holds anything but ?edit=, ?intro= and the words of an advertisement: every link to an experiment or to a class holds another word
 *         while an experiment, its results or "Get My Data" are on the screen, the author's own preview too. A word is shown here for
 *         20 to 50 ms and keys are timed in milliseconds; a figure that moves would disturb both
 *         in a window narrower than 1200 pixels, on the lesson pages, or when saving is off
 *
 * Until the visitor presses her button there is only a small picture. No microphone; the front page plays a short film in which
 * she says hello (js/danit_hello_fab.js).
 *
 * PREVIOUS VERSION ON GITHUB (before her opening words and her hands, 2026-12-31): https://github.com/shir-openu/PrimingToolbox/blob/c42e6bb/js/danit_fab.js
 */
(function () {
  'use strict';

  if (window.__PTBX_INTRO) return;                           // a page inside the introduction

  var FROM = 'https://shir-openu.github.io/real-time-conversational-realistic-avatar/danit_here_v001.js';     // the address of her script. Empty: she is not here yet
  var HANDS = true;                                          // on the author's word she may also do things here (js/page_hands_fab.js)
  var MINE = document.currentScript.src;
  var OPENED_WITH = location.search;                         // the closing screen of a participant tidies the address
  var WIDE_ENOUGH = 1200;
  var BUILDERS = '[id$="-builder-overlay"], #templateBuilderOverlay, .ptk-builder-overlay';
  var SCREENS = '[id$="-overlay"], [id$="Overlay"], #experimentResults, [id$="-results"]';

  var front = document.getElementById('experimentOverlay');  // index.html; the build pages have no experiment
  var asked = null, reached = null, wanted = false;

  function open(kind, not) {
    return [].some.call(document.querySelectorAll(kind), function (e) { return !(not && e.matches(not)) && e.getClientRects().length > 0; });
  }

  function allowed() {
    var words = [];
    new URLSearchParams(OPENED_WITH).forEach(function (value, word) { words.push(word); });
    return words.every(function (word) { return /^(edit|intro|utm_\w+|gclid|gbraid|wbraid|gad_\w+|fbclid|msclkid)$/.test(word); }) &&
      !PTA.participantLink && !PTA.savingIsOff() && window.innerWidth >= WIDE_ENOUGH;
  }

  function bring(address) {
    return new Promise(function (done, failed) {
      var script = document.createElement('script');
      script.src = address;
      script.onload = done;
      script.onerror = failed;
      document.head.appendChild(script);
    });
  }

  /** Her script says how it is with her: 'picture', 'stands' or 'gone'. */
  function heard(state) {
    var stands = wanted && state === 'stands';
    document.body.classList.toggle('danit-stands', stands);  // css/main.css and css/builder.css make room on the right
    if (wanted && window.DanitHello) DanitHello.heard(state);     // her opening words
    if (stands && HANDS) reached = reached || bring(MINE.replace(/danit_fab\.js.*$/, 'page_hands_fab.js')).catch(function () { });
  }

  function come() {
    asked = asked || bring(FROM);
    asked.then(function () {
      if (wanted) return window.Danit.load({ side: 'right', edge: 'top', zIndex: 2600, onState: heard, hands: function () { return HANDS && window.PageHands || null; } });
    }).catch(function () { if (wanted && window.DanitHello) DanitHello.heard('gone'); });       // without her the page works as ever
  }

  function go() {
    document.body.classList.remove('danit-stands');
    if (window.DanitHello) DanitHello.stop();
    if (window.Danit) window.Danit.remove();
    if (document.activeElement && document.activeElement.tagName === 'IFRAME') document.activeElement.blur();     // the next key belongs to the page
  }

  function look() {
    var may = allowed() && !document.body.classList.contains('intro-on') && !(front && open(SCREENS, BUILDERS));
    if (may === wanted) return;
    wanted = may;
    if (may) come(); else go();
  }

  if (!FROM) return;
  window.addEventListener('load', function () {              // index.html knows by now whose link it is
    if (!front) return look();
    var soon = function () { setTimeout(stand, 900); };      // the introduction begins 700 ms after the page is there and seen: she does not come for one moment before it
    if (document.hidden) document.addEventListener('visibilitychange', soon, { once: true }); else soon();
  });

  function stand() {
    if (window.DanitHello && allowed()) DanitHello.open();
    var watcher = new MutationObserver(look);
    var follow = function () {                               // most experiments add their screens when they open
      document.querySelectorAll(BUILDERS + ', ' + SCREENS).forEach(function (e) { watcher.observe(e, { attributes: true, attributeFilter: ['class', 'style'] }); });
      look();
    };
    follow();
    new MutationObserver(follow).observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
  }
})();
