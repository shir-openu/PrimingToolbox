/**
 * =====================================================
 * PrimingToolbox - Decision Framing (_fab)
 * =====================================================
 *
 * Tversky, A., and Kahneman, D. (1981). The framing of decisions and the psychology of choice.
 * Science, 211(4481), 453-458. https://doi.org/10.1126/science.7455683
 *
 * One plan has a sure outcome and the other a risky one, and on average both come to the same.
 * The two plans are described either by what is saved or by what is lost. "200 of the 600 will be
 * saved" and "400 of the 600 will die" are the same plan, but people choose it far more often in
 * its first form.
 *
 * Every participant decides about every problem once, half of the problems described by what is
 * saved and half by what is lost, by chance. The first problem is always the first of the list -
 * the disease problem of the article, in our words - so that first answers of different people can
 * be compared the way the article does.
 *
 * The four sentences are built from the number and the two verbs of a problem. An experimenter who
 * edits a problem therefore cannot make two descriptions that do not say the same.
 *
 * @module DecisionFraming
 * @requires PTA (js/core_fab.js), PTK (js/paradigm_kit_fab.js), PTK.classic (js/classic_kit_fab.js)
 */
window.DecisionFraming = PTK.classic({

  key: 'framing',
  name: 'DecisionFraming',

  data: {
    problems: [
      { story: 'A country is preparing for an unusual disease that is expected to kill 600 people. Two plans have been proposed.',
        number: '600', things: 'people', saved: 'be saved', lost: 'die' },
      { story: 'A fire is moving toward a storehouse where a museum keeps 900 paintings. There are two rescue plans.',
        number: '900', things: 'paintings', saved: 'be saved', lost: 'burn' },
      { story: 'A company in trouble is about to give up 1200 jobs. The managers have two plans.',
        number: '1200', things: 'jobs', saved: 'be kept', lost: 'be lost' },
      { story: 'Oil is drifting toward a beach with 300 sea turtles. The rangers can follow one of two plans.',
        number: '300', things: 'turtles', saved: 'be saved', lost: 'die' },
      { story: 'A computer failure is about to erase the 90 files of your group project. Two repairs are possible, but not both.',
        number: '90', things: 'files', saved: 'be rescued', lost: 'be erased' },
      { story: 'A tree disease has reached a park with 150 old trees. The gardeners can use one of two treatments.',
        number: '150', things: 'trees', saved: 'survive', lost: 'be lost' }
    ]
  },

  timing: { iti_ms: 400 },

  texts: function () {
    var n = this.data.problems.length;
    return {
      name: 'Decision Framing',
      coverName: 'Which plan would you choose?',
      source: 'Tversky and Kahneman (1981)',
      accent: '#ffd166',
      instructions: 'Read each problem and choose one of the two plans.',
      length: n + ' decisions. About three minutes.',
      howToPlay: [
        'You will read <b>' + n + ' short problems</b>. In each of them something is in danger and there are two plans.',
        'Read both plans and <b>click the one you would choose</b>.',
        'There are no right or wrong answers.'
      ],
      abcd: {
        A: 'The wording of the plans: what will be saved, or what will be lost.',
        B: 'Choosing between a sure plan and a risky plan.',
        C: 'How often the sure plan is chosen when the plans are described by what will be lost.',
        D: 'How often the same sure plan is chosen when they are described by what will be saved.'
      },
      characteristics: {
        association: 'MET - saving and losing are two sides of the same outcome.',
        secondariness: 'OPEN - the choice of the words is not needed for the decision, since the numbers are the same in both. But it cannot be separated from the plans, which have to be read.',
        modulation: 'MET - the same plan is chosen more often when it is described by what will be saved.'
      },
      boundaryNote:
        'Framing is taught beside priming, as another way in which the circumstances change a decision. Whether it also ' +
        'meets the definition of priming depends on the second characteristic.',
      stimulusGroups: [
        { key: 'problems', label: 'Problems', type: 'rows', min: 2,
          fields: [{ key: 'story', label: 'Story' }, { key: 'number', label: 'How many' }, { key: 'things', label: 'Of what' },
                   { key: 'saved', label: 'will ... (saved)' }, { key: 'lost', label: 'will ... (lost)' }],
          help: 'The four descriptions are built from the last four boxes, so both wordings always say the same: one third is ' +
                'saved for sure, or everything with a chance of 1 in 3. Use a number that can be divided by 3. The first problem ' +
                'is always asked first.' }
      ],
      asm: function (mod) {
        return {
          primes: ['will be saved', 'will be lost'],
          targets: mod.data.problems.map(function (p) { return p.story; }),
          conditions: ['saved', 'lost'],
          baseline: 'lost',
          response: { 'the plan that is chosen': 'click' }
        };
      }
    };
  },

  screens: function () {
    return {
      choice: PTK.progressHtml('framing-fill') +
              '<p id="framing-story" style="font-size:1.15rem;line-height:1.8;margin:30px 0 22px;text-align:left;"></p>' +
              '<div id="framing-plans" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;"></div>'
    };
  },

  /** The two plans of a problem in one wording: { sure: text, risky: text }. */
  plans: function (p, frame) {
    var n = parseInt(String(p.number).replace(/[,\s]/g, ''), 10) || 0, third = Math.round(n / 3);
    if (frame === 'saved') {
      return {
        sure: third + ' of the ' + n + ' ' + p.things + ' will ' + p.saved + '.',
        risky: 'There is a 1 in 3 chance that all ' + n + ' ' + p.things + ' will ' + p.saved +
               ', and a 2 in 3 chance that none of them will ' + p.saved + '.'
      };
    }
    return {
      sure: (n - third) + ' of the ' + n + ' ' + p.things + ' will ' + p.lost + '.',
      risky: 'There is a 1 in 3 chance that none of the ' + n + ' ' + p.things + ' will ' + p.lost +
             ', and a 2 in 3 chance that all of them will ' + p.lost + '.'
    };
  },

  begin: function () {
    var all = this.data.problems;
    var order = [all[0]].concat(PTA.shuffleArray(all.slice(1)));
    var saved = PTK.halfAndHalf(order.length), sureFirst = PTK.halfAndHalf(order.length);
    this.state.trials = order.map(function (p, i) {
      return { problem: p, frame: saved[i] ? 'saved' : 'lost', sureFirst: sureFirst[i] };
    });
    this.state.at = 0;
    this.show('choice');
    this.ask();
  },

  ask: function () {
    var t = this.state.trials[this.state.at], self = this;
    if (!t) { this.finish(); return; }
    PTK.setProgress('framing-fill', this.state.at, this.state.trials.length);
    this.id('story').textContent = t.problem.story;
    var texts = this.plans(t.problem, t.frame), box = this.id('plans');
    box.innerHTML = '';
    (t.sureFirst ? ['sure', 'risky'] : ['risky', 'sure']).forEach(function (kind, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'framing-plan';
      b.style.cssText = 'display:flex;flex-direction:column;justify-content:flex-start;text-align:left;padding:20px 22px;border-radius:14px;border:1px solid rgba(255,209,102,.5);' +
        'background:rgba(255,209,102,.08);color:#e5e7eb;font-family:inherit;font-size:1.02rem;line-height:1.7;cursor:pointer;';
      b.innerHTML = '<b style="color:#ffd166;">Plan ' + 'AB'[i] + '</b><span>' + PTK.esc(texts[kind]) + '</span>';
      b.onclick = function () { self.choose(kind); };
      box.appendChild(b);
    });
    this.state.onset = performance.now();
    this._locked = false;
  },

  choose: function (kind) {
    if (this._locked || this.state.phase !== 'choice') return;
    this._locked = true;
    var self = this, t = this.state.trials[this.state.at], rt = performance.now() - this.state.onset;
    this.record({
      problem: t.problem.things, story: t.problem.story, frame: t.frame, chose: kind, sureFirst: t.sureFirst, rt: rt
    }, {
      condition: t.frame,
      prime_type: t.frame,
      target: t.problem.things,
      target_type: t.sureFirst ? 'sure plan first' : 'risky plan first',
      congruent: t.frame === 'saved',
      response: kind,
      correct: null,                                       // there is no right answer
      rt: rt
    });
    this.state.at++;
    this.id('story').textContent = '';
    this.id('plans').innerHTML = '';
    this._after(function () { self.ask(); }, this.timing.iti_ms);
  },

  summary: function () {
    var r = this.state.results;
    var of = function (frame) { return r.filter(function (x) { return x.frame === frame; }); };
    var isSure = function (x) { return x.chose === 'sure'; };
    var saved = of('saved'), lost = of('lost');
    var bar = function (label, rows, strong) {
      return { label: label, value: PTK.share(rows, isSure), text: rows.filter(isSure).length + ' of ' + rows.length, strong: strong };
    };
    return {
      bars: [
        bar('Sure plan chosen, described by what will be saved', saved, true),
        bar('Sure plan chosen, described by what will be lost', lost, false)
      ],
      lines: [
        'Both wordings describe the same two plans. "200 of the 600 will be saved" and "400 of the 600 will die" are one and the same plan.',
        '<span style="color:#9aa6b2;">You read about ' + PTK.esc(saved.map(function (x) { return x.problem; }).join(', ') || '-') + ' in the first wording and ' +
          PTK.esc(lost.map(function (x) { return x.problem; }).join(', ') || '-') + ' in the second.</span>'
      ],
      interpret: {
        effect: saved.length && lost.length ? PTK.share(saved, isSure) - PTK.share(lost, isSure) : null,
        unit: 'percentage points',
        effectName: 'framing effect',
        small: 10,
        n: r.length,
        note: 'The effect shows in groups, so compare the answers of the whole class. In the original study every person read one problem in one wording, ' +
              'as you read your first one: 72 percent chose the sure plan ' +
              'when it was described by the lives saved, and 22 percent when the same plan was described by the deaths.'
      }
    };
  },

  table: function () {
    return {
      headers: ['trial', 'problem', 'described_by', 'chosen_plan', 'sure_plan_was_first', 'time_ms'],
      rows: this.state.results.map(function (x) {
        return [x.trial, x.problem, x.frame, x.chose, x.sureFirst, Math.round(x.rt)];
      })
    };
  }
});
