/**
 * =====================================================
 * PrimingToolbox - Levels of Processing (_fab)
 * =====================================================
 *
 * Craik, F. I. M., and Tulving, E. (1975). Depth of processing and the retention of words in episodic
 * memory. Journal of Experimental Psychology: General, 104(3), 268-294.
 * https://doi.org/10.1037/0096-3445.104.3.268
 * With the fourth question of Rogers, T. B., Kuiper, N. A., and Kirker, W. S. (1977). Self-reference
 * and the encoding of personal information. Journal of Personality and Social Psychology, 35(9),
 * 677-688. https://doi.org/10.1037/0022-3514.35.9.677
 *
 * The same kind of word is met with four questions, from its surface to oneself: is it in capital
 * letters, does it rhyme with ..., does it mean about the same as ..., does it describe you. Later
 * comes a memory test that nobody announced: which words were there?
 *
 *   QUESTIONS  half of the words, a quarter of them with each question; for the first three
 *              questions "yes" is right in half of the cases
 *   TEST       all the words, in random order
 *
 * Which word meets which question, and which words are new, is drawn for every participant. The
 * words are adjectives, because only those can be asked about oneself. Every rhyme was checked
 * against the CMU pronouncing dictionary, and so was every word that must not rhyme.
 *
 * THE TEST IS A SURPRISE. The setup screen says that there is a second part and that it is
 * explained when it comes, and nothing more.
 *
 * @module LevelsOfProcessing
 * @requires PTA (js/core_fab.js), PTK (js/paradigm_kit_fab.js), PTK.classic (js/classic_kit_fab.js)
 */
window.LevelsOfProcessing = PTK.classic({

  key: 'levels-of-processing',
  name: 'LevelsOfProcessing',

  data: {
    words: [
      { word: 'kind', rhyme: 'mind', noRhyme: 'cherry', meaning: 'caring', noMeaning: 'stable' },
      { word: 'bold', rhyme: 'gold', noRhyme: 'pie', meaning: 'daring', noMeaning: 'useful' },
      { word: 'calm', rhyme: 'palm', noRhyme: 'green', meaning: 'relaxed', noMeaning: 'honest' },
      { word: 'shy', rhyme: 'sky', noRhyme: 'chair', meaning: 'timid', noMeaning: 'strict' },
      { word: 'brave', rhyme: 'cave', noRhyme: 'rain', meaning: 'courageous', noMeaning: 'pleased' },
      { word: 'neat', rhyme: 'street', noRhyme: 'plate', meaning: 'tidy', noMeaning: 'tender' },
      { word: 'quick', rhyme: 'brick', noRhyme: 'boot', meaning: 'fast', noMeaning: 'modest' },
      { word: 'smart', rhyme: 'chart', noRhyme: 'swim', meaning: 'intelligent', noMeaning: 'hurried' },
      { word: 'loud', rhyme: 'crowd', noRhyme: 'hired', meaning: 'noisy', noMeaning: 'untidy' },
      { word: 'sad', rhyme: 'dad', noRhyme: 'sticky', meaning: 'unhappy', noMeaning: 'inquisitive' },
      { word: 'funny', rhyme: 'honey', noRhyme: 'glossy', meaning: 'amusing', noMeaning: 'heartless' },
      { word: 'lazy', rhyme: 'daisy', noRhyme: 'lumpy', meaning: 'idle', noMeaning: 'faithful' },
      { word: 'polite', rhyme: 'kite', noRhyme: 'ready', meaning: 'courteous', noMeaning: 'watchful' },
      { word: 'strong', rhyme: 'song', noRhyme: 'candy', meaning: 'powerful', noMeaning: 'genuine' },
      { word: 'rude', rhyme: 'food', noRhyme: 'bank', meaning: 'impolite', noMeaning: 'exact' },
      { word: 'silly', rhyme: 'chilly', noRhyme: 'fern', meaning: 'foolish', noMeaning: 'direct' },
      { word: 'jolly', rhyme: 'trolley', noRhyme: 'pad', meaning: 'cheerful', noMeaning: 'ferocious' },
      { word: 'merry', rhyme: 'cherry', noRhyme: 'rental', meaning: 'joyful', noMeaning: 'weak' },
      { word: 'sly', rhyme: 'pie', noRhyme: 'tumble', meaning: 'sneaky', noMeaning: 'independent' },
      { word: 'keen', rhyme: 'green', noRhyme: 'tasty', meaning: 'eager', noMeaning: 'uninterested' },
      { word: 'fair', rhyme: 'chair', noRhyme: 'dressy', meaning: 'just', noMeaning: 'frightened' },
      { word: 'plain', rhyme: 'rain', noRhyme: 'furious', meaning: 'simple', noMeaning: 'pleasant' },
      { word: 'great', rhyme: 'plate', noRhyme: 'jewel', meaning: 'excellent', noMeaning: 'untamed' },
      { word: 'cute', rhyme: 'boot', noRhyme: 'royal', meaning: 'adorable', noMeaning: 'pampered' },
      { word: 'grim', rhyme: 'swim', noRhyme: 'shirt', meaning: 'gloomy', noMeaning: 'self-satisfied' },
      { word: 'tired', rhyme: 'hired', noRhyme: 'deer', meaning: 'sleepy', noMeaning: 'nervous' },
      { word: 'picky', rhyme: 'sticky', noRhyme: 'mice', meaning: 'choosy', noMeaning: 'boring' },
      { word: 'bossy', rhyme: 'glossy', noRhyme: 'hunt', meaning: 'pushy', noMeaning: 'appealing' },
      { word: 'grumpy', rhyme: 'lumpy', noRhyme: 'pierce', meaning: 'irritable', noMeaning: 'athletic' },
      { word: 'steady', rhyme: 'ready', noRhyme: 'snail', meaning: 'stable', noMeaning: 'occupied' },
      { word: 'handy', rhyme: 'candy', noRhyme: 'tree', meaning: 'useful', noMeaning: 'ordinary' },
      { word: 'frank', rhyme: 'bank', noRhyme: 'sword', meaning: 'honest', noMeaning: 'talented' },
      { word: 'stern', rhyme: 'fern', noRhyme: 'shared', meaning: 'strict', noMeaning: 'easygoing' },
      { word: 'glad', rhyme: 'pad', noRhyme: 'boiled', meaning: 'pleased', noMeaning: 'careless' },
      { word: 'gentle', rhyme: 'rental', noRhyme: 'child', meaning: 'tender', noMeaning: 'special' },
      { word: 'humble', rhyme: 'tumble', noRhyme: 'rice', meaning: 'modest', noMeaning: 'daring' },
      { word: 'hasty', rhyme: 'tasty', noRhyme: 'rug', meaning: 'hurried', noMeaning: 'caring' },
      { word: 'messy', rhyme: 'dressy', noRhyme: 'fence', meaning: 'untidy', noMeaning: 'relaxed' },
      { word: 'curious', rhyme: 'furious', noRhyme: 'gull', meaning: 'inquisitive', noMeaning: 'timid' },
      { word: 'cruel', rhyme: 'jewel', noRhyme: 'farming', meaning: 'heartless', noMeaning: 'courageous' },
      { word: 'loyal', rhyme: 'royal', noRhyme: 'forty', meaning: 'faithful', noMeaning: 'tidy' },
      { word: 'alert', rhyme: 'shirt', noRhyme: 'dizzy', meaning: 'watchful', noMeaning: 'fast' },
      { word: 'sincere', rhyme: 'deer', noRhyme: 'lifted', meaning: 'genuine', noMeaning: 'intelligent' },
      { word: 'precise', rhyme: 'mice', noRhyme: 'formal', meaning: 'exact', noMeaning: 'noisy' },
      { word: 'blunt', rhyme: 'hunt', noRhyme: 'yellow', meaning: 'direct', noMeaning: 'unhappy' },
      { word: 'fierce', rhyme: 'pierce', noRhyme: 'necklace', meaning: 'ferocious', noMeaning: 'amusing' },
      { word: 'frail', rhyme: 'snail', noRhyme: 'cheek', meaning: 'weak', noMeaning: 'idle' },
      { word: 'free', rhyme: 'tree', noRhyme: 'mind', meaning: 'independent', noMeaning: 'courteous' },
      { word: 'bored', rhyme: 'sword', noRhyme: 'gold', meaning: 'uninterested', noMeaning: 'powerful' },
      { word: 'scared', rhyme: 'shared', noRhyme: 'palm', meaning: 'frightened', noMeaning: 'impolite' },
      { word: 'spoiled', rhyme: 'boiled', noRhyme: 'sky', meaning: 'pampered', noMeaning: 'foolish' },
      { word: 'wild', rhyme: 'child', noRhyme: 'cave', meaning: 'untamed', noMeaning: 'cheerful' },
      { word: 'nice', rhyme: 'rice', noRhyme: 'street', meaning: 'pleasant', noMeaning: 'joyful' },
      { word: 'smug', rhyme: 'rug', noRhyme: 'brick', meaning: 'self-satisfied', noMeaning: 'sneaky' },
      { word: 'tense', rhyme: 'fence', noRhyme: 'chart', meaning: 'nervous', noMeaning: 'eager' },
      { word: 'dull', rhyme: 'gull', noRhyme: 'crowd', meaning: 'boring', noMeaning: 'just' },
      { word: 'charming', rhyme: 'farming', noRhyme: 'dad', meaning: 'appealing', noMeaning: 'simple' },
      { word: 'sporty', rhyme: 'forty', noRhyme: 'honey', meaning: 'athletic', noMeaning: 'excellent' },
      { word: 'busy', rhyme: 'dizzy', noRhyme: 'daisy', meaning: 'occupied', noMeaning: 'adorable' },
      { word: 'gifted', rhyme: 'lifted', noRhyme: 'kite', meaning: 'talented', noMeaning: 'gloomy' },
      { word: 'normal', rhyme: 'formal', noRhyme: 'song', meaning: 'ordinary', noMeaning: 'sleepy' },
      { word: 'mellow', rhyme: 'yellow', noRhyme: 'food', meaning: 'easygoing', noMeaning: 'choosy' },
      { word: 'reckless', rhyme: 'necklace', noRhyme: 'chilly', meaning: 'careless', noMeaning: 'pushy' },
      { word: 'unique', rhyme: 'cheek', noRhyme: 'trolley', meaning: 'special', noMeaning: 'irritable' }
    ]
  },

  timing: {
    question_ms: 1200,        // the question stands alone, so that it is read before the word
    iti_ms: 300
  },

  // from the surface of the word to oneself; the names are what the files say
  KINDS: ['letters', 'sound', 'meaning', 'yourself'],

  texts: function () {
    var asked = 4 * Math.max(1, Math.floor(this.data.words.length / 8));
    return {
      name: 'Levels of Processing',
      coverName: 'Questions about words',
      source: 'Craik and Tulving (1975); Rogers, Kuiper and Kirker (1977)',
      accent: '#39d461',
      instructions: 'Answer a short question about each word.',
      length: asked + ' short questions and a second part. About five minutes.',
      howToPlay: [
        'A question appears first, and then a word. Answer the question about the word with <b>Yes</b> or <b>No</b>.',
        'There are four kinds of questions: about the letters of the word, its sound, its meaning, and whether it describes you.',
        'Then there is a <b>second part</b>. It is explained when you get there.'
      ],
      keyLegend: 'Click <b>Yes</b> or <b>No</b>, or press <b>Y</b> or <b>N</b>.',
      example: '<div style="text-align:center;">' +
        '<div style="color:#cbd5e1;">Does it rhyme with "light"?</div>' +
        '<div style="font-size:2rem;font-weight:700;margin:8px 0;">TIGHT</div>' +
        '<div style="color:#4ade80;">&rarr; Yes</div></div>',
      abcd: {
        A: 'The first meeting with the word, and the question that came with it.',
        B: 'Recognizing the word later.',
        C: 'Recognition of words that were asked about by their letters.',
        D: 'Recognition of words that were asked about by their meaning.'
      },
      characteristics: {
        association: 'MET - it is the same word both times, so the association is as strong as it can be.',
        secondariness: 'NOT MET - the word was answered when it first appeared, so it was already primary for its own response.',
        modulation: 'MET - the kind of question changes how often the word is recognized.'
      },
      boundaryNote:
        'This is a memory effect and not priming, for the same reason as repetition priming: two of the three characteristics hold, ' +
        'but the word has already had a response of its own.',
      stimulusGroups: [
        { key: 'words', label: 'Words and what is asked about them', type: 'rows', min: 8,
          fields: [{ key: 'word', label: 'Word' }, { key: 'rhyme', label: 'Rhymes with' }, { key: 'noRhyme', label: 'Does not rhyme with' },
                   { key: 'meaning', label: 'Means' }, { key: 'noMeaning', label: 'Does not mean' }],
          help: 'Half of the words are asked about, chosen by chance for every participant, and the others are the new words of the ' +
                'memory test. Use adjectives, so that "Does it describe you?" can be answered.' }
      ],
      timingFields: [
        { key: 'question_ms', label: 'Question before the word', min: 0, max: 5000, step: 100 },
        { key: 'iti_ms', label: 'Gap between words', min: 0, max: 3000, step: 50 }
      ],
      asm: function (mod) {
        var words = mod.data.words.map(function (w) { return w.word; });
        return {
          instructions: 'Say whether the word was there before.',
          primes: words,
          targets: words,                                  // the same words, which is what fails here
          conditions: ['letters', 'sound', 'meaning', 'yourself'],
          baseline: 'letters',
          response: { 'seen before or not': 'Y N' }
        };
      }
    };
  },

  screens: function () {
    var yesNo = function (yes, no) {
      return '<div style="display:flex;gap:14px;justify-content:center;">' +
        '<button class="btn" style="min-width:130px;" onclick="LevelsOfProcessing.answer(true)">' + yes + '</button>' +
        '<button class="btn" style="min-width:130px;" onclick="LevelsOfProcessing.answer(false)">' + no + '</button></div>';
    };
    return {
      questions: PTK.progressHtml('levels-of-processing-fill') +
        '<div id="levels-of-processing-question" style="font-size:1.35rem;color:#cbd5e1;min-height:2.4rem;margin-top:60px;"></div>' +
        '<div id="levels-of-processing-word" style="font-size:3rem;font-weight:700;min-height:4rem;margin:30px 0 40px;"></div>' + yesNo('Yes', 'No'),
      bridge: '<h2 style="color:#39d461;">The second part</h2>' +
        '<p style="color:#cbd5e1;line-height:1.8;max-width:520px;margin:14px auto 22px;">Words appear one at a time. Half of them were in the first ' +
        'part and half are new. For each word, say whether you <b>saw it in the first part</b>.</p>' +
        '<button class="btn" onclick="LevelsOfProcessing.beginTest()">Continue</button>',
      test: PTK.progressHtml('levels-of-processing-test-fill') +
        '<div style="font-size:1.35rem;color:#cbd5e1;min-height:2.4rem;margin-top:60px;">Did you see this word in the first part?</div>' +
        '<div id="levels-of-processing-item" style="font-size:3rem;font-weight:700;min-height:4rem;margin:30px 0 40px;"></div>' + yesNo('Yes', 'No')
    };
  },

  /** The question for one word, and its right answer (null for the one about oneself). */
  questionFor: function (w, kind, yes) {
    if (kind === 'letters') return { text: 'Is the word in capital letters?', right: yes };
    if (kind === 'sound') return { text: 'Does it rhyme with "' + (yes ? w.rhyme : w.noRhyme) + '"?', right: yes };
    if (kind === 'meaning') return { text: 'Does it mean about the same as "' + (yes ? w.meaning : w.noMeaning) + '"?', right: yes };
    return { text: 'Does it describe you?', right: null };
  },

  begin: function () {
    var self = this;
    var words = PTA.shuffleArray(this.data.words.slice());
    var each = Math.max(1, Math.floor(words.length / 8));
    var asked = [];
    this.KINDS.forEach(function (kind, k) {
      var yes = PTK.halfAndHalf(each), capitals = PTK.halfAndHalf(each);
      words.slice(k * each, (k + 1) * each).forEach(function (w, i) {
        asked.push({ word: w.word, kind: kind, question: self.questionFor(w, kind, yes[i]),
                     capitals: kind === 'letters' ? yes[i] : capitals[i] });
      });
    });
    this.state.asked = PTA.shuffleArray(asked);
    this.state.test = PTA.shuffleArray(asked.concat(words.slice(4 * each).map(function (w) { return { word: w.word, kind: 'new' }; })));
    this.state.at = 0;
    this.show('questions');
    this.answerWithKeys();
    this.ask();
  },

  answerWithKeys: function () {
    var self = this;
    this._keys = { y: function () { self.answer(true); }, n: function () { self.answer(false); } };
  },

  ask: function () {
    var q = this.state.asked[this.state.at], self = this;
    if (!q) { this.show('bridge'); return; }
    PTK.setProgress('levels-of-processing-fill', this.state.at, this.state.asked.length);
    this._locked = true;                                   // no answer before the word is there
    this.id('question').textContent = q.question.text;
    this.id('word').textContent = '';
    this._after(function () {
      self.id('word').textContent = q.capitals ? q.word.toUpperCase() : q.word.toLowerCase();
      self.state.onset = performance.now();
      self._locked = false;
    }, this.timing.question_ms);
  },

  answer: function (yes) {
    if (this._locked) return;                              // a second click answers nothing
    if (this.state.phase !== 'questions' && this.state.phase !== 'test') return;
    this._locked = true;
    var self = this, rt = performance.now() - this.state.onset;
    if (this.state.phase === 'questions') {
      var q = this.state.asked[this.state.at];
      q.answer = yes;
      q.rt = rt;
      this.state.at++;
      this.id('word').textContent = '';
      this.id('question').textContent = '';
      this._after(function () { self.ask(); }, this.timing.iti_ms);
      return;
    }
    var item = this.state.test[this.state.at], old = item.kind !== 'new';
    this.record({
      word: item.word, kind: item.kind, question: old ? item.question.text : '', firstAnswer: old ? item.answer : null,
      firstRight: old && item.question.right !== null ? item.answer === item.question.right : null,
      firstMs: old ? item.rt : null, saidSeen: yes, correct: yes === old, rt: rt
    }, {
      condition: item.kind,
      prime_type: item.kind,
      prime: old ? item.question.text : null,
      prime_label: old ? (item.answer ? 'yes' : 'no') : null,       // the answer in the first part
      prime_duration: old ? Math.round(item.rt) : null,             // and how long it took
      target: item.word,
      target_type: old ? 'seen' : 'new',
      response: yes ? 'seen' : 'new',
      correct_response: old ? 'seen' : 'new',
      correct: yes === old,
      rt: rt
    });
    this.state.at++;
    this.id('item').textContent = '';
    this._after(function () { self.showItem(); }, this.timing.iti_ms);
  },

  beginTest: function () {
    if (this.state.phase !== 'bridge') return;
    this.state.at = 0;
    this.show('test');
    this.answerWithKeys();
    this.showItem();
  },

  showItem: function () {
    var item = this.state.test[this.state.at];
    if (!item) { this.finish(); return; }
    PTK.setProgress('levels-of-processing-test-fill', this.state.at, this.state.test.length);
    this.id('item').textContent = item.word.toLowerCase();
    this.state.onset = performance.now();
    this._locked = false;
  },

  summary: function () {
    var r = this.state.results;
    var seen = function (kind) {
      return PTK.share(r.filter(function (x) { return x.kind === kind; }), function (x) { return x.saidSeen; });
    };
    var letters = seen('letters'), meaning = seen('meaning');
    var checked = r.filter(function (x) { return x.firstRight !== null; });
    return {
      bars: [
        { label: 'Is it in capital letters?', value: letters },
        { label: 'Does it rhyme with ...?', value: seen('sound') },
        { label: 'Does it mean about the same as ...?', value: meaning, strong: true },
        { label: 'Does it describe you?', value: seen('yourself'), strong: true },
        { label: 'New words that you thought you had seen', value: seen('new') }
      ],
      lines: [
        '<span style="color:#9aa6b2;">The bars say how many of the words you recognized, by the question that you had answered about them. ' +
        'Of the first three questions you answered ' + PTK.share(checked, function (x) { return x.firstRight; }) + '% correctly.</span>'
      ],
      interpret: {
        effect: letters === null || meaning === null ? null : meaning - letters,
        unit: 'percentage points',
        effectName: 'levels-of-processing effect (meaning compared with letters)',
        small: 10,
        n: r.filter(function (x) { return x.kind === 'letters' || x.kind === 'meaning'; }).length,
        note: 'Nobody told you that a memory test would come, and nobody asked you to learn the words. What you did with a word was enough.'
      }
    };
  },

  table: function () {
    return {
      headers: ['trial', 'word', 'first_part', 'question', 'first_answer', 'first_answer_right', 'first_time_ms', 'said_seen', 'correct', 'time_ms'],
      rows: this.state.results.map(function (x) {
        return [x.trial, x.word, x.kind, x.question, x.firstAnswer === null ? '' : (x.firstAnswer ? 'yes' : 'no'),
                x.firstRight === null ? '' : x.firstRight, x.firstMs === null ? '' : Math.round(x.firstMs), x.saidSeen, x.correct, Math.round(x.rt)];
      })
    };
  }
});
