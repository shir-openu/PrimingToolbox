// The two conditions of every experiment differ in the prime and in nothing else, and a hasty second
// click costs nobody a trial.
//
// WHAT THIS GUARDS (2026-12-28). A difference between two conditions is an effect of the prime only when
// both were measured on the same material. In several tasks the material was drawn at random for each
// trial, or was fixed by its place in a list, so one condition could get the easier words, and with one
// condition for each participant the two groups always got two different sets of puzzles. In others a
// second click answered the next item before it was on the screen, a setting of the builder changed
// nothing, or a listener outlived the task it belonged to.
//
// Run with:
//   NODE_PATH=D:/Dropbox/Research/PRIMING_TOOLBOX/PRESENTATIONS/node_modules node tests/balanced_material.test.js
const puppeteer = require('puppeteer');

const INDEX = 'file:///D:/Dropbox/Research/PRIMING_TOOLBOX/index.html';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  <<' + extra + '>>' : '')); }
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new',
    args: ['--allow-file-access-from-files', '--disable-background-timer-throttling',
           '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
  });
  async function open() {
    const p = await browser.newPage();
    await p.setCacheEnabled(false);
    await p.setRequestInterception(true);
    p.on('request', r => /supabase\.(co|in)|workers\.dev|beacon\.js/.test(r.url()) ? r.abort() : r.continue());
    p.errors = [];
    p.on('pageerror', e => p.errors.push(e.message));
    await p.evaluateOnNewDocument(() => { window.alert = function () {}; window.__PTBX_NO_TELEMETRY = true; });
    await p.goto(INDEX, { waitUntil: 'networkidle2' });
    await new Promise(r => setTimeout(r, 400));
    await p.evaluate(() => {
      PTA.saveAllResults = async () => ({ data: null });
      PTA.saveToSupabase = () => {};
      window.tally = list => list.reduce((o, x) => { o[x] = (o[x] || 0) + 1; return o; }, {});
      window.same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
      window.spread = o => { const v = Object.values(o); return Math.max(...v) - Math.min(...v); };
      window.nap = ms => new Promise(r => setTimeout(r, ms));
    });
    return p;
  }

  console.log('\n[number priming]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const out = { runs: 0, sameTargets: 0, repeats: 0, wrongSide: 0, uneven: 0, lengths: new Set(), orders: new Set() };
      for (let i = 0; i < 60; i++) {
        const t = NumberPriming.generateTrials();
        const c = t.filter(x => x.congruent), n = t.filter(x => !x.congruent);
        out.runs++;
        out.lengths.add(t.length);
        if (same(tally(c.map(x => x.target)), tally(n.map(x => x.target)))) out.sameTargets++;
        out.repeats += t.filter(x => x.prime === x.target).length;
        out.wrongSide += t.filter(x => ((x.prime < 5) === (x.target < 5)) !== x.congruent ||
          x.correctResponse !== (x.target < 5 ? 'smaller' : 'larger')).length;
        if (spread(tally(t.map(x => x.target))) > 0) out.uneven++;
        out.orders.add(t.map(x => x.prime + '' + x.target).join());
      }
      return Object.assign(out, { lengths: [...out.lengths], orders: out.orders.size });
    });
    ok('48 trials, as before', r.lengths.length === 1 && r.lengths[0] === 48, String(r.lengths));
    ok('both conditions are judged on the same targets, in every run', r.sameTargets === r.runs, r.sameTargets + ' of ' + r.runs);
    ok('every target comes equally often', r.uneven === 0, String(r.uneven));
    ok('no prime is the target itself', r.repeats === 0, String(r.repeats));
    ok('congruent means the same side of the reference, and the answers fit', r.wrongSide === 0, String(r.wrongSide));
    ok('every run has an order of its own', r.orders === r.runs, String(r.orders));
    await p.close();
  }

  console.log('\n[masked repetition]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const out = { runs: 40, both: 0, evenPrimes: 0, self: 0, halves: new Set() };
      MaskedLexical.repetitions = 2;
      for (let i = 0; i < out.runs; i++) {
        const t = MaskedLexical.buildTrials(false).filter(x => x.lexical === 'word');
        const rep = tally(t.filter(x => x.condition === 'repetition').map(x => x.target));
        const unr = t.filter(x => x.condition === 'unrelated');
        if (Object.values(rep).every(n => n === 1) && same(rep, tally(unr.map(x => x.target)))) out.both++;
        if (spread(tally(unr.map(x => x.prime))) === 0) out.evenPrimes++;
        out.self += unr.filter(x => x.prime.toUpperCase() === x.target).length;
      }
      MaskedLexical.repetitions = 1;
      for (let i = 0; i < 20; i++) out.halves.add(MaskedLexical.buildTrials(false).filter(x => x.condition === 'repetition').map(x => x.target).sort().join());
      const f = MaskedLexical.buildTrials(false).filter(x => x.condition === 'filler');
      return Object.assign(out, { halves: out.halves.size, fillers: spread(tally(f.map(x => x.prime))) });
    });
    ok('over two passes every word is primed by itself once and by another word once', r.both === r.runs, r.both + ' of ' + r.runs);
    ok('every unrelated prime is used equally often', r.evenPrimes === r.runs, r.evenPrimes + ' of ' + r.runs);
    ok('an unrelated prime is never the target', r.self === 0, String(r.self));
    ok('which words are repeated is drawn for every run', r.halves > 10, String(r.halves));
    ok('the primes of the nonwords are dealt evenly', r.fillers <= 1, String(r.fillers));
    await p.close();
  }

  console.log('\n[affective, AMP, sentences, letters]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const out = { runs: 40, targets: 0, primes: 0, words: new Set(), amp: new Set(), forms: 0, firsts: new Set(), passes: 0, extra: 0, probes: 0 };
      for (let i = 0; i < out.runs; i++) {
        const t = Affective.buildTrials();
        const c = t.filter(x => x.congruent), n = t.filter(x => !x.congruent);
        if (same(tally(c.map(x => x.target)), tally(n.map(x => x.target)))) out.targets++;
        if (same(tally(c.map(x => x.prime)), tally(n.map(x => x.prime)))) out.primes++;
        out.words.add(t.map(x => x.target).sort().join());

        AMP.config.trials.perCondition = 1;                    // one trial of each kind: which picture?
        out.amp.add(AMP.generateTrials().filter(x => x.primeType === 'positive')[0].primeId);

        SyntacticPriming.repetitions = 1;
        const s = SyntacticPriming.buildTrials(false);
        const sets = {};
        s.forEach(x => { const k = x.item.set; sets[k] = sets[k] || {}; sets[k][x.primeForm] = (sets[k][x.primeForm] || 0) + 1; });
        if (Object.values(sets).every(o => Object.keys(o).length === 2 && spread(o) <= 1)) out.forms++;
        const one = s.find(x => x.item === SyntacticPriming.data.items[0]);
        out.firsts.add(one.primeForm);
        SyntacticPriming.repetitions = 2;
        const two = SyntacticPriming.buildTrials(false);
        if (SyntacticPriming.data.items.every(it => new Set(two.filter(x => x.item === it).map(x => x.primeForm)).size === 2)) out.passes++;

        NegativePriming.buildPairs(false).filter(x => x.condition === 'ignored-repetition').forEach(x => {
          out.probes++;
          if (x.probe.distractor === x.prime.target || x.probe.distractor === x.prime.distractor || x.probe.target !== x.prime.distractor) out.extra++;
        });
      }
      return Object.assign(out, { words: out.words.size, amp: out.amp.size, firsts: out.firsts.size });
    });
    ok('affective: the same targets in both conditions', r.targets === r.runs, r.targets + ' of ' + r.runs);
    ok('affective: the same primes in both conditions', r.primes === r.runs, r.primes + ' of ' + r.runs);
    ok('affective: which words is drawn for every run', r.words > 10, String(r.words));
    ok('AMP: a short run does not always show the first picture of the list', r.amp > 2, String(r.amp));
    ok('sentences: both structures prime equally often in each kind of sentence', r.forms === r.runs, r.forms + ' of ' + r.runs);
    ok('sentences: the structure that primes an event changes between runs', r.firsts === 2, String(r.firsts));
    ok('sentences: over two passes each event is primed by both', r.passes === r.runs, r.passes + ' of ' + r.runs);
    ok('letters: an ignored-repetition probe repeats the ignored letter only (' + r.probes + ' probes)', r.extra === 0, String(r.extra));
    await p.close();
  }

  console.log('\n[one condition for each participant: the material is not tied to it]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const out = {};
      [['goal', window.GoalPriming, 'anagramKey'], ['moral', window.MoralPriming, 'itemKey'], ['money', window.MoneyPriming, 'puzzleKey']].forEach(([name, M, key]) => {
        if (!M) { out[name] = 'module not found'; return; }
        M.betweenSubjects = true;
        M.open();
        const seen = {};
        for (let i = 0; i < 80; i++) { M.start(); const b = M.state.blocks[0]; seen[b.condition + '/' + b[key]] = 1; if (M.state.blocks.length !== 1) seen.extra = 1; }
        M.betweenSubjects = false;
        const both = {};
        for (let i = 0; i < 80; i++) { M.start(); const [a, b] = M.state.blocks; both[a.condition + '/' + a[key]] = 1; if (a[key] === b[key] || a.condition === b.condition) both.clash = 1; }
        M.close();
        out[name] = Object.keys(seen).length + ' ' + Object.keys(both).length + (seen.extra ? ' extra' : '') + (both.clash ? ' clash' : '');
      });
      return out;
    });
    for (const k of ['goal', 'moral', 'money']) ok(k + ': all four pairs of condition and material occur, in both designs', r[k] === '4 4', String(r[k]));
    await p.close();
  }

  console.log('\n[the engine]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const list = type => { loadExperimentConfig(type); PTA.Engine.init(currentConfig).generateTrials(); return PTA.Engine.state.trials; };
      const s = list('stroop').filter(x => !x.congruent);
      const w = list('semantic'), a = list('affective');
      const by = (t, c) => tally(t.filter(x => x.condition === c).map(x => x.target));
      return {
        stroopWords: tally(s.map(x => x.wordMeaning)), stroopInks: tally(s.map(x => x.inkColor)), clash: s.filter(x => x.wordMeaning === x.inkColor).length,
        n: w.length, conditions: tally(w.map(x => x.condition)), answers: tally(w.map(x => x.correctResponse)),
        sameWords: same(by(w, 'related'), by(w, 'unrelated')), each: spread(tally(w.map(x => x.target))), primes: spread(tally(w.map(x => x.prime))),
        an: a.length, aConditions: tally(a.map(x => x.condition)), aSame: same(by(a, 'congruent'), by(a, 'incongruent')), aAnswers: tally(a.map(x => x.correctResponse))
      };
    });
    ok('Stroop: every colour word comes equally often in the incongruent trials', Object.keys(r.stroopWords).length === 4 && new Set(Object.values(r.stroopWords)).size === 1, JSON.stringify(r.stroopWords));
    ok('Stroop: and never in its own ink', r.clash === 0 && new Set(Object.values(r.stroopInks)).size === 1, JSON.stringify(r.stroopInks));
    ok('semantic: words after related and after unrelated primes, and as many nonwords', r.n === 32 && r.conditions.related === 8 && r.conditions.unrelated === 8 && r.conditions.nonword === 16, JSON.stringify(r.conditions));
    ok('semantic: the same words in both conditions, every target and prime equally often', r.sameWords && r.each === 0 && r.primes === 0);
    ok('semantic: half of the right answers are "word"', r.answers.word === 16 && r.answers.nonword === 16, JSON.stringify(r.answers));
    ok('affective: 16 congruent and 16 incongruent trials on the same targets', r.an === 32 && r.aConditions.congruent === 16 && r.aConditions.incongruent === 16 && r.aSame, JSON.stringify(r.aConditions));
    ok('affective: every trial has a right answer', r.aAnswers.positive === 16 && r.aAnswers.negative === 16, JSON.stringify(r.aAnswers));

    const shown = await p.evaluate(() => {
      loadExperimentConfig('semantic');
      const mk = (condition, rt) => ({ condition, rt, correct: true, response: 'x' });
      const results = [mk('related', 500), mk('unrelated', 540), mk('nonword', 600)];
      document.dispatchEvent(new CustomEvent('experimentComplete', { detail: { results, stats: { meanRT: 547, errorRate: 0, totalTrials: 3, conditions: [
        { condition: 'nonword', n: 1, meanRT: 600 }, { condition: 'related', n: 1, meanRT: 500 }, { condition: 'unrelated', n: 1, meanRT: 540 }] } } }));
      return document.getElementById('resultsGrid').textContent.replace(/\s+/g, ' ');
    });
    ok('semantic: the results name the effect, unrelated minus related', /Difference 40 ms \(unrelated . related\)/.test(shown), shown);
    await p.close();
  }

  console.log('\n[a second click]');
  {
    const p = await open();
    const r = await p.evaluate(async () => {
      const out = {};
      // the sentence task: a fifth word, and "start again" just after the fourth
      const host = document.createElement('div'); host.id = 'probe-phase'; document.body.appendChild(host);
      const done = []; const mod = {}; PTK.timers(mod);
      const items = [1, 2, 3].map(i => ({ words: ['a' + i, 'b' + i, 'c' + i, 'd' + i, 'e' + i], condition: 'neutral' }));
      PTK.scrambledPhase({ mod, rootId: 'probe-phase', items, iti: 60, onItem: it => done.push(it.words[0]), onDone: () => done.push('end') });
      for (let i = 0; i < 3; i++) {
        host.querySelectorAll('#probe-phase-chips button').forEach(b => b.click());      // all five words
        document.getElementById('probe-phase-reset').click();
        await nap(140);
      }
      out.sentences = done.join();

      // the pleasantness scale
      RepetitionPriming.timing.iti_ms = 60; RepetitionPriming.timing.study_ms = 60000;
      RepetitionPriming.open(); RepetitionPriming.start();
      const words = RepetitionPriming.state.studyList.map(x => x.word);
      for (let i = 0; i < words.length; i++) {
        const b = document.querySelectorAll('#repetition-scale button'); b[2].click(); b[3].click();
        await nap(110);
      }
      out.rated = RepetitionPriming.state.studyRatings.map(x => x.word).join() === words.join();
      out.ratings = RepetitionPriming.state.studyRatings.length + ' of ' + words.length;
      RepetitionPriming.close();

      // the anagrams
      const G = window.GoalPriming;
      G.timing.iti_ms = 60; G.open(); G.start(); G.runAnagramPhase(G.state.blocks[0]);
      const input = document.getElementById('goal-anagram-answer');
      input.value = G.state.anagrams[0]; G.submitAnagram(); G.submitAnagram();             // Enter twice
      await nap(140);
      input.value = G.state.anagrams[1]; G.submitAnagram(); G.skipAnagram();
      await nap(140);
      out.anagrams = G.state.results.map(x => x.item + ':' + x.solved).join();
      G.close();
      return out;
    });
    ok('sentences: each set is recorded once', r.sentences === 'a1,a2,a3,end', r.sentences);
    ok('repetition: each study word is rated once and none is skipped', r.rated, r.ratings);
    ok('anagrams: a second Enter does not answer the next one', r.anagrams === '1:true,2:true', r.anagrams);
    await p.close();
  }

  console.log('\n[evaluative conditioning: the builder and the shapes]');
  {
    const p = await open();
    const r = await p.evaluate(async () => {
      const E = EvaluativeConditioning, out = {};
      const firsts = new Set();
      for (let i = 0; i < 40; i++) { E.generateCSUSPairings(); firsts.add(E.state.csUSPairings.filter(x => x.usValence === 'positive').map(x => x.cs.id).sort().join()); }
      out.halves = firsts.size;
      out.balanced = E.state.csUSPairings.filter(x => x.usValence === 'positive').length * 2 === E.state.csUSPairings.length;
      const set = (id, v) => { document.getElementById(id).value = v; };
      E.openBuilder();
      set('builder-pairings', '5'); set('builder-cs-duration', '700'); set('builder-iti', '600'); set('builder-rating-scale', '9');
      let link = null; const show = E.showLinkModal; E.showLinkModal = l => { link = l; };
      document.getElementById('ecExperimenterEmail').value = 'a@b.co'; document.getElementById('ecExperimentId').value = 'probe';
      E.generateLink(); E.showLinkModal = show;
      out.link = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(link.split('?ec=')[1]))))).params;
      E.previewFromBuilder();
      out.params = E.params;
      E.open();
      out.setup = document.getElementById('evaluative-setup').textContent.replace(/\s+/g, ' ');
      E.start(); E._clearTimers(); E.startTestPhase(); E._clearTimers();
      const row = [...document.querySelectorAll('#rating-scale-container .rating-button')];
      out.buttons = row.map(b => b.textContent + '/' + b.dataset.value).join(' ');
      out.said = document.getElementById('test-stimulus').textContent.replace(/\s+/g, ' ');
      E.params.fixationDuration = 10; E.params.iti = 10; E.runTestTrial(); await nap(60);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: '9', bubbles: true }));
      out.nine = (E.state.testResults[0] || {}).rating;
      await nap(80);
      document.querySelectorAll('#rating-scale-container .rating-button')[7].click();
      out.eight = (E.state.testResults[1] || {}).rating;
      E._clearTimers(); E.params.ratingScale = 7; E.fitRatingScale();
      out.back = document.querySelectorAll('#rating-scale-container .rating-button').length;
      return out;
    });
    ok('which shapes get the pleasant words is drawn for every run, half and half', r.halves > 2 && r.balanced, String(r.halves));
    ok('duration, interval and scale reach the preview', r.params.csDuration === 700 && r.params.usDuration === 700 && r.params.iti === 10 && r.params.ratingScale === 7 && r.params.pairingsPerCS === 5, JSON.stringify(r.params));
    ok('and the participant link', r.link.csDuration === 700 && r.link.iti === 600 && r.link.ratingScale === 9 && r.link.pairingsPerCS === 5, JSON.stringify(r.link));
    ok('a 1-9 scale has nine buttons', r.buttons === [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => n + '/' + n).join(' '), r.buttons);
    ok('the setup screen says 1-9', /Use scale 1-9 or keyboard keys/.test(r.setup), r.setup.slice(-260));
    ok('the instructions say 9', /to 9 \(Very Pleasant\)/.test(r.said), r.said.slice(0, 200));
    ok('9 on the keyboard and 8 with the mouse are recorded', r.nine === 9 && r.eight === 8, r.nine + ' ' + r.eight);
    ok('and a 1-7 scale has seven again', r.back === 7, String(r.back));
    await p.close();
  }

  console.log('\n[what is written on the page]');
  {
    const p = await open();
    const r = await p.evaluate(() => {
      const text = id => document.getElementById(id).textContent.replace(/\s+/g, ' ');
      return { semantic: text('semantic-setup'), amp: text('amp-setup'), ampChoices: text('amp-builder-trials'),
               choices: text('semantic-builder-trials'), n: Semantic.generateTrials().length,
               ampN: (AMP.config.trials.perCondition = 12, AMP.generateTrials().length),
               keys: [Semantic.responseKeys.word, Semantic.responseKeys.nonword, AMP.config.response.pleasant.key, AMP.config.response.unpleasant.key].join() };
    });
    ok('the keys are the arrows', r.keys === 'arrowright,arrowleft,arrowright,arrowleft', r.keys);
    ok('and the Hebrew instructions of both tasks say so', !/[JFIE] = /.test(r.semantic + r.amp) && /\u2192 = /.test(r.semantic) && /\u2192 = /.test(r.amp));
    ok('the semantic demonstration has 60 trials', r.n === 60, String(r.n));
    ok('the number of AMP trials on the menu is the real one', r.ampN === 36 && /12 \(Standard - 36 trials\)/.test(r.ampChoices), r.ampN + ' ' + r.ampChoices);
    ok('no page error', p.errors.length === 0, p.errors[0]);
    await p.close();
  }

  console.log('\n[a task closed at "practice finished"]');
  {
    const p = await open();
    const r = await p.evaluate(async () => {
      const out = {};
      const M = MaskedLexical;
      Object.assign(M.timing, { mask_ms: 20, prime_ms: 20, target_ms: 40, iti_ms: 10 }); M.practiceTrials = 2; M.open(); M.start();
      for (let i = 0; i < 200 && !M._practiceGo; i++) await nap(10);
      out.reached = !!M._practiceGo;
      M.close();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: M.responseKeys.word, bubbles: true }));
      await nap(150);
      out.masked = M.state.results.length + ' ' + M._timers.length;
      const N = NegativePriming;
      Object.assign(N.timing, { fixation_ms: 10, display_ms: 20, iti_ms: 10 }); N.practiceTrials = 1; N.open(); N.start();
      for (let i = 0; i < 200 && !N._practiceGo; i++) await nap(10);
      out.reachedLetters = !!N._practiceGo;
      N.close();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: N.data.letters[0], bubbles: true }));
      await nap(150);
      out.letters = N.state.results.length;
      out.practice = N.state.isPractice;
      return out;
    });
    ok('masked: a key pressed after the close starts nothing', r.reached && r.masked === '0 0', JSON.stringify(r));
    ok('letters: a key pressed after the close starts nothing', r.reachedLetters && r.letters === 0 && r.practice === true, JSON.stringify(r));
    await p.close();
  }

  await browser.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('HARNESS ERROR', e); process.exit(2); });
