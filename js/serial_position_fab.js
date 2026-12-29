/**
 * =====================================================
 * PrimingToolbox - Serial Position (_fab)
 * =====================================================
 *
 * Murdock, B. B. (1962). The serial position effect of free recall. Journal of Experimental
 * Psychology, 64(5), 482-488. https://doi.org/10.1037/h0045106
 * With the delay of Glanzer, M., and Cunitz, A. R. (1966). Two storage mechanisms in free recall.
 * Journal of Verbal Learning and Verbal Behavior, 5(4), 351-360.
 * https://doi.org/10.1016/S0022-5371(66)80044-0
 *
 * A list of unrelated words is read, and then as many as possible are written down in any order.
 * The first and the last words are remembered better than those in the middle. In half of the lists
 * simple sums come between the list and the writing: they take away the advantage of the last
 * words and leave that of the first ones.
 *
 * Four lists, two of them with sums, in random order. The words of every list and their places are
 * drawn from the pool for every participant.
 *
 * SPELLING. A word counts when it is written with one mistake (two, from eight letters on), unless
 * that makes it as close to another word of the list. No two words of the pool are closer to each other
 * than two letters, so a word from another list is never taken for one of this list.
 *
 * @module SerialPosition
 * @requires PTA (js/core_fab.js), PTK (js/paradigm_kit_fab.js), PTK.classic (js/classic_kit_fab.js)
 */
window.SerialPosition = PTK.classic({

  key: 'serial-position',
  name: 'SerialPosition',

  data: {
    words: ['apple', 'bridge', 'candle', 'engine', 'guitar', 'hammer', 'island', 'jacket', 'kitchen', 'ladder', 'needle',
            'pencil', 'queen', 'rocket', 'umbrella', 'village', 'window', 'butter', 'camera', 'desert', 'eagle', 'forest',
            'garden', 'helmet', 'insect', 'kettle', 'mirror', 'ocean', 'palace', 'rabbit', 'shovel', 'tunnel', 'wallet',
            'zipper', 'anchor', 'blanket', 'dragon', 'elbow', 'glove', 'honey', 'jewel', 'lamp', 'nurse', 'paper', 'river',
            'sailor', 'turtle', 'uncle', 'violin', 'whale', 'chimney', 'dentist', 'fossil', 'magnet', 'pirate', 'sponge']
  },

  LISTS: 4,
  listLength: 12,

  timing: {
    word_ms: 1500,            // with the gap two seconds for a word
    gap_ms: 500,
    sums_ms: 30000,           // the longer delay of Glanzer and Cunitz
    recall_ms: 60000
  },

  /** Words in a list: what was asked for, or fewer when the pool is too small for four lists. */
  perList: function () { return Math.min(this.listLength, Math.floor(this.data.words.length / this.LISTS)); },

  texts: function () {
    var n = this.perList();
    return {
      name: 'Serial Position',
      coverName: 'Remembering words',
      source: 'Murdock (1962); Glanzer and Cunitz (1966)',
      accent: '#61a3ed',
      instructions: 'Read each list and write down all the words that you remember, in any order.',
      length: this.LISTS + ' lists. About six minutes.',
      howToPlay: [
        'You will read <b>' + this.LISTS + ' lists of ' + n + ' words</b>, one word at a time.',
        'After every list, <b>write down all the words that you remember</b>, in any order. Small spelling mistakes do not matter.',
        'After some of the lists there are simple sums before you write.'
      ],
      keyLegend: 'Press <b>Enter</b> after every word that you write.',
      abcd: {
        A: 'The place of a word in the list.',
        B: 'Recalling the word.',
        C: 'Recall of the words in the middle of the list.',
        D: 'Recall of the first and of the last words.'
      },
      characteristics: {
        association: 'NOT MET - there is no prime. The words of a list are unrelated, and a place in a list is not something that a word is associated with.',
        secondariness: 'NOT MET - every word of the list has to be remembered, so each of them is primary.',
        modulation: 'MET - recall changes with the place in the list.'
      },
      boundaryNote:
        'This is a memory effect and not priming: only one of the three characteristics holds. It stands here because it is taught in the ' +
        'same chapters, and because it shows what the definition leaves out.',
      stimulusGroups: [
        { key: 'words', label: 'Pool of words', type: 'list', min: 12,
          help: 'The words of the lists are drawn from here by chance for every participant. Use unrelated words that differ in at least two letters. ' +
                'Four lists of twelve words need 48.' }
      ],
      repetitions: { prop: 'listLength', label: 'Words in a list', min: 3, max: 20, def: 12, help: 'There are always four lists, two of them with sums before the recall.' },
      timingFields: [
        { key: 'word_ms', label: 'Word on the screen', min: 200, max: 5000, step: 100 },
        { key: 'gap_ms', label: 'Gap between words', min: 0, max: 3000, step: 100 },
        { key: 'sums_ms', label: 'Sums before the recall', min: 5000, max: 90000, step: 1000, help: 'In two of the four lists.' },
        { key: 'recall_ms', label: 'Time for writing', min: 10000, max: 180000, step: 5000 }
      ],
      asm: function (mod) {
        return {
          targets: mod.data.words,
          conditions: ['beginning', 'middle', 'end'],
          baseline: 'middle',
          response: { 'written words': 'text' }
        };
      }
    };
  },

  screens: function () {
    return {
      ready: '<h2 id="serial-position-ready-title" style="color:#61a3ed;"></h2>' +
             '<p style="color:#9aa6b2;margin:10px 0 20px;">The words appear by themselves. Read every one.</p>' +
             '<button class="btn" onclick="SerialPosition.showList()">Start the list</button>',
      list:  '<div id="serial-position-word" style="font-size:3rem;font-weight:700;min-height:4rem;margin:120px 0;"></div>',
      sums:  '<div style="color:#cbd5e1;margin-top:50px;">Is this right? Answer as many as you can.</div>' +
             '<div id="serial-position-sum" style="font-size:2.6rem;font-weight:700;margin:36px 0;"></div>' +
             '<div style="display:flex;gap:14px;justify-content:center;">' +
             '<button class="btn" style="min-width:130px;" onclick="SerialPosition.answerSum(true)">Right</button>' +
             '<button class="btn" style="min-width:130px;" onclick="SerialPosition.answerSum(false)">Wrong</button></div>',
      recall: '<h3 style="color:#61a3ed;margin-bottom:16px;">Write all the words that you remember</h3>' +
              PTK.progressHtml('serial-position-time') +
              '<div style="margin:24px 0 10px;"><input id="serial-position-input" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" ' +
                'aria-label="A word that you remember" style="font-size:1.4rem;padding:10px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.3);' +
                'background:rgba(255,255,255,.08);color:#fff;text-align:center;width:min(280px,60vw);"> ' +
                '<button class="btn" onclick="SerialPosition.add()">Next word</button></div>' +
              '<div id="serial-position-written" style="min-height:3.2rem;line-height:2.2;color:#cbd5e1;"></div>' +
              '<button class="btn btn-secondary" onclick="SerialPosition.endRecall()">I do not remember more</button>'
    };
  },

  begin: function () {
    var pool = PTA.shuffleArray(this.data.words.slice()), n = this.perList();
    var sums = PTK.halfAndHalf(this.LISTS);
    this.state.lists = sums.map(function (withSums, i) { return { words: pool.slice(i * n, (i + 1) * n), sums: withSums, sumsRight: 0, sumsDone: 0 }; });
    this.state.at = 0;
    this.ready();
  },

  now: function () { return this.state.lists[this.state.at]; },

  ready: function () {
    this.id('ready-title').textContent = 'List ' + (this.state.at + 1) + ' of ' + this.state.lists.length;
    this.show('ready');
  },

  showList: function () {
    if (this.state.phase !== 'ready') return;
    this.show('list');
    var self = this, box = this.id('word'), t = this.timing, words = this.now().words;
    var next = function (i) {
      if (i === words.length) {
        if (self.now().sums) self.beginSums(); else self.beginRecall();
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

  beginSums: function () {
    var self = this;
    this.show('sums');
    this.newSum();
    this._after(function () { self.beginRecall(); }, this.timing.sums_ms);
  },

  newSum: function () {
    var pick = function (from, to) { return from + Math.floor(Math.random() * (to - from + 1)); };
    var a = pick(3, 19), b = pick(3, 9), right = Math.random() < 0.5;
    this.state.sumIsRight = right;
    this.id('sum').textContent = a + ' + ' + b + ' = ' + (a + b + (right ? 0 : pick(0, 1) ? 1 : -1));
  },

  answerSum: function (saidRight) {
    if (this.state.phase !== 'sums') return;
    this.now().sumsDone++;
    if (saidRight === this.state.sumIsRight) this.now().sumsRight++;
    this.newSum();
  },

  beginRecall: function () {
    var self = this, input = this.id('input'), bar = this.id('time');
    this.show('recall');
    this.now().written = [];
    this.id('written').textContent = '';
    input.value = '';
    input.focus();
    input.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); self.add(); } };
    this.state.onset = performance.now();
    bar.style.transition = 'none';
    bar.style.width = '100%';
    bar.getBoundingClientRect();                           // the full bar first, then the shrinking
    bar.style.transition = 'width ' + this.timing.recall_ms + 'ms linear';
    bar.style.width = '0%';
    this._after(function () { self.endRecall(); }, this.timing.recall_ms);
  },

  /** Take what stands in the box; several words at once are taken one by one. */
  add: function () {
    if (this.state.phase !== 'recall') return;
    var input = this.id('input'), list = this.now(), at = performance.now() - this.state.onset;
    input.value.split(/[\s,;]+/).filter(Boolean).forEach(function (w) { list.written.push({ text: w, ms: at }); });
    input.value = '';
    input.focus();
    this.id('written').textContent = list.written.map(function (w) { return w.text; }).join('   ');
  },

  endRecall: function () {
    if (this.state.phase !== 'recall') return;
    this.add();
    this.score(this.now(), this.state.at + 1);
    this.state.at++;
    if (this.state.at < this.state.lists.length) this.ready();
    else this.finish();
  },

  /** Letters to change, add, drop or swap with their neighbour until a becomes b. */
  distance: function (a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) { d[0][j] = j; }
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  },

  /** Which word of the list was meant: its index, or -1. */
  meant: function (text, words) {
    var self = this;
    var plain = function (s) { return String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); };
    var typed = plain(text), best = -1, least = Infinity, twice = false;
    if (!typed) return -1;
    words.forEach(function (w, i) {
      var d = self.distance(typed, plain(w));
      if (d < least) { least = d; best = i; twice = false; } else if (d === least) twice = true;
    });
    var length = plain(words[best]).length;
    var allowed = length >= 8 ? 2 : length >= 4 ? 1 : 0;
    return least === 0 || (least <= allowed && !twice) ? best : -1;
  },

  score: function (list, number) {
    var self = this, when = list.sums ? 'after sums' : 'right away', found = {}, others = [];
    list.written.forEach(function (w, k) {
      var i = self.meant(w.text, list.words);
      if (i === -1) others.push(w);
      else if (!found[i]) found[i] = { text: w.text, ms: w.ms, order: k + 1 };
    });
    list.words.forEach(function (word, i) {
      var f = found[i];
      self.record({
        list: number, when: when, place: i + 1, word: word, recalled: !!f, written: f ? f.text : '', order: f ? f.order : '', rt: f ? f.ms : null
      }, {
        condition: when,
        prime_type: 'list ' + number,
        target: word,
        target_type: 'word of the list',
        reference_number: i + 1,                           // the place in the list
        response: f ? f.text : null,
        correct: !!f,
        rt: f ? f.ms : null
      });
    });
    others.forEach(function (w) {
      self.record({ list: number, when: when, place: '', word: '', recalled: false, written: w.text, order: '', rt: w.ms }, {
        condition: when, prime_type: 'list ' + number, target: null, target_type: 'not in the list', response: w.text, correct: false, rt: w.ms
      });
    });
  },

  summary: function () {
    var r = this.state.results.filter(function (x) { return x.place !== ''; }), n = this.state.lists[0].words.length;
    var part = Math.max(1, Math.floor(n / 3));
    var recalled = function (x) { return x.recalled; };
    var of = function (when, from, to) {
      return PTK.share(r.filter(function (x) { return x.when === when && x.place > from && x.place <= to; }), recalled);
    };
    var now = 'right away', later = 'after sums';
    var bar = function (label, when, from, to, strong) { return { label: label, value: of(when, from, to), strong: strong }; };
    var ends = PTK.share(r.filter(function (x) { return x.when === now && (x.place <= part || x.place > n - part); }), recalled);
    var middle = of(now, part, n - part);
    var extra = this.state.results.length - r.length;
    return {
      bars: [
        bar('Written right away: first ' + part + ' words', now, 0, part, true),
        bar('Written right away: words in the middle', now, part, n - part, false),
        bar('Written right away: last ' + part + ' words', now, n - part, n, true),
        bar('Written after sums: first ' + part + ' words', later, 0, part, true),
        bar('Written after sums: words in the middle', later, part, n - part, false),
        bar('Written after sums: last ' + part + ' words', later, n - part, n, true)
      ],
      lines: extra ? ['<span style="color:#9aa6b2;">Words that you wrote and that were not in the list, or were written twice: ' + extra + '.</span>'] : [],
      interpret: {
        effect: ends === null || middle === null ? null : ends - middle,
        unit: 'percentage points',
        effectName: 'serial position effect (first and last words compared with the middle, written right away)',
        small: 10,
        n: r.filter(function (x) { return x.when === now; }).length,
        note: 'The sums usually take away the advantage of the last words and leave that of the first ones.'
      }
    };
  },

  table: function () {
    return {
      headers: ['row', 'list', 'written', 'place_in_list', 'word', 'recalled', 'what_was_written', 'written_as_number', 'time_ms'],
      rows: this.state.results.map(function (x) {
        return [x.trial, x.list, x.when, x.place, x.word, x.recalled, x.written, x.order, x.rt === null ? '' : Math.round(x.rt)];
      })
    };
  }
});
