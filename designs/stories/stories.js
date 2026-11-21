// Wallet Stories: the player engine.
(() => {
  const S = window.STORIES;
  const D = window.WALLET_DATA;
  const CH = S.chapters;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- persistence ----------
  const KEY = 'walletStories.v1';
  const store = {
    load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } },
  };
  const saved = store.load();
  const state = {
    ch: 0, idx: 0, end: false,
    elapsed: 0, dur: 8000,
    paused: false, holding: false, hidden: false,
    seen: Array.isArray(saved.seen) && saved.seen.length === 6 ? saved.seen : CH.map(() => -1),
    answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {},
    muted: true,
  };
  const persist = () => store.save({ seen: state.seen, answers: state.answers });

  // ---------- sound (only after a tap, muted by default) ----------
  let actx = null;
  function blip(kind) {
    if (state.muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime;
      const notes = { tick: [[880, 0, 0.04, 0.03]], good: [[660, 0, 0.12, 0.08], [990, 0.09, 0.18, 0.08]], bad: [[220, 0, 0.2, 0.08], [185, 0.08, 0.22, 0.07]], ch: [[523, 0, 0.1, 0.05], [784, 0.07, 0.14, 0.05]] }[kind] || [];
      notes.forEach(([f, at, len, vol]) => {
        const o = actx.createOscillator(); const g = actx.createGain();
        o.type = kind === 'bad' ? 'square' : 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + at);
        g.gain.exponentialRampToValueAtTime(vol, t + at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + at + len);
        o.connect(g).connect(actx.destination);
        o.start(t + at); o.stop(t + at + len + 0.05);
      });
    } catch (e) { /* no audio */ }
  }

  // ---------- DOM ----------
  const body = document.body;
  const player = $('#player');
  const deck = $('#deck');
  const bars = $('#bars');
  const rail = $('#rail');
  const live = $('#live');

  // chapter bubbles
  rail.innerHTML = CH.map((c, i) => `
    <button class="bub" type="button" data-ch="${i}" style="--a:var(--a${i});--b:var(--b${i})" aria-label="Chapter ${c.n}: ${esc(c.title)}">
      <span class="ring"><span class="face"><b>${c.n}</b></span></span>
      <span class="bl"><b>${esc(c.title)}</b><small>${c.years}</small></span>
    </button>`).join('') + `
    <button class="bub bub-end" type="button" data-ch="end" aria-label="Your score and recap">
      <span class="ring"><span class="face"><b>★</b></span></span>
      <span class="bl"><b>Your score</b><small>Recap</small></span>
    </button>`;
  $$('.bub', rail).forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.ch === 'end') showEnd(); else go(+b.dataset.ch, 0, 'jump');
    blip('ch');
  }));

  // ---------- helpers ----------
  const srcLabel = (s) => s.label + ' · ' + decodeURIComponent(s.url.split('/wiki/')[1] || s.url).replace(/_/g, ' ');
  const srcLinks = (titles) => {
    const seen = new Set(); const out = [];
    titles.forEach((t) => {
      const r = D.records.find((x) => x.title === t);
      if (!r) return;
      r.src.forEach((s) => { if (!seen.has(s.url)) { seen.add(s.url); out.push(`<a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(srcLabel(s))}</a>`); } });
    });
    return out.length ? `<footer class="src"><span>Source</span>${out.join('')}</footer>` : '';
  };
  const OUT = { 'came-true': 'Came true', late: 'Came true, but late', partly: 'Partly', wrong: 'Wrong', pending: 'Still open' };

  // ---------- card builders ----------
  function buildRecord(card) {
    const r = S.rec(card.record);
    const thread = D.threads.find((t) => t.id === r.th);
    return `
      <div class="rc">
        <p class="kick">From the record</p>
        <div class="rc-sheet">
          <div class="rc-date"><span>${r.m ? S.MON[r.m - 1] : 'Year'}</span><b>${r.y}</b></div>
          <h3 class="rc-title">${esc(r.title)}</h3>
          <p class="rc-text">${esc(r.text)}</p>
          ${card.after ? `<p class="rc-after">${esc(card.after)}</p>` : ''}
          <p class="rc-thread">Thread: ${esc(thread ? thread.label : r.th)}</p>
          <div class="rc-links">${r.src.map((s) => `<a href="${s.url}" target="_blank" rel="noopener noreferrer">Read the source: ${esc(srcLabel(s))} ↗</a>`).join('')}</div>
        </div>
        ${card.gloss ? `<p class="gloss">${card.gloss}</p>` : ''}
      </div>`;
  }

  function buildMyth(card) {
    return `<div class="mf">${card.top}
      <div class="mf-btns" data-interactive>
        <button type="button" data-v="myth"><span>Myth</span></button>
        <button type="button" data-v="fact"><span>Fact</span></button>
      </div>
      <div class="fb" hidden><p class="fb-v"></p><p class="fb-t">${esc(card.explain)}</p></div></div>`;
  }

  function buildQuiz(card, ch) {
    return `<div class="qz">
      <p class="kick">Chapter ${CH[ch].n} quiz · 1 question</p>
      <h3 class="qz-q">${esc(card.q)}</h3>
      <div class="qz-opts" data-interactive>${card.options.map((o, i) => `<button type="button" data-i="${i}"><i>${'ABC'[i]}</i><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="fb" hidden><p class="fb-v"></p><p class="fb-t">${esc(card.explain)}</p></div></div>`;
  }

  function buildPoll(card) {
    return `<div class="pl">${card.top}
      <div class="pl-opts" data-interactive>${card.options.map((o, i) => `<button type="button" data-i="${i}"><span>${esc(o.label)}</span></button>`).join('')}</div>
      <div class="pl-ans" hidden aria-live="polite"></div>
      <p class="pl-lesson" hidden>${esc(card.lesson)}</p></div>`;
  }

  function buildPredict(card) {
    const f = S.fc(card.forecast[0], card.forecast[1]);
    const opts = ['came-true', 'late', 'partly', 'wrong'];
    return `<div class="pd">
      <p class="kick">Prediction check · made in ${f.made}</p>
      <div class="pd-who"><b>${esc(f.who)}</b><span>${esc(f.where)}</span></div>
      <p class="pd-claim">${esc(f.claim)}</p>
      <p class="pd-para">Paraphrased, not an exact quote.</p>
      <p class="pd-ask">What happened?</p>
      <div class="pd-opts" data-interactive>${opts.map((o) => `<button type="button" data-v="${o}">${OUT[o]}</button>`).join('')}</div>
      <div class="fb" hidden><p class="fb-v"></p><p class="fb-t">${esc(f.note)}</p></div>
      <footer class="src"><span>Source</span>${f.src.map((s) => `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(srcLabel(s))}</a>`).join('')}</footer>
    </div>`;
  }

  function buildOpen() {
    const list = D.forecasts.filter((f) => f.outcome === 'pending').sort((a, b) => a.due - b.due);
    return `<div class="op">
      <p class="kick">Open predictions</p>
      <h3 class="dh">Still waiting for an answer</h3>
      <ol class="op-list">${list.map((f, i) => `
        <li style="--i:${i}">
          <b class="op-due">${f.due === 2028 ? '~2028' : f.due}</b>
          <div><p class="op-claim">${esc(f.claim)}</p>
          <p class="op-who">${esc(f.who)}, ${f.made} · ${esc(f.where)} · <a href="${f.src[0].url}" target="_blank" rel="noopener noreferrer">source ↗</a></p></div>
        </li>`).join('')}</ol>
      <p class="gloss ex">Paraphrased, not exact quotes. Status checked November 2026: all still open.</p>
    </div>`;
  }

  function buildCard(card, ch) {
    switch (card.kind) {
      case 'record': return buildRecord(card) + (card.extraRec ? '' : '');
      case 'myth': return buildMyth(card) + srcLinks(card.rec || []);
      case 'quiz': return buildQuiz(card, ch);
      case 'poll': return buildPoll(card);
      case 'predict': return buildPredict(card);
      case 'open': return buildOpen();
      default: return card.html + srcLinks(card.rec || []);
    }
  }

  // ---------- mounting behaviour ----------
  let cleanups = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); cleanups.push(() => clearTimeout(id)); };
  const every = (fn, ms) => { const id = setInterval(() => { if (!isStopped()) fn(); }, ms); cleanups.push(() => clearInterval(id)); };
  const isStopped = () => state.paused || state.holding || state.hidden;

  function countUp(el) {
    $$('[data-count]', el).forEach((n) => {
      const to = parseFloat(n.dataset.count); const from = parseFloat(n.dataset.from || 0); const dec = +(n.dataset.dec || 0);
      if (reduce.matches) { n.textContent = to.toFixed(dec); return; }
      const t0 = performance.now(); const len = 1100;
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / len); const e = 1 - Math.pow(1 - k, 4);
        n.textContent = (from + (to - from) * e).toFixed(dec);
        if (k < 1 && n.isConnected) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  function decrypt(el) {
    const glyphs = '0123456789abcdef#$%&';
    $$('.dc', el).forEach((n, j) => {
      const text = n.dataset.text;
      if (reduce.matches) { n.textContent = text; return; }
      let f = 0; const total = 26 + j * 10;
      const id = setInterval(() => {
        f++;
        const done = Math.floor((f / total) * text.length);
        n.textContent = text.split('').map((ch, i) => (i < done || ch === ' ' ? ch : glyphs[(Math.random() * glyphs.length) | 0])).join('');
        if (f >= total) { clearInterval(id); n.textContent = text; }
      }, 38);
      cleanups.push(() => clearInterval(id));
    });
  }

  function scrambleTo(n, target) {
    if (reduce.matches) { n.textContent = target; return; }
    let f = 0;
    const id = setInterval(() => {
      f++;
      n.textContent = target.split('').map((ch, i) => (ch === ' ' || i < f / 1.4 ? ch : String((Math.random() * 10) | 0))).join('');
      if (f > target.length * 1.4 + 2) { clearInterval(id); n.textContent = target; }
    }, 34);
    cleanups.push(() => clearInterval(id));
  }

  function drawQR(box) {
    // decorative pattern with three finder squares; not a real code
    const N = 21; let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const finder = (r, c) => {
      const inF = (r0, c0) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7;
      for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) {
        if (inF(r0, c0)) { const y = r - r0, x = c - c0; return (y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4)) ? 1 : 0; }
      }
      return -1;
    };
    let h = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const f = finder(r, c);
      const on = f === -1 ? rnd() > 0.52 : f === 1;
      h += `<i${on ? ' class="on"' : ''}></i>`;
    }
    box.innerHTML = h;
  }

  function stepper(el, card) {
    const box = $('[data-step]', el);
    const caps = $$('.caps li', el);
    if (!box) return;
    let s = 0;
    const set = (k) => {
      s = k;
      box.dataset.step = String(k);
      caps.forEach((li, i) => li.classList.toggle('on', i === k));
      if (card.cls === 'c3-token') {
        const tok = $('[data-tok]', el);
        if (k === 1 && tok.dataset.done !== '1') { tok.dataset.done = '1'; scrambleTo(tok, '4895 0000 0000 7731'); }
        if (k === 0) { tok.dataset.done = ''; tok.textContent = '4111 2222 3333 4444'; }
      }
    };
    set(0);
    let manual = false;
    if (card.cls === 'c4-loop') {
      $$('.seg button', el).forEach((b) => b.addEventListener('click', () => {
        manual = true;
        $$('.seg button', el).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        set(+b.dataset.mode); blip('tick');
      }));
    }
    every(() => {
      if (manual) return;
      const n = (s + 1) % card.steps;
      set(n);
      if (card.cls === 'c4-loop') $$('.seg button', el).forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.mode === n)));
    }, card.stepMs || 3000);
  }

  // interactive answers
  function lockAnswered(el, card) {
    el.classList.add('answered');
    state.answered = true; // keeps state.wait true: answered cards never auto-advance
    state.elapsed = state.dur; // bar shows full
    $('.next-cue', el)?.removeAttribute('hidden');
    paintBars();
    updateSide();
  }

  function mountMyth(el, card) {
    const btns = $$('.mf-btns button', el);
    const show = (v, silent) => {
      const right = v === card.answer;
      btns.forEach((b) => { b.disabled = true; b.setAttribute('aria-pressed', String(b.dataset.v === v)); b.classList.toggle('is-answer', b.dataset.v === card.answer); });
      const fb = $('.fb', el); fb.hidden = false;
      $('.fb-v', fb).innerHTML = (right ? '<i class="ic ic-ok"></i>Right.' : '<i class="ic ic-no"></i>Not quite.') + ` It’s a ${card.answer}.`;
      el.classList.add(right ? 'is-right' : 'is-wrong');
      if (!silent) blip(right ? 'good' : 'bad');
      lockAnswered(el, card);
    };
    btns.forEach((b) => b.addEventListener('click', () => { state.answers[card.key] = { v: b.dataset.v, ok: b.dataset.v === card.answer }; persist(); show(b.dataset.v); }));
    if (state.answers[card.key]) show(state.answers[card.key].v, true);
  }

  function mountQuiz(el, card, ch) {
    const btns = $$('.qz-opts button', el);
    const key = 'quiz' + ch;
    const show = (i, silent) => {
      const right = i === card.correct;
      btns.forEach((b) => { b.disabled = true; const bi = +b.dataset.i; b.classList.toggle('is-answer', bi === card.correct); b.classList.toggle('is-pick', bi === i); b.setAttribute('aria-pressed', String(bi === i)); });
      const fb = $('.fb', el); fb.hidden = false;
      $('.fb-v', fb).innerHTML = right ? '<i class="ic ic-ok"></i>Correct. +1' : '<i class="ic ic-no"></i>Not this time.';
      el.classList.add(right ? 'is-right' : 'is-wrong');
      if (!silent) blip(right ? 'good' : 'bad');
      lockAnswered(el, card);
      paintRail();
    };
    btns.forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; state.answers[key] = { v: i, ok: i === card.correct }; persist(); show(i); }));
    if (state.answers[key]) show(state.answers[key].v, true);
  }

  function mountPoll(el, card) {
    const btns = $$('.pl-opts button', el);
    const show = (i, silent) => {
      const o = card.options[i];
      btns.forEach((b) => { b.setAttribute('aria-pressed', String(+b.dataset.i === i)); });
      const ans = $('.pl-ans', el); ans.hidden = false;
      ans.className = 'pl-ans t-' + o.tone;
      ans.innerHTML = `<p class="pl-h">What this means</p><ul>${o.sees.map((s) => `<li>${esc(s)}</li>`).join('')}</ul><p class="pl-v">${esc(o.verdict)}</p>`;
      $('.pl-lesson', el).hidden = false;
      if (!silent) blip('tick');
      lockAnswered(el, card);
    };
    // polls can be re-picked: they teach, they do not score
    btns.forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; state.answers[card.key] = { v: i }; persist(); show(i); }));
    if (state.answers[card.key]) show(state.answers[card.key].v, true);
  }

  function mountPredict(el, card) {
    const f = S.fc(card.forecast[0], card.forecast[1]);
    const btns = $$('.pd-opts button', el);
    const show = (v, silent) => {
      const right = v === f.outcome;
      btns.forEach((b) => { b.disabled = true; b.classList.toggle('is-answer', b.dataset.v === f.outcome); b.classList.toggle('is-pick', b.dataset.v === v); b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
      const fb = $('.fb', el); fb.hidden = false;
      $('.fb-v', fb).innerHTML = (right ? '<i class="ic ic-ok"></i>Good call.' : '<i class="ic ic-no"></i>Not quite.') + ` Verdict: ${OUT[f.outcome]}.`;
      el.classList.add(right ? 'is-right' : 'is-wrong');
      if (!silent) blip(right ? 'good' : 'bad');
      lockAnswered(el, card);
    };
    btns.forEach((b) => b.addEventListener('click', () => { state.answers[card.key] = { v: b.dataset.v, ok: b.dataset.v === f.outcome }; persist(); show(b.dataset.v); }));
    if (state.answers[card.key]) show(state.answers[card.key].v, true);
  }

  // ---------- render ----------
  const INTERACTIVE = new Set(['myth', 'quiz', 'poll', 'predict']);
  function cardDuration(card, el) {
    if (card.dur) return card.dur;
    const n = el.textContent.replace(/\s+/g, ' ').length;
    return Math.max(6000, Math.min(14000, 2500 + n * 45));
  }

  function render(dir) {
    cleanups.forEach((f) => f()); cleanups = [];
    const c = CH[state.ch];
    const card = c.cards[state.idx];
    body.dataset.ch = String(state.ch);
    player.dataset.tone = card.tone;

    const el = document.createElement('article');
    el.className = `card k-${card.kind} ${card.cls} tone-${card.tone}`;
    el.setAttribute('aria-roledescription', 'story card');
    el.setAttribute('aria-label', `${c.title}, card ${state.idx + 1} of ${c.cards.length}: ${card.label}`);
    el.innerHTML = `<div class="card-in">${buildCard(card, state.ch)}</div>` +
      (INTERACTIVE.has(card.kind) ? `<p class="next-cue" hidden>Tap the right side to continue <span aria-hidden="true">→</span></p>` : '');
    const old = $$('.card', deck);
    if (dir === 'chapter-next' || dir === 'chapter-prev') {
      el.classList.add(dir === 'chapter-next' ? 'enter-r' : 'enter-l');
      old.forEach((o) => { o.classList.add(dir === 'chapter-next' ? 'leave-l' : 'leave-r'); setTimeout(() => o.remove(), 520); });
    } else {
      old.forEach((o) => o.remove());
    }
    deck.appendChild(el);
    if (reduce.matches) old.forEach((o) => o.remove());

    // behaviours
    countUp(el); decrypt(el);
    const qr = $('.qr', el); if (qr) drawQR(qr);
    if (card.kind === 'diagram') stepper(el, card);
    state.wait = INTERACTIVE.has(card.kind);
    state.answered = false;
    if (card.kind === 'myth') mountMyth(el, card);
    if (card.kind === 'quiz') mountQuiz(el, card, state.ch);
    if (card.kind === 'poll') mountPoll(el, card);
    if (card.kind === 'predict') mountPredict(el, card);
    if (!el.classList.contains('answered')) { state.elapsed = 0; }
    state.dur = cardDuration(card, el);
    if (el.classList.contains('answered')) state.elapsed = state.dur;

    state.seen[state.ch] = Math.max(state.seen[state.ch], state.idx);
    persist();
    buildBars();
    paintRail();
    updateSide();
    live.textContent = `Chapter ${c.n}, ${c.title}. Card ${state.idx + 1} of ${c.cards.length}: ${card.label}.`;
  }

  function buildBars() {
    const n = CH[state.ch].cards.length;
    bars.innerHTML = Array.from({ length: n }, (_, i) => `<span class="bar${i < state.idx ? ' done' : ''}"><i></i></span>`).join('');
    paintBars();
  }
  function paintBars() {
    const cur = bars.children[state.idx];
    if (cur) cur.firstChild.style.transform = `scaleX(${Math.min(1, state.elapsed / state.dur)})`;
  }

  function paintRail() {
    $$('.bub', rail).forEach((b) => {
      const k = b.dataset.ch;
      if (k === 'end') { b.classList.toggle('is-on', state.end); return; }
      const i = +k;
      const total = CH[i].cards.length;
      const p = (state.seen[i] + 1) / total;
      b.style.setProperty('--p', String(p));
      b.classList.toggle('is-on', !state.end && i === state.ch);
      b.classList.toggle('is-done', p >= 1);
      b.setAttribute('aria-current', !state.end && i === state.ch ? 'true' : 'false');
    });
  }

  const sideKind = $('#sideKind'), sideTitle = $('#sideTitle'), sideYears = $('#sideYears'), sideNum = $('#sideNum'), sideCount = $('#sideCount');
  const headTitle = $('#headTitle'), headYears = $('#headYears'), headNum = $('#headNum'), stageNum = $('#stageNum');
  function updateSide() {
    if (state.end) {
      sideKind.textContent = 'The end'; sideTitle.textContent = 'Your score'; sideYears.textContent = '1976–2030';
      sideNum.textContent = '★'; sideCount.textContent = 'Recap';
      headTitle.textContent = 'Your score'; headYears.textContent = 'Recap'; headNum.textContent = '★'; stageNum.textContent = '★';
      return;
    }
    const c = CH[state.ch]; const card = c.cards[state.idx];
    sideKind.textContent = card.label;
    sideTitle.textContent = c.title; sideYears.textContent = c.years; sideNum.textContent = c.n;
    sideCount.textContent = `Card ${state.idx + 1} / ${c.cards.length}` + (state.wait ? (state.answered ? ' · tap next when ready' : ' · waiting for your answer') : '');
    headTitle.textContent = c.title; headYears.textContent = c.years; headNum.textContent = c.n;
    stageNum.textContent = '0' + c.n;
  }

  // ---------- navigation ----------
  function go(ch, idx, dir) {
    const chChange = ch !== state.ch || state.end;
    state.end = false;
    body.classList.remove('is-end');
    state.ch = ch; state.idx = idx;
    render(dir === 'jump' ? (chChange ? 'chapter-next' : '') : dir);
    if (chChange) blip('ch'); else blip('tick');
  }
  function next() {
    if (state.end) return;
    const c = CH[state.ch];
    if (state.idx < c.cards.length - 1) go(state.ch, state.idx + 1, '');
    else if (state.ch < CH.length - 1) go(state.ch + 1, 0, 'chapter-next');
    else showEnd();
  }
  function prev() {
    if (state.end) { go(CH.length - 1, CH[CH.length - 1].cards.length - 1, 'chapter-prev'); return; }
    if (state.idx > 0) go(state.ch, state.idx - 1, '');
    else if (state.ch > 0) go(state.ch - 1, 0, 'chapter-prev');
  }
  function nextChapter() { if (state.end) return; if (state.ch < CH.length - 1) go(state.ch + 1, 0, 'chapter-next'); else showEnd(); }
  function prevChapter() { if (state.end) { go(CH.length - 1, 0, 'chapter-prev'); return; } if (state.ch > 0) go(state.ch - 1, 0, 'chapter-prev'); else go(0, 0, ''); }

  // ---------- end screen ----------
  function showEnd() {
    cleanups.forEach((f) => f()); cleanups = [];
    state.end = true; state.wait = true;
    body.classList.add('is-end');
    body.dataset.ch = 'end';
    player.dataset.tone = 'end';
    bars.innerHTML = CH.map(() => '<span class="bar done"><i></i></span>').join('');
    const score = CH.reduce((n, _, i) => n + (state.answers['quiz' + i]?.ok ? 1 : 0), 0);
    const answered = CH.reduce((n, _, i) => n + (state.answers['quiz' + i] ? 1 : 0), 0);
    const myths = ['c1m', 'c2m', 'c3m', 'c4m', 'c5m', 'c6a', 'c6b'];
    const mOk = myths.filter((k) => state.answers[k]?.ok).length;
    const used = new Set();
    CH.forEach((c) => c.cards.forEach((k) => { (k.rec || []).forEach((t) => used.add(t)); if (k.record) used.add(k.record); (k.extraRec || []).forEach((t) => used.add(t)); }));
    const recs = D.records.filter((r) => used.has(r.title));
    const verdict = score === 6 ? 'Perfect. You could teach this.' : score >= 4 ? 'Strong. You have the big ideas.' : answered < 6 ? 'Some quizzes are still waiting for you.' : 'Worth another lap. Tap a chapter to replay it.';
    const el = document.createElement('article');
    el.className = 'card k-end';
    el.setAttribute('aria-label', 'Your score and what you learned');
    el.innerHTML = `<div class="card-in end">
      <p class="kick">The end · 1976–2030</p>
      <div class="score" style="--s:${score / 6}">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="trk"/><circle cx="60" cy="60" r="52" class="val"/></svg>
        <div class="sc-n"><b>${score}</b><span>/ 6</span></div>
      </div>
      <p class="sc-v">${verdict}</p>
      <p class="sc-s">Chapter quizzes: ${answered} of 6 answered. Myth and prediction checks right: ${mOk} of ${myths.length}.</p>
      <h3 class="end-h">What you learned</h3>
      <ol class="learned">${S.recap.map((r, i) => `<li style="--a:var(--a${i});--b:var(--b${i})"><button type="button" data-ch="${i}" aria-label="Replay chapter ${r.n}: ${esc(r.title)}"><b>${r.n}</b></button><div><strong>${esc(r.title)}</strong><p>${esc(r.idea)}</p></div><span class="mk ${state.answers['quiz' + i]?.ok ? 'ok' : state.answers['quiz' + i] ? 'no' : 'na'}" aria-label="${state.answers['quiz' + i]?.ok ? 'quiz correct' : state.answers['quiz' + i] ? 'quiz missed' : 'quiz not answered'}"></span></li>`).join('')}</ol>
      <div class="end-btns">
        <button type="button" class="btn-main" id="again">Watch again</button>
        <button type="button" class="btn-ghost" id="reset">Reset score</button>
      </div>
      <details class="srcs"><summary>All ${recs.length} records in these stories, with sources</summary>
        <ul>${recs.map((r) => `<li><b>${S.when(r)}</b> ${esc(r.title)} · ${r.src.map((s) => `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${esc(srcLabel(s))}</a>`).join(', ')}</li>`).join('')}</ul>
      </details>
      <p class="gloss ex">The stories simplify how payments work. Predictions are paraphrased.</p>
    </div>`;
    const old = $$('.card', deck);
    old.forEach((o) => { o.classList.add('leave-l'); setTimeout(() => o.remove(), 520); });
    el.classList.add('enter-r');
    deck.appendChild(el);
    if (reduce.matches) old.forEach((o) => o.remove());
    $$('.learned button', el).forEach((b) => b.addEventListener('click', () => go(+b.dataset.ch, 0, 'chapter-prev')));
    $('#again', el).addEventListener('click', () => go(0, 0, 'chapter-next'));
    $('#reset', el).addEventListener('click', () => { state.answers = {}; state.seen = CH.map(() => -1); persist(); go(0, 0, 'chapter-next'); });
    paintRail(); updateSide();
    live.textContent = `The end. You scored ${score} out of 6.`;
    blip(score >= 4 ? 'good' : 'ch');
  }

  // ---------- timer loop ----------
  let last = performance.now();
  function loop(t) {
    const dt = Math.min(100, t - last); last = t;
    if (!state.end && !state.wait && !isStopped()) {
      state.elapsed += dt;
      if (state.elapsed >= state.dur) { next(); } else paintBars();
    }
    requestAnimationFrame(loop);
  }

  // ---------- input: tap, hold, swipe ----------
  let down = null; let holdTimer = null;
  const isControl = (t) => t.closest('button, a, summary, details, [data-interactive], input, label');
  deck.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (isControl(e.target)) return;
    down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    holdTimer = setTimeout(() => { state.holding = true; body.classList.add('is-held'); }, 260);
  });
  const release = (e) => {
    clearTimeout(holdTimer);
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    const wasHold = state.holding;
    state.holding = false; body.classList.remove('is-held');
    const d = down; down = null;
    if (e.type === 'pointercancel') return;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) { if (dx < 0) nextChapter(); else prevChapter(); return; }
    if (wasHold || Math.hypot(dx, dy) > 12 || performance.now() - d.t > 600) return;
    if (state.end) return;
    const r = deck.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.3) prev(); else next();
  };
  deck.addEventListener('pointerup', release);
  deck.addEventListener('pointercancel', release);
  deck.addEventListener('pointerleave', (e) => { if (down && e.pointerType === 'mouse') release(e); });
  deck.addEventListener('contextmenu', (e) => { if (down) e.preventDefault(); });

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement && document.activeElement.tagName;
    const onCtl = tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY';
    switch (e.key) {
      case 'ArrowRight': e.preventDefault(); next(); break;
      case 'ArrowLeft': e.preventDefault(); prev(); break;
      case 'ArrowDown': case 'PageDown': e.preventDefault(); nextChapter(); break;
      case 'ArrowUp': case 'PageUp': e.preventDefault(); prevChapter(); break;
      case ' ': if (!onCtl) { e.preventDefault(); togglePause(); } break;
      case 'p': case 'P': togglePause(); break;
      case 'm': case 'M': toggleMute(); break;
      default:
    }
  });

  // ---------- controls ----------
  function togglePause(force) {
    state.paused = typeof force === 'boolean' ? force : !state.paused;
    body.classList.toggle('is-paused', state.paused);
    $$('[data-act="pause"]').forEach((b) => { b.setAttribute('aria-pressed', String(state.paused)); b.setAttribute('aria-label', state.paused ? 'Play' : 'Pause'); b.querySelector('.lbl') && (b.querySelector('.lbl').textContent = state.paused ? 'Play' : 'Pause'); });
  }
  function toggleMute() {
    state.muted = !state.muted;
    $$('[data-act="mute"]').forEach((b) => { b.setAttribute('aria-pressed', String(!state.muted)); b.setAttribute('aria-label', state.muted ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off'); b.classList.toggle('is-on', !state.muted); b.querySelector('.lbl') && (b.querySelector('.lbl').textContent = state.muted ? 'Sound off' : 'Sound on'); });
    if (!state.muted) blip('tick');
  }
  $$('[data-act="pause"]').forEach((b) => b.addEventListener('click', () => togglePause()));
  $$('[data-act="mute"]').forEach((b) => b.addEventListener('click', toggleMute));
  $$('[data-act="next"]').forEach((b) => b.addEventListener('click', next));
  $$('[data-act="prev"]').forEach((b) => b.addEventListener('click', prev));
  $$('[data-act="nextch"]').forEach((b) => b.addEventListener('click', nextChapter));
  $$('[data-act="prevch"]').forEach((b) => b.addEventListener('click', prevChapter));

  document.addEventListener('visibilitychange', () => { state.hidden = document.hidden; });

  // ---------- start ----------
  const hash = /^#c([1-6])(?:-(\d+))?$/.exec(location.hash);
  if (hash) { state.ch = +hash[1] - 1; state.idx = Math.min(CH[state.ch].cards.length - 1, Math.max(0, (+hash[2] || 1) - 1)); }
  if (location.hash === '#end') showEnd(); else render('');
  requestAnimationFrame((t) => { last = t; requestAnimationFrame(loop); });
  window.__stories = { state, next, prev, nextChapter, prevChapter, go, showEnd, togglePause };
})();
