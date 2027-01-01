/*
 * PREVIOUS VERSIONS ON GITHUB, newest first. Every change to this file adds a
 * line here, so any earlier state can be recovered if something goes wrong.
 *
 *   NEW FILE, 2027-01-01. The site before it:
 *   https://github.com/shir-openu/PrimingToolbox/tree/08af016
 *
 * ?aim=later in the address, for a class or a study: the start screen does not say what is
 * measured, because people who know the aim may change their answers. The results screen
 * explains it. Without these words in the address this file does nothing.
 *
 * The newer experiments (js/classic_kit_fab.js) always work this way.
 */
(function () {
  'use strict';
  if (!window.PTK || new URLSearchParams(location.search).get('aim') !== 'later') return;

  // What the start screen is called instead of the name of the effect.
  var COVER = {
    affective: 'Good or bad?', social: 'Sentences from words', evaluative: 'Shapes and words',
    negative: 'Which one is it?', masked: 'Left or right?', syntactic: 'Sentences and pictures',
    repetition: 'Word or not a word?'
  };

  function explain(boxId, spec) {
    var box = document.getElementById(boxId);
    if (!box || box.querySelector('.aim-explained')) return;
    var d = document.createElement('div');
    d.className = 'aim-explained';
    d.style.cssText = 'margin-top:30px;';
    d.innerHTML = '<h3 style="color:' + PTK.esc(spec.accent || '#ff4db8') + ';margin-bottom:4px;">What was measured: ' + PTK.esc(spec.name) + '</h3>' +
      '<p style="color:#9aa6b2;margin-bottom:16px;">' + PTK.esc(spec.source || '') + '</p>' + PTK.abcdPanel(spec);
    box.appendChild(d);
  }

  function explainAfterResults(mod, boxId, spec) {
    if (!mod || mod._aimLater || typeof mod.showResults !== 'function') return;
    mod._aimLater = true;
    var own = mod.showResults;
    mod.showResults = function () {
      var out = own.apply(this, arguments);
      explain(boxId, spec);
      return out;
    };
  }

  var paint = PTK.paintSetup;
  PTK.paintSetup = function (containerId, mod, spec) {
    if (!spec.explainAfter) {
      explainAfterResults(mod, spec.key + '-results', spec);
      spec = Object.assign({}, spec, { explainAfter: true, coverName: COVER[spec.key] || 'A short experiment' });
    }
    return paint.call(PTK, containerId, mod, spec);
  };

  // Evaluative conditioning has a start screen of its own, written in the page.
  var inject = PTK.injectAbcd;
  PTK.injectAbcd = function (containerId, spec) {
    var box = document.getElementById(containerId);
    if (containerId !== 'evaluative-setup' || !box) return inject.call(PTK, containerId, spec);
    box.querySelector('h2').textContent = COVER.evaluative;
    box.querySelector('.subtitle').textContent = 'What is measured here is explained with your results.';
    Array.prototype.forEach.call(box.querySelectorAll('p'), function (p) {
      if (/This demonstrates how associations/.test(p.textContent)) p.style.display = 'none';
    });
    explainAfterResults(window.EvaluativeConditioning, 'evaluative-results',
      Object.assign({ name: 'Evaluative Conditioning' }, spec));
  };
})();
