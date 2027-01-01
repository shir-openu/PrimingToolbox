/* The questionnaire library (questionnaires/index.html): find a questionnaire, fill it in, see its score, print it, send it as a link.
   Everything happens in the browser: no answer is sent or saved anywhere.
   Data (made by build_library.py): data/index.json with the page; data/q/<id>.json, data/ipip/<inventory>.json and data/bank.json only when somebody needs them. */
window.Questionnaires = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, attrs, ...inside) => {
    const e = document.createElement(tag);
    for (const k in attrs || {}) { if (k === 'on') for (const t in attrs.on) e.addEventListener(t, attrs.on[t]); else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]); }
    for (const c of inside.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  };
  const kept = {};
  /* XMLHttpRequest and not fetch: a page opened from a folder may not fetch its neighbours */
  const get = path => kept[path] || (kept[path] = new Promise((yes, no) => {
    const r = new XMLHttpRequest(); r.open('GET', new URL('data/' + path, document.baseURI.replace(/questionnaires\/.*$/, 'questionnaires/')));
    r.onload = () => { try { yes(JSON.parse(r.responseText)); } catch (e) { no(e); } }; r.onerror = () => no(new Error(path)); r.send();
  }).catch(e => { delete kept[path]; throw e; }));
  const plain = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const count = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');

  /* ---------- search ---------- */
  let L = null, T = {}, texts = null;
  async function load() {
    if (L) return L;
    const d = await get('index.json'); d.topics.forEach(([k, name, more]) => { T[k] = { name, more }; });
    L = d.list.map(r => Object.assign(r, { f: [
      [plain(r.s + ' ' + r.n), 9], [plain(r.m), 9], [plain(r.t.map(t => T[t].name + ' ' + T[t].more).join(' ')), 4],
      [plain((r.src || '') + ' ' + (r.v || []).map(v => v[4]).join(' ')), 3]] }));
    return L;
  }
  const hit = (text, word, whole) => { const i = (' ' + text).indexOf(' ' + word); return i < 0 ? 0 : (' ' + text + ' ').indexOf(' ' + word + ' ') >= 0 ? 1.3 : whole ? 0 : 1; };
  function find(ask, topic, use, most) {
    const W = plain(ask).split(' ').filter(Boolean), out = [];
    for (const r of L) {
      if (topic && !r.t.includes(topic) || use && !r.u.includes(use) || most && !(r.v ? r.v.some(v => v[2] <= most) : r.k && r.k <= most)) continue;
      let sum = 0, all = true;
      for (const w of W) {
        let best = Math.max(0, ...r.f.map(([t, weight]) => weight * hit(t, w)));
        if (!best && texts && texts[r.id] && w.length > 3) best = hit(texts[r.id], w);
        if (!best) { all = false; break; } sum += best;
      }
      if (all) out.push([sum + Math.log10((r.cited || 0) + 1) * (W.length ? .9 : 1) + (W.length ? .6 : 1) * (r.link ? -4 : { owner: 3, whole: 2, scale: 0 }[r.kind]), r]);      // what can be filled in here comes first
    }
    return out.sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }

  /* ---------- one questionnaire as an object, whatever it comes from ---------- */
  const ACC = [['Very inaccurate', 1], ['Moderately inaccurate', 2], ['Neither accurate nor inaccurate', 3], ['Moderately accurate', 4], ['Very accurate', 5]];
  const SAY = 'Describe yourself as you generally are now, not as you wish to be in the future. Describe yourself as you honestly see yourself, in relation to other people you know of the same sex as you are, and roughly your same age. How accurately does each statement describe you?';
  const LIKE = [['Strongly dislike', 1], ['Dislike', 2], ['Neutral', 3], ['Like', 4], ['Strongly like', 5]];
  async function open(id, version) {
    await load(); const r = L.find(x => x.id === id); if (!r) return null;
    if (r.kind !== 'scale') return r.link ? { r } : { r, q: await get('q/' + id + '.json') };
    const v = r.v.find(x => x[0] + '.' + x[1] === version) || r.v[0], [file, bank] = await Promise.all([get('ipip/' + v[0] + '.json'), get('bank.json')]), s = file[v[1]], work = v[0] === 'orvis';
    return { r, v, q: { id, name: r.n, measures: '', instructions: work ? 'Please rate the degree to which you like to do the following activities.' : SAY, options: work ? LIKE : ACC,
      items: s.i.map((x, i) => ({ n: i + 1, text: bank.items[x >> 1], reverse: !!(x & 1) })),
      scales: [{ name: r.n, items: s.i.map((x, i) => i + 1), how: 'sum', min: s.i.length, max: s.i.length * 5 }], bands: [], caution: '', alpha: s.a,
      credit: 'Items of the International Personality Item Pool (ipip.ori.org), public domain.',
      licence: { class: 'A', quote: 'Because the IPIP has been placed in the public domain, permission has already been automatically granted for any person to use IPIP items, scales, and inventories for any purpose, commercial or non-commercial.', url: 'https://ipip.ori.org/newPermission.htm' },
      reference: { text: 'Goldberg LR et al. The international personality item pool and the future of public-domain personality measures. Journal of Research in Personality. 2006;40:84-96.', doi: '10.1016/j.jrp.2005.08.007' } } };
  }

  /* ---------- filling in ---------- */
  /* an average is compared as exactly as its author wrote the borders: 1-2.9, 3-5, 5.1-7 means one digit after the point */
  const near = (q, x) => +x.toFixed(Math.max(...q.bands.flatMap(b => [b.from, b.to]).map(v => (String(v).split('.')[1] || '').length)));
  function score(q, given) {
    const value = n => { const i = q.items.find(x => x.n === n), v = given[n]; if (v == null) return null; const o = i.options || q.options, lo = o[0][1], hi = o[o.length - 1][1]; return i.reverse ? lo + hi - v : v; };
    return q.scales.map(s => {
      const V = s.items.map(value), got = V.filter(x => x != null), sum = got.reduce((a, b) => a + b, 0), free = s.items.filter((n, k) => V[k] == null && q.items.find(x => x.n === n).optional).length, all = got.length + free === V.length;
      const x = all ? Math.round(100 * (s.how === 'mean' ? sum / got.length : sum) * (s.times || 1)) / 100 : null;
      return { name: s.name, x, min: s.min, max: s.max, band: x != null && (q.bands_on ? q.bands_on === 'Every score' || q.bands_on === s.name : q.scales.length === 1) && (q.bands || []).find(b => near(q, x) >= b.from && near(q, x) <= b.to) || null };
    });
  }
  const csvCell = s => '"' + String(s).replace(/"/g, '""') + '"';
  function asCsv(q, given) {
    const rows = [['questionnaire', 'question', 'text', 'answer', 'value']];
    q.items.forEach(i => { const o = (i.options || q.options).find(x => x[1] === given[i.n]); rows.push([q.short || q.name, i.n, i.text, o ? o[0] : '', given[i.n] == null ? '' : given[i.n]]); });
    score(q, given).forEach(s => rows.push([q.short || q.name, 'score', s.name, s.band ? s.band.word : '', s.x == null ? '' : s.x]));
    return rows.map(r => r.map(csvCell).join(',')).join('\r\n');
  }
  function save(name, text, type) {
    const a = el('a', { href: URL.createObjectURL(new Blob(['\ufeff' + text], { type: type || 'text/csv;charset=utf-8' })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const fileName = q => 'answers_' + plain(q.short || q.name).replace(/ /g, '_').slice(0, 40) + '.csv';
  /* host: where to draw; opts.result === false: the person does not see a score; opts.mix: another order for everybody */
  function fill(host, q, opts) {
    opts = opts || {}; const given = {}, order = q.items.slice(), need = q.items.filter(i => i.scored !== false && !i.optional);
    if (opts.mix) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const left = el('span', { class: 'qs-left', role: 'status' }), out = el('div', { class: 'qs-result', hidden: true }), go = el('button', { class: 'btn btn-primary', type: 'submit' }, opts.result === false ? 'I have finished' : 'Show the result');
    const tell = () => { const n = need.filter(i => given[i.n] == null).length; left.textContent = n ? (n === need.length ? count(n, 'question') : n + ' to go') : 'All answered'; };
    const form = el('form', { class: 'qs-form', on: { submit: e => {
      e.preventDefault(); const open = order.find(i => need.includes(i) && given[i.n] == null);
      if (open) { const b = form.querySelector('[data-n="' + open.n + '"]'); form.querySelectorAll('.qs-miss').forEach(x => x.classList.remove('qs-miss')); b.classList.add('qs-miss'); b.scrollIntoView({ block: 'center', behavior: 'smooth' }); left.textContent = count(need.filter(i => given[i.n] == null).length, 'question is', 'questions are') + ' still open'; return; }
      show();
    } } });
    /* a line with marks between two words: it counts only after the person touched it */
    const line = (i, o) => {
      const end = o[o.length - 1], r = el('input', { type: 'range', class: 'qs-line', min: o[0][1], max: end[1], step: q.line, value: (o[0][1] + end[1]) / 2, 'aria-label': i.text + ' From ' + o[0][0] + ' to ' + end[0] });
      const set = () => { given[i.n] = +r.value; r.classList.add('qs-set'); form.querySelector('[data-n="' + i.n + '"]').classList.remove('qs-miss'); tell(); };
      ['input', 'click', 'keyup'].forEach(e => r.addEventListener(e, x => { if (x.key !== 'Tab') set(); })); return el('div', { class: 'qs-ends' }, el('span', {}, o[0][0]), r, el('span', {}, end[0]));
    };
    order.forEach((i, at) => {
      const o = i.options || q.options, name = 'qs_' + i.n;
      form.append(el('fieldset', { class: 'qs-item' + (o.length > 5 ? ' qs-many' : ''), 'data-n': i.n }, el('legend', {}, el('span', { class: 'qs-n' }, at + 1), ' ' + i.text),
        q.line ? line(i, o) : el('div', { class: 'qs-options' }, o.map(([word, v]) => el('label', {}, el('input', { type: 'radio', name, value: v, on: { change: () => { given[i.n] = v; form.querySelector('[data-n="' + i.n + '"]').classList.remove('qs-miss'); tell(); } } }), el('span', {}, word))))));
    });
    function show() {
      const S = score(q, given), alert = (q.alert || []).some(n => given[n] > 0);
      out.replaceChildren(...[
        el('h2', {}, opts.result === false ? 'Thank you' : 'The result'),
        alert && el('p', { class: 'qs-alert' }, 'You marked that you have had thoughts of hurting yourself. Please talk to somebody today: a doctor, a person you trust, or a helpline. ', el('a', { href: 'https://findahelpline.com', target: '_blank', rel: 'noopener' }, 'Free helplines in your country')),
        opts.result === false ? el('p', {}, 'Your answers stay on this computer. Send the file to the person who gave you this link, if they asked for it.')
          : el('div', { class: 'qs-scores' }, S.map(s => el('div', { class: 'qs-score' }, el('b', {}, s.name), el('span', { class: 'qs-x' }, String(s.x)), el('span', { class: 'qs-of' }, 'from ' + s.min + ' to ' + s.max), el('span', { class: 'qs-bar' }, el('i', { style: 'width:' + Math.round(100 * (s.x - s.min) / Math.max(1, s.max - s.min)) + '%' })), s.band && el('span', { class: 'qs-band' }, s.band.word)))),
        opts.result !== false && (q.bands || []).length > 0 && el('p', { class: 'teach-note' }, 'Words of the result: ' + q.bands_source + '.'),
        opts.result !== false && el('p', { class: 'teach-note' }, 'A score is not a diagnosis. Nothing was sent or saved.'),
        el('p', { class: 'qs-buttons' }, el('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => save(fileName(q), asCsv(q, given)) } }, 'Download the answers'), el('button', { class: 'btn btn-secondary', type: 'button', on: { click: () => { fill(host, q, opts); host.scrollIntoView({ block: 'start' }); } } }, 'Once more'))
      ].filter(Boolean)); out.hidden = false; out.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    form.append(el('p', { class: 'qs-buttons' }, go, left)); tell();
    host.replaceChildren(q.instructions ? el('p', { class: 'qs-say' }, q.instructions) : '', form, out);
    return { given, show };
  }
  /* the paper: a white sheet with circles; the key on a page of its own when asked for */
  function paper(host, q, key) {
    const same = q.items.every(i => !i.options) && !q.line, O = q.options, wide = same && O.length <= 7;
    const body = wide ? el('table', {}, el('tr', {}, el('th', {}, ''), O.map(o => el('th', { class: 'qs-o' }, o[0]))), q.items.map((i, at) => el('tr', {}, el('td', { class: 'qs-t' }, (at + 1) + '. ' + i.text), O.map(() => el('td', { class: 'qs-o' }, '\u25cb')))))
      : el('ol', {}, q.items.map(i => el('li', {}, i.text, el('div', {}, q.line ? el('span', { class: 'qs-c' }, (i.options || O)[0][0] + ' ' + '\u25cb '.repeat(1 + ((i.options || O)[1][1] - (i.options || O)[0][1]) / q.line) + (i.options || O)[1][0]) : (i.options || O).map(o => el('span', { class: 'qs-c' }, '\u25cb ' + o[0]))))));
    host.replaceChildren(el('h2', {}, q.short ? q.name + ' (' + q.short + ')' : q.name), el('p', {}, q.instructions || ''), body, el('p', { class: 'qs-credit' }, q.credit || ''));
    if (key) host.append(el('div', { class: 'qs-key' }, el('h2', {}, 'How it is scored'), ...keyText(q)));
  }
  function keyText(q) {
    const rev = q.items.filter(i => i.reverse).map(i => i.n), range = s => s.how === 'mean' ? 'average' : 'sum', say = o => o.map(x => x[0] + ' = ' + x[1]).join(', ') + '.', sets = new Map();
    q.items.filter(i => i.scored !== false).forEach(i => { const k = say(i.options || q.options); sets.set(k, [...(sets.get(k) || []), i.n]); });
    const O = q.options || q.items[0].options;
    return [...[...sets].map(([k, n]) => el('p', {}, sets.size > 1 ? el('b', {}, (n.length > 1 ? 'Questions ' : 'Question ') + n.join(', ') + ': ') : '', q.line ? k.replace(/\.$/, '') + ', each mark ' + q.line + ' more.' : k)), rev.length ? el('p', {}, 'Reversed: ' + rev.join(', ') + ' (' + O[0][0] + ' = ' + O[O.length - 1][1] + ' and so on).') : '',
      el('ul', {}, q.scales.map(s => el('li', {}, el('b', {}, s.name + ': '), range(s) + ' of ' + s.items.join(', ') + (s.times ? ', times ' + s.times : '') + '; from ' + s.min + ' to ' + s.max))),
      (q.bands || []).length ? el('p', {}, q.bands_on ? el('b', {}, q.bands_on + ': ') : '', q.bands.map(b => (b.from === b.to ? b.from : b.from + '-' + b.to) + ' ' + b.word).join(', ') + '. From: ' + q.bands_source + '.') : ''];
  }
  function print(q, key) {
    let s = $('qs-paper'); if (!s) { s = el('section', { id: 'qs-paper', class: 'sheet' }); document.body.append(s); }
    paper(s, q, key); document.body.classList.add('qs-printing'); const end = () => { document.body.classList.remove('qs-printing'); window.removeEventListener('afterprint', end); }; window.addEventListener('afterprint', end); window.print();
  }
  function copy(text, button) {
    const word = button.textContent, done = () => { button.textContent = 'Copied'; setTimeout(() => { button.textContent = word; }, 1800); };
    const old = () => { const t = el('textarea', { style: 'position:fixed;opacity:0' }); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { window.prompt('The link', text); } t.remove(); };
    navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(text).then(done, old) : old();
  }
  /* ---------- a questionnaire inside a link: it is packed into the part after #, which no server ever sees ---------- */
  const b64 = b => { let s = ''; b.forEach(x => { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const pack = async o => b64(await through(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw')));
  const unpack = async s => JSON.parse(new TextDecoder().decode(await through(un64(s), new DecompressionStream('deflate-raw'))));
  /* what a made questionnaire looks like in the link: {t title, s instructions, o options, x [[name, [pool numbers * 2 + reversed]]], own [texts], r result, m mix} */
  async function fromLink(o) {
    const bank = (o.x || []).length ? (await get('bank.json')).items : [], items = [], scales = [], lo = o.o[0][1], hi = o.o[o.o.length - 1][1], text = (s, n) => String(s).slice(0, n);
    const put = (name, list) => { const from = items.length; list.forEach(x => items.push({ n: items.length + 1, text: text(x.text, 500), reverse: !!x.reverse })); if (list.length) scales.push({ name: text(name, 80), items: list.map((_, i) => from + i + 1), how: 'sum', min: list.length * lo, max: list.length * hi }); };
    (o.x || []).forEach(([name, L]) => put(name, L.map(x => ({ text: bank[x >> 1] || '', reverse: x & 1 })).filter(x => x.text)));
    put((o.x || []).length ? 'Own questions' : 'Total', (o.own || []).map(t => ({ text: t.replace(/^\(-\)\s*/, ''), reverse: /^\(-\)/.test(t) })));
    if ((o.x || []).length > 1 || (o.x || []).length && (o.own || []).length) { const k = Math.max(...scales.map(s => s.items.length)), L = []; for (let i = 0; i < k; i++) scales.forEach(s => { if (s.items[i]) L.push(s.items[i]); }); const now = L.map(n => items[n - 1]), at = {}; L.forEach((n, i) => { at[n] = i + 1; }); now.forEach((x, i) => { x.n = i + 1; }); items.splice(0, items.length, ...now); scales.forEach(s => { s.items = s.items.map(n => at[n]).sort((a, b) => a - b); }); }
    return { id: 'own', name: text(o.t || 'Questionnaire', 120), instructions: text(o.s || '', 1500), options: o.o.slice(0, 11).map(([w, v]) => [text(w, 80), +v]), items, scales, bands: [], credit: (o.x || []).length ? 'Some questions come from the International Personality Item Pool (ipip.ori.org), public domain.' : '' };
  }
  return { load, find, open, fill, score, asCsv, paper, print, copy, save, keyText, pack, unpack, fromLink, get, el, count, plain, topics: () => T, list: () => L, ACC, SAY, moreText: async () => { texts = texts || await get('texts.json'); } };
})();
