// The Disappearing Wallet
// 1. A dot-matrix particle cloud on a fixed canvas. Each section names a shape;
//    the dots fly to it when the section reaches the middle of the screen.
// 2. Seven small "labs" that each teach one idea.
// 3. Record chips, a pop-up, and the full list, all from data.js.
(() => {
  'use strict';

  const DATA = window.WALLET_DATA;
  const TH = Object.fromEntries(DATA.threads.map((t) => [t.id, t]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const when = (r) => (r.m ? `${MONTHS[r.m - 1]} ${r.y}` : String(r.y));

  // =====================================================================
  // 1. Particle stage
  // =====================================================================
  const cv = $('stage');
  const ctx = cv.getContext('2d');
  const OW = 400, OH = 300, STEP = 6;
  let W = 0, H = 0, DPR = 1;

  function rr(x, a, b, w, h, r) {
    x.beginPath();
    x.moveTo(a + r, b);
    x.arcTo(a + w, b, a + w, b + h, r);
    x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r);
    x.arcTo(a, b, a + w, b, r);
    x.closePath();
  }
  const cut = (x) => { x.globalCompositeOperation = 'destination-out'; };
  const paint = (x) => { x.globalCompositeOperation = 'source-over'; };

  const DRAW = {
    wallet(x) {
      rr(x, 84, 52, 120, 50, 8); x.fill();             // a card peeking out
      rr(x, 40, 76, 320, 186, 20); x.fill();           // the wallet body
      cut(x);
      x.fillRect(80, 70, 128, 6);                      // gap above the body
      x.fillRect(197, 76, 6, 186);                     // the fold
      x.lineWidth = 5; x.setLineDash([9, 7]);
      rr(x, 55, 91, 290, 156, 13); x.stroke();          // stitching
      x.setLineDash([]);
      paint(x);
    },
    card(x) {
      rr(x, 50, 55, 300, 190, 16); x.fill();
      cut(x);
      rr(x, 78, 102, 58, 46, 7); x.fill();              // chip well
      paint(x);
      rr(x, 85, 109, 44, 32, 4); x.fill();              // chip
      cut(x);
      x.fillRect(85, 123, 44, 5);
      x.fillRect(104, 109, 5, 32);
      for (let i = 0; i < 4; i++) x.fillRect(80 + i * 64, 182, 50, 12);  // number
      x.fillRect(80, 212, 120, 8);                      // name
      x.lineWidth = 6;
      for (const r of [14, 28, 42]) { x.beginPath(); x.arc(286, 125, r, -0.75, 0.75); x.stroke(); }
      paint(x);
    },
    browser(x) {
      rr(x, 40, 34, 320, 232, 14); x.fill();
      cut(x);
      x.fillRect(52, 78, 296, 176);                     // page area
      for (const cx of [64, 82, 100]) { x.beginPath(); x.arc(cx, 56, 6, 0, Math.PI * 2); x.fill(); }
      rr(x, 124, 48, 210, 16, 8); x.fill();             // address bar
      paint(x);
      x.lineWidth = 15;
      x.beginPath(); x.arc(200, 148, 30, Math.PI, Math.PI * 2); x.stroke();
      x.fillRect(170, 146, 15, 14); x.fillRect(215, 146, 15, 14);
      rr(x, 156, 152, 88, 72, 10); x.fill();            // padlock body
      cut(x);
      x.beginPath(); x.arc(200, 180, 9, 0, Math.PI * 2); x.fill();
      x.fillRect(196, 182, 8, 24);
      paint(x);
    },
    phone(x) {
      rr(x, 122, 12, 156, 278, 26); x.fill();
      cut(x);
      rr(x, 134, 38, 132, 222, 10); x.fill();           // screen
      rr(x, 178, 22, 44, 8, 4); x.fill();               // speaker
      paint(x);
      x.lineWidth = 9;
      for (const r of [20, 40, 60]) { x.beginPath(); x.arc(176, 150, r, -0.72, 0.72); x.stroke(); }
      x.beginPath(); x.arc(176, 150, 7, 0, Math.PI * 2); x.fill();
      cut(x); x.fillRect(176, 268, 48, 6); paint(x);
    },
    qr(x) {
      const m = 12, n = 21, ox = 200 - (m * n) / 2, oy = 150 - (m * n) / 2;
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const finder = (cx, cy) => {
        x.fillRect(ox + cx * m, oy + cy * m, 7 * m, 7 * m);
        cut(x); x.fillRect(ox + (cx + 1) * m, oy + (cy + 1) * m, 5 * m, 5 * m); paint(x);
        x.fillRect(ox + (cx + 2) * m, oy + (cy + 2) * m, 3 * m, 3 * m);
      };
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const inF = (i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12);
          if (!inF && rnd() < 0.5) x.fillRect(ox + i * m + 1, oy + j * m + 1, m - 2, m - 2);
        }
      }
      finder(0, 0); finder(14, 0); finder(0, 14);
    },
    key(x) {
      x.beginPath(); x.arc(110, 150, 62, 0, Math.PI * 2); x.fill();
      x.fillRect(160, 136, 196, 28);
      x.fillRect(254, 160, 18, 26);
      x.fillRect(290, 160, 18, 40);
      x.fillRect(326, 160, 22, 30);
      cut(x);
      x.beginPath(); x.arc(102, 150, 26, 0, Math.PI * 2); x.fill();
      paint(x);
    },
    print(x) {
      x.lineWidth = 7;
      x.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const r = 16 + i * 15;
        const a0 = Math.PI * (1.02 + (i % 3) * 0.02), a1 = Math.PI * (1.98 - (i % 2) * 0.05);
        x.beginPath(); x.ellipse(200, 168, r * 0.78, r, 0, a0, a1); x.stroke();
        if (i > 1) {
          x.beginPath();
          x.ellipse(200, 168, r * 0.78, r, 0, Math.PI * 0.08, Math.PI * (0.55 - i * 0.03));
          x.stroke();
        }
      }
      cut(x);
      x.lineWidth = 9;
      x.beginPath(); x.moveTo(160, 40); x.lineTo(236, 290); x.stroke();
      paint(x);
    },
  };

  function samplePoints(name) {
    const c = document.createElement('canvas');
    c.width = OW; c.height = OH;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    DRAW[name](x);
    const d = x.getImageData(0, 0, OW, OH).data;
    const pts = [];
    for (let y = STEP / 2; y < OH; y += STEP) {
      for (let X = STEP / 2; X < OW; X += STEP) {
        if (d[(Math.floor(y) * OW + Math.floor(X)) * 4 + 3] > 128) pts.push([X - OW / 2, y - OH / 2]);
      }
    }
    return pts;
  }

  const N = window.innerWidth < 700 ? 1100 : 1700;
  const SHAPES = {};
  for (const name of Object.keys(DRAW)) {
    const pts = samplePoints(name);
    // Shuffle, then fill or trim to exactly N points. Extra points stack on real ones.
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    const out = [];
    for (let i = 0; i < N; i++) out.push(i < pts.length ? pts[i] : pts[i % pts.length]);
    SHAPES[name] = { pts: out, real: Math.min(pts.length, N) };
  }

  const P = [];
  for (let i = 0; i < N; i++) {
    P.push({ x: Math.random() * 1600 - 300, y: Math.random() * 1000 - 200, vx: 0, vy: 0, tx: 0, ty: 0,
      a: 0.55 + Math.random() * 0.45, ph: Math.random() * Math.PI * 2, hidden: false, delay: 0 });
  }

  let shape = 'wallet';
  let accent = [211, 154, 94], accentGoal = [211, 154, 94];
  let layout = { cx: 0, cy: 0, s: 1 };
  const pointer = { x: -9999, y: -9999 };

  function computeLayout() {
    const wide = W > 820;
    const availW = wide ? Math.min(W * 0.46, 640) : W * 0.92;
    const availH = wide ? H * 0.62 : H * 0.36;
    const s = Math.min(availW / OW, availH / OH);
    const cx = wide ? Math.min(W - availW / 2 - W * 0.04, W * 0.5 + 590 - availW / 2) : W / 2;
    const cy = wide ? H * 0.52 : H * 0.27;
    layout = { cx, cy, s };
  }

  function setTargets(name) {
    shape = name;
    const now = performance.now();
    if (name === 'scatter') {
      P.forEach((p) => {
        p.tx = Math.random() * W; p.ty = Math.random() * H; p.scatter = true; p.hidden = false;
        p.delay = now + Math.random() * 400;
      });
      return;
    }
    const sh = SHAPES[name];
    P.forEach((p, i) => {
      const [x, y] = sh.pts[i];
      p.sx = x; p.sy = y; p.scatter = false;
      p.hidden = i >= sh.real;          // duplicates fade out instead of doubling up
      p.delay = now + (reduceMotion ? 0 : Math.random() * 500);
      if (!reduceMotion) { p.vx += (Math.random() - 0.5) * 14; p.vy += (Math.random() - 0.5) * 14; }
    });
  }

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    computeLayout();
    if (shape === 'scatter') setTargets('scatter');
  }

  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (let k = 0; k < 3; k++) accent[k] += (accentGoal[k] - accent[k]) * 0.05;
    const [r, g, b] = accent.map(Math.round);
    const { cx, cy, s } = layout;
    const size = Math.max(1.6, STEP * s * 0.5);
    for (const p of P) {
      let gx, gy;
      if (p.scatter) { gx = p.tx; gy = p.ty + Math.sin(t / 1800 + p.ph) * 6; }
      else {
        const wob = reduceMotion ? 0 : Math.sin(t / 900 + p.ph) * 0.8;
        gx = cx + p.sx * s + wob; gy = cy + p.sy * s + wob;
      }
      if (t > p.delay) {
        p.vx += (gx - p.x) * 0.045; p.vy += (gy - p.y) * 0.045;
      }
      const dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
      if (d2 < 9000 && !reduceMotion) { const f = (9000 - d2) / 9000 * 2.4; const d = Math.sqrt(d2) || 1; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
      p.vx *= 0.8; p.vy *= 0.8;
      if (reduceMotion) { p.x = gx; p.y = gy; } else { p.x += p.vx; p.y += p.vy; }
      const alpha = p.hidden ? 0 : p.scatter ? p.a * 0.45 : p.a;
      if (alpha <= 0.01) continue;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pointer.x = e.clientX; pointer.y = e.clientY; } });
  window.addEventListener('pointerleave', () => { pointer.x = pointer.y = -9999; });
  resize();
  setTargets('wallet');
  requestAnimationFrame(frame);

  // Which section is in the middle of the screen?
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const hudAct = $('hudAct');
  const sections = [...document.querySelectorAll('[data-shape]')];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      if (el.dataset.shape !== shape) setTargets(el.dataset.shape);
      accentGoal = hexRgb(el.dataset.accent);
      document.documentElement.style.setProperty('--accent', el.dataset.accent);
      hudAct.textContent = el.dataset.label;
    }
  }, { rootMargin: '-48% 0px -48% 0px' });
  sections.forEach((s) => io.observe(s));

  const bar = $('hudBar');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = `${Math.min(100, (scrollY / Math.max(1, max)) * 100)}%`;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // =====================================================================
  // 2. Record chips and pop-up
  // =====================================================================
  const R = DATA.records;
  const ACTS = {
    1: (r) => r.y <= 1993,
    2: (r) => r.y >= 1994 && r.y <= 2006 && r.th !== 'crypto' && r.th !== 'qr',
    3: (r) => r.y >= 2007 && r.y <= 2015 && ['phone', 'mmoney', 'cards', 'web'].includes(r.th),
    4: (r) => ['qr', 'rails'].includes(r.th) && r.y <= 2021 && !/Sand Dollar|eNaira/.test(r.title) || /demonetisation/.test(r.title),
    5: (r) => r.th === 'crypto' && r.y >= 2008 || /Sand Dollar|eNaira|GENIUS|MiCA/.test(r.title),
    6: (r) => r.y >= 2022 && r.th !== 'crypto' && !/MiCA|GENIUS/.test(r.title),
  };
  const pop = $('pop');
  let popReturn = null;
  function openPop(r, from) {
    popReturn = from || null;
    $('popMeta').textContent = `${when(r)} · ${TH[r.th].label}`;
    $('popTitle').textContent = r.title;
    $('popText').textContent = r.text;
    $('popSrc').innerHTML = r.src.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">Source: ${esc(s.label)} &rarr;</a>`).join(' ');
    pop.hidden = false;
    $('popX').focus();
  }
  function closePop() { pop.hidden = true; if (popReturn) popReturn.focus(); }
  $('popX').addEventListener('click', closePop);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) closePop(); });

  for (const box of document.querySelectorAll('.moments')) {
    const list = R.filter(ACTS[box.dataset.act]).sort((a, b) => a.y - b.y || (a.m || 6) - (b.m || 6));
    for (const r of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'moment';
      b.innerHTML = `<b>${r.y}</b>${esc(r.title)}`;
      b.addEventListener('click', () => openPop(r, b));
      box.appendChild(b);
    }
  }

  // =====================================================================
  // 3. Labs
  // =====================================================================

  // ---- Lab 1: follow one payment ----
  const L1 = {
    '1976': {
      clock: 'Total time: days to weeks',
      steps: [
        [0, 1, 'You hand over your card. The clerk presses it onto a carbon paper slip with an imprinter.'],
        [1, 2, 'For a big purchase, the clerk phones the card company to check you are good for it.'],
        [2, 3, 'The paper slips travel by mail and courier. Clerks sort them and match them to accounts.'],
        [3, 0, 'Weeks later, the charge shows up on the paper statement mailed to your home.'],
      ],
    },
    now: {
      clock: 'Total time: about a second or two',
      steps: [
        [0, 1, 'You tap. The chip, or your phone, creates a one-time code for this payment only.'],
        [1, 2, 'The terminal sends the request over the internet to the card network.'],
        [2, 3, 'The network routes it to your bank. The bank checks your balance and looks for signs of fraud.'],
        [3, 1, 'The answer travels back: approved. The terminal beeps.'],
      ],
    },
  };
  let l1era = '1976';
  let l1timer = null;
  const l1steps = $('l1steps'), l1packet = $('l1packet'), l1nodes = [...document.querySelectorAll('#l1track .node')];
  const nodeLeft = (n) => `${12.5 + n * 25}%`;
  function l1render(active = -1) {
    l1steps.innerHTML = L1[l1era].steps.map((s, i) => `<li class="${i === active ? 'on' : i < active ? 'done' : ''}">${s[2]}</li>`).join('');
    $('l1clock').textContent = active >= L1[l1era].steps.length - 1 ? L1[l1era].clock : '';
  }
  function l1play() {
    clearTimeout(l1timer);
    const steps = L1[l1era].steps;
    let i = 0;
    l1packet.style.transition = 'none';
    l1packet.style.left = nodeLeft(steps[0][0]);
    l1packet.style.opacity = '1';
    void l1packet.offsetWidth;
    l1packet.style.transition = '';
    const go = () => {
      const [from, to] = steps[i];
      l1nodes.forEach((n, k) => n.classList.toggle('on', k === from || k === to));
      l1packet.style.left = nodeLeft(to);
      l1render(i);
      i++;
      if (i < steps.length) l1timer = setTimeout(go, reduceMotion ? 900 : 1900);
    };
    go();
  }
  function l1set(era) {
    l1era = era;
    $('l1-1976').setAttribute('aria-pressed', String(era === '1976'));
    $('l1-now').setAttribute('aria-pressed', String(era === 'now'));
    clearTimeout(l1timer);
    l1packet.style.opacity = '0';
    l1nodes.forEach((n) => n.classList.remove('on'));
    l1render();
  }
  $('l1-1976').addEventListener('click', () => l1set('1976'));
  $('l1-now').addEventListener('click', () => l1set('now'));
  $('l1play').addEventListener('click', l1play);
  l1render();

  // ---- Lab 2: pay a stranger ----
  const L2 = {
    card: {
      sees: ['Your full card number', 'Expiry date', 'Your name and address'],
      verdict: ['leak', 'Risky. If their site is hacked, or the seller is dishonest, your card number is out.'],
    },
    check: {
      sees: ['Your name and address', 'Your bank account number (printed on every check)'],
      verdict: ['leak', 'Slow and revealing. The check takes days to arrive and clear, and it shows your account number.'],
    },
    paypal: {
      sees: ['Your name', 'Your email address'],
      verdict: ['safe', 'Safer. PayPal keeps your card. The seller only sees that the money arrived.'],
    },
  };
  const l2btns = [...document.querySelectorAll('#l2choices button')];
  l2btns.forEach((b) => b.addEventListener('click', () => {
    l2btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const o = L2[b.dataset.k];
    $('l2out').innerHTML = `<div class="card"><dl><dt>Seller sees</dt><dd>${o.sees.map(esc).join('<br>')}</dd></dl>
      <p class="verdict ${o.verdict[0]}">${esc(o.verdict[1])}</p></div>`;
  }));
  l2btns[0].click();

  // ---- Lab 3a: M-Pesa ----
  const L3A = [
    ['YOU', 'Confirmed. You deposited KSh 1,000 at Agent: Mama Njeri Shop. New balance: KSh 1,000.'],
    ['YOU', 'Confirmed. KSh 1,000 sent to MUM 07xx xxx xxx. New balance: KSh 0.'],
    ['MUM', 'Confirmed. You withdrew KSh 1,000 from Agent: Village Store. Cash paid out.'],
  ];
  const l3aBtns = [...document.querySelectorAll('#l3asteps button')];
  function l3aShow(i) {
    l3aBtns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    const [who, msg] = L3A[i];
    $('l3ascreen').innerHTML = `<div class="fp-head"><span>${who}'S PHONE</span><span>&#9646;&#9646;&#9646;</span></div><div class="fp-msg">${esc(msg)}</div>`;
  }
  l3aBtns.forEach((b, i) => b.addEventListener('click', () => l3aShow(i)));
  l3aShow(0);

  // ---- Lab 3b: X-ray a tap ----
  const X = [
    { lane: 0, cap: 'Unlock. You look at the phone or touch the sensor. The phone checks it is really you. Nothing has left the phone yet.', data: [] },
    { lane: 1, cap: 'Tap. Over NFC, a short-range radio that works across a few centimetres, the phone sends a token and a one-time code.',
      data: [['Token (stand-in number)', '4895 0000 0000 7731'], ['One-time code', '9F27 A41C · good for one payment']] },
    { lane: 2, cap: 'Route. The terminal sends the token and code to the card network. Your real card number still has not appeared.',
      data: [['Token', '4895 0000 0000 7731'], ['Amount', '4.50']] },
    { lane: 2, cap: 'Swap. The network checks the code, then looks up the token in a secure vault to find your real card number. This is the only place the swap happens.',
      data: [['Token', '4895 0000 0000 7731'], ['Real card number (inside the vault only)', '4111 2222 3333 4444', 'real']] },
    { lane: 3, cap: 'Approve. Your bank checks your balance and fraud signals, and says yes.',
      data: [['Bank answer', 'APPROVED']] },
    { lane: 1, cap: 'Done. The terminal beeps. The whole trip takes about a second. The shop never saw your real card number.',
      data: [['Shop receipt shows', 'Card ending 7731 · APPROVED']] },
  ];
  const lanes = [...document.querySelectorAll('#xray .lane')];
  const xslider = $('xslider');
  function xShow(i) {
    const s = X[i];
    xslider.value = String(i);
    lanes.forEach((l, k) => l.classList.toggle('on', k === s.lane));
    $('xpacket').style.left = `${12.5 + s.lane * 25}%`;
    $('xcap').textContent = `${i + 1} of ${X.length}. ${s.cap}`;
    $('xdata').innerHTML = s.data.map(([k, v, cls]) => `<div class="${cls || ''}"><b>${esc(k)}</b>${esc(v)}</div>`).join('');
    $('xnext').textContent = i === X.length - 1 ? 'Start again' : 'Next';
  }
  xslider.addEventListener('input', () => xShow(+xslider.value));
  $('xnext').addEventListener('click', () => xShow((+xslider.value + 1) % X.length));
  xShow(0);

  // ---- Lab 4: who owns the road? ----
  const l4c = $('l4canvas');
  const l4 = l4c.getContext('2d');
  let l4mode = 'closed';
  let l4packets = [];
  const L4CAP = {
    closed: 'Private roads. Each app is its own world. Payments move fast inside an app, but a user of App A cannot simply pay a shop that only takes App B. Both sides need the same app.',
    open: 'A public rail. One shared switch sits in the middle. Banks and apps all connect to it, so any app can pay any other. Apps compete on features, not on who you are allowed to pay.',
  };
  function l4nodes(w, h) {
    if (l4mode === 'closed') {
      return {
        hubs: [{ x: w * 0.28, y: h * 0.5, r: Math.min(w, h) * 0.3, label: 'App A' }, { x: w * 0.72, y: h * 0.5, r: Math.min(w, h) * 0.3, label: 'App B' }],
      };
    }
    const apps = [];
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      apps.push({ x: w / 2 + Math.cos(a) * Math.min(w * 0.38, h * 0.38 * 1.6), y: h / 2 + Math.sin(a) * h * 0.36, label: ['App A', 'App B', 'Bank 1', 'App C', 'Bank 2', 'App D'][i] });
    }
    return { center: { x: w / 2, y: h / 2 }, apps };
  }
  function l4spawn(w, h, nodes) {
    if (l4mode === 'closed') {
      const hub = nodes.hubs[Math.floor(Math.random() * 2)];
      const a1 = Math.random() * Math.PI * 2, a2 = Math.random() * Math.PI * 2;
      const r1 = hub.r * (0.3 + Math.random() * 0.55), r2 = hub.r * (0.3 + Math.random() * 0.55);
      l4packets.push({ from: [hub.x + Math.cos(a1) * r1, hub.y + Math.sin(a1) * r1], to: [hub.x + Math.cos(a2) * r2, hub.y + Math.sin(a2) * r2], t: 0, via: null });
    } else {
      const A = nodes.apps[Math.floor(Math.random() * nodes.apps.length)];
      let B = A;
      while (B === A) B = nodes.apps[Math.floor(Math.random() * nodes.apps.length)];
      l4packets.push({ from: [A.x, A.y], to: [B.x, B.y], via: [nodes.center.x, nodes.center.y], t: 0 });
    }
  }
  function l4draw() {
    const rect = l4c.getBoundingClientRect();
    if (rect.width === 0) { requestAnimationFrame(l4draw); return; }
    const w = rect.width, h = rect.height;
    if (l4c.width !== Math.round(w * DPR)) { l4c.width = Math.round(w * DPR); l4c.height = Math.round(h * DPR); }
    l4.setTransform(DPR, 0, 0, DPR, 0, 0);
    l4.clearRect(0, 0, w, h);
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ff7d5c';
    const nodes = l4nodes(w, h);
    l4.font = '600 13px "Bricolage Grotesque", system-ui, sans-serif';
    l4.textAlign = 'center';
    if (l4mode === 'closed') {
      for (const hub of nodes.hubs) {
        l4.beginPath(); l4.arc(hub.x, hub.y, hub.r, 0, Math.PI * 2);
        l4.fillStyle = 'rgba(255,255,255,0.03)'; l4.fill();
        l4.strokeStyle = acc; l4.lineWidth = 1.5; l4.stroke();
        l4.fillStyle = '#f2ece2'; l4.fillText(hub.label, hub.x, hub.y - hub.r - 8);
      }
      const [A, B] = nodes.hubs;
      l4.setLineDash([5, 6]); l4.strokeStyle = '#7d7365';
      l4.beginPath(); l4.moveTo(A.x + A.r, A.y); l4.lineTo(B.x - B.r, B.y); l4.stroke(); l4.setLineDash([]);
      l4.fillStyle = '#ff7d6b'; l4.font = '600 18px system-ui'; l4.fillText('×', w / 2, h / 2 + 6);
      l4.font = '500 11px "JetBrains Mono", monospace'; l4.fillStyle = '#b3a998'; l4.fillText('no road between', w / 2, h / 2 + 26);
    } else {
      for (const a of nodes.apps) {
        l4.strokeStyle = 'rgba(179,169,152,0.35)'; l4.lineWidth = 1;
        l4.beginPath(); l4.moveTo(a.x, a.y); l4.lineTo(nodes.center.x, nodes.center.y); l4.stroke();
      }
      l4.beginPath(); l4.arc(nodes.center.x, nodes.center.y, 34, 0, Math.PI * 2);
      l4.fillStyle = acc; l4.fill();
      l4.fillStyle = '#14100c'; l4.font = '700 12px "Bricolage Grotesque", system-ui'; l4.fillText('PUBLIC', nodes.center.x, nodes.center.y - 2);
      l4.fillText('SWITCH', nodes.center.x, nodes.center.y + 12);
      l4.font = '600 13px "Bricolage Grotesque", system-ui';
      for (const a of nodes.apps) {
        l4.beginPath(); l4.arc(a.x, a.y, 22, 0, Math.PI * 2);
        l4.fillStyle = '#221c16'; l4.fill(); l4.strokeStyle = acc; l4.lineWidth = 1.5; l4.stroke();
        l4.fillStyle = '#f2ece2'; l4.fillText(a.label, a.x, a.y + 4.5);
      }
    }
    if (!reduceMotion && Math.random() < 0.08 && l4packets.length < 14) l4spawn(w, h, nodes);
    l4packets = l4packets.filter((p) => p.t <= 1);
    for (const p of l4packets) {
      p.t += 0.012;
      let x, y;
      if (p.via) {
        const t = p.t < 0.5 ? p.t * 2 : (p.t - 0.5) * 2;
        const a = p.t < 0.5 ? p.from : p.via, b = p.t < 0.5 ? p.via : p.to;
        x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t;
      } else {
        x = p.from[0] + (p.to[0] - p.from[0]) * p.t; y = p.from[1] + (p.to[1] - p.from[1]) * p.t;
      }
      l4.fillStyle = acc;
      l4.fillRect(x - 3, y - 3, 6, 6);
    }
    requestAnimationFrame(l4draw);
  }
  function l4set(mode) {
    l4mode = mode;
    l4packets = [];
    $('l4closed').setAttribute('aria-pressed', String(mode === 'closed'));
    $('l4open').setAttribute('aria-pressed', String(mode === 'open'));
    $('l4cap').textContent = L4CAP[mode];
  }
  $('l4closed').addEventListener('click', () => l4set('closed'));
  $('l4open').addEventListener('click', () => l4set('open'));
  l4set('closed');
  requestAnimationFrame(l4draw);

  // ---- Lab 5: who holds the keys? ----
  const L5 = {
    bank: {
      fail: ['safe', 'In many countries, bank deposits are insured up to a limit. You usually get your money back.'],
      lose: ['safe', 'You prove who you are, and the bank gives you access again.'],
      steal: ['warn', 'The bank may spot the fraud and block it. Many card and bank payments can be disputed or reversed.'],
    },
    exchange: {
      fail: ['leak', 'Your coins can be stuck for years, or lost. Customers of Mt. Gox (2014) and FTX (2022) went through this.'],
      lose: ['safe', 'The exchange can usually restore your account after identity checks.'],
      steal: ['leak', 'A thief can send your coins away. Crypto transfers usually cannot be reversed.'],
    },
    self: {
      fail: ['safe', 'Nothing happens to you. No company was holding your coins.'],
      lose: ['leak', 'If you also lost your recovery phrase, the money is gone forever. No one can reset it.'],
      steal: ['leak', 'Whoever has your recovery phrase has your money. No one can stop or reverse it.'],
    },
  };
  let l5w = 'bank', l5e = 'fail';
  const WORDS = ['river', 'lantern', 'copper', 'orbit', 'velvet', 'harbor', 'maple', 'signal', 'tundra', 'ember', 'pocket', 'quartz', 'meadow', 'canvas', 'falcon', 'saddle', 'glacier', 'violin'];
  function l5render() {
    document.querySelectorAll('#l5who button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === l5w)));
    document.querySelectorAll('#l5what button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.e === l5e)));
    const [cls, txt] = L5[l5w][l5e];
    const icon = cls === 'safe' ? 'Usually OK' : cls === 'warn' ? 'It depends' : 'You may lose it';
    $('l5out').innerHTML = `<div class="card"><p class="verdict ${cls === 'warn' ? '' : cls}" style="${cls === 'warn' ? 'color:var(--warn)' : ''}">${icon}</p><p style="margin:0">${esc(txt)}</p></div>`;
    $('l5seed').hidden = l5w !== 'self';
  }
  document.querySelectorAll('#l5who button').forEach((b) => b.addEventListener('click', () => { l5w = b.dataset.w; l5render(); }));
  document.querySelectorAll('#l5what button').forEach((b) => b.addEventListener('click', () => { l5e = b.dataset.e; l5render(); }));
  const pick = WORDS.slice().sort(() => Math.random() - 0.5).slice(0, 12);
  $('l5words').innerHTML = pick.map((w) => `<li>${w}</li>`).join('');
  l5render();

  // ---- Lab 6: grade the predictions ----
  const GROUP = { 'came-true': 'true', late: 'true', partly: 'partly', wrong: 'wrong', pending: 'pending' };
  const OPT = [['true', 'Came true'], ['partly', 'Partly'], ['wrong', 'Wrong'], ['pending', 'Too early to tell']];
  const LABEL = { 'came-true': 'Came true', late: 'Came true, but late', partly: 'Partly', wrong: 'Wrong', pending: 'Too early to tell' };
  let l6done = 0, l6right = 0;
  const grid = $('l6grid');
  DATA.forecasts.forEach((f) => {
    const card = document.createElement('div');
    card.className = 'fc';
    card.innerHTML = `<span class="who">${esc(f.who)} · ${f.made}${f.due ? ` · due ${f.due}` : ''}</span>
      <span class="claim">${esc(f.claim)}</span>
      <div class="opts">${OPT.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('')}</div>`;
    card.querySelectorAll('.opts button').forEach((b) => b.addEventListener('click', () => {
      const truth = GROUP[f.outcome];
      const right = b.dataset.k === truth;
      l6done++; if (right) l6right++;
      card.classList.add(right ? 'right' : 'wrongpick');
      card.querySelector('.opts').outerHTML = `<p class="ans"><span class="pill o-${truth}">${LABEL[f.outcome]}</span>${right ? 'You called it. ' : `You said “${b.textContent}”. `}${esc(f.note)}</p>`;
      $('l6score').textContent = `You called ${l6right} of ${l6done}.`;
    }));
    grid.appendChild(card);
  });

  // ---- Finale: what's still in your wallet? ----
  const CARRY = ['Cash', 'Bank cards', 'Transit card', 'ID card', 'Driving licence', 'House keys', 'Loyalty cards', 'Tickets'];
  const carry = $('carry');
  const held = new Set();
  CARRY.forEach((name) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      held.has(name) ? held.delete(name) : held.add(name);
      b.setAttribute('aria-pressed', String(held.has(name)));
      const n = held.size;
      $('carryOut').textContent = n === 0
        ? 'Nothing at all? Your wallet has fully disappeared.'
        : `You still carry ${n} of ${CARRY.length}. Each one already has a digital version in some countries. Which will you give up last?`;
    });
    carry.appendChild(b);
  });

  // =====================================================================
  // 4. Appendix: every record
  // =====================================================================
  const active = new Set(DATA.threads.map((t) => t.id));
  $('appCount').textContent = R.length;
  const chipsEl = $('appChips');
  DATA.threads.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.setProperty('--c', t.color);
    b.setAttribute('aria-pressed', 'true');
    b.innerHTML = `<i></i>${esc(t.label)}`;
    b.addEventListener('click', () => {
      if (active.size === DATA.threads.length) { active.clear(); active.add(t.id); }
      else if (active.has(t.id)) { active.delete(t.id); if (!active.size) DATA.threads.forEach((x) => active.add(x.id)); }
      else active.add(t.id);
      chipsEl.querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', String(active.has(DATA.threads[i].id))));
      renderList();
    });
    chipsEl.appendChild(b);
  });
  function renderList() {
    const list = R.filter((r) => active.has(r.th)).sort((a, b) => a.y - b.y || (a.m || 6) - (b.m || 6));
    let html = '', year = null;
    for (const r of list) {
      if (r.y !== year) { if (year !== null) html += '</div>'; year = r.y; html += `<div class="yr"><h5>${year}</h5>`; }
      html += `<details style="--c:${TH[r.th].color}"><summary><i></i><span>${esc(r.title)}</span></summary>
        <p>${esc(r.text)} <a href="${esc(r.src[0].url)}" target="_blank" rel="noopener">Source</a></p></details>`;
    }
    if (year !== null) html += '</div>';
    $('appList').innerHTML = html;
  }
  renderList();
})();
