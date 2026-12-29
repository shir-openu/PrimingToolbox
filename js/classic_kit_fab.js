/**
 * =====================================================
 * PrimingToolbox - Classic Kit (_fab)
 * =====================================================
 *
 * What the classic experiments taught beside priming have in common: false memory, decision
 * framing, levels of processing, serial position and anchoring. None of them needs a brief
 * stimulus. Each needs a window with a few screens, a list of answers, a results screen, files
 * to download and a link for participants. PTK.classic builds these, and the experiment itself
 * holds only what is its own:
 *
 *   key, name      'false-memory' and the name of the global, 'FalseMemory'
 *   data, timing   what the Template Builder changes and a participant link carries
 *   texts()        what the setup screen and the builder say (the spec of paradigm_kit_fab.js)
 *   screens()      { name: html } - the screens between the setup and the results
 *   begin()        starts a run
 *   summary()      { bars, lines, interpret } for the results screen
 *   table()        { headers, rows } for the downloaded files
 *
 * THE EXPLANATION COMES AFTER THE RUN. Knowing what is measured changes the answer in all five:
 * who knows that a word is missing from the list looks for it, and who expects a memory test
 * learns the words. So the setup screen carries a neutral name and no ABCD panel, and the panel
 * stands under the results.
 *
 * @requires PTA (js/core_fab.js), PTK (js/paradigm_kit_fab.js)
 */
(function () {
  'use strict';

  var esc = PTK.esc;

  /**
   * Horizontal bars, 0 to 100, each with its name and number.
   * @param {Array<{label: string, value: ?number, text: string=, strong: boolean=}>} rows
   * @param {string} accent - colour of the strong bars; the others are gray
   * @returns {string} HTML
   */
  PTK.bars = function (rows, accent) {
    return '<div class="ptk-bars" style="max-width:560px;margin:20px auto 6px;text-align:left;">' +
      rows.map(function (r) {
        var empty = r.value === null || r.value === undefined;
        var width = empty ? 0 : Math.max(0, Math.min(100, r.value));
        return '<div style="margin-bottom:14px;">' +
          '<div style="display:flex;justify-content:space-between;gap:16px;color:#cbd5e1;font-size:.95rem;line-height:1.5;">' +
            '<span>' + esc(r.label) + '</span>' +
            '<b style="color:#e5e7eb;white-space:nowrap;">' + (empty ? '-' : esc(r.text || r.value + '%')) + '</b></div>' +
          '<div style="height:10px;border-radius:5px;background:rgba(255,255,255,.08);margin-top:5px;overflow:hidden;">' +
            '<div style="height:10px;width:' + width + '%;background:' + (r.strong ? esc(accent) : '#9aa6b2') + ';"></div></div></div>';
      }).join('') + '</div>';
  };

  /** Percentage of the rows for which test(row) holds, whole number, or null without rows. */
  PTK.share = function (rows, test) {
    return rows.length ? Math.round(100 * rows.filter(test).length / rows.length) : null;
  };

  /** n values in a random order, half of them true and half false (one more false when n is odd). */
  PTK.halfAndHalf = function (n) {
    var values = [];
    for (var i = 0; i < n; i++) values.push(i < Math.floor(n / 2));
    return PTA.shuffleArray(values);
  };

  // What does not differ between the experiments. `this` is the experiment.
  var base = {
    experimenterEmail: '',
    userExperimentId: '',
    isParticipantMode: false,
    _participantId: '',
    _initDone: false,
    _locked: false,
    _keys: null,

    id: function (what) { return document.getElementById(this.key + '-' + what); },

    spec: function () {
      var s = this.texts();
      s.key = s.urlParam = s.template = this.key;
      s.defaultExperimentId = this.key.replace(/-/g, '_');
      s.startFn = this.name + '.start()';
      s.closeFn = this.name + '.close()';
      s.explainAfter = true;
      s.toConfig = function (mod) { return mod.toConfig(); };
      return s;
    },

    init: function () {
      if (this._initDone) return;
      this._initDone = true;
      PTK.timers(this);
      var self = this;
      document.addEventListener('keydown', function (e) {
        if (!self._keys || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
        var act = self._keys[e.key.toLowerCase()];
        if (!act) return;
        e.preventDefault();
        act();
      });
    },

    ensureOverlay: function () {
      if (this.id('overlay')) return;
      var key = this.key, go = this.name, own = this.screens();
      var accent = this.texts().accent;
      this._screens = ['setup'].concat(Object.keys(own), 'results');
      var ov = document.createElement('div');
      ov.id = key + '-overlay';
      ov.className = 'experiment-overlay';
      ov.style.cssText = 'display:none;position:fixed;inset:0;background:#070b16;z-index:2000;overflow:auto;';
      ov.innerHTML =
        '<div style="max-width:760px;margin:0 auto;padding:44px 24px;color:#e5e7eb;text-align:center;font-family:inherit;">' +
          '<div id="' + key + '-setup"></div>' +
          Object.keys(own).map(function (s) {
            return '<div id="' + key + '-' + s + '" style="display:none;">' + own[s] + '</div>';
          }).join('') +
          '<div id="' + key + '-results" style="display:none;">' +
            '<h2 style="color:' + esc(accent) + ';">Your results</h2>' +
            '<div id="' + key + '-results-body" style="color:#cbd5e1;line-height:1.9;"></div>' +
            '<div id="' + key + '-interpretation"></div>' +
            '<div style="margin:22px 0;">' +
              '<button class="btn" onclick="' + go + '.exportCSV()">Download CSV</button> ' +
              '<button class="btn" onclick="' + go + '.exportXLSX()">Download Excel</button> ' +
              '<button class="btn" onclick="' + go + '.restart()">Try Again</button> ' +
              '<button class="btn btn-secondary" onclick="' + go + '.close()">Close</button>' +
            '</div>' +
            '<div id="' + key + '-explained"></div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(ov);
    },

    /** Show one screen. Whatever waited for a key or for its time on the old one is forgotten. */
    show: function (screen) {
      var self = this;
      this._clearTimers();
      this._keys = null;
      this._screens.forEach(function (s) { self.id(s).style.display = s === screen ? 'block' : 'none'; });
      if (this.state.phase !== screen) this.id('overlay').scrollTop = 0;
      this.state.phase = screen;
    },

    open: function () {
      this.ensureOverlay();
      this.init();
      this.id('overlay').style.display = 'block';
      PTK.paintSetup(this.key + '-setup', this, this.spec());
      this.id('params').textContent = this.texts().length || '';
      this.show('setup');
    },

    close: function () {
      this._clearTimers();
      this._keys = null;
      if (this.id('overlay')) this.id('overlay').style.display = 'none';
      this.state.phase = 'setup';
      if (this.state.openedFromBuilder) { this.state.openedFromBuilder = false; this.openBuilder(); }
      else if (this.isParticipantMode) this.showThankYou();
    },

    start: function () {
      this._clearTimers();
      this.state = { phase: 'setup', results: [], openedFromBuilder: this.state.openedFromBuilder };
      this.begin();
    },

    restart: function () { this.open(); this.start(); },

    /** One answer: into the results of this run, and to the database (columns of experiment_results). */
    record: function (result, row) {
      result.trial = this.state.results.length + 1;
      this.state.results.push(result);
      row.trial_number = result.trial;
      if (typeof row.rt === 'number') row.rt = Math.round(row.rt * 100) / 100;
      PTK.save(PTK.row(this, this.spec(), row));
    },

    finish: function () {
      this.show('results');
      var s = this.summary(), spec = this.spec();
      this.id('results-body').innerHTML = PTK.bars(s.bars, spec.accent) +
        (s.lines || []).map(function (l) { return '<p style="max-width:560px;margin:10px auto;text-align:left;">' + l + '</p>'; }).join('');
      this.id('interpretation').innerHTML = PTK.interpret(Object.assign({ fewAnswers: true }, s.interpret));
      this.id('explained').innerHTML =
        '<h3 style="color:' + esc(spec.accent) + ';margin:34px 0 2px;">What this was: ' + esc(spec.name) + '</h3>' +
        '<p style="color:#9aa6b2;margin-bottom:16px;">' + esc(spec.source) + '</p>' + PTK.abcdPanel(spec);
    },

    exportCSV: function () { var t = this.table(); PTK.exportCSV(t.headers, t.rows, this.key.replace(/-/g, '_')); },
    exportXLSX: function () { var t = this.table(); PTK.exportXLSX(t.headers, t.rows, this.key.replace(/-/g, '_')); },

    showThankYou: function () {
      window.history.replaceState({}, document.title, window.location.pathname);
      this.isParticipantMode = false;
      var m = document.createElement('div');
      m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:3000;display:flex;justify-content:center;align-items:center;';
      m.innerHTML = '<div style="background:rgba(17,24,39,.97);border:1px solid rgba(74,222,128,.5);border-radius:20px;padding:44px;max-width:460px;text-align:center;">' +
        '<h2 style="color:#4ade80;">Thank You!</h2><p style="color:#c0c0c0;">Your responses were recorded. You may close this window.</p>' +
        '<button class="btn" onclick="this.closest(\'div\').parentElement.remove()">Close</button></div>';
      document.body.appendChild(m);
    },

    toConfig: function () {
      var config = {
        template: this.key,
        experimenterEmail: this.experimenterEmail,
        userExperimentId: this.userExperimentId,
        timing: this.timing,
        stimuli: this.data
      };
      var rep = this.texts().repetitions;
      if (rep) config[rep.prop] = this[rep.prop];
      return config;
    },

    openBuilder: function () { this.ensureOverlay(); this.init(); PTK.openBuilder(this, this.spec()); },
    closeBuilder: function () { PTK.closeBuilder(this.spec(), this); },
    checkUrlConfig: function () { this.ensureOverlay(); this.init(); return PTK.checkUrlConfig(this, this.spec()); }
  };

  /**
   * Build an experiment out of its own part and the common part.
   * @param {Object} own - see the head of this file
   * @returns {Object} the module, with the same functions as every other module of the platform
   */
  PTK.classic = function (own) {
    var mod = Object.assign({}, base, own);
    mod.state = { phase: 'setup', results: [] };
    document.addEventListener('DOMContentLoaded', function () { mod.init(); });
    return mod;
  };
})();
