/*
 * PREVIOUS VERSIONS ON GITHUB, newest first. Every change to this file adds a
 * line here, so any earlier state can be recovered if something goes wrong.
 *
 *   before the index builder applied its timings, materials and awareness option to preview and participant links, 2026-12-30
 *   https://github.com/shir-openu/PrimingToolbox/blob/16182f7/js/subliminal.js
 *
 *   before the closing screen knew whether the answers were saved, 2026-12-30
 *   https://github.com/shir-openu/PrimingToolbox/blob/acbbb26/js/subliminal.js
 *
 *   before a condition without one correct answer stopped being read as "no clear effect
 *   (nullms)", 2026-12-28
 *   https://github.com/shir-openu/PrimingToolbox/blob/3663dc5/js/subliminal.js
 *
 *   before the results screen said whether the prime was really shown, 2026-12-28
 *   https://github.com/shir-openu/PrimingToolbox/blob/cc3d740/js/subliminal.js
 *
 *   before the prime was drawn inside a frame and kept on the screen for whole
 *   frames. Until then the mask replaced it BEFORE the screen had shown it
 *   whenever one frame was asked for, and one frame early in every other run;
 *   and before every target came exactly once among the unrelated pairs (until
 *   then one or two targets could be missing there while others came twice),
 *   2026-12-28
 *   https://github.com/shir-openu/PrimingToolbox/blob/1ba6b39/js/subliminal.js
 *
 *   before the unrelated pairs were shuffled properly and the prime duration
 *   was measured rather than assumed, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/da8061a/js/subliminal.js
 *
 *   before the CSV cells were escaped, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/da8061a/js/subliminal.js
 *
 *   before the ABCD footnotes and the template-editing fixes, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/68bddb7/js/subliminal.js
 *
 *   before the full-codebase read of 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/02cecb1/js/subliminal.js
 *
 *   before a failed database save stopped being a console line, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/934c0b5/js/subliminal.js
 *
 *   before this paradigm carried the ABCD panel on its setup screen, 2026-08-11
 *   https://github.com/shir-openu/PrimingToolbox/blob/e090bd3/js/subliminal.js
 */
/**
 * =====================================================
 * PrimingToolbox - Subliminal Priming Module
 * =====================================================
 *
 * Masked subliminal priming paradigm based on Marcel (1983).
 * Implements forward mask → prime → backward mask → target sequence
 * with frame-accurate timing using requestAnimationFrame.
 *
 * Includes awareness check trials to verify subliminal presentation
 * was below conscious perception threshold.
 *
 * ABCD Framework Mapping:
 * - A (Prime): Masked word presented at ~33ms (2 frames at 60Hz)
 * - B (Target): Word/nonword for lexical decision
 * - C (Baseline): Unrelated prime-target pairs
 * - D (Measured): RT difference between related/unrelated; awareness rate
 *
 * Key References:
 * - Marcel, A. J. (1983). Conscious and unconscious perception.
 *   Cognitive Psychology, 15(2), 197-237.
 *
 * @module Subliminal
 * @version 1.0
 * @requires PTA (core.js)
 * =====================================================
 */

/**
 * Subliminal priming experiment namespace.
 * @namespace Subliminal
 */
window.Subliminal = {
  /**
   * This experiment, described in the ABCD framework.
   */
  abcdSpec: {
    accent: '#8ea8ff',
    articleAnchor: '#s2',
    abcd: {
      A: 'The prime word, shown for about 33 ms between a forward and a backward mask.',
      B: 'The letter string you judge as a real word or not.',
      C: 'Decision speed after an unrelated masked prime.',
      D: 'Decision speed after a related masked prime.'
    },
    characteristics: {
      association: 'Prime and target share meaning, exactly as in the visible version of this task.',
      secondariness: 'The strongest case on the platform: the prime is not merely ignored, it cannot be reported. The awareness checks that the Template Builder adds are there to test that claim rather than assume it.',
      modulation: 'A related prime speeds the lexical decision even though the prime is never consciously seen.'
    },
    boundaryNote: 'If the awareness check shows the primes were visible after all, the run is still a valid priming experiment. It is simply no longer a subliminal one.'
  },


  /**
   * Data configuration for default stimuli.
   * Contains word pairs, mask patterns, and default mask character.
   * @type {Object}
   */
  data: {
    // Default stimuli - semantic word pairs
    wordPairs: [
      // Related pairs (congruent)
      { prime: 'DOCTOR', target: 'NURSE', relation: 'related', targetType: 'word' },
      { prime: 'BREAD', target: 'BUTTER', relation: 'related', targetType: 'word' },
      { prime: 'TABLE', target: 'CHAIR', relation: 'related', targetType: 'word' },
      { prime: 'KING', target: 'QUEEN', relation: 'related', targetType: 'word' },
      { prime: 'BLACK', target: 'WHITE', relation: 'related', targetType: 'word' },
      { prime: 'HOT', target: 'COLD', relation: 'related', targetType: 'word' },
      // Unrelated pairs (incongruent)
      { prime: 'DOCTOR', target: 'BUTTER', relation: 'unrelated', targetType: 'word' },
      { prime: 'BREAD', target: 'CHAIR', relation: 'unrelated', targetType: 'word' },
      { prime: 'TABLE', target: 'QUEEN', relation: 'unrelated', targetType: 'word' },
      { prime: 'KING', target: 'WHITE', relation: 'unrelated', targetType: 'word' },
      { prime: 'BLACK', target: 'COLD', relation: 'unrelated', targetType: 'word' },
      { prime: 'HOT', target: 'NURSE', relation: 'unrelated', targetType: 'word' },
      // Nonword targets (for lexical decision)
      { prime: 'DOCTOR', target: 'NIRSE', relation: 'nonword', targetType: 'nonword' },
      { prime: 'BREAD', target: 'BUTTIR', relation: 'nonword', targetType: 'nonword' },
      { prime: 'TABLE', target: 'CHIAR', relation: 'nonword', targetType: 'nonword' },
      { prime: 'KING', target: 'QUEAN', relation: 'nonword', targetType: 'nonword' },
      { prime: 'BLACK', target: 'WHETE', relation: 'nonword', targetType: 'nonword' },
      { prime: 'HOT', target: 'CALD', relation: 'nonword', targetType: 'nonword' }
    ],
    maskPatterns: ['####', '&&&&', '%%%%', '@@@@'],
    defaultMask: '####'
  },

  /**
   * Timing configuration in milliseconds.
   * Prime duration is critical - typically 33ms (2 frames at 60Hz) for subliminal.
   * @type {Object}
   */
  timing: {
    fixation: 500,           // Fixation cross duration
    forwardMask: 500,        // Forward mask duration
    prime: 33,               // Prime duration (2 frames @ 60Hz)
    backwardMask: 100,       // Backward mask duration
    target: 2000,            // Max target display time
    feedback: 500,           // Feedback duration
    iti: 1000                // Inter-trial interval
  },

  /**
   * Experiment state tracking.
   * Includes trials, results, timing data, and awareness check results.
   * @type {Object}
   */
  state: {
    trials: [],
    currentTrial: 0,
    results: [],
    targetOnset: 0,
    awaitingResponse: false,
    openedFromBuilder: false,
    awarenessTrials: [],
    frameRate: 60,           // Estimated monitor refresh rate
    frameTime: 16.67,        // Time per frame in ms
    frameGaps: [],           // the latest gaps between screen refreshes, ms - see watchFrames
    frameWatch: 0,           // id of the running frame watch, 0 = none
    paint: {}                // when each prime and its mask reached the screen - see watchPaint
  },

  /**
   * Template Builder stimuli for customization.
   * @type {Array<Object>}
   */
  builderStimuli: [
    { prime: 'DOCTOR', target: 'NURSE', relation: 'related' },
    { prime: 'BREAD', target: 'BUTTER', relation: 'related' },
    { prime: 'TABLE', target: 'CHAIR', relation: 'related' },
    { prime: 'KING', target: 'QUEEN', relation: 'related' }
  ],

  /**
   * Builder nonwords for lexical decision task.
   * @type {Array<string>}
   */
  builderNonwords: ['NIRSE', 'BUTTIR', 'CHIAR', 'QUEAN'],

  /** @type {string} Experimenter email for data association */
  experimenterEmail: '',
  /** @type {string} User-defined experiment identifier */
  userExperimentId: '',
  /** @type {boolean} True when running from shared participant link */
  isParticipantMode: false,

  /**
   * Initialize the subliminal module.
   * Sets up keyboard listener and estimates monitor frame rate.
   */
  init: function() {
    if (this._initDone) return;          // was unguarded: every call bound another keydown listener
    this._initDone = true;
    this.demoStimuli = this.builderStimuli.map(row => ({...row}));
    this.demoNonwords = this.builderNonwords.slice();

    // Set up keyboard listener
    document.addEventListener('keydown', this.handleKeydown.bind(this));

    // Estimate frame rate
    this.estimateFrameRate();

    // Installs _after()/_clearTimers(). This module tracked only its builder
    // preview interval - the whole trial chain, INCLUDING the response window,
    // was untracked, and close() cleared nothing. Of the six older modules this
    // was the least protected against a timer firing into a later trial.
    PTK.timers(this);

    console.log('Subliminal module initialized');
  },

  /**
   * First estimate of the monitor refresh rate, at page load.
   * (Kept under its old name; the work is done by watchFrames.)
   */
  estimateFrameRate: function() {
    this.watchFrames();
  },

  /**
   * Watch the gaps between screen refreshes.
   *
   * WHY THIS REPLACED THE OLD ESTIMATE. The refresh rate used to be measured
   * once, at page load, as the MEAN of 60 frames. A page that is still loading
   * drops frames, so the mean could come out far too slow: a 60 Hz screen
   * recorded as about 22 Hz. The number of frames for the prime was computed
   * from that figure - round(33 / 45) = 1 - and nothing ever measured it again.
   *
   * Now the gaps are watched for as long as the task is open, and one refresh
   * is taken to be the LOWER QUARTILE of the latest 60 gaps. A late or dropped
   * frame can only make a gap longer (two refreshes instead of one), never
   * shorter, so the short gaps are the true ones - the figure stays right as
   * long as one frame in four comes on time.
   *
   * At page load it takes 60 gaps and stops; while the overlay is open it runs
   * on, so each trial uses the gaps of the second before it.
   */
  watchFrames: function() {
    if (this.state.frameWatch) return;
    const self = this;
    const id = this.state.frameWatch = (this._frameWatchSeq = (this._frameWatchSeq || 0) + 1);
    let last = 0;
    let seen = 0;

    function tick(stamp) {
      if (self.state.frameWatch !== id) return;       // stopped, or a newer watch took over
      if (last) {
        const gap = stamp - last;
        if (gap > 1 && gap < 250) {                   // a hidden tab is not a slow screen
          const gaps = self.state.frameGaps;
          gaps.push(gap);
          if (gaps.length > 60) gaps.shift();
          seen++;
          if (seen % 30 === 0) self.useFrameEstimate();
        }
      }
      last = stamp;
      if (seen >= 60 && !self.isOpen()) {             // page load: a first estimate is enough
        self.state.frameWatch = 0;
        return;
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  },

  /** Stop watching the refresh gaps (results shown, overlay closed). */
  stopFrameWatch: function() {
    this.state.frameWatch = 0;
  },

  /** @returns {boolean} true while the subliminal overlay is on the screen */
  isOpen: function() {
    const overlay = document.getElementById('subliminal-overlay');
    return !!(overlay && overlay.classList.contains('active'));
  },

  /**
   * One refresh of this screen in ms: the lower quartile of the latest gaps.
   * With fewer than 10 gaps there is nothing to go on yet and the last
   * estimate stands (16.67 until the first one).
   * @returns {number}
   */
  frameInterval: function() {
    const gaps = this.state.frameGaps.slice().sort(function (a, b) { return a - b; });
    if (gaps.length < 10) return this.state.frameTime;
    return gaps[Math.floor((gaps.length - 1) / 4)];
  },

  /**
   * Whole refreshes a duration becomes: the nearest number, never fewer than
   * one, and the shorter of two equally near ones - the count showPrime's rule
   * (replace at the first frame at least duration - half a refresh later) gives
   * when every frame is on time.
   * @param {number} ms - duration asked
   * @param {number} frame - one refresh in ms
   * @returns {number}
   */
  framesFor: function(ms, frame) {
    return Math.max(1, Math.ceil(ms / frame - 0.5));
  },

  /** Put the current estimate where the setup screen and the saved rows read it. */
  useFrameEstimate: function() {
    const frame = this.frameInterval();
    this.state.frameTime = frame;
    this.state.frameRate = Math.round(1000 / frame);
    this.updateTimingDisplay();
  },

  /**
   * Ask the browser when the prime and its mask really reached the screen.
   *
   * Chrome, Edge and the other Chromium browsers report the
   * moment a marked element is first painted (Element Timing). showPrime and
   * showBackwardMask mark their spans; the two moments are kept per trial in
   * state.paint, and primeOnScreen reads them when the row is written. So the
   * prime duration that is saved is the one the browser itself measured, and a
   * prime that never reached the screen is saved as 0, not as 33.
   *
   * Browsers without Element Timing (Firefox, Safari) report nothing here; the
   * frame clock of showPrime is the record for them.
   */
  watchPaint: function() {
    if (this._paintWatch || typeof PerformanceObserver === 'undefined') return;
    const types = PerformanceObserver.supportedEntryTypes || [];
    if (types.indexOf('element') === -1) return;
    const self = this;
    try {
      this._paintWatch = new PerformanceObserver(function (list) {
        list.getEntries().forEach(function (entry) {
          const m = /^ptbx-(prime|mask)-(\d+)$/.exec(entry.identifier || '');
          if (!m || !entry.renderTime) return;
          const seen = self.state.paint[m[2]] || (self.state.paint[m[2]] = {});
          if (seen[m[1]] == null) seen[m[1]] = entry.renderTime;
        });
      });
      this._paintWatch.observe({ type: 'element' });
    } catch (e) {
      this._paintWatch = null;                        // not available: the frame clock is the record
    }
  },

  /**
   * How long the prime was on the screen in this trial.
   * @param {Object} trial
   * @returns {{ms: (number|null), frames: (number|null), byBrowser: boolean}} ms 0 =
   *   the mask was painted and the prime never was; null = the trial never showed
   *   a prime. byBrowser = the browser reported the paints, not our frame clock
   */
  primeOnScreen: function(trial) {
    const seen = trial.paintKey ? this.state.paint[trial.paintKey] : null;
    const byBrowser = !!(seen && seen.mask);
    let ms = trial.primeActualMs != null ? trial.primeActualMs : null;
    if (byBrowser) {
      // the browser's own record of the two paints
      ms = seen.prime ? Math.max(0, seen.mask - seen.prime) : 0;
    }
    if (ms == null) {
      return { ms: null, frames: trial.primeFramesShown != null ? trial.primeFramesShown : null, byBrowser: false };
    }
    return { ms: ms, frames: Math.round(ms / (trial.frameMs || this.state.frameTime)), byBrowser: byBrowser };
  },

  /**
   * Open the subliminal experiment overlay.
   * Shows setup screen and initializes response keys display.
   */
  open: function() {
    if (!this.state.openedFromBuilder && !this.isParticipantMode) {
      Object.assign(this.timing, this.timingFromConfig());
      this.awarenessCheck = undefined;
    }
    document.getElementById('subliminal-overlay').classList.add('active');
    document.getElementById('subliminal-setup').style.display = 'block';
    document.getElementById('subliminal-trial').classList.remove('active');
    document.getElementById('subliminal-results').classList.remove('active');
    this.renderResponseKeys();
    this.updateTimingDisplay();
    if (window.PTK) PTK.injectAbcd('subliminal-setup', this.abcdSpec);
    // measure the screen while the participant reads the instructions:
    // the page has finished loading by now, which it had not at init
    this.watchFrames();
    this.watchPaint();
  },

  /**
   * Close the subliminal experiment overlay.
   * Returns to builder if opened from there, or shows thank you screen.
   */
  close: function() {
    this._clearTimers();
    this._primeRun = (this._primeRun || 0) + 1;       // a prime waiting for its frame must not go on
    this.stopFrameWatch();
    document.getElementById('subliminal-overlay').classList.remove('active');
    this.state.awaitingResponse = false;

    if (this.state.openedFromBuilder) {
      this.state.openedFromBuilder = false;
      this.openBuilder();
    } else if (this.isParticipantMode) {
      this.showThankYou();
    }
  },

  /**
   * Display thank you modal after experiment completion.
   * Shown to participants after successful data submission.
   */
  showThankYou: function() {
    window.history.replaceState({}, document.title, window.location.pathname);
    this.isParticipantMode = false;

    const modal = document.createElement('div');
    modal.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.85); z-index: 2000;
      display: flex; justify-content: center; align-items: center;
    `;
    modal.innerHTML = `
      <div style="background: rgba(17, 24, 39, 0.95); border: 1px solid rgba(74, 222, 128, 0.5); border-radius: 20px; padding: 50px; max-width: 500px; text-align: center;">
        <div style="font-size: 48px; margin-bottom: 20px;">&#10003;</div>
        <h2 style="color: #4ade80; margin-bottom: 15px;">Thank You!</h2>
        <p style="color: #c0c0c0; margin-bottom: 25px; font-size: 16px;">
          ${PTA.thankYouLine()}
        </p>
        <button onclick="this.closest('div').parentElement.remove()" style="background: linear-gradient(135deg, #4ade80, #22c55e); border: none; color: white; padding: 14px 35px; border-radius: 10px; cursor: pointer; font-size: 16px; font-weight: 600;">Close</button>
      </div>
    `;
    document.body.appendChild(modal);
  },

  /**
   * Render response key hints in setup screen.
   * Shows left arrow for NONWORD, right arrow for WORD.
   */
  renderResponseKeys: function() {
    const container = document.getElementById('subliminal-keys-container');
    if (!container) return;

    container.innerHTML = `
      <div class="key-hint">
        <span class="key">←</span>
        <span class="label">NONWORD</span>
      </div>
      <div class="key-hint">
        <span class="key">→</span>
        <span class="label">WORD</span>
      </div>
    `;

    // Add click handlers
    const hints = container.querySelectorAll('.key-hint');
    hints.forEach((hint, index) => {
      hint.style.cursor = 'pointer';
      hint.addEventListener('click', () => {
        if (this.state.awaitingResponse) {
          this.handleResponse(index === 0 ? 'arrowleft' : 'arrowright');
        }
      });
    });
  },

  /**
   * Update timing display to show detected frame rate and prime duration.
   * Calculates number of frames for prime presentation.
   */
  updateTimingDisplay: function() {
    const frameRateEl = document.getElementById('subliminal-frame-rate');
    if (frameRateEl) {
      frameRateEl.textContent = this.state.frameRate + ' Hz';
    }

    const primeFramesEl = document.getElementById('subliminal-prime-frames');
    if (primeFramesEl) {
      const frames = this.framesFor(this.timing.prime, this.state.frameTime);
      primeFramesEl.textContent = frames + ' frame(s) (~' + Math.round(frames * this.state.frameTime) + 'ms)';
    }
  },

  /**
   * Generate randomized trial list.
   * Creates related, unrelated, and nonword trials with optional awareness checks.
   * @returns {Array<Object>} Shuffled array of trial objects
   */
  generateTrials: function(stimuli = this.builderStimuli, nonwords = this.builderNonwords) {
    const trials = [];
    const repetitions = parseInt(document.getElementById('subliminal-reps')?.value) || 2;

    // Use default word pairs or builder-customized pairs
    const wordPairs = stimuli.length > 0
      ? this.createPairsFromBuilder(stimuli, nonwords)
      : this.data.wordPairs;

    // Generate trials with repetitions
    for (let rep = 0; rep < repetitions; rep++) {
      wordPairs.forEach(pair => {
        trials.push({
          prime: pair.prime,
          target: pair.target,
          relation: pair.relation,
          targetType: pair.targetType || (pair.relation === 'nonword' ? 'nonword' : 'word'),
          trialType: 'main'
        });
      });
    }

    // Add awareness check trials if enabled
    if (this.awarenessCheck ?? document.getElementById('subliminal-awareness-check')?.checked) {
      const awarenessCount = Math.floor(trials.length * 0.1) || 2; // 10% awareness trials
      for (let i = 0; i < awarenessCount; i++) {
        const randomPair = wordPairs[Math.floor(Math.random() * wordPairs.length)];
        trials.push({
          prime: randomPair.prime,
          target: '?????',
          relation: 'awareness',
          targetType: 'awareness',
          trialType: 'awareness',
          correctAwareness: randomPair.prime
        });
      }
    }

    // Shuffle trials
    for (let i = trials.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [trials[i], trials[j]] = [trials[j], trials[i]];
    }

    return trials;
  },

  groupByPrime: function(stimuli) {
    const groups = new Map();
    for (const row of stimuli) {
      const prime = row.prime.trim().toUpperCase();
      if (!groups.has(prime)) groups.set(prime, []);
      groups.get(prime).push(row);
    }
    return groups;
  },

  materialProblem: function(stimuli, nonwords) {
    const filled = value => typeof value === 'string' && value.trim().length > 0;
    if (!Array.isArray(stimuli) || stimuli.length < 2 || stimuli.some(r => !r || !filled(r.prime) || !filled(r.target))) {
      return 'Enter at least two complete prime and target pairs.';
    }
    const targets = new Set(stimuli.map(row => row.target.trim().toUpperCase()));
    if (targets.size !== stimuli.length) return 'Use each word target in just one related pair.';
    for (const group of this.groupByPrime(stimuli).values()) {
      if (group.length * 2 > stimuli.length) return 'Use a prime in at most half the pairs so every target can have an unrelated prime.';
    }
    if (!Array.isArray(nonwords) || !nonwords.length || nonwords.some(n => !filled(n))) {
      return 'Enter at least one nonword and fill or remove any empty nonword rows.';
    }
    if (nonwords.some(n => targets.has(n.trim().toUpperCase()))) return 'Use different strings for word targets and nonwords.';
    return '';
  },

  /**
   * Create stimulus pairs from Template Builder configuration.
   * Generates related, unrelated, and nonword pairs from builder stimuli.
   * @returns {Array<Object>} Array of prime-target pair objects
   */
  createPairsFromBuilder: function(stimuli = this.builderStimuli, nonwords = this.builderNonwords) {
    const pairs = [];
    const primes = stimuli.map(s => s.prime);

    // Related pairs
    stimuli.forEach(stim => {
      pairs.push({
        prime: stim.prime,
        target: stim.target,
        relation: 'related',
        targetType: 'word'
      });
    });

    // Unrelated pairs (shuffle targets).
    //
    // NOT sort(() => Math.random() - 0.5). That is not a shuffle: a comparator
    // that answers inconsistently makes the sort's own permutation show
    // through, and elements come out near where they started. Measured over
    // 50,000 shuffles of eight items, the first item stayed in place 22.2% of
    // the time against a uniform 12.5%, and the bias differs by position
    // (10.6% to 22.2%). Fisher-Yates gives 12.5-12.7% everywhere.
    //
    // This builds the UNRELATED pairs - the control condition. A shuffle that
    // leaves items near their original index turns the re-pairing into
    // something close to a fixed rotation, so the same "unrelated" pairs recur
    // across participants and item-level quirks never average out. The effect
    // this experiment measures is the difference between these pairs and the
    // related ones.
    //
    // EVERY TARGET ONCE (2026-12-28). Until then the targets were shuffled and a
    // prime that drew its own target took its neighbour's instead - a target the
    // neighbour then used as well. Of the 24 orders of four targets only 10 gave
    // every target once; in 12 one target came twice and one not at all, in 2
    // two came twice. A target that is shown more often is answered faster and
    // more accurately, so the control trials were easier than the related ones
    // for a reason that has nothing to do with priming.
    //
    //
    // Shuffle the rows, group identical primes, then rotate targets by the largest
    // group size. Each target occurs once. With distinct primes this is the original
    // one-position rotation; with repeated primes nobody draws a target from their own group.
    const groups = this.groupByPrime(PTA.shuffleArray(stimuli));
    const ordered = Array.from(groups.values()).flat();
    const shift = Math.max(...Array.from(groups.values(), group => group.length));
    ordered.forEach((stim, i) => {
      pairs.push({ prime: stim.prime, target: ordered[(i + shift) % ordered.length].target,
        relation: 'unrelated', targetType: 'word' });
    });

    nonwords.forEach((target, i) => {
      pairs.push({ prime: primes[i % primes.length], target, relation: 'nonword', targetType: 'nonword' });
    });

    return pairs;
  },

  /**
   * Start the subliminal priming experiment.
   * Reads timing settings from UI, generates trials, and begins first trial.
   */
  start: function() {
    // Read the timing controls ONLY IF THEY EXIST.
    //
    // These four inputs live in the standalone subliminal.html, which is an
    // untracked local file and not part of the site. On index.html - the only
    // page a participant ever reaches - getElementById returns null, so
    // `parseInt(undefined) || 33` handed back the default every time.
    //
    // That silently threw away the timing carried in the participant link.
    // checkUrlConfig applies config.timing.prime / forwardMask / backwardMask /
    // fixation and then calls open(); the participant presses Start and start()
    // overwrote all four. For this paradigm that is not a detail: the prime
    // duration IS the manipulation. A link built to run a 50 ms prime ran at
    // 33 ms, and the experimenter had no way to know their setting was ignored.
    const readInto = (id, prop) => {
      const el = document.getElementById(id);
      if (!el) return;                       // no control here: keep what we have
      const v = parseInt(el.value, 10);
      if (Number.isFinite(v) && v >= 0) this.timing[prop] = v;
    };
    if (this.isParticipantMode || this.state.openedFromBuilder) {
      this.state.trials = this.generateTrials();
    } else {
      readInto('subliminal-prime-duration', 'prime');
      readInto('subliminal-forward-mask', 'forwardMask');
      readInto('subliminal-backward-mask', 'backwardMask');
      readInto('subliminal-fixation', 'fixation');
      this.state.trials = this.generateTrials(this.demoStimuli, this.demoNonwords);
    }
    this.state.currentTrial = 0;
    this.state.results = [];
    this.state.awarenessTrials = [];
    this.state.paint = {};
    this.watchFrames();
    this.watchPaint();

    document.getElementById('subliminal-setup').style.display = 'none';
    document.getElementById('subliminal-results').classList.remove('active');
    document.getElementById('subliminal-trial').classList.add('active');
    document.getElementById('subliminal-total-trials').textContent = this.state.trials.length;
    document.getElementById('subliminal-overlay').focus();

    this.runTrial();
  },

  /**
   * Run a single trial.
   * Checks if experiment complete, otherwise starts masking sequence.
   */
  runTrial: function() {
    if (this.state.currentTrial >= this.state.trials.length) {
      this.showResults();
      return;
    }

    const trial = this.state.trials[this.state.currentTrial];
    const stimulus = document.getElementById('subliminal-stimulus');

    document.getElementById('subliminal-current-trial').textContent = this.state.currentTrial + 1;
    const progress = ((this.state.currentTrial) / this.state.trials.length) * 100;
    document.getElementById('subliminal-progress-fill').style.width = `${progress}%`;

    // Clear any previous content
    stimulus.innerHTML = '';
    this.state.awaitingResponse = false;

    // Start the masking sequence
    this.showFixation(trial);
  },

  /**
   * Show fixation cross.
   * First phase of masking sequence.
   * @param {Object} trial - Current trial object
   */
  showFixation: function(trial) {
    const stimulus = document.getElementById('subliminal-stimulus');
    stimulus.innerHTML = '<span class="subliminal-fixation">+</span>';

    this._after(() => {
      this.showForwardMask(trial);
    }, this.timing.fixation);
  },

  /**
   * Show forward mask before prime.
   * Prevents conscious perception of prime onset.
   * @param {Object} trial - Current trial object
   */
  showForwardMask: function(trial) {
    const stimulus = document.getElementById('subliminal-stimulus');
    // Was innerHTML with the value concatenated in. trial.prime, trial.target
    // and data.defaultMask all originate in builderStimuli/data, which
    // checkUrlConfig overwrites WHOLESALE from the ?exp= link with no
    // validation - so a crafted link ran script on a page holding the anon
    // key. PTK.showText uses textContent, which never parses HTML.
    PTK.showText(stimulus, this.data.defaultMask, 'subliminal-mask');

    this._after(() => {
      this.showPrime(trial);
    }, this.timing.forwardMask);
  },

  /**
   * Show the prime for whole screen frames.
   *
   * WHAT WAS WRONG UNTIL 2026-12-28. The prime was written to the page from a
   * timer and the frames were counted from the very next frame callback. That
   * callback runs BEFORE its frame is painted, so the count was one too many:
   *   1 frame asked  -> the mask replaced the prime in the first callback,
   *                     before the screen had ever shown it;
   *   2 frames asked -> the prime was on the screen for one frame (17 ms at
   *                     60 Hz), not two.
   * A run whose refresh rate had been recorded too slow while the page loaded
   * (see watchFrames) was on the one-frame path: its prime word was never drawn,
   * and every row still said 33 ms.
   *
   * NOW.
   *   frame A  the prime is put on the page INSIDE a frame callback, so it is
   *            painted with that frame and its time is the frame's own time;
   *   frame B  the first frame at least (duration - half a refresh) later: the
   *            mask replaces it.
   * The prime is therefore on the screen from A to B: never less than one
   * refresh, and the nearest whole number of refreshes to the duration asked -
   * 33 ms is 2 refreshes at 60 Hz, 4 at 120 Hz, 3 at 90 Hz. It runs on the
   * clock of the frames, not on a count, so a frame the device drops makes the
   * prime no longer than it has to be, and what happened is what is recorded.
   *
   * @param {Object} trial - Current trial object
   */
  showPrime: function(trial) {
    const stimulus = document.getElementById('subliminal-stimulus');
    const self = this;
    const wanted = this.timing.prime;
    const run = this._primeRun = (this._primeRun || 0) + 1;   // close() ends a prime that is waiting
    trial.paintKey = String(this._paintSeq = (this._paintSeq || 0) + 1);

    requestAnimationFrame(function (shownAt) {
      if (self._primeRun !== run) return;

      // PTK.showText, not innerHTML: trial.prime can come from a participant
      // link (checkUrlConfig) and textContent never parses HTML.
      // inline-block + elementtiming let the browser report when it was painted.
      const span = PTK.showText(stimulus, trial.prime, 'subliminal-prime', { display: 'inline-block' });
      if (span) span.setAttribute('elementtiming', 'ptbx-prime-' + trial.paintKey);

      const frame = self.frameInterval();
      self.state.frameTime = frame;
      self.state.frameRate = Math.round(1000 / frame);
      trial.frameMs = frame;
      trial.primeFramesRequested = self.framesFor(wanted, frame);
      trial.primeOnset = shownAt;

      function untilOver(now) {
        if (self._primeRun !== run) return;
        const onScreen = now - shownAt;
        if (onScreen < wanted - frame / 2) {
          requestAnimationFrame(untilOver);
          return;
        }
        // By the frame clock. Where the browser reports the paints themselves,
        // primeOnScreen replaces these with what it measured.
        trial.primeActualMs = onScreen;
        trial.primeFramesShown = Math.max(1, Math.round(onScreen / frame));
        // Immediately show backward mask (NO gap!)
        self.showBackwardMask(trial);
      }

      requestAnimationFrame(untilOver);
    });
  },

  /**
   * Show backward mask immediately after prime.
   * No gap between prime offset and mask onset is critical for subliminal presentation.
   * @param {Object} trial - Current trial object
   */
  showBackwardMask: function(trial) {
    const stimulus = document.getElementById('subliminal-stimulus');
    // Was innerHTML with the value concatenated in. trial.prime, trial.target
    // and data.defaultMask all originate in builderStimuli/data, which
    // checkUrlConfig overwrites WHOLESALE from the ?exp= link with no
    // validation - so a crafted link ran script on a page holding the anon
    // key. PTK.showText uses textContent, which never parses HTML.
    const span = PTK.showText(stimulus, this.data.defaultMask, 'subliminal-mask', { display: 'inline-block' });
    // the moment this mask is painted is the moment the prime left the screen
    if (span && trial.paintKey) span.setAttribute('elementtiming', 'ptbx-mask-' + trial.paintKey);

    this._after(() => {
      this.showTarget(trial);
    }, this.timing.backwardMask);
  },

  /**
   * Show target stimulus and enable response collection.
   * For awareness trials, shows Y/N prompt instead of lexical decision.
   * @param {Object} trial - Current trial object
   */
  showTarget: function(trial) {
    const stimulus = document.getElementById('subliminal-stimulus');

    if (trial.trialType === 'awareness') {
      // Awareness check trial
      stimulus.innerHTML = `
        <div class="awareness-prompt">
          <p>Did you see a word before the symbols?</p>
          <p style="font-size: 0.9rem; color: #9aa6b2; margin-top: 10px;">Press <span class="key">Y</span> for Yes or <span class="key">N</span> for No</p>
        </div>
      `;
      this.state.targetOnset = performance.now();
      this.state.awaitingResponse = true;
      this.state.currentTrialIsAwareness = true;
    } else {
      // Regular lexical decision trial
      PTK.showText(stimulus, trial.target, 'subliminal-target');
      this.state.targetOnset = performance.now();
      this.state.awaitingResponse = true;
      this.state.currentTrialIsAwareness = false;
    }
  },

  /**
   * Handle participant response.
   * Routes to awareness handler or lexical decision handler based on trial type.
   * @param {string} key - Response key pressed
   */
  handleResponse: function(key) {
    if (!this.state.awaitingResponse) return;

    const rt = performance.now() - this.state.targetOnset;
    const trial = this.state.trials[this.state.currentTrial];

    if (this.state.currentTrialIsAwareness) {
      // Awareness trial response
      const sawWord = key === 'y';
      const shown = this.primeOnScreen(trial);              // "not seen" says nothing about a word that was never painted
      this.state.awarenessTrials.push({
        trialNumber: this.state.currentTrial + 1,
        prime: trial.prime,
        sawWord: sawWord,
        rt: rt,
        primeActualMs: shown.ms,
        primeFramesShown: shown.frames
      });

      this.state.awaitingResponse = false;
      this.state.currentTrial++;

      // Brief feedback for awareness
      const stimulus = document.getElementById('subliminal-stimulus');
      stimulus.innerHTML = '<span style="font-size: 1.2rem; color: #9aa6b2;">Response recorded</span>';
      this._after(() => this.runTrial(), 500);
    } else {
      // Lexical decision response
      const response = key === 'arrowright' ? 'word' : 'nonword';
      const correct = response === trial.targetType;
      const prime = this.primeOnScreen(trial);

      this.state.results.push({
        trialNumber: this.state.currentTrial + 1,
        prime: trial.prime,
        target: trial.target,
        relation: trial.relation,
        targetType: trial.targetType,
        response: response,
        correct: correct,
        rt: rt,
        // measured, not requested - see showPrime and primeOnScreen
        primeActualMs: prime.ms,
        primeFramesShown: prime.frames
      });

      this.state.awaitingResponse = false;
      this.state.currentTrial++;

      // Show feedback
      const stimulus = document.getElementById('subliminal-stimulus');
      if (correct) {
        stimulus.innerHTML = '<span class="feedback-correct" style="font-size: 1.5rem;">Correct</span>';
      } else {
        stimulus.innerHTML = '<span class="feedback-incorrect" style="font-size: 1.5rem;">Incorrect</span>';
      }

      this._after(() => this.runTrial(), this.timing.feedback);
    }
  },

  /**
   * Handle keyboard events during experiment.
   * Routes Y/N for awareness trials, arrow keys for lexical decision.
   * @param {KeyboardEvent} e - Keyboard event
   */
  handleKeydown: function(e) {
    const overlay = document.getElementById('subliminal-overlay');
    const trial = document.getElementById('subliminal-trial');

    if (overlay && overlay.classList.contains('active') && trial && trial.classList.contains('active')) {
      const key = e.key.toLowerCase();

      if (this.state.currentTrialIsAwareness) {
        // Awareness trial - Y/N response
        if (key === 'y' || key === 'n') {
          e.preventDefault();
          this.handleResponse(key);
        }
      } else {
        // Lexical decision - Arrow key response
        if (key === 'arrowleft' || key === 'arrowright') {
          e.preventDefault();
          this.handleResponse(key);
        }
      }
    }
  },

  /**
   * Display results screen with priming effect statistics.
   * Calculates RT difference between related/unrelated pairs.
   * Shows awareness check summary if enabled.
   */
  showResults: function() {
    this._clearTimers();
    this.stopFrameWatch();
    document.getElementById('subliminal-trial').classList.remove('active');
    document.getElementById('subliminal-results').classList.add('active');

    // Calculate statistics
    const correctResults = this.state.results.filter(r => r.correct);
    const relatedResults = correctResults.filter(r => r.relation === 'related');
    const unrelatedResults = correctResults.filter(r => r.relation === 'unrelated');

    // NULL, not 0, when a condition has no usable trials - otherwise an
    // empty condition subtracts as a real number and the screen reports a
    // full-sized effect nothing measured. See PTA.meanRT.
    const avg = arr => PTA.meanRT(arr);

    const relatedRT = avg(relatedResults);
    const unrelatedRT = avg(unrelatedResults);
    const primingEffect = PTA.diffOrNull(unrelatedRT, relatedRT);

    const accuracy = this.state.results.length > 0
      ? Math.round((correctResults.length / this.state.results.length) * 100)
      : 0;

    // Display results
    // PTA.showMean prints an em dash for a missing mean. Plain concatenation
    // rendered the honest null as the string "null ms".
    document.getElementById('subliminal-related-rt').textContent = PTA.showMean(relatedRT, ' ms');
    document.getElementById('subliminal-unrelated-rt').textContent = PTA.showMean(unrelatedRT, ' ms');
    document.getElementById('subliminal-priming-effect').textContent = PTA.showMean(primingEffect, ' ms');
    document.getElementById('subliminal-accuracy').textContent = accuracy + '%';

    // Was the prime on the screen at all? Said above the numbers in every run:
    // without it, a run with no prime and a run with no effect look the same.
    const primeCheck = window.PTK && PTK.primeCheck
      ? PTK.primeCheck('subliminal-results', this.state.trials.map(t => this.primeOnScreen(t)), this.timing.prime)
      : null;

    // Awareness summary
    // #subliminal-awareness-summary exists only in the untracked standalone
    // subliminal.html. On index.html - the page every participant actually
    // uses - it is null, so this whole block was skipped and the awareness
    // check never reported anything. That check is the ONLY evidence that a
    // run was subliminal rather than merely fast, so losing it silently
    // removes the claim the paradigm rests on.
    const awarenessEl = document.getElementById('subliminal-awareness-summary')
                     || document.getElementById('subliminal-explanation');
    if (awarenessEl && this.state.awarenessTrials.length > 0) {
      const sawWord = this.state.awarenessTrials.filter(a => a.sawWord).length;
      const total = this.state.awarenessTrials.length;
      const awarenessRate = Math.round((sawWord / total) * 100);
      // What this check can and cannot establish.
      //
      // EVERY awareness trial contains a prime - generateTrials builds them
      // from wordPairs and there are no prime-absent catch trials. So there is
      // no false-alarm rate to compare the hit rate against, and 50% is not a
      // chance level, it is just a number. A participant who answers "no" to
      // everything scores 0% and used to be told the prime "was subliminal",
      // which the data cannot show: response bias and genuine non-detection
      // produce exactly the same 0%.
      //
      // A high rate is still informative - people do not report seeing words
      // they were not shown very often - so that warning stands. The reassuring
      // half did not, and has been replaced by what the number actually means.
      awarenessEl.innerHTML = `
        <p><strong>Awareness Check:</strong></p>
        <p>Reported seeing the prime on ${sawWord} of ${total} trials (${awarenessRate}%).</p>
        ${awarenessRate > 50
          ? '<p style="color: #ff4db8;">Participants reported seeing the prime on most trials, so it was probably visible. Treat this run as a priming experiment, but not a subliminal one.</p>'
          : '<p style="color: #9aa6b2;">A low rate is consistent with the prime being subliminal, but does not establish it: every awareness trial in this design contains a prime, so there are no prime-absent trials to measure false alarms against. Answering "no" throughout produces this same number.</p>'
        }
      `;
      awarenessEl.style.display = 'block';
    }

    // Generate interpretation
    this.generateInterpretation(primingEffect, accuracy, primeCheck);

    // Save to Supabase
    this.saveResults();
  },

  /**
   * Generate text interpretation of results.
   * Explains priming effect magnitude and awareness implications.
   * @param {number} primingEffect - RT difference in ms (unrelated - related)
   * @param {number} accuracy - Overall accuracy percentage
   * @param {Object} [primeCheck] - what PTK.primeCheck found; when the prime was
   *   missing, the difference between the means is not a priming effect
   */
  generateInterpretation: function(primingEffect, accuracy, primeCheck) {
    // Same story: #subliminal-interpretation is in the standalone page only.
    // On the live page this returned null and the plain-language reading of
    // the result - the part that tells a student what their number MEANS -
    // was written nowhere at all.
    const interpretEl = document.getElementById('subliminal-interpretation')
                     || document.getElementById('subliminal-explanation');
    if (!interpretEl) return;

    let interpretation = '';

    if (primeCheck && primeCheck.reading) {
      interpretation = primeCheck.reading;
    } else if (primingEffect == null) {
      interpretation = 'No priming effect can be reported: one of the two conditions has no correct answers to compare.';
    } else if (primingEffect > 20) {
      interpretation = `A positive priming effect of ${primingEffect}ms was observed. ` +
        `Responses to targets preceded by related primes were faster than those preceded by unrelated primes. ` +
        `This suggests that semantic information from the masked prime was processed even though it may not have been consciously perceived.`;
    } else if (primingEffect > 0) {
      interpretation = `A small positive priming effect of ${primingEffect}ms was observed. ` +
        `This modest effect suggests some semantic processing of the masked prime occurred, though the effect is relatively small.`;
    } else if (primingEffect < -20) {
      interpretation = `A negative priming effect of ${Math.abs(primingEffect)}ms was observed (faster for unrelated pairs). ` +
        `This unexpected pattern may indicate response strategy effects or require further investigation.`;
    } else {
      interpretation = `No clear priming effect was observed (${primingEffect}ms). ` +
        `This may indicate that the prime duration was insufficient for semantic processing, ` +
        `or that the masking was effective in preventing any prime processing.`;
    }

    if (accuracy < 70) {
      interpretation += ` Note: Overall accuracy was ${accuracy}%, which is relatively low and may affect the reliability of the priming effect estimate.`;
    }

    // On index.html both this and the awareness summary fall back to the same
    // element, #subliminal-explanation. Assigning textContent here would wipe
    // the awareness summary that showResults just wrote - and the awareness
    // check is the evidence the whole paradigm rests on, so it must not be the
    // thing that gets overwritten. Append instead.
    const para = document.createElement('p');
    para.style.margin = '10px 0 0';
    para.textContent = interpretation;
    if (interpretEl.querySelector('p')) {
      interpretEl.appendChild(para);
    } else {
      interpretEl.textContent = '';
      interpretEl.appendChild(para);
    }
    interpretEl.style.display = 'block';
  },

  /**
   * Save results to Supabase database.
   * Includes all trial data plus timing parameters used.
   * @async
   */
  saveResults: function() {
    // Was `if (!window.PTA || !PTA.supabase) return` - "skipping save" was
    // literally true and silently so. A missing client is the case the rescue
    // path exists for, so it must fall through to saveAllResults, not bail.
    if (!window.PTA || typeof PTA.saveAllResults !== 'function') {
      console.error('Subliminal: platform core not loaded - results NOT saved', this.state.results);
      return;
    }

    const experimentId = 'subliminal_' + Date.now().toString(36);
    const participantId = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);

    const dataToSave = this.allAnswers().map(r => ({
      experiment_type: 'subliminal_priming',
      experiment_id: experimentId,
      participant_id: participantId,
      trial_number: r.trialNumber,
      prime: r.prime,
      target: r.target,
      relation: r.relation,
      target_type: r.targetType,
      response: r.response,
      correct: r.correct,
      rt: Math.round(r.rt * 100) / 100,
      prime_duration_ms: this.timing.prime,
      // What the screen actually did. If prime_actual_ms is far from
      // prime_duration_ms the frame-rate estimate was wrong and the trial was
      // not shown for the duration the design asked for. Any column the table
      // does not have is dropped by PTA.saveAllResults rather than costing the
      // whole insert, so this is safe to add ahead of the migration.
      prime_actual_ms: r.primeActualMs != null ? Math.round(r.primeActualMs * 100) / 100 : null,
      prime_frames_shown: r.primeFramesShown != null ? r.primeFramesShown : null,
      frame_rate_hz: this.state.frameRate,
      forward_mask_ms: this.timing.forwardMask,
      backward_mask_ms: this.timing.backwardMask,
      experimenter_email: this.experimenterEmail || null,
      user_experiment_id: this.userExperimentId || null,
      timestamp: new Date().toISOString()
    }));

    PTA.saveAllResults('subliminal_results', dataToSave, {
      experimentName: 'Subliminal Priming',
      host: document.getElementById('subliminal-results')
    })
      .then(result => {
        if (result.error) {
          console.error('Subliminal: Error saving results', result.error);
        } else {
          console.log('Subliminal: Results saved successfully');
        }
      });
  },

  /**
   * Export results to CSV file.
   * Includes trial number, prime, target, relation, response, accuracy, RT.
   */
  exportCSV: function() {
    if (!this.state.results.length) {
      alert('No results to export');
      return;
    }

    const headers = ['Trial', 'Prime', 'Target', 'Relation', 'TargetType', 'Response', 'Correct', 'RT (ms)'];
    const rows = this.allAnswers().map(r => [
      r.trialNumber,
      r.prime,
      r.target,
      r.relation,
      r.targetType,
      r.response,
      r.correct == null ? '' : r.correct ? 'Yes' : 'No',
      Math.round(r.rt)
    ]);

    const csvContent = [headers, ...rows].map(row => row.map(PTA.csvCell).join(',')).join('\n');
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `subliminal_results_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  },

  /**
   * Export results to Excel file.
   * Requires SheetJS library.
   */
  exportXLSX: function() {
    if (!this.state.results.length) {
      alert('No results to export');
      return;
    }

    if (!window.XLSX) {
      alert('Excel export not available');
      return;
    }

    const rawData = [
      ['Trial', 'Prime', 'Target', 'Relation', 'TargetType', 'Response', 'Correct', 'RT (ms)'],
      ...this.allAnswers().map(r => [
        r.trialNumber,
        r.prime,
        r.target,
        r.relation,
        r.targetType,
        r.response,
        r.correct == null ? '' : r.correct ? 'Yes' : 'No',
        Math.round(r.rt)
      ])
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rawData);
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    XLSX.writeFile(wb, `subliminal_results_${new Date().toISOString().slice(0, 10)}.xlsx`);
  },

  /**
   * Every answer of the run in the order it was given. The answers of the awareness checks were on the results
   * screen only: an experimenter whose link asked for them never received them. Their rows say "awareness".
   */
  allAnswers: function() {
    const checks = this.state.awarenessTrials.map(a => ({
      trialNumber: a.trialNumber, prime: a.prime, target: '', relation: 'awareness', targetType: 'awareness',
      response: a.sawWord ? 'yes' : 'no', correct: null, rt: a.rt,
      primeActualMs: a.primeActualMs, primeFramesShown: a.primeFramesShown
    }));
    return this.state.results.concat(checks).sort((a, b) => a.trialNumber - b.trialNumber);
  },

  /** @type {number} Current index for cycling preview display */
  previewIndex: 0,
  /** @type {number|null} Interval ID for preview cycling */
  previewInterval: null,

  /**
   * Open Template Builder overlay.
   * Renders stimulus tables and starts preview cycle.
   */
  openBuilder: function() {
    const overlay = document.getElementById('subliminal-builder-overlay');
    overlay.classList.add('active');
    this.renderStimulusTable();
    this.renderNonwordsTable();
    this.stopPreviewCycle();
    this.startPreviewCycle();
    this.updateTimingPreview();
  },

  /**
   * Close Template Builder overlay and stop preview cycling.
   */
  closeBuilder: function() {
    document.getElementById('subliminal-builder-overlay').classList.remove('active');
    this.stopPreviewCycle();
  },

  toggleBuilderSection: function(button) {
    const expanded = button.parentElement.classList.toggle('expanded');
    button.setAttribute('aria-expanded', String(expanded));
    document.getElementById(button.getAttribute('aria-controls')).inert = !expanded;
  },

  /**
   * Preview experiment from builder with current settings.
   * Sets flag to return to builder after preview.
   */
  previewFromBuilder: function() {
    const problem = this.materialProblem(this.builderStimuli, this.builderNonwords);
    if (problem) { alert(problem); return; }
    Object.assign(this.timing, this.readBuilderTiming());
    this.awarenessCheck = document.getElementById('builder-awareness-check').checked;
    this.state.openedFromBuilder = true;
    this.closeBuilder();
    this.open();
  },

  /**
   * Generate unique experiment ID with timestamp.
   */
  generateExperimentId: function() {
    const el = document.getElementById('subliminalExperimentId');
    if (el) {
      el.value = 'subliminal_' + Date.now().toString(36);
      el.style.borderColor = 'rgba(74, 222, 128, 0.7)';
    }
  },

  /**
   * Render editable stimulus table in builder.
   * Each row contains prime and target word inputs.
   */
  renderStimulusTable: function() {
    const tbody = document.getElementById('subliminal-stimulus-table-body');
    if (!tbody) return;
    this.describeMaterials();

    tbody.innerHTML = '';

    this.builderStimuli.forEach((stim, index) => {
      const row = document.createElement('tr');
      row.dataset.index = index;
      row.innerHTML = `
        <td>
          <input type="text" value="${PTK.esc(stim.prime)}"
                 onchange="Subliminal.updateStimulus(${index}, 'prime', this.value.toUpperCase())"
                 placeholder="Prime word" style="text-transform: uppercase;">
        </td>
        <td>
          <input type="text" value="${PTK.esc(stim.target)}"
                 onchange="Subliminal.updateStimulus(${index}, 'target', this.value.toUpperCase())"
                 placeholder="Target word" style="text-transform: uppercase;">
        </td>
        <td>
          <button class="btn-remove-row" onclick="Subliminal.removeStimulusRow(${index})"
                  ${this.builderStimuli.length <= 2 ? 'disabled' : ''}>x</button>
        </td>
      `;
      tbody.appendChild(row);
    });
  },

  /** How many trials the materials make. Ten words to one nonword would teach people to press "word" without reading. */
  describeMaterials: function() {
    const line = document.getElementById('subliminal-materials-line');
    if (!line) return;
    const reps = parseInt(document.getElementById('subliminal-reps')?.value) || 2;
    const words = this.builderStimuli.length * 2 * reps, nonwords = this.builderNonwords.length * reps;
    line.textContent = 'This makes ' + (words + nonwords) + ' trials: ' + words + ' end with a word and ' + nonwords + ' with a nonword.' +
      (nonwords * 4 < words + nonwords ? ' Add nonwords: with so few of them people can press "word" without reading.' : '');
  },

  /**
   * Render nonwords list in builder for lexical decision task.
   */
  renderNonwordsTable: function() {
    const container = document.getElementById('subliminal-nonwords-list');
    if (!container) return;
    this.describeMaterials();

    container.innerHTML = this.builderNonwords.map((nw, i) => `
      <div class="nonword-item" style="display: flex; gap: 10px; margin-bottom: 8px;">
        <input type="text" value="${PTK.esc(nw)}"
               onchange="Subliminal.updateNonword(${i}, this.value.toUpperCase())"
               placeholder="Nonword" style="text-transform: uppercase; flex: 1;">
        <button class="btn-remove-row" onclick="Subliminal.removeNonword(${i})"
                ${this.builderNonwords.length <= 1 ? 'disabled' : ''}>x</button>
      </div>
    `).join('');
  },

  /**
   * Update stimulus field in builder.
   * @param {number} index - Stimulus index
   * @param {string} field - Field name ('prime' or 'target')
   * @param {string} value - New value
   */
  updateStimulus: function(index, field, value) {
    this.builderStimuli[index][field] = value;
    this.updatePreview();
  },

  /**
   * Add new stimulus row to builder table.
   */
  addStimulusRow: function() {
    this.builderStimuli.push({
      prime: '',
      target: '',
      relation: 'related'
    });
    this.renderStimulusTable();
  },

  /**
   * Remove stimulus row from builder table.
   * Requires minimum 2 word pairs.
   * @param {number} index - Row index to remove
   */
  removeStimulusRow: function(index) {
    if (this.builderStimuli.length <= 2) {
      alert('You need at least 2 word pairs.');
      return;
    }
    this.builderStimuli.splice(index, 1);
    this.renderStimulusTable();
  },

  /**
   * Update nonword at specified index.
   * @param {number} index - Nonword index
   * @param {string} value - New nonword value
   */
  updateNonword: function(index, value) {
    this.builderNonwords[index] = value;
  },

  /**
   * Add new nonword to builder list.
   */
  addNonword: function() {
    this.builderNonwords.push('');
    this.renderNonwordsTable();
  },

  /**
   * Remove nonword from builder list.
   * Requires minimum 1 nonword.
   * @param {number} index - Nonword index to remove
   */
  removeNonword: function(index) {
    if (this.builderNonwords.length <= 1) {
      alert('You need at least 1 nonword.');
      return;
    }
    this.builderNonwords.splice(index, 1);
    this.renderNonwordsTable();
  },

  timingFromConfig: function(timing = {}) {
    const duration = (key, min, max, fallback) => {
      const n = timing?.[key];
      return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
    };
    return {
      prime: duration('prime', 17, 67, 33),
      forwardMask: duration('forwardMask', 100, 1000, 500),
      backwardMask: duration('backwardMask', 50, 500, 100),
      fixation: duration('fixation', 0, 10000, 500)
    };
  },

  readBuilderTiming: function() {
    return this.timingFromConfig({
      prime: document.getElementById('builder-prime-duration').valueAsNumber,
      forwardMask: document.getElementById('builder-forward-mask').valueAsNumber,
      backwardMask: document.getElementById('builder-backward-mask').valueAsNumber,
      fixation: this.timing.fixation
    });
  },

  /**
   * Update timing preview display in builder.
   * Shows sequence: Forward Mask → Prime → Backward Mask → Target.
   */
  updateTimingPreview: function() {
    const { prime: primeDuration, forwardMask, backwardMask } = this.readBuilderTiming();

    const previewEl = document.getElementById('timing-preview-text');
    if (previewEl) {
      previewEl.innerHTML = `
        Forward Mask: ${forwardMask}ms &rarr;
        <strong style="color: #ff4db8;">Prime: ${primeDuration}ms</strong> &rarr;
        Backward Mask: ${backwardMask}ms &rarr; Target
      `;
    }
  },

  /**
   * Update preview display with current stimulus pair.
   */
  updatePreview: function() {
    if (this.builderStimuli.length === 0) return;

    const stim = this.builderStimuli[this.previewIndex % this.builderStimuli.length];
    const previewPrime = document.getElementById('preview-prime');
    const previewTarget = document.getElementById('preview-target');

    if (previewPrime) {
      previewPrime.textContent = stim.prime || '????';
    }
    if (previewTarget) {
      previewTarget.textContent = stim.target || '????';
    }
  },

  /**
   * Start cycling through stimuli in preview display.
   * Updates every 2 seconds.
   */
  startPreviewCycle: function() {
    this.updatePreview();
    this.previewInterval = setInterval(() => {
      this.previewIndex++;
      this.updatePreview();
    }, 2000);
  },

  /**
   * Stop preview cycling and clear interval.
   */
  stopPreviewCycle: function() {
    if (this.previewInterval) {
      clearInterval(this.previewInterval);
      this.previewInterval = null;
    }
  },

  /**
   * Test Supabase database connection.
   * Updates status indicator in builder UI.
   * @async
   */
  testConnection: async function(statusId = 'subliminal-connection-status') {
    const statusEl = document.getElementById(statusId);
    const statusText = statusEl?.querySelector('.status-text');

    // Was: report "Connected" whenever PTA.supabase was truthy. That object
    // exists as soon as the CDN script loads and proves nothing about whether
    // the database answers. PTA.paintConnectionStatus issues a real query.
    if (window.PTA && PTA.paintConnectionStatus) {
      await PTA.paintConnectionStatus(statusEl, statusText);
    } else if (statusText) {
      statusEl?.classList.add('error');
      statusText.innerHTML = '<strong>Not connected</strong> - the platform core script ' +
        'did not load, so nothing can be saved.';
    }
  },

  /**
   * Generate shareable participant link with embedded configuration.
   * Encodes all experiment settings in Base64 URL parameter.
   */
  generateLink: function() {
    const emailEl = document.getElementById('subliminalExperimenterEmail');
    const expIdEl = document.getElementById('subliminalExperimentId');
    const email = emailEl ? emailEl.value.trim() : '';
    const expId = expIdEl ? expIdEl.value.trim() : '';

    if (!email || !email.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }

    if (!expId || expId.length < 3) {
      alert('Please enter an Experiment ID (at least 3 characters).');
      return;
    }

    const problem = this.materialProblem(this.builderStimuli, this.builderNonwords);
    if (problem) { alert(problem); return; }

    const config = {
      template: 'subliminal-priming',
      experimenterEmail: email,
      userExperimentId: expId,
      stimuli: this.builderStimuli,
      nonwords: this.builderNonwords,
      timing: this.readBuilderTiming(),
      awarenessCheck: document.getElementById('builder-awareness-check')?.checked || false
    };

    try {
      const configStr = btoa(unescape(encodeURIComponent(JSON.stringify(config))));
      // encodeURIComponent: base64 contains '+', and a raw '+' in a query
      // string decodes as a SPACE, which corrupts the payload and makes the
      // link silently dead. Verified. Old links are unaffected.
      const link = window.location.href.split('?')[0] + '?exp=' + encodeURIComponent(configStr);

      // Show modal with link
      const modal = document.createElement('div');
      modal.id = 'subliminal-link-modal';
      modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0, 0, 0, 0.9); z-index: 2000;
        display: flex; justify-content: center; align-items: center;
      `;

      modal.innerHTML = `
        <div style="background: rgba(17, 24, 39, 0.95); border: 1px solid rgba(102, 126, 234, 0.3);
                    border-radius: 20px; padding: 40px; max-width: 650px; text-align: center;">
          <h2 style="color: #ffffff; margin-bottom: 20px;">Your Experiment Link is Ready!</h2>
          <p style="color: #9aa6b2; margin-bottom: 10px;">Send this link to your participants:</p>
          <input type="text" value="${PTK.esc(link)}" readonly style="
            width: 100%; padding: 15px; background: rgba(0,0,0,0.3);
            border: 1px solid rgba(255,255,255,0.2); border-radius: 8px;
            color: #ffffff; font-size: 0.85rem; margin-bottom: 20px;
          ">
          <div style="display: flex; gap: 15px; justify-content: center;">
            <button onclick="navigator.clipboard.writeText('${link}').then(() => alert('Link copied!'))" style="
              background: linear-gradient(135deg, #667eea, #764ba2); border: none;
              color: white; padding: 12px 25px; border-radius: 8px; cursor: pointer;
            ">Copy Link</button>
            <button onclick="this.closest('div').parentElement.parentElement.remove()" style="
              background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);
              color: white; padding: 12px 25px; border-radius: 8px; cursor: pointer;
            ">Close</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);
      console.log('Subliminal link generated:', link);
    } catch (error) {
      console.error('Error generating link:', error);
      alert('Error generating link. Please try again.');
    }
  },

  /**
   * Check URL for embedded experiment configuration.
   * Parses Base64-encoded config from 'exp' parameter and auto-starts experiment.
   * @returns {boolean} True if valid config found and experiment started
   */
  checkUrlConfig: function() {
    const urlParams = new URLSearchParams(window.location.search);
    const expConfig = urlParams.get('exp');

    if (expConfig) {
      try {
        const config = JSON.parse(decodeURIComponent(escape(atob(expConfig))));
        if (config.template === 'subliminal-priming') {
          const stimuli = config.stimuli === undefined ? this.builderStimuli : config.stimuli;
          const nonwords = config.nonwords === undefined ? this.builderNonwords : config.nonwords;
          const problem = this.materialProblem(stimuli, nonwords);
          if (problem) { alert(problem); return true; }
          this.isParticipantMode = true;
          this.experimenterEmail = config.experimenterEmail || '';
          this.userExperimentId = config.userExperimentId || '';

          this.builderStimuli = stimuli;
          this.builderNonwords = nonwords;
          Object.assign(this.timing, this.timingFromConfig(config.timing));
          this.awarenessCheck = typeof config.awarenessCheck === 'boolean' ? config.awarenessCheck : undefined;

          // Hide main layout for participants
          const layout = document.querySelector('.layout');
          if (layout) {
            layout.style.display = 'none';
          }

          // Open Subliminal directly
          this.open();
          return true;
        }
      } catch (e) {
        console.error('Error parsing experiment config:', e);
      }
    }
    return false;
  }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
  Subliminal.init();
});

console.log('Subliminal module loaded');
