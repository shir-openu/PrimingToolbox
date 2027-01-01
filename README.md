# PrimingToolbox

A browser-based, no-code builder for cognitive priming experiments. Design a study, generate
a participant link, collect trial-level responses and export the data — without writing code
and without installing anything.

**Live:** <https://shir-openu.github.io/PrimingToolbox/>

**All 21 experiments on one page:** <https://shir-openu.github.io/PrimingToolbox/experiments.html>

## Why

Running a priming study normally means either writing a bespoke experiment from scratch or
paying for a closed platform. PrimingToolbox puts the standard paradigms behind a template
builder, so a researcher can configure primes, targets, timings and conditions in a form and
get a working, randomized experiment out the other end.

## What it does

- **Template builder** — configure stimuli, conditions, prime and target durations, response
  keys and instruction text for each paradigm, then save the template.
- **Standard paradigms out of the box** — Stroop language-dominance, semantic priming
  (lexical decision), evaluative conditioning, AMP (affect misattribution procedure),
  subliminal and masked priming, number priming.
- **Classics taught beside priming** — false memory (DRM lists), decision framing, levels of
  processing, serial position and anchoring. Each says with its results which characteristics of
  priming it has and which it lacks.
- **Randomization and counterbalancing** — trial order shuffling and condition balancing
  handled by the engine, not by the experimenter.
- **Participant links** — generate a link per experimenter/experiment; participants need only
  a browser.
- **Data collection and export** — trial-level reaction times and responses, retrievable
  through the *Get My Data* page and exportable as CSV.

## Built with

Vanilla JavaScript, HTML and CSS — no framework and no build step. Optional cloud persistence
uses [Supabase](https://supabase.com/); the schema lives in [`sql/`](sql/).

## How to run locally

```bash
git clone https://github.com/shir-openu/PrimingToolbox.git
cd PrimingToolbox
python -m http.server 8000
```

Then open <http://localhost:8000/>. A static server is required — several pages fetch
sibling files, which the browser blocks when a page is opened directly from the filesystem.

Run the test suite with Node:

```bash
node tests/run_all.js
```

## Status and limitations

- This is **research software**, not a commercial product.
- The experiment engine, the builders and CSV export run entirely in the browser and need no
  account. **Cloud storage is optional** and requires your own Supabase project — create it,
  run [`sql/RUN_THIS_ONE_FILE.sql`](sql/RUN_THIS_ONE_FILE.sql), and point the client at your
  own instance. The public demo's backend is not guaranteed to be available.
- Subliminal and masked-priming timings are limited by browser frame timing. The engine
  records the *measured* prime duration alongside the requested one; treat the measured value
  as the real one when analysing results.
- Paradigm coverage is uneven — see [`tests/`](tests/) for what is actually verified.

## Article

The ABCD framework behind the repetition/priming templates is written up in
[`article/abcd-framework.html`](article/abcd-framework.html).

## License

[MIT](LICENSE) © Shir Sivroni. Danit, the talking guide, is not part of it: all rights reserved.

<!-- PREVIOUS VERSION ON GITHUB (before the page with all experiments, 2027-01-01): https://github.com/shir-openu/PrimingToolbox/blob/e892107/README.md -->
