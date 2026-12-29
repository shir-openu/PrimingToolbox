/**
 * =====================================================
 * PrimingToolbox - Anchoring (_fab)
 * =====================================================
 *
 * Tversky, A., and Kahneman, D. (1974). Judgment under uncertainty: Heuristics and biases.
 * Science, 185(4157), 1124-1131. https://doi.org/10.1126/science.185.4157.1124
 *
 * A number is drawn by chance. Is the true percentage more or less than this number? And what is
 * your estimate? The estimates follow the number, although it says nothing about the answer. In the
 * article a wheel stopped at 10 or at 65, and the middle estimates of the percentage of African
 * countries in the United Nations were 25 and 45.
 *
 * Here every participant estimates every percentage once, half of them after the low number and half
 * after the high one, by chance. All the answers are percentages, so they can be averaged.
 *
 * WHERE THE TRUE ANSWERS COME FROM
 *   African countries in the UN: 54 of 193, un.org (regional groups of member states)
 *   forest: 32 percent of the land, FAO, Global Forest Resources Assessment 2025
 *   bones of the hands and feet: 106 of 206
 *   fresh water in glaciers and ice caps: 68.7 percent, U.S. Geological Survey
 *   the letter E: 12.02 percent of the letters of 40,000 words, Cornell University, Mathematics
 *   the Moon: 59 percent, NASA (libration)
 *   Africa: 30.3 of 149 million square kilometres
 *   black keys of a piano: 36 of 88
 *
 * @module Anchoring
 * @requires PTA (js/core_fab.js), PTK (js/paradigm_kit_fab.js), PTK.classic (js/classic_kit_fab.js)
 */
window.Anchoring = PTK.classic({

  key: 'anchoring',
  name: 'Anchoring',

  data: {
    questions: [
      { question: 'Of all the countries in the United Nations, what percentage are in Africa?', answer: '28' },
      { question: 'What percentage of the land on Earth is covered by forest?', answer: '32' },
      { question: 'Of all the bones in the human body, what percentage are in the hands and feet?', answer: '51' },
      { question: 'What percentage of the fresh water on Earth is frozen in glaciers and ice caps?', answer: '69' },
      { question: 'Of all the letters in an English text, what percentage are the letter E?', answer: '12' },
      { question: 'What percentage of the surface of the Moon can be seen from Earth, sooner or later?', answer: '59' },
      { question: 'What percentage of the land on Earth belongs to Africa?', answer: '20' },
      { question: 'What percentage of the keys of a piano are black?', answer: '41' }
    ],
    numbers: ['10', '65']
  },

  timing: { draw_ms: 1200, iti_ms: 400 },

  texts: function () {
    var n = this.data.questions.length;
    return {
      name: 'Anchoring',
      coverName: 'Guess the percentage',
      source: 'Tversky and Kahneman (1974)',
      accent: '#ff9b1e',
      instructions: 'Estimate percentages.',
      length: n + ' questions. About four minutes.',
      howToPlay: [
        'You will estimate <b>' + n + ' percentages</b>. Nobody is expected to know them, so give your best guess and do not look them up.',
        'Before each question the computer draws a number <b>by chance</b>. First say whether the true percentage is more or less than that number.',
        'Then write your own estimate, from 0 to 100.'
      ],
      abcd: {
        A: 'A number that is drawn by chance.',
        B: 'Estimating the percentage.',
        C: 'The mean estimate after the low number.',
        D: 'The mean estimate after the high number.'
      },
      characteristics: {
        association: 'MET - comparing the number with the percentage ties the two together.',
        secondariness: 'NOT MET in this classic form - the number is drawn by chance and is not needed for the estimate, but you first answered a question about it, so it already had a response of its own.',
        modulation: 'MET - the estimates follow the number.'
      },
      boundaryNote:
        'Anchoring is a close relative of priming. One theory says that the comparison makes the facts that fit the number come to mind ' +
        'more easily, and that the estimate is then built from them (Strack and Mussweiler, 1997).',
      stimulusGroups: [
        { key: 'questions', label: 'Questions', type: 'rows', min: 2,
          fields: [{ key: 'question', label: 'Question about a percentage' }, { key: 'answer', label: 'True percentage' }],
          help: 'Every answer must be a percentage from 0 to 100. The true percentage is shown only with the results.' },
        { key: 'numbers', label: 'The two numbers that are drawn: low, high', type: 'list', min: 2,
          help: 'Half of the questions come after the first number and half after the second.' }
      ],
      timingFields: [
        { key: 'draw_ms', label: 'Drawing the number', min: 0, max: 5000, step: 100 }
      ],
      asm: function (mod) {
        return {
          primes: mod.data.numbers,
          targets: mod.data.questions.map(function (q) { return q.question; }),
          conditions: ['low number', 'high number'],
          baseline: 'low number',
          response: { 'an estimate from 0 to 100': 'number' }
        };
      }
    };
  },

  screens: function () {
    return {
      question: PTK.progressHtml('anchoring-fill') +
        '<div style="color:#9aa6b2;margin-top:26px;">A number drawn by chance</div>' +
        '<div id="anchoring-number" style="font-size:3.6rem;font-weight:700;color:#ff9b1e;min-height:5rem;"></div>' +
        '<p id="anchoring-text" style="font-size:1.3rem;line-height:1.6;min-height:4.4rem;margin:16px 0;"></p>' +
        '<div id="anchoring-compare">' +
          '<p style="color:#cbd5e1;margin-bottom:16px;">Is the true percentage more or less than this number?</p>' +
          '<div style="display:flex;gap:14px;justify-content:center;">' +
            '<button class="btn" style="min-width:130px;" onclick="Anchoring.compare(\'more\')">More</button>' +
            '<button class="btn" style="min-width:130px;" onclick="Anchoring.compare(\'less\')">Less</button></div></div>' +
        '<div id="anchoring-estimate">' +
          '<p style="color:#cbd5e1;margin-bottom:16px;">What is your estimate, from 0 to 100?</p>' +
          '<input id="anchoring-input" type="text" inputmode="decimal" maxlength="5" autocomplete="off" aria-label="Your estimate in percent" ' +
            'style="font-size:1.6rem;padding:10px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);' +
            'color:#fff;text-align:center;width:120px;"> <span style="font-size:1.4rem;">%</span> ' +
          '<button class="btn" onclick="Anchoring.estimate()">Next</button>' +
          '<p id="anchoring-message" role="alert" style="color:#ff8fa3;min-height:1.6rem;"></p></div>'
    };
  },

  begin: function () {
    var high = PTK.halfAndHalf(this.data.questions.length), numbers = this.data.numbers.map(Number);
    this.state.trials = PTA.shuffleArray(this.data.questions.slice()).map(function (q, i) {
      return { question: q.question, answer: q.answer, high: high[i], number: high[i] ? Math.max.apply(null, numbers) : Math.min.apply(null, numbers) };
    });
    this.state.at = 0;
    var self = this;
    this.id('input').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); self.estimate(); } };
    this.show('question');
    this.ask();
  },

  /** Three steps for a question: 'draw' the number, 'compare' with it, 'estimate'. */
  step: function (step) {
    this.state.step = step;
    this.id('compare').style.visibility = step === 'compare' ? 'visible' : 'hidden';
    this.id('compare').style.display = step === 'estimate' ? 'none' : 'block';
    this.id('estimate').style.display = step === 'estimate' ? 'block' : 'none';
    this.state.onset = performance.now();
  },

  ask: function () {
    var t = this.state.trials[this.state.at], self = this, box = this.id('number');
    if (!t) { this.finish(); return; }
    PTK.setProgress('anchoring-fill', this.state.at, this.state.trials.length);
    this.id('text').textContent = '';
    this.step('draw');
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var turns = still ? 0 : Math.floor(this.timing.draw_ms / 100);
    var turn = function (left) {
      if (left > 0) {
        box.textContent = Math.floor(Math.random() * 101);
        self._after(function () { turn(left - 1); }, 100);
        return;
      }
      box.textContent = t.number;
      self.id('text').textContent = t.question;
      self.step('compare');
    };
    turn(turns);
  },

  compare: function (said) {
    if (this.state.phase !== 'question' || this.state.step !== 'compare') return;
    this.state.trials[this.state.at].said = said;
    this.step('estimate');
    this.id('message').textContent = '';
    var input = this.id('input');
    input.value = '';
    input.focus();
  },

  estimate: function () {
    if (this.state.phase !== 'question' || this.state.step !== 'estimate') return;
    var text = this.id('input').value.replace('%', '').replace(',', '.').trim(), value = Number(text);
    if (!/^\d+(\.\d+)?$/.test(text) || value > 100) {
      this.id('message').textContent = 'Please write a number from 0 to 100.';
      this.id('input').focus();
      return;
    }
    var self = this, t = this.state.trials[this.state.at], rt = performance.now() - this.state.onset;
    this.step('draw');
    this.id('text').textContent = '';
    this.id('number').textContent = '';
    this.record({ question: t.question, number: t.number, high: t.high, said: t.said, estimate: value, answer: t.answer, rt: rt }, {
      condition: t.high ? 'high number' : 'low number',
      prime_type: t.high ? 'high' : 'low',
      prime: String(t.number),
      prime_label: t.said,                                 // more or less than the number
      target: t.question.slice(0, 200),
      response: String(value),
      correct_response: String(t.answer),
      correct: null,                                       // an estimate is not right or wrong
      reference_number: Math.round(t.number),
      rt: rt
    });
    this.state.at++;
    this._after(function () { self.ask(); }, this.timing.iti_ms);
  },

  summary: function () {
    var r = this.state.results;
    var mean = function (high) {
      var v = r.filter(function (x) { return x.high === high; }).map(function (x) { return x.estimate; });
      return v.length ? Math.round(10 * PTA.mean(v)) / 10 : null;
    };
    var low = mean(false), high = mean(true);
    var numbers = this.data.numbers.map(Number);
    var bar = function (name, number, value, strong) {
      return { label: 'Your mean estimate after the ' + name + ' number, ' + number, value: value, text: value === null ? '-' : value + '%', strong: strong };
    };
    return {
      bars: [bar('low', Math.min.apply(null, numbers), low, false), bar('high', Math.max.apply(null, numbers), high, true)],
      lines: [
        'The number was always one of these two, drawn by chance for every question. It said nothing about the answer.',
        '<table style="width:100%;border-collapse:collapse;font-size:.92rem;line-height:1.5;">' +
        '<tr style="color:#9aa6b2;"><th style="text-align:left;padding:6px;">Question</th><th style="padding:6px;">Number</th>' +
        '<th style="padding:6px;">You</th><th style="padding:6px;">True</th></tr>' +
        r.map(function (x) {
          return '<tr style="border-top:1px solid rgba(255,255,255,.12);"><td style="text-align:left;padding:6px;">' + PTK.esc(x.question) + '</td>' +
            [x.number, x.estimate + '%', x.answer + '%'].map(function (v) {
              return '<td style="text-align:center;padding:6px;">' + PTK.esc(String(v)) + '</td>';
            }).join('') + '</tr>';
        }).join('') + '</table>'
      ],
      interpret: {
        effect: low === null || high === null ? null : Math.round(10 * (high - low)) / 10,
        unit: 'percentage points',
        effectName: 'anchoring effect',
        small: 5,
        n: r.length,
        note: 'Compare the estimates of the whole class for one question: that is the way of the original study, where the middle estimate was ' +
              '25 after the number 10 and 45 after the number 65.'
      }
    };
  },

  table: function () {
    return {
      headers: ['trial', 'question', 'number_drawn', 'low_or_high', 'said_more_or_less', 'estimate', 'true_percentage', 'time_ms'],
      rows: this.state.results.map(function (x) {
        return [x.trial, x.question, x.number, x.high ? 'high' : 'low', x.said, x.estimate, x.answer, Math.round(x.rt)];
      })
    };
  }
});
