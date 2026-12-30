/*
 * PREVIOUS VERSIONS ON GITHUB, newest first. Every change to this file adds a
 * line here, so any earlier state can be recovered if something goes wrong.
 *
 *   before the closing screen knew whether the answers were saved, 2026-12-30
 *   https://github.com/shir-openu/PrimingToolbox/blob/acbbb26/js/number-priming.js
 *
 *   before both conditions used the same targets, a congruent prime was never the target
 *   itself, and the prime was shown for whole screen frames and measured, 2026-12-28
 *   https://github.com/shir-openu/PrimingToolbox/blob/3663dc5/js/number-priming.js
 *
 *   before the CSV cells were escaped, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/da8061a/js/number-priming.js
 *
 *   before the ABCD footnotes and the template-editing fixes, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/68bddb7/js/number-priming.js
 *
 *   before the full-codebase read of 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/02cecb1/js/number-priming.js
 *
 *   before a failed database save stopped being a console line, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/934c0b5/js/number-priming.js
 *
 *   before this paradigm carried the ABCD panel on its setup screen, 2026-08-11
 *   https://github.com/shir-openu/PrimingToolbox/blob/e090bd3/js/number-priming.js
 */
/**
 * =====================================================
 * PrimingToolbox - Number Priming Module (Dehaene Paradigm)
 * =====================================================
 *
 * Masked number priming based on Dehaene et al. (1998).
 * Demonstrates unconscious semantic processing of numbers
 * through response priming effects.
 *
 * Supports both masked (subliminal, ~43ms) and explicit (supraliminal, ~200ms)
 * prime presentation modes.
 *
 * Task: Compare target number to reference (default 5).
 * Congruent trials: Prime and target on same side of reference.
 * Incongruent trials: Prime and target on opposite sides.
 *
 * ABCD Framework Mapping:
 * - A (Prime): Masked or visible number (1-9, excluding reference)
 * - B (Target): Number requiring comparison judgment
 * - C (Baseline): Incongruent prime-target pairs
 * - D (Measured): RT difference between congruent/incongruent trials
 *
 * Key References:
 * - Dehaene, S., Naccache, L., Le Clec'H, G., et al. (1998).
 *   Imaging unconscious semantic priming. Nature, 395, 597-600.
 *
 * @module NumberPriming
 * @version 1.0
 * @requires PTA (core.js)
 * =====================================================
 */

/**
 * Number priming experiment namespace.
 * @namespace NumberPriming
 */
window.NumberPriming = {
  /**
   * This experiment, described in the ABCD framework.
   */
  abcdSpec: {
    accent: '#2fd4c4',
    articleAnchor: '#s2',
    abcd: {
      A: 'The number flashed between the two masks - in masked mode, too brief to report.',
      B: 'The number you compare against 5.',
      C: 'Comparison speed when the prime falls on the other side of 5 from the target.',
      D: 'Comparison speed when prime and target fall on the same side.'
    },
    characteristics: {
      association: 'Prime and target are both magnitudes judged against the same reference, so they can agree or conflict on the very same decision.',
      secondariness: 'The comparison is made about the target alone; in masked mode the prime cannot even be reported.',
      modulation: 'A prime on the same side of 5 speeds the comparison; one on the other side slows it.'
    },
    boundaryNote: 'Masked and explicit mode differ only in how long A is shown. That makes this the clearest place on the platform to see that awareness of the prime is not part of the definition - the effect survives either way.',
    footnotes: [
      {
        title: 'Run it twice.',
        text: 'Run the same design once in masked mode and once in explicit mode and compare. Both give a congruity effect; only the size changes. That is the demonstration, and it takes ten minutes.'
      },
      {
        title: 'What the baseline should be.',
        text: 'This task contrasts same-side and opposite-side primes, which are two primed conditions. For a real C, add a neutral prime that carries no magnitude - a row of hashes, or a letter string - shown for the same duration.'
      }
    ]
  },


  /**
   * Data configuration for numbers, responses, timing, and instructions.
   * @type {Object}
   */
  data: {
    // Numbers to use (1-9 excluding 5)
    numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    referenceNumber: 5,

    // Response configuration
    responses: {
      smaller: { label: 'Smaller', key: 'arrowleft' },
      larger: { label: 'Larger', key: 'arrowright' }
    },

    // Default timing (in ms)
    timing: {
      fixation: 500,
      forwardMask: 71,
      prime: 43,         // Short for masked, longer for explicit
      backwardMask: 71,
      targetTimeout: 5000,
      feedback: 300,
      iti: 1000
    },

    // Mask characters
    maskChar: '####',

    // Priming modes
    modes: {
      masked: { name: 'Masked (Subliminal)', primeDuration: 43 },
      explicit: { name: 'Explicit (Supraliminal)', primeDuration: 200 }
    },

    // Instructions
    instructions: {
      en: {
        title: 'Number Comparison Task',
        task: 'Is the number LARGER or SMALLER than 5?',
        keys: 'Press LEFT ARROW for Smaller, RIGHT ARROW for Larger',
        ready: 'Press SPACE to begin',
        fixate: 'Keep your eyes on the center of the screen',
        feedback: {
          correct: 'Correct!',
          incorrect: 'Incorrect',
          timeout: 'Too slow!'
        }
      },
      he: {
        title: 'משימת השוואת מספרים',
        task: 'האם המספר גדול או קטן מ-5?',
        keys: 'לחץ חץ שמאלה לקטן, חץ ימינה לגדול',
        ready: 'לחץ רווח להתחיל',
        fixate: 'שמור את העיניים במרכז המסך',
        feedback: {
          correct: '!נכון',
          incorrect: 'לא נכון',
          timeout: '!איטי מדי'
        }
      }
    }
  },

  /**
   * Experiment state tracking.
   * Includes trials, results, timing data, and current phase.
   * @type {Object}
   */
  state: {
    mode: 'masked',           // 'masked' or 'explicit'
    trials: [],
    currentTrial: 0,
    results: [],
    targetOnset: 0,
    awaitingResponse: false,
    openedFromBuilder: false,
    language: 'en',
    trialsPerCondition: 12,   // Congruent + Incongruent
    showFeedback: true,
    currentPhase: 'setup'     // 'setup', 'instructions', 'trial', 'results'
  },

  /**
   * Template Builder settings for experiment customization.
   * @type {Object}
   */
  builderSettings: {
    mode: 'masked',
    primeDuration: 43,
    forwardMaskDuration: 71,
    backwardMaskDuration: 71,
    fixationDuration: 500,
    targetTimeout: 5000,
    feedbackDuration: 300,
    itiDuration: 1000,
    trialsPerCondition: 12,
    showFeedback: true,
    language: 'en',
    keySmaller: 'ArrowLeft',
    keyLarger: 'ArrowRight',
    referenceNumber: 5,
    maskChar: '####'
  },

  /** @type {string} Experimenter email for data association */
  experimenterEmail: '',
  /** @type {string} User-defined experiment identifier */
  userExperimentId: '',
  /** @type {boolean} True when running from shared participant link */
  isParticipantMode: false,

  /**
   * Initialize the NumberPriming module.
   * Sets up keyboard listener.
   */
  init: function() {
    if (this._initDone) return;          // was unguarded: every call bound another keydown listener
    this._initDone = true;
    document.addEventListener('keydown', this.handleKeydown.bind(this));
    // Installs _after()/_clearTimers(). This module tracked its response window
    // and its builder preview interval, but NOT the nested display chain
    //   fixation -> prime -> ISI -> target
    // nor the feedback/ITI advance timers, and close() cleared nothing at all -
    // not even the responseTimeout it had already stored. All of it is tracked now.
    PTK.timers(this);
    PTK.brief(this, 'number-priming-overlay');
    console.log('NumberPriming module initialized');
  },

  /**
   * Open the number priming experiment overlay.
   * Shows setup screen.
   */
  open: function() {
    const overlay = document.getElementById('number-priming-overlay');
    if (overlay) {
      overlay.classList.add('active');
      this.showSetup();
    }
  },

  /**
   * Close the number priming experiment overlay.
   * Returns to builder if opened from there, or shows thank you screen.
   */
  close: function() {
    this._clearTimers();
    clearTimeout(this.responseTimeout);
    const overlay = document.getElementById('number-priming-overlay');
    if (overlay) {
      overlay.classList.remove('active');
    }
    this.state.awaitingResponse = false;

    if (this.state.openedFromBuilder) {
      this.state.openedFromBuilder = false;
      this.openBuilder();
    } else if (this.isParticipantMode) {
      this.showThankYou();
    }
  },

  /**
   * Show setup screen and render response keys.
   */
  showSetup: function() {
    this.state.currentPhase = 'setup';
    const setup = document.getElementById('number-priming-setup');
    const trial = document.getElementById('number-priming-trial');
    const results = document.getElementById('number-priming-results');

    if (setup) setup.style.display = 'block';
    if (trial) trial.classList.remove('active');
    if (results) results.classList.remove('active');

    this.renderResponseKeys();
    if (window.PTK) PTK.injectAbcd('number-priming-setup', this.abcdSpec);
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
   * Shows configured keys for smaller/larger responses.
   */
  renderResponseKeys: function() {
    const container = document.getElementById('number-priming-keys-container');
    if (!container) return;

    const keySmaller = this.builderSettings.keySmaller || 'ArrowLeft';
    const keyLarger = this.builderSettings.keyLarger || 'ArrowRight';
    const ref = this.builderSettings.referenceNumber || 5;

    // Display arrow symbols for arrow keys
    const displaySmaller = keySmaller.toLowerCase() === 'arrowleft' ? '←' : keySmaller;
    const displayLarger = keyLarger.toLowerCase() === 'arrowright' ? '→' : keyLarger;

    container.innerHTML = `
      <div class="key-hint">
        <span class="key">${displaySmaller}</span>
        <span class="label" style="color: #ff6b6b;">Smaller than ${ref}</span>
      </div>
      <div class="key-hint">
        <span class="key">${displayLarger}</span>
        <span class="label" style="color: #4ade80;">Larger than ${ref}</span>
      </div>
    `;

    // The hint shown DURING the trials, once the setup screen is gone. It was
    // static text naming E and I while this task has only ever accepted
    // ArrowLeft/ArrowRight - so a participant who glanced down mid-run was told
    // to press keys that do nothing, and every trial they tried timed out.
    // Built from the same two variables as the legend above, so it cannot drift
    // again and it follows the keys an experimenter chooses in the builder.
    const hint = document.getElementById('np-response-hint');
    if (hint) {
      hint.textContent = '';
      const add = (keyText, label) => {
        const k = document.createElement('strong');
        k.textContent = keyText;
        hint.appendChild(document.createTextNode(hint.childNodes.length ? ',  ' : 'Press '));
        hint.appendChild(k);
        hint.appendChild(document.createTextNode(' = ' + label));
      };
      add(displaySmaller, 'Smaller than ' + ref);
      add(displayLarger, 'Larger than ' + ref);
    }
  },

  /**
   * Generate randomized trial list with congruent and incongruent trials.
   * Congruent: prime and target both smaller or both larger than reference.
   * Incongruent: prime and target on opposite sides of reference.
   *
   * The two conditions are judged on the SAME targets, each equally often. Until 2026-12-28 every
   * prime and target was drawn at random: one condition could get more of the numbers that are
   * easy whatever precedes them (far from the reference), and in about one congruent trial in
   * four the prime was the target itself - a repetition, which is another effect.
   * @returns {Array<Object>} Shuffled array of trial objects
   */
  generateTrials: function() {
    const trials = [];
    const ref = this.builderSettings.referenceNumber || 5;
    const trialsPerCondition = this.builderSettings.trialsPerCondition || 12;

    // Numbers excluding reference
    // (each side in a new order for every run)
    const smaller = PTA.shuffleArray(this.data.numbers.filter(n => n < ref));
    const larger = PTA.shuffleArray(this.data.numbers.filter(n => n > ref));

    [[smaller, larger, 'smaller'], [larger, smaller, 'larger']].forEach(([same, other, response]) => {
      if (!same.length || !other.length) return;       // nothing on one side of the reference
      for (let i = 0; i < trialsPerCondition; i++) {
        const place = i % same.length;                 // go round the targets ...
        const round = Math.floor(i / same.length);
        const target = same[place];
        // ... with another number of the same side before each, a different one in every round
        const congruentPrime = same.length > 1
          ? same[(place + 1 + round % (same.length - 1)) % same.length]
          : target;
        trials.push({ prime: congruentPrime, target: target, congruent: true, correctResponse: response });
        trials.push({ prime: other[(place + round) % other.length], target: target,
                      congruent: false, correctResponse: response });
      }
    });

    // Shuffle trials
    for (let i = trials.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [trials[i], trials[j]] = [trials[j], trials[i]];
    }

    return trials;
  },

  /**
   * Start the number priming experiment.
   * Reads mode settings from UI and generates trials.
   */
  start: function() {
    this._brief.watch();
    // Get settings from UI if present
    const modeSelect = document.getElementById('number-priming-mode');
    if (modeSelect) {
      this.builderSettings.mode = modeSelect.value;
      this.builderSettings.primeDuration = this.data.modes[modeSelect.value].primeDuration;
    }

    this.state.trials = this.generateTrials();
    this.state.currentTrial = 0;
    this.state.results = [];

    const setup = document.getElementById('number-priming-setup');
    const trial = document.getElementById('number-priming-trial');
    const results = document.getElementById('number-priming-results');

    if (setup) setup.style.display = 'none';
    if (results) results.classList.remove('active');
    if (trial) trial.classList.add('active');

    const totalTrialsEl = document.getElementById('np-total-trials');
    if (totalTrialsEl) {
      totalTrialsEl.textContent = this.state.trials.length;
    }

    this.state.currentPhase = 'trial';
    this.runTrial();
  },

  /**
   * Run a single trial.
   * Executes sequence: Fixation → Forward Mask → Prime → Backward Mask → Target.
   */
  runTrial: function() {
    if (this.state.currentTrial >= this.state.trials.length) {
      this.showResults();
      return;
    }

    const trial = this.state.trials[this.state.currentTrial];
    const stimulus = document.getElementById('np-stimulus');

    // Update progress
    const currentTrialEl = document.getElementById('np-current-trial');
    if (currentTrialEl) {
      currentTrialEl.textContent = this.state.currentTrial + 1;
    }
    const progressFill = document.getElementById('np-progress-fill');
    if (progressFill) {
      const progress = (this.state.currentTrial / this.state.trials.length) * 100;
      progressFill.style.width = `${progress}%`;
    }

    this.state.awaitingResponse = false;

    // Phase 1: Fixation
    if (stimulus) {
      stimulus.innerHTML = '<span class="np-fixation">+</span>';
    }

    this._after(() => {
      // Phase 2: Forward Mask
      if (stimulus) {
        PTK.showText(stimulus, this.builderSettings.maskChar, 'np-mask');
      }

      this._after(() => {
        // Phase 3: Prime, for whole screen frames (PTK.brief), then Phase 4: Backward Mask
        this._primeRecord = this._brief.show({
          ms: this.builderSettings.primeDuration,
          draw: () => PTK.showText(stimulus, trial.prime, 'np-prime', { display: 'inline-block' }),
          next: () => {
            const mask = PTK.showText(stimulus, this.builderSettings.maskChar, 'np-mask', { display: 'inline-block' });

            this._after(() => {
              // Phase 5: Target
              if (stimulus) {
                PTK.showText(stimulus, trial.target, 'np-target');
              }
              this.state.targetOnset = performance.now();
              this.state.awaitingResponse = true;

              // Set timeout for response
              this.responseTimeout = this._after(() => {
                if (this.state.awaitingResponse) {
                  this.handleTimeout();
                }
              }, this.builderSettings.targetTimeout);

            }, this.builderSettings.backwardMaskDuration);
            return mask;
          }
        });
      }, this.builderSettings.forwardMaskDuration);
    }, this.builderSettings.fixationDuration);
  },

  /**
   * Handle participant response.
   * Records RT, accuracy, and congruency data.
   * @param {string} response - 'smaller' or 'larger'
   */
  handleResponse: function(response) {
    if (!this.state.awaitingResponse) return;

    clearTimeout(this.responseTimeout);
    const rt = performance.now() - this.state.targetOnset;
    const trial = this.state.trials[this.state.currentTrial];
    const correct = response === trial.correctResponse;

    this.state.results.push({
      ...trial,
      rt: rt,
      correct: correct,
      response: response,
      timeout: false,
      mode: this.builderSettings.mode,
      primeDuration: this.builderSettings.primeDuration,
      primeShown: this._brief.onScreen(this._primeRecord)      // what the screen did, beside what was asked
    });

    this.state.awaitingResponse = false;
    this.state.currentTrial++;

    // Show feedback if enabled
    if (this.builderSettings.showFeedback) {
      const stimulus = document.getElementById('np-stimulus');
      const lang = this.builderSettings.language || 'en';
      const feedbackText = this.data.instructions[lang].feedback;

      if (stimulus) {
        if (correct) {
          PTK.showText(stimulus, feedbackText.correct, 'feedback-correct',
            { fontSize: '1.5rem', color: '#4ade80' });
        } else {
          PTK.showText(stimulus, feedbackText.incorrect, 'feedback-incorrect',
            { fontSize: '1.5rem', color: '#ff6b6b' });
        }
      }

      this._after(() => {
        // ITI
        const stimulus = document.getElementById('np-stimulus');
        if (stimulus) stimulus.innerHTML = '';
        this._after(() => this.runTrial(), this.builderSettings.itiDuration);
      }, this.builderSettings.feedbackDuration);
    } else {
      // No feedback, go to ITI directly
      const stimulus = document.getElementById('np-stimulus');
      if (stimulus) stimulus.innerHTML = '';
      this._after(() => this.runTrial(), this.builderSettings.itiDuration);
    }
  },

  /**
   * Handle response timeout.
   * Records trial as timeout and shows feedback if enabled.
   */
  handleTimeout: function() {
    const trial = this.state.trials[this.state.currentTrial];

    this.state.results.push({
      ...trial,
      rt: null,
      correct: false,
      response: null,
      timeout: true,
      mode: this.builderSettings.mode,
      primeDuration: this.builderSettings.primeDuration,
      primeShown: this._brief.onScreen(this._primeRecord)
    });

    this.state.awaitingResponse = false;
    this.state.currentTrial++;

    // Show timeout feedback
    if (this.builderSettings.showFeedback) {
      const stimulus = document.getElementById('np-stimulus');
      const lang = this.builderSettings.language || 'en';
      const feedbackText = this.data.instructions[lang].feedback;

      if (stimulus) {
        PTK.showText(stimulus, feedbackText.timeout, 'feedback-timeout',
          { fontSize: '1.5rem', color: '#fbbf24' });
      }

      this._after(() => {
        const stimulus = document.getElementById('np-stimulus');
        if (stimulus) stimulus.innerHTML = '';
        this._after(() => this.runTrial(), this.builderSettings.itiDuration);
      }, this.builderSettings.feedbackDuration);
    } else {
      this._after(() => this.runTrial(), this.builderSettings.itiDuration);
    }
  },

  /**
   * Handle keyboard events during experiment.
   * Routes configured keys to response handler.
   * @param {KeyboardEvent} e - Keyboard event
   */
  handleKeydown: function(e) {
    const overlay = document.getElementById('number-priming-overlay');
    const trial = document.getElementById('number-priming-trial');

    if (overlay && overlay.classList.contains('active') &&
        trial && trial.classList.contains('active') &&
        this.state.awaitingResponse) {

      const key = e.key.toLowerCase();
      const keySmaller = (this.builderSettings.keySmaller || 'E').toLowerCase();
      const keyLarger = (this.builderSettings.keyLarger || 'I').toLowerCase();

      if (key === keySmaller) {
        e.preventDefault();
        this.handleResponse('smaller');
      } else if (key === keyLarger) {
        e.preventDefault();
        this.handleResponse('larger');
      }
    }
  },

  /**
   * Display results screen with priming effect statistics.
   * Shows congruent vs incongruent RT and accuracy.
   */
  showResults: function() {
    this._clearTimers();
    this.state.currentPhase = 'results';

    const trial = document.getElementById('number-priming-trial');
    const results = document.getElementById('number-priming-results');

    if (trial) trial.classList.remove('active');
    if (results) results.classList.add('active');

    // Calculate statistics
    const validResults = this.state.results.filter(r => !r.timeout && r.correct);
    const congruentResults = validResults.filter(r => r.congruent);
    const incongruentResults = validResults.filter(r => !r.congruent);

    // NULL, not 0, when a condition has no usable trials - otherwise an
    // empty condition subtracts as a real number and the screen reports a
    // full-sized effect nothing measured. See PTA.meanRT.
    const avg = arr => PTA.meanRT(arr);

    const congruentRT = avg(congruentResults);
    const incongruentRT = avg(incongruentResults);
    const primingEffect = PTA.diffOrNull(incongruentRT, congruentRT);

    // Calculate accuracy
    const totalTrials = this.state.results.length;
    const correctTrials = this.state.results.filter(r => r.correct).length;
    const accuracy = Math.round((correctTrials / totalTrials) * 100);

    // Update display
    const congruentRTEl = document.getElementById('np-congruent-rt');
    const incongruentRTEl = document.getElementById('np-incongruent-rt');
    const primingEffectEl = document.getElementById('np-priming-effect');
    const accuracyEl = document.getElementById('np-accuracy');
    const explanationEl = document.getElementById('np-explanation');

    // An em dash for a mean that does not exist, and no colour verdict on it:
    // green-for-positive on a missing effect would be a claim about nothing.
    if (congruentRTEl) congruentRTEl.textContent = PTA.showMean(congruentRT, ' ms');
    if (incongruentRTEl) incongruentRTEl.textContent = PTA.showMean(incongruentRT, ' ms');
    if (primingEffectEl) {
      primingEffectEl.textContent = PTA.showMean(primingEffect, ' ms');
      primingEffectEl.style.color = primingEffect == null ? '#9aa6b2'
                                  : (primingEffect > 0 ? '#4ade80' : '#fbbf24');
    }
    if (accuracyEl) accuracyEl.textContent = accuracy + '%';

    // Was the prime on the screen at all? Said above the numbers in every run.
    const primeCheck = PTK.primeCheck('number-priming-results', this.state.results.map(r => r.primeShown),
      this.builderSettings.primeDuration);

    // Generate explanation
    if (explanationEl) {
      explanationEl.textContent = primeCheck.reading || this.generateExplanation(primingEffect, accuracy);
    }

    // Save results
    this.saveResults();
  },

  /**
   * Generate text explanation of priming results.
   * Interprets effect size in context of masked vs explicit mode.
   * @param {number} primingEffect - RT difference (incongruent - congruent) in ms
   * @param {number} accuracy - Overall accuracy percentage
   * @returns {string} Explanation text
   */
  generateExplanation: function(primingEffect, accuracy) {
    const mode = this.builderSettings.mode === 'masked' ? 'masked (subliminal)' : 'explicit';
    const ref = this.builderSettings.referenceNumber || 5;

    // a condition without one correct answer has no mean, and null would read "reversed ... of nullms" below
    if (primingEffect == null) {
      return 'No priming effect can be reported: one of the two conditions has no correct answers to compare.';
    }
    if (accuracy < 60) {
      return `Your accuracy (${accuracy}%) was below typical levels. This may indicate difficulty with the task or that responses were too fast. The priming effect cannot be reliably interpreted with low accuracy.`;
    }

    if (primingEffect > 30) {
      return `You showed a robust priming effect of ${primingEffect}ms! In the ${mode} condition, you responded faster when the prime and target were on the same side of ${ref} (congruent trials) compared to when they were on opposite sides (incongruent trials). This demonstrates that even briefly presented numbers can influence subsequent number processing.`;
    } else if (primingEffect > 10) {
      return `You showed a moderate priming effect of ${primingEffect}ms in the ${mode} condition. Congruent trials (prime and target both smaller or both larger than ${ref}) were responded to faster than incongruent trials. This is consistent with the classic Dehaene number priming finding.`;
    } else if (primingEffect > 0) {
      return `You showed a small priming effect of ${primingEffect}ms in the ${mode} condition. While the effect is in the expected direction (congruent faster than incongruent), it's smaller than typically observed. This could be due to individual differences or practice effects.`;
    } else if (primingEffect === 0) {
      return `No priming effect was observed (0ms difference). Response times were equal for congruent and incongruent trials in the ${mode} condition.`;
    } else {
      return `You showed a reversed priming effect of ${primingEffect}ms, with incongruent trials being faster than congruent trials. This is unusual and may reflect strategic response patterns or individual differences in number processing.`;
    }
  },

  /**
   * Save results to Supabase database.
   * Includes all trial data with priming mode and timing parameters.
   */
  saveResults: function() {
    // Was `if (!window.PTA || !PTA.supabase) return` - "skipping save" was
    // literally true and silently so. A missing client is the case the rescue
    // path exists for, so it must fall through to saveAllResults, not bail.
    if (!window.PTA || typeof PTA.saveAllResults !== 'function') {
      console.error('NumberPriming: platform core not loaded - results NOT saved', this.state.results);
      return;
    }

    const experimentId = 'number_priming_' + this.builderSettings.mode;
    const participantId = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);

    const dataToSave = this.state.results.map((r, i) => ({
      experiment_id: experimentId,
      participant_id: participantId,
      trial_number: i + 1,
      prime: r.prime,
      target: r.target,
      congruent: r.congruent,
      correct_response: r.correctResponse,
      response: r.response,
      correct: r.correct,
      rt: r.rt ? Math.round(r.rt * 100) / 100 : null,
      timeout: r.timeout,
      priming_mode: r.mode,
      prime_duration: r.primeDuration,
      prime_actual_ms: PTK.shownMs(r.primeShown),
      reference_number: this.builderSettings.referenceNumber,
      experimenter_email: this.experimenterEmail || null,
      user_experiment_id: this.userExperimentId || null
    }));

    // Was: one direct PTA.supabase insert per trial, with the error logged and
    // dropped. Two problems. PTA.supabase is null whenever the Supabase CDN
    // script has not loaded, so line one threw a TypeError and nothing was even
    // attempted; and a failed insert was a console line, so the run was lost in
    // silence. One batch through the shared helper fixes both: it checks for a
    // client first, and a failure now reaches the rescue path (local copy,
    // visible warning, download button) instead of the console.
    PTA.saveAllResults('experiment_results', dataToSave, {
      experimentName: 'Number Priming',
      host: document.getElementById('number-priming-results')
    }).then(res => {
      if (!res.error) console.log('NumberPriming: Saved', dataToSave.length, 'trials');
    });
  },

  /**
   * Export results to CSV file.
   * Includes trial, prime, target, congruency, response, RT, and mode.
   */
  exportCSV: function() {
    if (!this.state.results.length) {
      alert('No results to export');
      return;
    }

    const headers = ['Trial', 'Prime', 'Target', 'Congruent', 'Correct Response', 'Response', 'Correct', 'RT (ms)', 'Timeout', 'Mode', 'Prime Duration', 'Prime on Screen (ms)'];
    const rows = this.state.results.map((r, i) => [
      i + 1,
      r.prime,
      r.target,
      r.congruent ? 'Yes' : 'No',
      r.correctResponse,
      r.response || 'N/A',
      r.correct ? 'Yes' : 'No',
      r.rt ? Math.round(r.rt) : 'N/A',
      r.timeout ? 'Yes' : 'No',
      r.mode,
      r.primeDuration,
      PTK.shownMs(r.primeShown)
    ]);

    const csvContent = [headers, ...rows].map(row => row.map(PTA.csvCell).join(',')).join('\n');
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `number_priming_results_${new Date().toISOString().slice(0, 10)}.csv`;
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
      ['Trial', 'Prime', 'Target', 'Congruent', 'Correct Response', 'Response', 'Correct', 'RT (ms)', 'Timeout', 'Mode', 'Prime Duration', 'Prime on Screen (ms)'],
      ...this.state.results.map((r, i) => [
        i + 1,
        r.prime,
        r.target,
        r.congruent ? 'Yes' : 'No',
        r.correctResponse,
        r.response || 'N/A',
        r.correct ? 'Yes' : 'No',
        r.rt ? Math.round(r.rt) : 'N/A',
        r.timeout ? 'Yes' : 'No',
        r.mode,
        r.primeDuration,
        PTK.shownMs(r.primeShown)
      ])
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rawData);
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    XLSX.writeFile(wb, `number_priming_results_${new Date().toISOString().slice(0, 10)}.xlsx`);
  },

  /** @type {number} Current index for cycling preview display */
  previewIndex: 0,
  /** @type {number|null} Interval ID for preview cycling */
  previewInterval: null,

  /**
   * Open Template Builder overlay.
   * Initializes UI with current settings and starts preview cycle.
   */
  openBuilder: function() {
    const overlay = document.getElementById('number-priming-builder-overlay');
    if (overlay) {
      overlay.classList.add('active');
      this.initBuilderUI();
      this.startPreviewCycle();
    }
  },

  /**
   * Close Template Builder overlay and stop preview cycling.
   */
  closeBuilder: function() {
    const overlay = document.getElementById('number-priming-builder-overlay');
    if (overlay) {
      overlay.classList.remove('active');
    }
    this.stopPreviewCycle();
  },

  /**
   * Initialize builder UI with current settings values.
   */
  initBuilderUI: function() {
    // Set form values from builderSettings
    const modeEl = document.getElementById('builder-np-mode');
    const primeDurEl = document.getElementById('builder-np-prime-duration');
    const fwMaskEl = document.getElementById('builder-np-forward-mask');
    const bwMaskEl = document.getElementById('builder-np-backward-mask');
    const fixationEl = document.getElementById('builder-np-fixation');
    const timeoutEl = document.getElementById('builder-np-timeout');
    const feedbackEl = document.getElementById('builder-np-feedback-duration');
    const itiEl = document.getElementById('builder-np-iti');
    const trialsEl = document.getElementById('builder-np-trials');
    const showFeedbackEl = document.getElementById('builder-np-show-feedback');
    const langEl = document.getElementById('builder-np-language');
    const keySmallerEl = document.getElementById('builder-np-key-smaller');
    const keyLargerEl = document.getElementById('builder-np-key-larger');
    const refNumEl = document.getElementById('builder-np-reference');
    const maskCharEl = document.getElementById('builder-np-mask-char');

    if (modeEl) modeEl.value = this.builderSettings.mode;
    if (primeDurEl) primeDurEl.value = this.builderSettings.primeDuration;
    if (fwMaskEl) fwMaskEl.value = this.builderSettings.forwardMaskDuration;
    if (bwMaskEl) bwMaskEl.value = this.builderSettings.backwardMaskDuration;
    if (fixationEl) fixationEl.value = this.builderSettings.fixationDuration;
    if (timeoutEl) timeoutEl.value = this.builderSettings.targetTimeout;
    if (feedbackEl) feedbackEl.value = this.builderSettings.feedbackDuration;
    if (itiEl) itiEl.value = this.builderSettings.itiDuration;
    if (trialsEl) trialsEl.value = this.builderSettings.trialsPerCondition;
    if (showFeedbackEl) showFeedbackEl.checked = this.builderSettings.showFeedback;
    if (langEl) langEl.value = this.builderSettings.language;
    if (keySmallerEl) keySmallerEl.value = this.builderSettings.keySmaller;
    if (keyLargerEl) keyLargerEl.value = this.builderSettings.keyLarger;
    if (refNumEl) refNumEl.value = this.builderSettings.referenceNumber;
    if (maskCharEl) maskCharEl.value = this.builderSettings.maskChar;

    this.updateBuilderPreview();
  },

  /**
   * Read current values from builder UI and update settings.
   * Auto-adjusts prime duration based on masked/explicit mode.
   */
  updateBuilderSettings: function() {
    const modeEl = document.getElementById('builder-np-mode');
    const primeDurEl = document.getElementById('builder-np-prime-duration');
    const fwMaskEl = document.getElementById('builder-np-forward-mask');
    const bwMaskEl = document.getElementById('builder-np-backward-mask');
    const fixationEl = document.getElementById('builder-np-fixation');
    const timeoutEl = document.getElementById('builder-np-timeout');
    const feedbackEl = document.getElementById('builder-np-feedback-duration');
    const itiEl = document.getElementById('builder-np-iti');
    const trialsEl = document.getElementById('builder-np-trials');
    const showFeedbackEl = document.getElementById('builder-np-show-feedback');
    const langEl = document.getElementById('builder-np-language');
    const keySmallerEl = document.getElementById('builder-np-key-smaller');
    const keyLargerEl = document.getElementById('builder-np-key-larger');
    const refNumEl = document.getElementById('builder-np-reference');
    const maskCharEl = document.getElementById('builder-np-mask-char');

    if (modeEl) {
      // Apply the preset ONLY when the mode has actually changed.
      //
      // index.html wires onchange="NumberPriming.updateBuilderSettings()" on
      // every field in this builder, so this function runs whenever ANY of them
      // changes. The preset was unconditional: type 60 into Prime Duration,
      // leave the field, and this branch immediately wrote 43 back into it -
      // and the line below then read 43 out again. The input was, in practice,
      // impossible to change, and nothing said why.
      //
      // Prime duration is the whole difference between masked and explicit
      // priming, so silently pinning it to a preset removes the one setting a
      // student most needs to vary.
      // Deliberately NOT on the first call either: the field is already
      // populated from builderSettings when the builder renders, and applying
      // the preset then would clobber a duration the experimenter had set
      // earlier in the session. A preset belongs to the act of switching mode.
      const modeChanged = this._lastMode !== undefined && this._lastMode !== modeEl.value;
      this._lastMode = modeEl.value;
      this.builderSettings.mode = modeEl.value;

      if (modeChanged && primeDurEl) {
        if (modeEl.value === 'masked') {
          this.builderSettings.primeDuration = 43;
          primeDurEl.value = 43;
        } else if (modeEl.value === 'explicit') {
          this.builderSettings.primeDuration = 200;
          primeDurEl.value = 200;
        }
      }
    }
    if (primeDurEl) this.builderSettings.primeDuration = parseInt(primeDurEl.value) || 43;
    if (fwMaskEl) this.builderSettings.forwardMaskDuration = parseInt(fwMaskEl.value) || 71;
    if (bwMaskEl) this.builderSettings.backwardMaskDuration = parseInt(bwMaskEl.value) || 71;
    if (fixationEl) this.builderSettings.fixationDuration = parseInt(fixationEl.value) || 500;
    if (timeoutEl) this.builderSettings.targetTimeout = parseInt(timeoutEl.value) || 2000;
    if (feedbackEl) this.builderSettings.feedbackDuration = parseInt(feedbackEl.value) || 300;
    if (itiEl) this.builderSettings.itiDuration = parseInt(itiEl.value) || 1000;
    if (trialsEl) this.builderSettings.trialsPerCondition = parseInt(trialsEl.value) || 12;
    if (showFeedbackEl) this.builderSettings.showFeedback = showFeedbackEl.checked;
    if (langEl) this.builderSettings.language = langEl.value;
    if (keySmallerEl) this.builderSettings.keySmaller = keySmallerEl.value.toUpperCase();
    if (keyLargerEl) this.builderSettings.keyLarger = keyLargerEl.value.toUpperCase();
    if (refNumEl) this.builderSettings.referenceNumber = parseInt(refNumEl.value) || 5;
    if (maskCharEl) this.builderSettings.maskChar = maskCharEl.value || '####';

    this.updateBuilderPreview();
  },

  /**
   * Update preview display with current number and mask.
   */
  updateBuilderPreview: function() {
    const previewNumber = document.getElementById('np-preview-number');
    const previewMask = document.getElementById('np-preview-mask');

    if (previewNumber) {
      const numbers = [1, 2, 3, 4, 6, 7, 8, 9];
      previewNumber.textContent = numbers[this.previewIndex % numbers.length];
    }
    if (previewMask) {
      previewMask.textContent = this.builderSettings.maskChar;
    }
  },

  /**
   * Start cycling through numbers in preview display.
   * Updates every 1.5 seconds.
   */
  startPreviewCycle: function() {
    this.updateBuilderPreview();
    this.previewInterval = setInterval(() => {
      this.previewIndex++;
      this.updateBuilderPreview();
    }, 1500);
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
   * Preview experiment from builder with current settings.
   * Sets flag to return to builder after preview.
   */
  previewFromBuilder: function() {
    this.updateBuilderSettings();
    this.state.openedFromBuilder = true;
    this.closeBuilder();
    this.open();
  },

  /**
   * Generate unique experiment ID with timestamp.
   */
  generateExperimentId: function() {
    const el = document.getElementById('npExperimentId');
    if (el) {
      el.value = 'np_' + Date.now().toString(36);
      el.style.borderColor = 'rgba(74, 222, 128, 0.7)';
    }
  },

  /**
   * Test Supabase database connection.
   * Updates status indicator in builder UI.
   * @async
   */
  testConnection: async function() {
    const statusEl = document.getElementById('np-connection-status');
    const statusText = statusEl ? statusEl.querySelector('.status-text') : null;

    // Was: report "Connected" whenever PTA.supabase was truthy. That object
    // exists as soon as the CDN script loads and proves nothing about whether
    // the database answers. PTA.paintConnectionStatus issues a real query.
    if (window.PTA && PTA.paintConnectionStatus) {
      await PTA.paintConnectionStatus(statusEl, statusText);
    } else if (statusText) {
      if (statusEl) statusEl.classList.add('error');
      statusText.innerHTML = '<strong>Not connected</strong> - the platform core script ' +
        'did not load, so nothing can be saved.';
    }
  },

  /**
   * Generate shareable participant link with embedded configuration.
   * Encodes all experiment settings in Base64 URL parameter.
   */
  generateLink: function() {
    this.updateBuilderSettings();

    const emailEl = document.getElementById('npExperimenterEmail');
    const expIdEl = document.getElementById('npExperimentId');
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

    const config = {
      template: 'number-priming',
      mode: this.builderSettings.mode,
      primeDuration: this.builderSettings.primeDuration,
      forwardMaskDuration: this.builderSettings.forwardMaskDuration,
      backwardMaskDuration: this.builderSettings.backwardMaskDuration,
      fixationDuration: this.builderSettings.fixationDuration,
      targetTimeout: this.builderSettings.targetTimeout,
      feedbackDuration: this.builderSettings.feedbackDuration,
      itiDuration: this.builderSettings.itiDuration,
      trialsPerCondition: this.builderSettings.trialsPerCondition,
      showFeedback: this.builderSettings.showFeedback,
      language: this.builderSettings.language,
      keySmaller: this.builderSettings.keySmaller,
      keyLarger: this.builderSettings.keyLarger,
      referenceNumber: this.builderSettings.referenceNumber,
      maskChar: this.builderSettings.maskChar,
      experimenterEmail: email,
      userExperimentId: expId
    };

    try {
      const configStr = btoa(unescape(encodeURIComponent(JSON.stringify(config))));
      // encodeURIComponent: base64 contains '+', and a raw '+' in a query
      // string decodes as a SPACE, which corrupts the payload and makes the
      // link silently dead. Verified. Old links are unaffected.
      const link = window.location.href.split('?')[0] + '?exp=' + encodeURIComponent(configStr);

      // Show modal with link
      const modal = document.createElement('div');
      modal.id = 'np-link-modal';
      modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0, 0, 0, 0.9); z-index: 2000;
        display: flex; justify-content: center; align-items: center;
      `;

      const modalContent = document.createElement('div');
      modalContent.style.cssText = `
        background: rgba(17, 24, 39, 0.95); border: 1px solid rgba(255, 77, 184, 0.3);
        border-radius: 20px; padding: 40px; max-width: 650px; text-align: center;
      `;

      const title = document.createElement('h2');
      title.style.cssText = 'color: #ffffff; margin-bottom: 20px;';
      title.textContent = 'Your Experiment Link is Ready!';

      const subtitle = document.createElement('p');
      subtitle.style.cssText = 'color: #9aa6b2; margin-bottom: 10px;';
      subtitle.textContent = 'Send this link to your participants:';

      const linkInput = document.createElement('input');
      linkInput.type = 'text';
      linkInput.value = link;
      linkInput.readOnly = true;
      linkInput.style.cssText = `
        width: 100%; padding: 15px; background: rgba(0,0,0,0.3);
        border: 1px solid rgba(255,255,255,0.2); border-radius: 8px;
        color: #ffffff; font-size: 0.85rem; margin-bottom: 20px;
      `;

      const buttonContainer = document.createElement('div');
      buttonContainer.style.cssText = 'display: flex; gap: 15px; justify-content: center;';

      const copyBtn = document.createElement('button');
      copyBtn.textContent = 'Copy Link';
      copyBtn.style.cssText = `
        background: linear-gradient(135deg, #667eea, #764ba2); border: none;
        color: white; padding: 12px 25px; border-radius: 8px; cursor: pointer;
      `;
      copyBtn.onclick = function() {
        navigator.clipboard.writeText(link).then(() => alert('Link copied!'));
      };

      const closeBtn = document.createElement('button');
      closeBtn.textContent = 'Close';
      closeBtn.style.cssText = `
        background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);
        color: white; padding: 12px 25px; border-radius: 8px; cursor: pointer;
      `;
      closeBtn.onclick = function() {
        modal.remove();
      };

      buttonContainer.appendChild(copyBtn);
      buttonContainer.appendChild(closeBtn);
      modalContent.appendChild(title);
      modalContent.appendChild(subtitle);
      modalContent.appendChild(linkInput);
      modalContent.appendChild(buttonContainer);
      modal.appendChild(modalContent);
      document.body.appendChild(modal);

      console.log('Number Priming link generated:', link);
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
        if (config.template === 'number-priming') {
          this.isParticipantMode = true;
          this.experimenterEmail = config.experimenterEmail || '';
          this.userExperimentId = config.userExperimentId || '';

          // Apply all settings from config
          this.builderSettings = {
            mode: config.mode || 'masked',
            primeDuration: config.primeDuration || 43,
            forwardMaskDuration: config.forwardMaskDuration || 71,
            backwardMaskDuration: config.backwardMaskDuration || 71,
            fixationDuration: config.fixationDuration || 500,
            targetTimeout: config.targetTimeout || 2000,
            feedbackDuration: config.feedbackDuration || 300,
            itiDuration: config.itiDuration || 1000,
            trialsPerCondition: config.trialsPerCondition || 12,
            showFeedback: config.showFeedback !== undefined ? config.showFeedback : true,
            language: config.language || 'en',
            keySmaller: config.keySmaller || 'E',
            keyLarger: config.keyLarger || 'I',
            referenceNumber: config.referenceNumber || 5,
            maskChar: config.maskChar || '####'
          };

          // Hide main layout for participants
          const layout = document.querySelector('.layout');
          if (layout) layout.style.display = 'none';

          // Open experiment directly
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
  NumberPriming.init();
});

console.log('NumberPriming module loaded');
