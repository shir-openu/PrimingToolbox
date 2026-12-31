/*
 * PREVIOUS VERSIONS ON GITHUB, newest first. Every change to this file adds a
 * line here, so any earlier state can be recovered if something goes wrong.
 *
 *   before Danit, the guide who speaks, 2026-12-31
 *   https://github.com/shir-openu/PrimingToolbox/blob/3fcf604/js/stroop.js
 *
 *   before preview and participant runs used the four Stroop builder settings, 2026-12-30
 *   https://github.com/shir-openu/PrimingToolbox/blob/16182f7/js/stroop.js
 *
 *   before the results said how many mistakes there were, and the closing screen whether the answers were saved, 2026-12-30
 *   https://github.com/shir-openu/PrimingToolbox/blob/acbbb26/js/stroop.js
 *
 *   before it could run in one language, and before every colour word came equally often in the
 *   incongruent trials with any number of colours, 2026-12-28
 *   https://github.com/shir-openu/PrimingToolbox/blob/3663dc5/js/stroop.js
 *
 *   before the builder examples were escaped like the rest of the file, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/9ae50da/js/stroop.js
 *
 *   before the CSV cells were escaped, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/da8061a/js/stroop.js
 *
 *   before the ABCD footnotes and the template-editing fixes, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/68bddb7/js/stroop.js
 *
 *   before a failed database save stopped being a console line, 2026-08-12
 *   https://github.com/shir-openu/PrimingToolbox/blob/934c0b5/js/stroop.js
 *
 *   before this paradigm carried the ABCD panel on its setup screen, 2026-08-11
 *   https://github.com/shir-openu/PrimingToolbox/blob/e090bd3/js/stroop.js
 */
/**
 * =====================================================
 * PrimingToolbox - Stroop Language Dominance Module
 * =====================================================
 *
 * Bilingual Stroop experiment with language dominance analysis.
 * Based on V30 - Full implementation.
 *
 * Features:
 * - 8 language support (EN, HE, ES, FR, DE, RU, AR, ZH)
 * - 48 trials: 2 languages x 4 colors x 2 congruency x 3 reps
 * - Automatic language dominance calculation
 * - Template Builder for experiment customization
 * - Supabase data collection
 * - Export to CSV/Excel
 *
 * ABCD Framework mapping:
 * - A (Prime): Word semantic content (color name)
 * - B (Target): Ink color (visual property)
 * - C (Baseline): Congruent trials (word matches ink)
 * - D (Measured): Incongruent trials (word differs from ink)
 * - Stroop Effect = RT(Incongruent) - RT(Congruent)
 *
 * @module Stroop
 * @version 1.0
 * @requires PTA (core.js)
 * =====================================================
 */

/**
 * Stroop namespace - global experiment controller.
 * @namespace Stroop
 */
window.Stroop = {
  /**
   * This experiment, described in the ABCD framework. Rendered on the setup
   * screen by PTK.injectAbcd (js/paradigm_kit_fab.js) so it matches the panel
   * every other paradigm on the platform shows.
   */
  abcdSpec: {
    accent: '#ff9b1e',
    articleAnchor: '#s2',
    abcd: {
      A: 'The colour word itself - the meaning you are told to ignore (the word RED).',
      B: 'The ink colour the word is printed in, which is what you must name.',
      C: 'Naming speed when the word names the same colour as the ink.',
      D: 'Naming speed when the word names a different colour.'
    },
    characteristics: {
      association: 'Word meaning and ink colour are drawn from the same set of colour concepts, so they can agree or conflict.',
      secondariness: 'You are told to ignore the word, and the ink can be named without reading it. You read it anyway - that is the finding.',
      modulation: 'A conflicting word slows naming and raises errors relative to an agreeing one.'
    },
    boundaryNote: 'This task runs only congruent and incongruent trials, so what it compares is two primed conditions rather than a primed one against a neutral baseline C. Note 2 says how to add the neutral condition, and what you get by doing it.',
    footnotes: [
      {
        title: 'Is Stroop priming?',
        text: 'Stroop did not call it that - his 1935 paper is titled "Studies of interference in serial verbal reactions", and the term priming was not yet in use. Others applied it later, and the literature since treats this squarely inside the priming family: there is an explicit masked Stroop priming literature, and the response-priming tradition covers costs as readily as benefits. Under the three characteristics the direction of the effect is not what decides the question; association, secondariness and modulation are all satisfied here.'
      },
      {
        title: 'Adding the neutral baseline.',
        text: 'The classic neutral condition is a colour-neutral word (LOT, TABLE) or a row of Xs. With it you can separate the two halves of the effect that congruent-versus-incongruent alone confounds: facilitation is neutral minus congruent, interference is incongruent minus neutral. They are not the same size - interference is much the larger, and facilitation is small and sometimes absent - so reporting a single difference score hides which one moved. The choice of neutral matters too: Xs give a larger interference estimate than unrelated words, by as much as 65 ms (MacLeod, 1991). Add it in the Template Builder as a third word set.'
      }
    ]
  },


  /**
   * Color and language configuration data.
   * Contains hex colors, response keys, and word translations.
   * @type {Object}
   */
  data: {
    colors: {
      red: { hex: '#ff4444', keys: ['r'] },
      green: { hex: '#44ff44', keys: ['g'] },
      blue: { hex: '#4444ff', keys: ['b'] },
      yellow: { hex: '#ffff44', keys: ['y'] }
    },
    words: {
      en: { red: 'RED', green: 'GREEN', blue: 'BLUE', yellow: 'YELLOW' },
      he: { red: 'אדום', green: 'ירוק', blue: 'כחול', yellow: 'צהוב' },
      es: { red: 'ROJO', green: 'VERDE', blue: 'AZUL', yellow: 'AMARILLO' },
      fr: { red: 'ROUGE', green: 'VERT', blue: 'BLEU', yellow: 'JAUNE' },
      de: { red: 'ROT', green: 'GRUN', blue: 'BLAU', yellow: 'GELB' },
      ru: { red: 'КРАСНЫЙ', green: 'ЗЕЛЁНЫЙ', blue: 'СИНИЙ', yellow: 'ЖЁЛТЫЙ' },
      ar: { red: 'أحمر', green: 'أخضر', blue: 'أزرق', yellow: 'أصفر' },
      zh: { red: '红色', green: '绿色', blue: '蓝色', yellow: '黄色' }
    },
    languageNames: {
      en: 'English',
      he: 'Hebrew',
      es: 'Spanish',
      fr: 'French',
      de: 'German',
      ru: 'Russian',
      ar: 'Arabic',
      zh: 'Chinese'
    }
  },

  /**
   * Experiment state object.
   * Tracks languages, trials, results, and UI state.
   * @type {Object}
   */
  state: {
    lang1: 'en',
    lang2: 'he',
    trials: [],
    currentTrial: 0,
    results: [],
    stimulusOnset: 0,
    awaitingResponse: false,
    openedFromBuilder: false
  },

  /**
   * Template Builder stimulus configuration.
   * Default 4 colors; can be customized via builder.
   * @type {Array<Object>}
   */
  builderStimuli: [
    { id: 'red', color: '#ff4444', wordLang1: 'RED', wordLang2: 'אדום', key: 'R' },
    { id: 'green', color: '#44ff44', wordLang1: 'GREEN', wordLang2: 'ירוק', key: 'G' },
    { id: 'blue', color: '#4444ff', wordLang1: 'BLUE', wordLang2: 'כחול', key: 'B' },
    { id: 'yellow', color: '#ffff44', wordLang1: 'YELLOW', wordLang2: 'צהוב', key: 'Y' }
  ],

  /** @type {string} Experimenter email for data attribution */
  experimenterEmail: '',
  userExperimentId: '',
  isParticipantMode: false,

  /**
   * Initialize Stroop module.
   * Sets up keyboard event listener.
   */
  init: function() {
    if (this._initDone) return;          // was unguarded: every call bound another keydown listener
    this._initDone = true;
    this.runSettings = this.settingsForRun();
    // Set up keyboard listener
    document.addEventListener('keydown', this.handleKeydown.bind(this));
    // Installs _after()/_clearTimers(). close() previously set awaitingResponse
    // false but cancelled neither the 500 ms stimulus timer nor the 300 ms
    // feedback timer, so the chain reached showResults() and saveResults() with
    // the overlay already shut - writing rows for a run the participant had
    // abandoned.
    PTK.timers(this);
    this._builtInWords = JSON.parse(JSON.stringify(this.data.words));      // a link or a preview replaces data.words
    console.log('Stroop module initialized');
  },

  /**
   * Open Stroop experiment overlay.
   * Shows setup screen, renders response keys.
   */
  open: function(settings) {
    this.runSettings = this.settingsForRun(settings);
    document.getElementById('stroop-overlay').classList.add('active');
    document.getElementById('stroop-setup').style.display = 'block';
    document.getElementById('stroop-trial').classList.remove('active');
    document.getElementById('stroop-results').classList.remove('active');
    this.renderResponseKeys();
    if (window.PTK) PTK.injectAbcd('stroop-setup', this.abcdSpec);
    this.describeSetup();
  },

  /**
   * Close Stroop overlay.
   * Returns to builder or shows thank-you if participant mode.
   */
  close: function() {
    this._clearTimers();
    document.getElementById('stroop-overlay').classList.remove('active');
    this.state.awaitingResponse = false;

    if (this.state.openedFromBuilder) {
      this.state.openedFromBuilder = false;
      this.openBuilder();
    } else if (this.isParticipantMode) {
      this.showThankYou();
    }
  },

  /**
   * Display thank-you modal for participants.
   * Clears URL parameters and shows completion message.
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
   * Render response key hints in UI.
   * Creates clickable key indicators for each color.
   */
  renderResponseKeys: function() {
    const container = document.getElementById('stroop-keys-container');
    if (!container) return;

    container.innerHTML = '';
    const colors = Object.keys(this.data.colors);

    colors.forEach(colorId => {
      const colorData = this.data.colors[colorId];
      const key = colorData.keys[0].toUpperCase();
      const hex = colorData.hex;
      const label = colorId.toUpperCase();

      // Same reason as the stimulus above: key, label and hex are all
      // config-derived and reachable from a participant link.
      const keyHint = document.createElement('div');
      keyHint.className = 'key-hint';
      keyHint.style.cursor = 'pointer';
      const keySpan = document.createElement('span');
      keySpan.className = 'key';
      keySpan.textContent = key;
      const labelSpan = document.createElement('span');
      labelSpan.className = 'label';
      labelSpan.style.color = hex;
      labelSpan.textContent = label;
      keyHint.appendChild(keySpan);
      keyHint.appendChild(document.createTextNode(' '));
      keyHint.appendChild(labelSpan);

      keyHint.addEventListener('click', () => {
        if (document.getElementById('stroop-trial').classList.contains('active')) {
          this.handleResponse(key.toLowerCase());
        }
      });

      container.appendChild(keyHint);
    });
  },

  /** The languages of this run: one when the second is "none". */
  languages: function() {
    return this.state.lang2 === 'none' ? [this.state.lang1] : [this.state.lang1, this.state.lang2];
  },

  /**
   * Choose the languages, as ?open=stroop&languages=en or languages=en,es does.
   * @param {string} first
   * @param {string} [second='none']
   */
  setLanguages: function(first, second) {
    [['language1', first], ['language2', second || 'none']].forEach(([id, code]) => {
      const menu = document.getElementById(id);
      if (Array.from(menu.options).some(o => o.value === code)) menu.value = code;
    });
    this.describeSetup();
  },

  /** The first screen speaks of dominance only when there are two languages to compare. */
  describeSetup: function() {
    const one = document.getElementById('language2').value === 'none';
    const setup = document.getElementById('stroop-setup');
    setup.querySelector('h2').textContent = this.runSettings.title || (one ? 'Stroop Test' : 'Stroop Language Dominance Test');
    setup.querySelector('.subtitle').textContent = one
      ? 'Name the color of the ink. The word itself gets in the way.'
      : 'Experience being a participant - discover which language you process faster';
  },

  /**
   * In the builder: a word that is still the built-in one follows its language. Choosing Spanish used to
   * leave the Hebrew words in the table, and in the experiment. Words somebody typed are left alone.
   */
  builderLanguagesChanged: function() {
    const builtIn = this._builtInWords;
    const chosen = [document.getElementById('builder-lang1').value, document.getElementById('builder-lang2').value];
    this.builderStimuli.forEach(stim => {
      ['wordLang1', 'wordLang2'].forEach((field, i) => {
        const mine = Object.keys(builtIn).map(l => builtIn[l][stim.id]).filter(Boolean);
        if (chosen[i] === 'none' || !mine.length) return;
        if (!stim[field] || mine.indexOf(stim[field]) !== -1) stim[field] = builtIn[chosen[i]][stim.id];
      });
    });
    this.renderStimulusTable();
  },

  /**
   * Generate randomized trial list.
   * The default makes 48 trials: 2 languages x 4 colors x 2 congruency x 3 reps.
   * @returns {Array} Shuffled array of trial objects
   */
  generateTrials: function() {
    const trials = [];
    const colors = Object.keys(this.data.colors);
    const languages = this.languages();
    const reps = this.runSettings.trialsPerCondition * (languages.length === 1 ? 2 : 1);

    // One language doubles the number of repetitions so the total stays the same.
    languages.forEach(lang => {
      colors.forEach(inkColor => {
        // Congruent: word matches ink
        for (let i = 0; i < reps; i++) {
          trials.push({
            language: lang,
            inkColor: inkColor,
            wordMeaning: inkColor,
            congruent: true
          });
        }
        // Incongruent: word differs from ink
        const place = colors.indexOf(inkColor);
        for (let i = 0; i < reps; i++) {
          const wordMeaning = colors[(place + 1 + i % (colors.length - 1)) % colors.length];
          trials.push({
            language: lang,
            inkColor: inkColor,
            wordMeaning: wordMeaning,
            congruent: false
          });
        }
      });
    });

    // Shuffle
    for (let i = trials.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [trials[i], trials[j]] = [trials[j], trials[i]];
    }

    return trials;
  },

  /**
   * Start experiment after language selection.
   * Validates languages, generates trials, shows trial screen.
   */
  start: function() {
    this.state.lang1 = document.getElementById('language1').value;
    this.state.lang2 = document.getElementById('language2').value;

    if (this.state.lang1 === this.state.lang2) {
      alert('Please select two different languages.');
      return;
    }

    this.state.trials = this.generateTrials();
    this.state.currentTrial = 0;
    this.state.results = [];

    document.getElementById('stroop-setup').style.display = 'none';
    document.getElementById('stroop-results').classList.remove('active');
    document.getElementById('stroop-trial').classList.add('active');
    document.getElementById('total-trials').textContent = this.state.trials.length;
    document.getElementById('stroop-overlay').focus();

    this.runTrial();
  },

  /**
   * Execute current trial.
   * Shows fixation, then stimulus. Records onset time.
   */
  runTrial: function() {
    if (this.state.currentTrial >= this.state.trials.length) {
      this.showResults();
      return;
    }

    const trial = this.state.trials[this.state.currentTrial];
    const stimulus = document.getElementById('stroop-stimulus');

    document.getElementById('current-trial').textContent = this.state.currentTrial + 1;
    const progress = ((this.state.currentTrial) / this.state.trials.length) * 100;
    document.getElementById('progress-fill').style.width = `${progress}%`;

    // Show fixation
    stimulus.innerHTML = '<span class="stroop-fixation">+</span>';
    this.state.awaitingResponse = false;

    // After fixation, show stimulus
    this._after(() => {
      const word = this.data.words[trial.language][trial.wordMeaning];
      const color = this.data.colors[trial.inkColor].hex;
      const dir = (trial.language === 'he' || trial.language === 'ar') ? 'rtl' : 'ltr';

      // FIXED 2026-08-10. This was a template literal written into innerHTML.
      // Both `word` and `color` come from this.data, which checkUrlConfig
      // overwrites WHOLESALE from the ?exp= participant link - so a crafted
      // link could inject arbitrary HTML and script into a page that holds the
      // Supabase key. Built with DOM APIs instead: textContent never parses
      // HTML, and assigning to style.color silently drops an invalid value
      // rather than letting it escape the attribute.
      const span = document.createElement('span');
      span.style.color = color;
      span.style.direction = dir;
      span.textContent = word;
      stimulus.textContent = '';
      stimulus.appendChild(span);
      this.state.stimulusOnset = performance.now();
      this.state.awaitingResponse = true;
    }, this.runSettings.fixation);
  },

  /**
   * Process participant response.
   * Calculates RT, checks correctness, shows feedback.
   * @param {string} key - Pressed key (r/g/b/y)
   */
  handleResponse: function(key) {
    if (!this.state.awaitingResponse) return;

    const rt = performance.now() - this.state.stimulusOnset;
    const trial = this.state.trials[this.state.currentTrial];

    // FIXED 2026-08-10. This was `trial.inkColor[0]` - the first LETTER of the
    // colour id - rather than the key that colour is actually configured with.
    // With the built-in colours the two happen to coincide ('red' -> 'r'), which
    // is why it went unnoticed; but any Stroop built in the Template Builder or
    // arriving on a participant link with custom keys was scored against the
    // wrong key, so accuracy and every RT split derived from it were wrong.
    const colorData = this.data.colors[trial.inkColor];
    const correctKey = (colorData && colorData.keys && colorData.keys.length)
      ? String(colorData.keys[0]).toLowerCase()
      : String(trial.inkColor).charAt(0).toLowerCase();
    const correct = key.toLowerCase() === correctKey;

    this.state.results.push({
      ...trial,
      rt: rt,
      correct: correct,
      response: key
    });

    this.state.awaitingResponse = false;
    this.state.currentTrial++;

    if (!this.runSettings.showFeedback) {
      this.runTrial();
      return;
    }

    // Brief feedback
    const stimulus = document.getElementById('stroop-stimulus');
    if (correct) {
      stimulus.innerHTML = '<span class="feedback-correct" style="font-size: 2rem;">Correct</span>';
    } else {
      stimulus.innerHTML = '<span class="feedback-incorrect" style="font-size: 2rem;">Incorrect</span>';
    }

    this._after(() => this.runTrial(), 300);
  },

  /**
   * Keyboard event handler.
   * Filters for valid response keys when trial active.
   * @param {KeyboardEvent} e - Keyboard event
   */
  handleKeydown: function(e) {
    const overlay = document.getElementById('stroop-overlay');
    const trial = document.getElementById('stroop-trial');

    if (overlay && overlay.classList.contains('active') && trial && trial.classList.contains('active')) {
      // FIXED 2026-08-10. This was hard-coded to ['r','g','b','y'], so a Stroop
      // with custom colours or custom keys could not be answered by keyboard at
      // all - the participant could only click. The list now follows the live
      // configuration, which is the same set the on-screen legend is drawn from.
      const validKeys = Object.keys(this.data.colors).map(function (id) {
        const c = this.data.colors[id];
        return (c && c.keys && c.keys.length) ? String(c.keys[0]).toLowerCase() : String(id).charAt(0).toLowerCase();
      }, this);
      const key = e.key.toLowerCase();
      if (validKeys.indexOf(key) !== -1) {
        e.preventDefault();
        this.handleResponse(key);
      }
    }
  },

  /**
   * Calculate and display experiment results.
   * Computes Stroop effect for each language, determines dominance.
   */
  showResults: function() {
    document.getElementById('stroop-trial').classList.remove('active');
    document.getElementById('stroop-results').classList.add('active');

    const correctResults = this.state.results.filter(r => r.correct);
    const lang1Results = correctResults.filter(r => r.language === this.state.lang1);
    const lang2Results = correctResults.filter(r => r.language === this.state.lang2);

    const lang1Congruent = lang1Results.filter(r => r.congruent);
    const lang1Incongruent = lang1Results.filter(r => !r.congruent);
    const lang2Congruent = lang2Results.filter(r => r.congruent);
    const lang2Incongruent = lang2Results.filter(r => !r.congruent);

    // NULL, not 0, when a condition has no usable trials - otherwise an
    // empty condition subtracts as a real number and the screen reports a
    // full-sized effect nothing measured. See PTA.meanRT.
    const avg = arr => PTA.meanRT(arr);

    const lang1AvgRT = avg(lang1Results);
    const lang2AvgRT = avg(lang2Results);
    // A language with no usable congruent OR incongruent trials has no Stroop
    // effect to report. It used to produce one anyway, by treating the missing
    // side as 0 ms - which then fed the language-dominance comparison, so one
    // empty cell could decide which language the platform called dominant.
    const stroop1 = PTA.diffOrNull(avg(lang1Incongruent), avg(lang1Congruent));
    const stroop2 = PTA.diffOrNull(avg(lang2Incongruent), avg(lang2Congruent));

    document.getElementById('lang1-name').textContent = this.data.languageNames[this.state.lang1];
    document.getElementById('lang2-name').textContent = this.data.languageNames[this.state.lang2];
    document.getElementById('lang1-rt').textContent = lang1AvgRT;
    document.getElementById('lang2-rt').textContent = lang2AvgRT;
    // A language with no usable trials on one side has no Stroop effect to
    // report. It used to show one anyway, built from a missing mean treated
    // as 0 ms - and that number then fed the language-dominance comparison.
    document.getElementById('stroop-effect1').textContent = PTA.showMean(stroop1);
    document.getElementById('stroop-effect2').textContent = PTA.showMean(stroop2);

    // One language: there is nothing to compare it with, so the two averages and their difference are the result
    const one = this.languages().length === 1;
    ['stroop-effect1', 'stroop-effect2'].forEach(id => {
      document.getElementById(id).closest('.result-card').style.display = one ? 'none' : '';
    });
    const headline = document.getElementById('dominant-language');
    headline.previousElementSibling.textContent = one ? 'Stroop Effect' : 'Language Dominance';
    if (one) {
      headline.textContent = stroop1 === null ? '-' : stroop1 + ' ms';
      document.getElementById('lang1-name').textContent = 'Word matches the ink';
      document.getElementById('lang1-rt').textContent = PTA.showMean(avg(lang1Congruent));
      document.getElementById('lang2-name').textContent = 'Word names another color';
      document.getElementById('lang2-rt').textContent = PTA.showMean(avg(lang1Incongruent));
      document.getElementById('dominance-explanation').textContent = this.explainOneLanguage(stroop1) + ' ' +
        this.countMistakes(this.state.results.length - correctResults.length, this.state.results.length);
      this.saveResults();
      return;
    }

    // Determine dominance
    const dominant = stroop1 > stroop2 ? this.state.lang1 : this.state.lang2;
    const dominantName = this.data.languageNames[dominant];
    document.getElementById('dominant-language').textContent = dominantName;

    // Generate explanation
    const explanation = this.generateExplanation(stroop1, stroop2);
    document.getElementById('dominance-explanation').textContent = explanation + ' ' +
      this.countMistakes(this.state.results.length - correctResults.length, this.state.results.length);

    // Save to Supabase
    this.saveResults();
  },

  /**
   * The averages leave mistakes out, so the screen says how many there were.
   * @param {number} wrong
   * @param {number} trials
   * @returns {string}
   */
  countMistakes: function(wrong, trials) {
    return (wrong === 0 ? 'No mistakes' : wrong === 1 ? '1 mistake' : wrong + ' mistakes') + ' in ' + trials + ' trials.';
  },

  /**
   * What the effect of a run in one language says, in words.
   * @param {?number} effect - incongruent minus congruent, ms; null when a condition had no correct answer
   * @returns {string}
   */
  explainOneLanguage: function(effect) {
    if (effect === null) {
      return 'One of the two conditions had no correct answers, so there is no difference to report.';
    }
    if (effect > 0) {
      return `You were ${effect} ms slower when the word named another color than its ink. This is the Stroop effect: ` +
        'reading is so practised that it happens even when the task is to ignore the word. ' +
        'The size of the difference changes from run to run; compare it with other people.';
    }
    return `This time you were not slower when the word named another color than its ink (${effect} ms). ` +
      'In 48 trials that can happen. Most people are slower; compare your result with other people.';
  },

  /**
   * Generate natural language explanation of dominance results.
   * Handles various Stroop effect patterns.
   * @param {number} stroop1 - Stroop effect in language 1 (ms)
   * @param {number} stroop2 - Stroop effect in language 2 (ms)
   * @returns {string} Explanation text
   */
  generateExplanation: function(stroop1, stroop2) {
    const lang1Name = this.data.languageNames[this.state.lang1];
    const lang2Name = this.data.languageNames[this.state.lang2];
    const dominantName = stroop1 > stroop2 ? lang1Name : lang2Name;

    if (stroop1 > 0 && stroop2 < 0) {
      return `You showed a classic Stroop effect in ${lang1Name} (${stroop1}ms slower for incongruent trials), ` +
        `but a reversed pattern in ${lang2Name} (${Math.abs(stroop2)}ms faster for incongruent trials). ` +
        `The positive Stroop effect in ${lang1Name} indicates automatic word reading in that language, ` +
        `suggesting ${lang1Name} is your more dominant language for reading.`;
    } else if (stroop1 < 0 && stroop2 > 0) {
      return `You showed a reversed pattern in ${lang1Name} (${Math.abs(stroop1)}ms faster for incongruent trials), ` +
        `but a classic Stroop effect in ${lang2Name} (${stroop2}ms slower for incongruent trials). ` +
        `The positive Stroop effect in ${lang2Name} indicates automatic word reading in that language, ` +
        `suggesting ${lang2Name} is your more dominant language for reading.`;
    } else if (stroop1 > 0 && stroop2 > 0) {
      return `The Stroop effect was ${stroop1 > stroop2 ? 'larger' : 'smaller'} in ${lang1Name} (${stroop1}ms) ` +
        `compared to ${lang2Name} (${stroop2}ms). ` +
        `A larger Stroop effect indicates more automatic word reading, suggesting ${dominantName} is your more dominant language for reading.`;
    } else if (stroop1 < 0 && stroop2 < 0) {
      return `Interestingly, you showed reversed Stroop effects in both languages ` +
        `(${lang1Name}: ${stroop1}ms, ${lang2Name}: ${stroop2}ms). ` +
        `This unusual pattern may indicate strategic response adjustments. ` +
        `Based on the smaller reversed effect, ${dominantName} may be your more dominant language.`;
    } else {
      return `Stroop effects: ${lang1Name} (${stroop1}ms), ${lang2Name} (${stroop2}ms). ` +
        `Based on these results, ${dominantName} appears to be your more dominant language for reading.`;
    }
  },

  /**
   * Save trial results to Supabase.
   * Sends each trial with metadata to database.
   */
  saveResults: function() {
    const experimentId = 'stroop_lang_' + this.languages().join('_');
    const participantId = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);

    this.state.results.forEach((r, i) => {
      const trialData = {
        experiment_id: experimentId,
        participant_id: participantId,
        trial_number: i + 1,
        language: r.language,
        ink_color: r.inkColor,
        word_meaning: r.wordMeaning,
        congruent: r.congruent,
        response: r.response,
        correct: r.correct,
        rt: Math.round(r.rt * 100) / 100,
        experimenter_email: this.experimenterEmail || null,
        user_experiment_id: this.userExperimentId || null
      };

      if (window.PTA && PTA.saveToSupabase) {
        PTA.saveToSupabase(trialData);
      }
    });
  },

  /**
   * Export results to CSV file.
   * UTF-8 with BOM for Excel compatibility.
   */
  exportCSV: function() {
    if (!this.state.results.length) {
      alert('No results to export');
      return;
    }

    const headers = ['Trial', 'Language', 'Word', 'Ink Color', 'Congruent', 'Response', 'Correct', 'RT (ms)'];
    const rows = this.state.results.map((r, i) => [
      i + 1,
      this.data.languageNames[r.language],
      this.data.words[r.language][r.wordMeaning],
      r.inkColor,
      r.congruent ? 'Yes' : 'No',
      r.response,
      r.correct ? 'Yes' : 'No',
      Math.round(r.rt)
    ]);

    const csvContent = [headers, ...rows].map(row => row.map(PTA.csvCell).join(',')).join('\n');
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `stroop_results_${new Date().toISOString().slice(0, 10)}.csv`;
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
      ['Trial', 'Language', 'Word', 'Ink Color', 'Congruent', 'Response', 'Correct', 'RT (ms)'],
      ...this.state.results.map((r, i) => [
        i + 1,
        this.data.languageNames[r.language],
        this.data.words[r.language][r.wordMeaning],
        r.inkColor,
        r.congruent ? 'Yes' : 'No',
        r.response,
        r.correct ? 'Yes' : 'No',
        Math.round(r.rt)
      ])
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rawData);
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    XLSX.writeFile(wb, `stroop_results_${new Date().toISOString().slice(0, 10)}.xlsx`);
  },

  /** @type {number} Current preview stimulus index */
  previewIndex: 0,
  /** @type {number|null} Preview animation interval ID */
  previewInterval: null,

  /**
   * Open Template Builder overlay.
   * Renders stimulus table, starts preview animation.
   */
  openBuilder: function() {
    document.getElementById('stroop-builder-overlay').classList.add('active');
    this.renderStimulusTable();
    this.startPreviewCycle();
  },

  /**
   * Close Template Builder overlay.
   */
  closeBuilder: function() {
    document.getElementById('stroop-builder-overlay').classList.remove('active');
    this.stopPreviewCycle();
  },

  /**
   * Write a builder stimulus set into the live experiment data.
   *
   * Extracted 2026-08-12. This mapping existed only inside checkUrlConfig, so
   * the ONLY route by which an edited stimulus table reached a running Stroop
   * was the participant link. Preview took the two language dropdowns and
   * nothing else: an experimenter who changed the colours, the words or the
   * response keys and pressed Preview watched the DEFAULT experiment run, with
   * no indication their edits had been ignored. One mapping, three callers.
   *
   * @param {Array} stimuli - builderStimuli rows [{id, color, wordLang1, wordLang2, key}]
   * @param {string} lang1
   * @param {string} lang2
   */
  applyBuilderStimuli: function(stimuli, lang1, lang2) {
    if (!stimuli || !stimuli.length) return;
    this.data.colors = {};
    this.data.words[lang1] = {};
    this.data.words[lang2] = {};
    stimuli.forEach(stim => {
      this.data.colors[stim.id] = {
        hex: stim.color,
        keys: [String(stim.key || '').toLowerCase()]
      };
      this.data.words[lang1][stim.id] = stim.wordLang1;
      this.data.words[lang2][stim.id] = stim.wordLang2;
    });
  },

  /** Missing or invalid link settings use the historical demo defaults. */
  settingsForRun: function(config = {}) {
    const entered = typeof config.title === 'string' ? config.title.trim() : '';
    const title = entered.slice(0, 120).replace(/[\uD800-\uDBFF]$/, '');
    return {
      trialsPerCondition: [3, 5, 10].includes(config.trialsPerCondition) ? config.trialsPerCondition : 3,
      fixation: Number.isFinite(config.fixation) && config.fixation >= 0 && config.fixation <= 10000
        ? config.fixation : 500,
      showFeedback: config.showFeedback !== false,
      title: title === 'Stroop Language Dominance Test' ? '' : title
    };
  },

  readFixation: function() {
    const field = document.getElementById('builder-fixation');
    const value = field.valueAsNumber;
    const ms = Number.isFinite(value) ? Math.max(200, Math.min(2000, value)) : 500;
    field.value = ms;
    return ms;
  },

  readBuilderSettings: function() {
    return this.settingsForRun({
      trialsPerCondition: Number(document.getElementById('builder-trials').value),
      fixation: this.readFixation(),
      showFeedback: document.getElementById('builder-feedback').value === 'yes',
      title: document.getElementById('builder-title').value
    });
  },

  /**
   * Launch experiment preview from builder settings.
   * Transfers configuration to main experiment.
   */
  previewFromBuilder: function() {
    // Get settings from builder
    const lang1 = document.getElementById('builder-lang1').value;
    const lang2 = document.getElementById('builder-lang2').value;

    if (lang1 === lang2) {
      alert('Please select two different languages.');
      return;
    }

    // Set up state from builder settings
    document.getElementById('language1').value = lang1;
    document.getElementById('language2').value = lang2;

    // The edited stimulus table, which the preview used to ignore entirely.
    this.applyBuilderStimuli(this.builderStimuli, lang1, lang2);

    this.state.openedFromBuilder = true;
    this.closeBuilder();
    this.open(this.readBuilderSettings());
  },

  /**
   * Generate unique experiment ID.
   * Format: stroop_{base36_timestamp}
   */
  generateExperimentId: function() {
    const el = document.getElementById('stroopExperimentId');
    el.value = 'stroop_' + Date.now().toString(36);
    el.style.borderColor = 'rgba(74, 222, 128, 0.7)';
  },

  /**
   * Render editable stimulus table in builder.
   * Each row: color ID, hex, words in both languages, response key.
   */
  renderStimulusTable: function() {
    const tbody = document.getElementById('stimulus-table-body');
    if (!tbody) return;

    this.updateTrialTotals();
    tbody.innerHTML = '';

    this.builderStimuli.forEach((stim, index) => {
      const row = document.createElement('tr');
      row.dataset.index = index;
      row.innerHTML = `
        <td>
          <input type="text" value="${PTK.esc(stim.id)}"
                 onchange="Stroop.updateStimulus(${index}, 'id', this.value)"
                 placeholder="Color name">
        </td>
        <td>
          <div class="color-preview">
            <input type="color" value="${PTK.esc(stim.color)}"
                   onchange="Stroop.updateStimulus(${index}, 'color', this.value)">
          </div>
        </td>
        <td>
          <input type="text" value="${PTK.esc(stim.wordLang1)}"
                 onchange="Stroop.updateStimulus(${index}, 'wordLang1', this.value)"
                 placeholder="Word in Language 1">
        </td>
        <td>
          <input type="text" value="${PTK.esc(stim.wordLang2)}"
                 onchange="Stroop.updateStimulus(${index}, 'wordLang2', this.value)"
                 placeholder="Word in Language 2"
                 style="direction: auto;">
        </td>
        <td>
          <input type="text" class="response-key-input" value="${PTK.esc(stim.key)}"
                 onchange="Stroop.updateStimulus(${index}, 'key', this.value.toUpperCase())"
                 maxlength="1">
        </td>
        <td>
          <button class="btn-remove-row" onclick="Stroop.removeStimulusRow(${index})"
                  ${this.builderStimuli.length <= 2 ? 'disabled' : ''}>x</button>
        </td>
      `;
      tbody.appendChild(row);
    });

    this.updateExamples();
  },

  updateTrialTotals: function() {
    const colors = new Set(this.builderStimuli.map(s => s.id)).size;
    const menu = document.getElementById('builder-trials');
    for (const option of menu.options) {
      option.textContent = option.textContent.replace(/\d+ total/, (4 * colors * Number(option.value)) + ' total');
    }
  },

  /**
   * Update stimulus property from table input.
   * @param {number} index - Stimulus array index
   * @param {string} field - Property name (id, color, wordLang1, etc.)
   * @param {string} value - New value
   */
  updateStimulus: function(index, field, value) {
    this.builderStimuli[index][field] = value;
    if (field === 'id') this.updateTrialTotals();
    this.updateExamples();
    this.updatePreview();
  },

  /**
   * Add new stimulus row to builder table.
   * Creates empty color with default values.
   */
  addStimulusRow: function() {
    let n = this.builderStimuli.length + 1;
    while (this.builderStimuli.some(s => s.id === 'color' + n)) n++;
    const newId = 'color' + n;
    this.builderStimuli.push({
      id: newId,
      color: '#ffffff',
      wordLang1: '',
      wordLang2: '',
      key: ''
    });
    this.renderStimulusTable();
  },

  /**
   * Remove stimulus row from builder.
   * Minimum 2 colors required.
   * @param {number} index - Row index to remove
   */
  removeStimulusRow: function(index) {
    if (this.builderStimuli.length <= 2) {
      alert('You need at least 2 colors for the Stroop task.');
      return;
    }
    this.builderStimuli.splice(index, 1);
    this.renderStimulusTable();
  },

  /**
   * Update congruent/incongruent examples in builder.
   * Shows first two stimuli as examples.
   */
  updateExamples: function() {
    if (this.builderStimuli.length < 2) return;

    const first = this.builderStimuli[0];
    const second = this.builderStimuli[1];

    // Escaped, like everything else built from builderStimuli in this file.
    // renderStimulusTable already ran every one of these values through
    // PTK.esc; these two lines were the only place in stroop.js that did not,
    // so a colour name or word containing a quote or an angle bracket broke the
    // example - the value goes into a style ATTRIBUTE here, which is the easier
    // of the two to break out of. Reachable only from the builder, by whoever
    // is typing the stimuli, so this is robustness rather than a way in: a
    // participant link cannot set builderStimuli.
    const esc = PTK.esc;

    // Congruent example: first word in first color
    const congruentEl = document.getElementById('example-congruent');
    if (congruentEl) {
      congruentEl.innerHTML = '"<span style="color: ' + esc(first.color) + '">' + esc(first.wordLang1) + '</span>" in ' + esc(first.id) + ' ink';
    }

    // Incongruent example: first word in second color
    const incongruentEl = document.getElementById('example-incongruent');
    if (incongruentEl) {
      incongruentEl.innerHTML = '"<span style="color: ' + esc(second.color) + '">' + esc(first.wordLang1) + '</span>" in ' + esc(second.id) + ' ink';
    }
  },

  /**
   * Update live preview display in builder.
   * Shows current stimulus with alternating color.
   */
  updatePreview: function() {
    if (this.builderStimuli.length === 0) return;

    const stim = this.builderStimuli[this.previewIndex % this.builderStimuli.length];
    // Show incongruent: use word from one stimulus, color from another
    const colorStim = this.builderStimuli[(this.previewIndex + 1) % this.builderStimuli.length];

    const previewWord = document.getElementById('preview-word');
    if (previewWord) {
      previewWord.textContent = stim.wordLang1;
      previewWord.style.color = colorStim.color;
    }
  },

  /**
   * Start preview animation cycle.
   * Rotates through stimuli every 2 seconds.
   */
  startPreviewCycle: function() {
    this.updatePreview();
    this.previewInterval = setInterval(() => {
      this.previewIndex++;
      this.updatePreview();
    }, 2000);
  },

  /**
   * Stop preview animation cycle.
   */
  stopPreviewCycle: function() {
    if (this.previewInterval) {
      clearInterval(this.previewInterval);
      this.previewInterval = null;
    }
  },

  /**
   * Test Supabase connection.
   * Updates status indicator in builder.
   * @async
   */
  testConnection: async function() {
    const statusEl = document.getElementById('connection-status');
    if (!statusEl) return;                       // was an unguarded .querySelector
    const statusText = statusEl.querySelector('.status-text');

    try {
      // Was: "Connection Failed - Check your internet connection", which sent
      // people to look at their wifi when the failure is at the other end, and
      // an else branch that claimed "Connected" when nothing had been tested.
      // PTA.paintConnectionStatus is the single implementation for all five
      // builders that show this indicator.
      if (window.PTA && PTA.paintConnectionStatus) {
        await PTA.paintConnectionStatus(statusEl, statusText);
      } else {
        statusEl.classList.add('error');
        statusText.innerHTML = '<strong>Not connected</strong> - the platform core script ' +
          'did not load, so nothing can be saved.';
      }
    } catch (error) {
      statusEl.classList.add('error');
      // escaped: the message comes back from the network layer, and this line
      // writes it into the page as HTML
      statusText.innerHTML = '<strong>Error</strong> - ' + PTK.esc(error && error.message);
    }
  },

  /**
   * Generate shareable experiment link.
   * Encodes configuration as Base64 URL parameter.
   * Shows modal with copyable link.
   */
  generateLink: function() {
    const lang1 = document.getElementById('builder-lang1').value;
    const lang2 = document.getElementById('builder-lang2').value;
    // Support both ID formats for compatibility
    const emailEl = document.getElementById('stroopExperimenterEmail') || document.getElementById('experimenterEmail');
    const expIdEl = document.getElementById('stroopExperimentId') || document.getElementById('userExperimentId');
    const email = emailEl ? emailEl.value.trim() : '';
    const expId = expIdEl ? expIdEl.value.trim() : '';

    if (lang1 === lang2) {
      alert('Please select two different languages.');
      return;
    }

    if (!email || !email.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }

    if (!expId || expId.length < 3) {
      alert('Please enter an Experiment ID (at least 3 characters).');
      return;
    }

    const config = {
      ...this.readBuilderSettings(),
      template: 'stroop-language',
      lang1: lang1,
      lang2: lang2,
      experimenterEmail: email,
      userExperimentId: expId,
      stimuli: this.builderStimuli
    };

    try {
      // Use encodeURIComponent to handle UTF-8 characters properly
      const configStr = btoa(unescape(encodeURIComponent(JSON.stringify(config))));
      // encodeURIComponent: base64 contains '+', and a raw '+' in a query
      // string decodes as a SPACE, which corrupts the payload and makes the
      // link silently dead. Verified. Old links are unaffected.
      const link = window.location.href.split('?')[0] + '?exp=' + encodeURIComponent(configStr);

      // Show modal with link
      const modal = document.createElement('div');
      modal.id = 'stroop-link-modal';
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
      copyBtn.setAttribute('data-danit', 'copy-stroop');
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

      console.log('Stroop link generated:', link);
    } catch (error) {
      console.error('Error generating link:', error);
      alert('Error generating link. Please try again.');
    }
  },

  /**
   * Check URL for experiment configuration.
   * Parses ?exp= parameter, applies config, enters participant mode.
   * @returns {boolean} True if valid experiment config found
   */
  checkUrlConfig: function() {
    const urlParams = new URLSearchParams(window.location.search);
    const expConfig = urlParams.get('exp');

    if (expConfig) {
      try {
        // Decode UTF-8 properly
        const config = JSON.parse(decodeURIComponent(escape(atob(expConfig))));
        if (config.template === 'stroop-language') {
          this.isParticipantMode = true;
          this.experimenterEmail = config.experimenterEmail || '';
          this.userExperimentId = config.userExperimentId || '';

          // Apply custom stimuli
          this.applyBuilderStimuli(config.stimuli, config.lang1, config.lang2);

          this.state.lang1 = config.lang1 || 'en';
          this.state.lang2 = config.lang2 || 'he';

          document.getElementById('language1').value = this.state.lang1;
          document.getElementById('language2').value = this.state.lang2;

          // Hide main layout for participants
          document.querySelector('.layout').style.display = 'none';

          // Open Stroop directly
          this.open(config);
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
  Stroop.init();
});

console.log('Stroop module loaded');
