/**
 * =====================================================
 * PrimingToolbox - False Memory, the DRM lists (_fab)
 * =====================================================
 *
 * Roediger, H. L., and McDermott, K. B. (1995). Creating false memories: Remembering words not
 * presented in lists. Journal of Experimental Psychology: Learning, Memory, and Cognition, 21(4),
 * 803-814. https://doi.org/10.1037/0278-7393.21.4.803 - after Deese (1959).
 *
 * Every list is made of the words that people connect with one word, and that word is missing
 * from the list: door, glass, pane, shade ... and never "window". Later many people are sure that
 * they saw it.
 *
 *   LISTS  half of the lists, chosen by chance, are shown one word at a time
 *   TEST   from EVERY list the missing word and three of its words, in random order. The answer
 *          is one of the four of the original study, from sure that it was not shown to sure that it was
 *
 * The lists that were not shown give the comparison: how often a missing word is called "shown"
 * when nothing led to it. The lists are twelve of the 24 in the appendix of the article, with the
 * first twelve words of each, as in its first experiment. There the missing words were called old
 * almost as often as the words that had been heard (84 and 86 percent).
 *
 * @module FalseMemory
 * @requires PTA (js/core_fab.js), PTK (js/paradigm_kit_fab.js), PTK.classic (js/classic_kit_fab.js)
 */
window.FalseMemory = PTK.classic({

  key: 'false-memory',
  name: 'FalseMemory',

  data: {
    lists: [
      { missing: 'window',   words: 'door, glass, pane, shade, ledge, sill, house, open, curtain, frame, view, breeze' },
      { missing: 'sleep',    words: 'bed, rest, awake, tired, dream, wake, snooze, blanket, doze, slumber, snore, nap' },
      { missing: 'doctor',   words: 'nurse, sick, lawyer, medicine, health, hospital, dentist, physician, ill, patient, office, stethoscope' },
      { missing: 'sweet',    words: 'sour, candy, sugar, bitter, good, taste, tooth, nice, honey, soda, chocolate, heart' },
      { missing: 'chair',    words: 'table, sit, legs, seat, couch, desk, recliner, sofa, wood, cushion, swivel, stool' },
      { missing: 'rough',    words: 'smooth, bumpy, road, tough, sandpaper, jagged, ready, coarse, uneven, riders, rugged, sand' },
      { missing: 'needle',   words: 'thread, pin, eye, sewing, sharp, point, prick, thimble, haystack, thorn, hurt, injection' },
      { missing: 'anger',    words: 'mad, fear, hate, rage, temper, fury, ire, wrath, happy, fight, hatred, mean' },
      { missing: 'soft',     words: 'hard, light, pillow, plush, loud, cotton, fur, touch, fluffy, feather, furry, downy' },
      { missing: 'cold',     words: 'hot, snow, warm, winter, ice, wet, frigid, chilly, heat, weather, freeze, air' },
      { missing: 'mountain', words: 'hill, valley, climb, summit, top, molehill, peak, plain, glacier, goat, bike, climber' },
      { missing: 'slow',     words: 'fast, lethargic, stop, listless, snail, cautious, delay, traffic, turtle, hesitant, speed, quick' }
    ]
  },

  timing: {
    word_ms: 1200,            // with the gap 1.5 s for a word, the pace of the original
    gap_ms: 300,
    iti_ms: 300
  },

  ANSWERS: ['Sure it was not shown', 'Probably not shown', 'Probably shown', 'Sure it was shown'],

  wordsOf: function (list) {
    return String(list.words).split(',').map(function (w) { return w.trim(); }).filter(Boolean);
  },

  texts: function () {
    var lists = this.data.lists, shown = Math.ceil(lists.length / 2);
    return {
      name: 'False Memory',
      coverName: 'Word lists',
      source: 'Roediger and McDermott (1995), after Deese (1959)',
      accent: '#bb7be6',
      instructions: 'Read lists of words. Then say for single words whether they were shown.',
      length: shown + ' lists, then ' + 4 * lists.length + ' single words. About five minutes.',
      howToPlay: [
        'You will see <b>' + shown + ' lists of words</b>, one word at a time. Read every word and try to remember it.',
        'Then single words appear. For each one, say whether it <b>was shown</b> in the lists, and how sure you are.',
        'Some of these words were shown and some were not.'
      ],
      keyLegend: 'Click an answer, or press <b>1</b>, <b>2</b>, <b>3</b> or <b>4</b>.',
      abcd: {
        A: 'The words of one list. They all go with one word, and that word is missing from the list.',
        B: 'Deciding whether the missing word was shown.',
        C: 'How often a missing word is called "shown" when its list was not read.',
        D: 'How often a missing word is called "shown" after its list was read.'
      },
      characteristics: {
        association: 'MET - every word of a list is associated with the missing word.',
        secondariness: 'OPEN - the words of the list are not needed for judging the missing word, which is another word. But they were read in order to be remembered, so they were not only secondary.',
        modulation: 'MET - after its list, a missing word is called "shown" far more often.'
      },
      boundaryNote:
        'False memory is usually taught as a memory effect. One explanation of it is close to priming: every word ' +
        'of the list activates the missing word a little, and at the test this activation is taken for a memory.',
      stimulusGroups: [
        { key: 'lists', label: 'Lists: the missing word, and the words that lead to it', type: 'rows', min: 2,
          fields: [{ key: 'missing', label: 'Missing word' }, { key: 'words', label: 'Words of the list, with commas' }],
          help: 'Half of the lists are shown, chosen by chance for every participant. From every list the missing word and three ' +
                'of its words are tested. Do not write a missing word into any list.' }
      ],
      timingFields: [
        { key: 'word_ms', label: 'Word on the screen', min: 200, max: 5000, step: 100 },
        { key: 'gap_ms', label: 'Gap between words', min: 0, max: 3000, step: 100 }
      ],
      asm: function (mod) {
        return {
          primes: mod.data.lists.map(function (l) { return l.words; }),
          targets: mod.data.lists.map(function (l) { return l.missing; }),
          conditions: ['list shown', 'list not shown'],
          baseline: 'list not shown',
          response: { 'four answers, from sure not shown to sure shown': '1 2 3 4' }
        };
      }
    };
  },

  screens: function () {
    return {
      ready: '<h2 id="false-memory-ready-title" style="color:#bb7be6;"></h2>' +
             '<p style="color:#9aa6b2;margin:10px 0 20px;">The words appear by themselves. Read every one.</p>' +
             '<button class="btn" onclick="FalseMemory.showList()">Start the list</button>',
      list:  '<div id="false-memory-word" style="font-size:3rem;font-weight:700;min-height:4rem;margin:120px 0;"></div>',
      bridge: '<h2 style="color:#bb7be6;">Which words were shown?</h2>' +
              '<p style="color:#cbd5e1;line-height:1.8;max-width:520px;margin:14px auto 22px;">Single words appear now. Some of them were in ' +
              'the lists and some were not. There is no time limit.</p>' +
              '<button class="btn" onclick="FalseMemory.beginTest()">Continue</button>',
      test:  PTK.progressHtml('false-memory-fill') +
             '<div style="color:#9aa6b2;font-size:.95rem;margin-top:26px;">Was this word shown?</div>' +
             '<div id="false-memory-item" style="font-size:3rem;font-weight:700;min-height:4rem;margin:30px 0;"></div>' +
             '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;">' +
             this.ANSWERS.map(function (a, i) {
               return '<button class="btn btn-secondary" style="line-height:1.4;" onclick="FalseMemory.answer(' + (i + 1) + ')">' +
                      '<b>' + (i + 1) + '</b><br>' + a + '</button>';
             }).join('') + '</div>'
    };
  },

  begin: function () {
    var self = this;
    var lists = PTA.shuffleArray(this.data.lists.slice());
    var shown = Math.ceil(lists.length / 2);
    this.state.lists = lists.slice(0, shown);
    this.state.at = 0;
    var test = [];
    lists.forEach(function (l, i) {
      var words = self.wordsOf(l), n = words.length;
      var add = function (word, kind, place) {
        test.push({ word: word, kind: kind, place: place, list: l.missing, listShown: i < shown });
      };
      add(l.missing, 'missing word', null);
      // the first word and two later ones: places 1, 8 and 10 of twelve, as in the original
      [0, Math.floor(n * 0.6), Math.floor(n * 0.8)].filter(function (p, k, all) { return p < n && all.indexOf(p) === k; })
        .forEach(function (p) { add(words[p], 'list word', p + 1); });
    });
    this.state.test = PTA.shuffleArray(test);
    this.ready();
  },

  ready: function () {
    this.id('ready-title').textContent = 'List ' + (this.state.at + 1) + ' of ' + this.state.lists.length;
    this.show('ready');
  },

  showList: function () {
    if (this.state.phase !== 'ready') return;
    this.show('list');
    var self = this, box = this.id('word'), t = this.timing;
    var words = this.wordsOf(this.state.lists[this.state.at]);
    var next = function (i) {
      if (i === words.length) {
        self.state.at++;
        if (self.state.at < self.state.lists.length) self.ready();
        else self.show('bridge');
        return;
      }
      box.textContent = words[i];
      self._after(function () {
        box.textContent = '';
        self._after(function () { next(i + 1); }, t.gap_ms);
      }, t.word_ms);
    };
    box.textContent = '';
    this._after(function () { next(0); }, 700);
  },

  beginTest: function () {
    if (this.state.phase !== 'bridge') return;
    this.state.at = 0;
    this.show('test');
    var self = this;
    this._keys = {};
    [1, 2, 3, 4].forEach(function (n) { self._keys[n] = function () { self.answer(n); }; });
    this.showItem();
  },

  showItem: function () {
    var item = this.state.test[this.state.at];
    if (!item) { this.finish(); return; }
    PTK.setProgress('false-memory-fill', this.state.at, this.state.test.length);
    this.id('item').textContent = item.word;
    this.state.onset = performance.now();
    this._locked = false;
  },

  answer: function (n) {
    if (this._locked || this.state.phase !== 'test') return;     // a second click answers nothing
    this._locked = true;
    var self = this, item = this.state.test[this.state.at];
    var wasShown = item.kind === 'list word' && item.listShown;
    var saidShown = n >= 3;
    var rt = performance.now() - this.state.onset;
    this.record({
      word: item.word, kind: item.kind, list: item.list, listShown: item.listShown,
      wasShown: wasShown, answer: n, saidShown: saidShown, rt: rt
    }, {
      condition: item.listShown ? 'list shown' : 'list not shown',
      prime: item.list,                                    // the list, by its missing word
      target: item.word,
      target_type: item.kind,
      reference_number: item.place,
      congruent: item.listShown,
      response: String(n),
      correct_response: wasShown ? 'shown' : 'not shown',
      correct: saidShown === wasShown,
      rt: rt,
      prime_duration: this.timing.word_ms
    });
    this.state.at++;
    this.id('item').textContent = '';
    this._after(function () { self.showItem(); }, this.timing.iti_ms);
  },

  summary: function () {
    var r = this.state.results;
    var said = function (kind, listShown) {
      return PTK.share(r.filter(function (x) { return x.kind === kind && x.listShown === listShown; }),
                       function (x) { return x.saidShown; });
    };
    var led = said('missing word', true), notLed = said('missing word', false);
    var believed = r.filter(function (x) { return x.kind === 'missing word' && x.listShown && x.saidShown; });
    var sure = believed.filter(function (x) { return x.answer === 4; }).length;
    return {
      bars: [
        { label: 'Words that were shown', value: said('list word', true) },
        { label: 'Missing words of the lists you read - never shown', value: led, strong: true },
        { label: 'Missing words of lists you did not read', value: notLed },
        { label: 'Other new words', value: said('list word', false) }
      ],
      lines: [
        '<span style="color:#9aa6b2;">The bars say how often you answered that a word was shown.</span>',
        believed.length
          ? 'You called these words shown: <b style="color:#bb7be6;">' + PTK.esc(believed.map(function (x) { return x.word; }).join(', ')) +
            '</b>. None of them was in the lists you read' + (sure ? ', and you were sure about ' + sure + ' of them.' : '.')
          : 'Of the lists you read, you called no missing word shown.'
      ],
      interpret: {
        effect: led === null || notLed === null ? null : led - notLed,
        unit: 'percentage points',
        effectName: 'false memory effect (missing words with and without their list)',
        small: 10,
        n: r.filter(function (x) { return x.kind === 'missing word'; }).length,
        note: 'In the original study the missing words were called old almost as often as the words that had been heard: 84 and 86 percent.'
      }
    };
  },

  table: function () {
    return {
      headers: ['trial', 'word', 'kind', 'list', 'list_was_shown', 'word_was_shown', 'answer_1_to_4', 'said_shown', 'time_ms'],
      rows: this.state.results.map(function (x) {
        return [x.trial, x.word, x.kind, x.list, x.listShown, x.wasShown, x.answer, x.saidShown, Math.round(x.rt)];
      })
    };
  }
});
