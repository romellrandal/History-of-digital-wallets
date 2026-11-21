/* Buy a Coffee, 1976-2025: engine + levels. Plain JS, no libraries. */
(() => {
'use strict';
const D = window.WALLET_DATA || { records: [], forecasts: [] };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const rec = t => D.records.find(r => r.title === t);
const fmtT = ms => { const s = Math.max(1, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const bump = (el, cls = 'wiggle') => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

/* ---------------- storage ---------------- */
const KEY = 'buy-a-coffee-v1';
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.done) return s; } catch (e) { /* ignore */ }
  return { done: {}, cur: 0, sound: false };
}
let state = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }

/* ---------------- sound (Web Audio, only after a tap) ---------------- */
const Snd = {
  on: false, ac: null,
  init() { if (!this.ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) this.ac = new A(); } if (this.ac && this.ac.state === 'suspended') this.ac.resume(); },
  tone(f, d, type = 'sine', v = .2, t0 = 0, f2 = null) {
    if (!this.on || !this.ac) return;
    const a = this.ac, t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .05);
  },
  noise(d, v = .3, freq = 1200, t0 = 0) {
    if (!this.on || !this.ac) return;
    const a = this.ac, t = a.currentTime + t0, n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = v;
    s.connect(f).connect(g).connect(a.destination); s.start(t);
  },
  play(name) {
    if (!this.on) return;
    this.init();
    switch (name) {
      case 'clunk': this.noise(.25, .9, 700); this.tone(90, .3, 'sine', .5, 0, 40); this.tone(240, .08, 'square', .08, .02); this.noise(.12, .6, 1800, .14); this.tone(70, .2, 'sine', .4, .14, 35); break;
      case 'tick': this.noise(.03, .25, 3000); break;
      case 'key': this.tone(880, .05, 'square', .05); break;
      case 'type': this.noise(.025, .3, 4000); break;
      case 'beep': this.tone(2300, .16, 'sine', .22); break;
      case 'beep2': this.tone(2300, .1, 'sine', .2); this.tone(2300, .1, 'sine', .2, .16); break;
      case 'sms': [0, .14, .5, .64].forEach((t, i) => this.tone(i % 2 ? 1760 : 1320, .11, 'square', .07, t)); break;
      case 'coin': this.tone(1400, .08, 'triangle', .2); this.tone(2100, .25, 'triangle', .2, .07); break;
      case 'ok': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .22, 'triangle', .14, i * .08)); break;
      case 'err': this.tone(170, .22, 'sawtooth', .1); break;
      case 'scan': this.tone(1900, .07, 'square', .08); this.tone(2600, .12, 'sine', .15, .08); break;
      case 'whoosh': this.noise(.4, .25, 900); break;
      case 'print': for (let i = 0; i < 10; i++) this.noise(.03, .18, 2500, i * .06); break;
      case 'block': this.tone(330, .12, 'triangle', .14); this.tone(495, .12, 'triangle', .1, .05); break;
    }
  }
};

/* ---------------- small helpers ---------------- */
function overlap(a, b) {
  const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const m = Math.min(a.width * a.height, b.width * b.height) || 1;
  return (w * h) / m;
}
/* Drag an element onto a target. Enter/Space does the same for keyboard users. */
function dragTo(ctx, el, target, o) {
  let dx = 0, dy = 0, sx = 0, sy = 0, moved = false, active = false;
  const tgt = () => (typeof target === 'function' ? target() : target);
  const min = o.min || .3;
  el.classList.add('drag');
  const set = () => { el.style.translate = dx + 'px ' + dy + 'px'; };
  const hit = () => overlap(el.getBoundingClientRect(), tgt().getBoundingClientRect()) > min;
  const ok = () => !o.enabled || o.enabled();
  ctx.on(el, 'pointerdown', e => {
    if (!ok()) { o.onBlocked && o.onBlocked(); bump(el); return; }
    active = true; moved = false; sx = e.clientX - dx; sy = e.clientY - dy;
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    el.style.transition = 'none'; el.style.zIndex = 30; e.preventDefault();
    o.onStart && o.onStart();
  });
  ctx.on(el, 'pointermove', e => {
    if (!active) return;
    dx = e.clientX - sx; dy = e.clientY - sy;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    set(); tgt().classList.toggle('target-hot', hit());
  });
  const end = () => {
    if (!active) return; active = false;
    const good = hit(); tgt().classList.remove('target-hot');
    el.style.transition = 'translate .35s';
    if (good) { o.onHit(); if (!o.stay) { dx = dy = 0; set(); } }
    if (!o.stay) setTimeout(() => { el.style.zIndex = ''; }, 360);
    else { dx = dy = 0; set(); if (!moved) { o.onTap ? o.onTap() : bump(el); } }
  };
  ctx.on(el, 'pointerup', end); ctx.on(el, 'pointercancel', end);
  ctx.on(el, 'keydown', e => {
    if (e.target !== el) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!ok()) { o.onBlocked && o.onBlocked(); bump(el); return; } o.onHit(); }
  });
  return { reset() { dx = dy = 0; set(); } };
}
/* Press-and-hold helper */
function holdTo(ctx, el, ms, onDone, onStart, onCancel) {
  let tm = null, done = false;
  const start = e => { if (done) return; e.preventDefault(); el.classList.add('holding'); onStart && onStart(); tm = setTimeout(() => { done = true; el.classList.remove('holding'); onDone(); }, ms); ctx.timers.push(tm); };
  const stop = () => { if (done || !tm) return; clearTimeout(tm); tm = null; el.classList.remove('holding'); onCancel && onCancel(); };
  ctx.on(el, 'pointerdown', start); ctx.on(el, 'pointerup', stop); ctx.on(el, 'pointerleave', stop); ctx.on(el, 'pointercancel', stop);
  ctx.on(el, 'keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !done) { e.preventDefault(); done = true; onDone(); } });
  ctx.on(el, 'contextmenu', e => e.preventDefault());
}
/* A fake QR code: random modules plus the three corner squares. It encodes nothing. */
function fakeQR(seed, dark = '#111') {
  const N = 25; let s = seed * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  let r = '';
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="${dark}"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="${dark}"/>`;
  const inF = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!inF(x, y) && rnd() > .52) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${dark}"/>`;
  return `<svg viewBox="-1 -1 ${N + 2} ${N + 2}" aria-hidden="true" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${N + 2}" height="${N + 2}" fill="#fff"/>${r}${finder(0, 0)}${finder(N - 7, 0)}${finder(0, N - 7)}</svg>`;
}
const FINGER = `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#8fa0b5" stroke-width="1.6" stroke-linecap="round"><path d="M13 27c-1-4-1-9 2-12s9-3 11 1 1 8 1 11"/><path d="M17 29c-1-3-1-7 1-9s5-1 5 2 0 6 1 8"/><path d="M20 23c0 3 1 5 2 7"/><path d="M11 21c0-6 4-11 9-11s9 4 9 9"/></g></svg>`;
const NFC = `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="#cde3f5" stroke-width="3" stroke-linecap="round"><path d="M16 14c4 6 4 14 0 20"/><path d="M23 10c6 8 6 20 0 28"/><path d="M30 6c8 10 8 26 0 36"/></g></svg>`;

/* ---------------- backgrounds (pure SVG) ---------------- */
const BG = {
  1976: () => `<svg class="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="800" height="600" fill="#f7dcaa"/>
    <g>${[0,1,2,3].map(i => `<rect x="0" y="${100 + i * 26}" width="800" height="26" fill="${['#8a3d14','#c2541b','#e98a24','#f2b134'][i]}"/>`).join('')}</g>
    <g transform="translate(400 0)">${[0,1,2,3].map(i => `<circle cx="0" cy="204" r="${150 - i * 26}" fill="${['#8a3d14','#c2541b','#e98a24','#f2b134'][i]}"/>`).join('')}<circle cx="0" cy="204" r="46" fill="#f7dcaa"/></g>
    <rect x="0" y="204" width="800" height="200" fill="#f7dcaa"/>
    <text x="400" y="196" text-anchor="middle" font-family="Shrikhand, Georgia, serif" font-size="50" fill="#c2541b" stroke="#2b1a12" stroke-width="2">Joe's Diner</text>
    <text x="400" y="236" text-anchor="middle" font-family="Courier Prime, monospace" font-weight="700" font-size="16" fill="#8a3d14" letter-spacing="5">HOT COFFEE · PIE · (AN EXAMPLE DINER)</text>
    <g transform="translate(700 290)"><circle r="34" fill="#fffdf7" stroke="#2b1a12" stroke-width="5"/><path d="M0 0V-22M0 0L14 8" stroke="#2b1a12" stroke-width="4" stroke-linecap="round"/></g>
    <g transform="translate(100 290)"><rect x="-40" y="-30" width="80" height="60" rx="8" fill="#2b1a12"/><text y="8" text-anchor="middle" font-family="Courier Prime, monospace" font-weight="700" font-size="16" fill="#f2b134">OPEN</text></g>
    <rect x="0" y="430" width="800" height="16" fill="#dfe3e8"/><rect x="0" y="444" width="800" height="4" fill="#9aa1aa"/>
    <rect x="0" y="448" width="800" height="152" fill="#d8402f"/>
    <g fill="#b13324">${Array.from({ length: 40 }, (_, i) => `<rect x="${i * 20 + 6}" y="460" width="8" height="140" rx="4"/>`).join('')}</g>
    <rect x="0" y="372" width="800" height="60" fill="#e9eef0"/>
    <g fill="none" stroke="#c9d3d6" stroke-width="2">${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 70 + 20} 380q10 10 0 20q-10 10 0 20" />`).join('')}</g>
    <g transform="translate(60 395)"><rect x="-22" y="-30" width="44" height="40" rx="6" fill="#fffdf7" stroke="#2b1a12" stroke-width="3"/><path d="M22-20h8a8 8 0 0 1 0 16h-8" fill="none" stroke="#2b1a12" stroke-width="3"/><path d="M-8-40c-4 5 4 6 0 11M4-42c-4 5 4 6 0 11" stroke="#8a3d14" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
    <g transform="translate(740 400)"><path d="M-30 6h60l-6-34h-48z" fill="#f2b134" stroke="#2b1a12" stroke-width="3"/><path d="M-30-28q30-30 60 0" fill="#fffdf7" stroke="#2b1a12" stroke-width="3" opacity=".7"/></g>
  </svg>`,
  1999: () => `<svg class="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><pattern id="tp" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#008080"/><rect width="1" height="1" fill="#0a8f8f"/></pattern></defs>
    <rect width="800" height="600" fill="url(#tp)"/>
    <g font-family="Tahoma, Verdana, sans-serif" font-size="11" fill="#fff" text-anchor="middle">
      <g transform="translate(40 30)"><rect x="-14" y="0" width="28" height="22" fill="#c0c0c0" stroke="#000"/><rect x="-10" y="3" width="20" height="13" fill="#000080"/><text y="38">My PC</text></g>
    </g>
    <rect x="0" y="576" width="800" height="24" fill="#c0c0c0"/><rect x="0" y="576" width="800" height="2" fill="#fff"/>
    <rect x="4" y="580" width="60" height="17" fill="#c0c0c0" stroke="#404040"/><text x="34" y="593" font-family="Tahoma, sans-serif" font-weight="700" font-size="11" text-anchor="middle">Start</text>
    <text x="780" y="593" font-family="Tahoma, sans-serif" font-size="11" text-anchor="end">10:42 PM</text>
  </svg>`,
  2007: () => `<svg class="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="sky7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb25b"/><stop offset="1" stop-color="#ffe7bd"/></linearGradient></defs>
    <rect width="800" height="600" fill="url(#sky7)"/>
    <circle cx="640" cy="120" r="54" fill="#fff3c9" opacity=".9"/>
    <g fill="#d49a63">
      <rect x="0" y="210" width="120" height="250"/><rect x="130" y="250" width="90" height="210"/><rect x="560" y="230" width="110" height="230"/><rect x="680" y="190" width="120" height="270"/>
    </g>
    <g fill="#b77a45">${Array.from({ length: 8 }, (_, i) => `<rect x="${14 + (i % 4) * 26}" y="${230 + Math.floor(i / 4) * 40}" width="14" height="20"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<rect x="${696 + (i % 4) * 26}" y="${212 + Math.floor(i / 4) * 40}" width="14" height="20"/>`).join('')}</g>
    <path d="M0 200l60 -18 60 18" fill="#9c5b2c"/>
    <!-- the agent kiosk -->
    <g transform="translate(230 170)">
      <rect x="0" y="0" width="330" height="290" fill="#2f8f3a"/>
      <rect x="-10" y="-14" width="350" height="22" fill="#c9443a"/>
      ${Array.from({ length: 11 }, (_, i) => `<path d="M${-10 + i * 32} 8h32l-16 22z" fill="${i % 2 ? '#fffdf7' : '#c9443a'}"/>`).join('')}
      <rect x="22" y="46" width="286" height="62" fill="#fffdf7" stroke="#1d5a24" stroke-width="4"/>
      <text x="165" y="86" text-anchor="middle" font-family="Bungee, Impact, sans-serif" font-size="30" fill="#2f8f3a">M-PESA AGENT</text>
      <text x="165" y="138" text-anchor="middle" font-family="Courier Prime, monospace" font-weight="700" font-size="17" fill="#fffdf7">CASH IN · CASH OUT · AIRTIME</text>
      <rect x="40" y="156" width="250" height="110" fill="#1d5a24"/>
      ${Array.from({ length: 9 }, (_, i) => `<rect x="${48 + i * 28}" y="156" width="4" height="110" fill="#9aa1aa"/>`).join('')}
      <rect x="20" y="266" width="290" height="24" fill="#c79a6b"/>
    </g>
    <rect x="0" y="460" width="800" height="140" fill="#c79a6b"/>
    <g fill="#b3865a">${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 97) % 800}" cy="${480 + (i * 37) % 110}" r="${2 + (i % 3)}"/>`).join('')}</g>
  </svg>`,
  2014: () => `<svg class="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><pattern id="tile" width="60" height="30" patternUnits="userSpaceOnUse"><rect width="60" height="30" fill="#f7f7f5"/><rect x="1" y="1" width="58" height="13" rx="3" fill="#ffffff" stroke="#e1e1dc"/><rect x="-29" y="16" width="58" height="13" rx="3" fill="#ffffff" stroke="#e1e1dc"/><rect x="31" y="16" width="58" height="13" rx="3" fill="#ffffff" stroke="#e1e1dc"/></pattern></defs>
    <rect width="800" height="600" fill="url(#tile)"/>
    ${[160, 400, 640].map(x => `<g><line x1="${x}" y1="0" x2="${x}" y2="110" stroke="#333" stroke-width="2"/><path d="M${x - 40} 150a40 40 0 0 1 80 0z" fill="#2d2f33"/><circle cx="${x}" cy="152" r="10" fill="#ffd97a"/><path d="M${x - 70} 600L${x - 18} 152h36L${x + 70} 600z" fill="#fff4cc" opacity=".25"/></g>`).join('')}
    <text x="400" y="250" text-anchor="middle" font-family="Schibsted Grotesk, Arial, sans-serif" font-weight="900" font-size="34" fill="#2d2f33" letter-spacing="10">small batch coffee</text>
    <rect x="0" y="430" width="800" height="170" fill="#c89b6d"/><rect x="0" y="420" width="800" height="14" fill="#e4c39a"/>
    <g stroke="#b78757" stroke-width="2" opacity=".6">${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${460 + i * 18}q200 -8 400 0t400 0" fill="none"/>`).join('')}</g>
    <g transform="translate(60 380)"><rect x="-16" y="0" width="32" height="40" fill="#fff" stroke="#333" stroke-width="2"/><path d="M0 0c-20-30 10-50 0-70M0 0c20-30 -5-40 10-60" stroke="#3a8a4a" stroke-width="6" fill="none"/></g>
  </svg>`,
  2018: () => `<svg class="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="n8" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0b1e"/><stop offset="1" stop-color="#43122a"/></linearGradient>
    <filter id="glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <rect width="800" height="600" fill="url(#n8)"/>
    <path d="M0 40Q200 90 400 50T800 50" stroke="#555" fill="none"/>
    ${Array.from({ length: 16 }, (_, i) => { const x = i * 52 + 10; const y = 40 + Math.sin(i / 2.5) * 18 + 20; return `<circle cx="${x}" cy="${y}" r="5" fill="${['#ffd23f','#ff6f61','#7fe0ff'][i % 3]}" filter="url(#glow)"/>`; }).join('')}
    <g filter="url(#glow)" text-anchor="middle"><text x="400" y="200" font-family="Bungee, Impact, sans-serif" font-size="66" fill="none" stroke="#ff4d6d" stroke-width="3">咖啡 COFFEE</text>
    <text x="400" y="246" font-family="Courier Prime, monospace" font-size="20" fill="#7fe0ff" letter-spacing="6">NOODLES · TEA · SCAN TO PAY</text></g>
    <g>${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 100 - 20} 290h100l-10 50h-80z" fill="${i % 2 ? '#c8102e' : '#f4e1c1'}"/>`).join('')}</g>
    <rect x="0" y="430" width="800" height="170" fill="#3a1a12"/><rect x="0" y="420" width="800" height="14" fill="#6b3420"/>
    <g transform="translate(70 380)"><ellipse rx="34" ry="10" cy="38" fill="#222"/><path d="M-34 0h68q-4 38-34 38t-34-38z" fill="#c8102e"/><path d="M-10-10c-5 6 5 8 0 14M6-12c-5 6 5 8 0 14" stroke="#ddd" stroke-width="2" fill="none"/></g>
  </svg>`,
  brazil: () => `<svg class="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><pattern id="azu" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#f4f7ff"/><path d="M30 6l8 16 16 8-16 8-8 16-8-16-16-8 16-8z" fill="#1f5fbf"/><circle cx="30" cy="30" r="5" fill="#f4f7ff"/><path d="M0 0h10M0 0v10M60 60h-10M60 60v-10M60 0h-10M60 0v10M0 60h10M0 60v-10" stroke="#1f5fbf" stroke-width="4"/></pattern>
    <pattern id="wave" width="80" height="40" patternUnits="userSpaceOnUse"><rect width="80" height="40" fill="#f6f1e6"/><path d="M0 20q20-20 40 0t40 0v20h-80z" fill="#222"/></pattern></defs>
    <rect width="800" height="600" fill="url(#azu)"/>
    <rect x="0" y="0" width="800" height="70" fill="#ffd23f"/><rect x="0" y="70" width="800" height="12" fill="#1b9e5a"/>
    <rect x="0" y="430" width="800" height="170" fill="url(#wave)"/><rect x="0" y="420" width="800" height="14" fill="#1b9e5a"/>
  </svg>`,
  india: () => `<svg class="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="800" height="600" fill="#e8467c"/>
    <rect x="300" y="120" width="200" height="310" rx="100" fill="#13a3a3"/><rect x="320" y="150" width="160" height="280" rx="80" fill="#0e7f7f"/>
    <path d="M0 40Q400 110 800 40" stroke="#5b8f2a" stroke-width="3" fill="none"/>
    ${Array.from({ length: 22 }, (_, i) => { const x = i * 38 + 6; const t = x / 800; const y = 40 + 4 * 70 * t * (1 - t) * 1; return `<circle cx="${x}" cy="${y + 8}" r="9" fill="${i % 2 ? '#ff9f1c' : '#ffd23f'}"/>`; }).join('')}
    <text x="400" y="100" text-anchor="middle" font-family="Bungee, Impact, sans-serif" font-size="34" fill="#ffd23f">CHAI · COFFEE</text>
    <rect x="0" y="430" width="800" height="170" fill="#7a3b12"/><rect x="0" y="420" width="800" height="14" fill="#ffd23f"/>
    <g fill="#5c2b0b">${Array.from({ length: 20 }, (_, i) => `<rect x="${i * 40}" y="450" width="38" height="150"/>`).join('')}</g>
  </svg>`,
  2022: () => `<svg class="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="800" height="600" fill="#0b0f14"/>
    ${Array.from({ length: 14 }, (_, i) => `<circle cx="${(i * 137) % 800}" cy="${(i * 91) % 300 + 60}" r="${18 + (i % 4) * 10}" fill="${['#2ee6d6','#ff6f61','#ffd23f'][i % 3]}" opacity=".08"/>`).join('')}
    <g stroke="#7fe0ff" opacity=".18">${Array.from({ length: 60 }, (_, i) => { const x = (i * 53) % 800, y = (i * 97) % 600; return `<line x1="${x}" y1="${y}" x2="${x - 6}" y2="${y + 24}"/>`; }).join('')}</g>
    <rect x="20" y="20" width="760" height="560" rx="18" fill="none" stroke="#2ee6d6" stroke-width="3" opacity=".35"/>
    <text x="780" y="590" text-anchor="end" font-family="Space Mono, monospace" font-size="14" fill="#2ee6d6" opacity=".5">OPEN 24/7</text>
  </svg>`,
  2025: () => `<svg class="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="m25" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3f5ea"/><stop offset="1" stop-color="#fff3cf"/></linearGradient></defs>
    <rect width="800" height="600" fill="url(#m25)"/>
    <circle cx="690" cy="110" r="70" fill="#ffe08a"/>
    <g fill="#1b7f5a" opacity=".22">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${30 + i * 12}" cy="${600 - i * 50}" rx="60" ry="18" transform="rotate(${-40 + i * 4} ${30 + i * 12} ${600 - i * 50})"/>`).join('')}${Array.from({ length: 7 }, (_, i) => `<ellipse cx="${780 - i * 10}" cy="${600 - i * 46}" rx="50" ry="15" transform="rotate(${40 - i * 5} ${780 - i * 10} ${600 - i * 46})"/>`).join('')}</g>
    <g fill="none" stroke="#1b7f5a" stroke-width="2" opacity=".18">${Array.from({ length: 6 }, (_, i) => `<circle cx="400" cy="640" r="${120 + i * 70}"/>`).join('')}</g>
  </svg>`,
};

/* ---------------- the eight levels ---------------- */
const LEVELS = [
/* ===== 1 · 1976 ===== */
{ n: 1, year: 1976, short: 'Diner', place: 'A diner, USA', color: '#c2541b', theme: 't1976',
  title: 'Press the slip', item: '1 cup of coffee', price: '$3.00',
  intro: 'Your card holds no money. It holds a number, pressed into the plastic as raised letters. Let’s turn that number into a message.',
  method: 'Card + carbon slip',
  seen: 'Card number, name and signature, on paper',
  did: 'You pressed your card’s raised numbers onto a carbon slip with the imprinter, then signed it.',
  idea: 'A payment is a message. Your card is a pointer to money held somewhere else.',
  records: ['BankAmericard becomes Visa', 'Master Charge becomes MasterCard'],
  build(ctx) {
    ctx.steps(['Drag your card onto the imprinter', 'Drag the red handle all the way across', 'Sign the slip with your finger or mouse']);
    ctx.root.innerHTML = `
      <div class="l1-wrap">
        <div class="imprinter" id="imp">
          <div class="bed"></div>
          <div class="slot" id="slot">Put the<br>card here</div>
          <div class="plate">JOE'S DINER<br>SHOP No. 0042<br>(EXAMPLE)</div>
          <div class="slip"><div class="lines"></div><span class="title">SALES SLIP</span>
            <div class="ink" id="ink"><span class="num">4000 1234 5678 9010</span>A N EXAMPLE &nbsp;12/78<br>JOE'S DINER 0042<br>COFFEE ...... $3.00</div></div>
          <div class="handle" id="handle" role="slider" tabindex="0" aria-label="Imprinter handle. Use the right arrow key, or drag it." aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-disabled="true"></div>
        </div>
        <div class="l1-wallet"><div class="wallet-leather">
          <div class="card" id="card" tabindex="0" role="button" aria-label="Your card. Drag it onto the imprinter, or press Enter.">
            <span class="bank">BankAmericard</span><span class="fake">FAKE</span>
            <span class="emb">4000 1234 5678 9010</span><span class="nm">A N EXAMPLE · 12/78</span>
          </div></div></div>
      </div>`;
    const imp = $('#imp', ctx.root), slot = $('#slot', ctx.root), card = $('#card', ctx.root), handle = $('#handle', ctx.root), ink = $('#ink', ctx.root);
    ctx.go(0);
    ctx.hint('Drag your card onto the imprinter');
    ctx.say('In 1976, BankAmericard took a new name: <b>Visa</b>. One brand, many banks. But at the counter, paying still meant paper.');
    let stage = 0;
    dragTo(ctx, card, slot, { min: .25, onHit() {
      if (stage) return; stage = 1;
      card.style.visibility = 'hidden';
      slot.innerHTML = '<div class="card" style="width:100%;font-size:9px;box-shadow:none"><span class="emb" style="font-size:10px;bottom:16px">4000 1234 5678 9010</span></div>';
      slot.style.border = 'none'; slot.style.padding = '0';
      Snd.play('tick');
      ctx.later(() => { imp.classList.add('has-slip'); Snd.play('whoosh'); }, 250);
      handle.setAttribute('aria-disabled', 'false'); handle.classList.add('drag');
      ctx.go(1); ctx.hint('Now drag the red handle all the way across →');
      ctx.say('The waiter lays a paper slip with a <b>carbon</b> layer over your card. Carbon paper copies whatever is pressed on it.');
      handle.focus({ preventScroll: true });
    } });
    // the handle
    let p = 0, dragging = false, sx = 0, lastTick = 0;
    const range = () => imp.clientWidth * .92 - handle.offsetWidth;
    const setP = v => { p = Math.max(0, Math.min(1, v)); handle.style.left = `calc(1% + ${p * range()}px)`; ink.style.clipPath = `inset(0 ${100 - p * 100}% 0 0)`; handle.setAttribute('aria-valuenow', Math.round(p * 100)); const tk = Math.floor(p * 10); if (tk !== lastTick) { lastTick = tk; Snd.play('tick'); } };
    const finishPress = () => {
      stage = 2; setP(1); handle.setAttribute('aria-disabled', 'true'); handle.classList.remove('drag');
      Snd.play('clunk'); bump(imp, 'shake');
      ctx.go(2); ctx.hint('');
      ctx.say('<b>Ka-chunk.</b> The raised numbers on your card pressed through the carbon. The slip now carries your card number, name and the amount. That slip <i>is</i> the message.');
      ctx.later(() => signPad(), RM ? 200 : 900);
    };
    ctx.on(handle, 'pointerdown', e => { if (stage !== 1) { bump(handle); return; } dragging = true; sx = e.clientX - p * range(); try { handle.setPointerCapture(e.pointerId); } catch (er) { /**/ } e.preventDefault(); });
    ctx.on(handle, 'pointermove', e => { if (dragging) setP((e.clientX - sx) / range()); });
    const up = () => { if (!dragging) return; dragging = false; if (p > .95) finishPress(); else { handle.style.transition = 'left .3s'; setP(0); ctx.later(() => handle.style.transition = '', 320); ctx.hint('All the way across! Try again →'); } };
    ctx.on(handle, 'pointerup', up); ctx.on(handle, 'pointercancel', up);
    ctx.on(handle, 'keydown', e => {
      if (stage !== 1) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); setP(p + .12); if (p >= 1) finishPress(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setP(p - .12); }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finishPress(); }
    });
    function signPad() {
      const pad = document.createElement('div'); pad.className = 'sign-pad';
      pad.innerHTML = `<div class="sign-slip" role="group" aria-label="Sign the slip">
        <div class="imp">4000 1234 5678 9010<br>A N EXAMPLE 12/78</div>
        <div class="row"><span>JOE'S DINER 0042</span><span>1976</span></div>
        <div class="row"><span>1 COFFEE</span><span>$3.00</span></div>
        <div class="row"><b>TOTAL</b><b>$3.00</b></div>
        <canvas aria-label="Signature area. Draw your signature here."></canvas><div class="x">X</div>
        <div class="acts"><button class="btn alt" data-a="clear">Clear</button><button class="btn alt" data-a="auto">Sign for me</button><button class="btn" data-a="done" disabled>Hand it back</button></div></div>`;
      ctx.root.appendChild(pad);
      ctx.hint('Sign on the line');
      const cv = $('canvas', pad), g = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
      const fit = () => { cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; g.scale(dpr, dpr); g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#34388f'; };
      fit();
      let len = 0, last = null; const doneB = $('[data-a=done]', pad);
      const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      const line = (a, b) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); len += Math.hypot(b[0] - a[0], b[1] - a[1]); if (len > 140) doneB.disabled = false; };
      ctx.on(cv, 'pointerdown', e => { e.preventDefault(); last = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (er) { /**/ } });
      ctx.on(cv, 'pointermove', e => { if (!last) return; const q = pt(e); line(last, q); last = q; });
      ctx.on(cv, 'pointerup', () => { last = null; });
      ctx.on(pad, 'click', e => {
        const a = e.target.dataset && e.target.dataset.a; if (!a) return;
        if (a === 'clear') { g.clearRect(0, 0, cv.width, cv.height); len = 0; doneB.disabled = true; }
        if (a === 'auto') { let prev = null; const w = cv.clientWidth; for (let i = 0; i <= 60; i++) { const x = 30 + i * (w - 70) / 60, y = 70 + Math.sin(i / 3) * 14 - (i % 15 < 4 ? 18 : 0); if (prev) line(prev, [x, y]); prev = [x, y]; } }
        if (a === 'done') { pad.remove(); ctx.say('Your signature says “yes, I agree to pay.” The shop sends the slip on, and only later does your bank move the money. No electricity needed. A coffee is small, so no phone call. <b>For big purchases, the clerk phoned to check you were good for it.</b>'); ctx.finish(); }
      });
    }
  } },

/* ===== 2 · 1999 ===== */
{ n: 2, year: 1999, short: 'The web', place: 'A stranger’s website', color: '#1084d0', theme: 't1999',
  title: 'Trust a stranger?', item: '1 bag of coffee beans', price: '$12.00',
  intro: 'You find coffee beans on a website you have never heard of. Would you type your card number into a stranger’s website? Pick a way to pay, then see what the seller learns.',
  method: d => d && d.route === 'pp' ? 'PayPal (email only)' : 'Typed card number',
  seen: d => d && d.route === 'pp' ? 'The seller saw your name, email and address. Not your card.' : 'The seller saw your name, address, card number and expiry date.',
  did: d => d && d.route === 'pp' ? 'You paid a stranger with PayPal. PayPal kept your card; the seller saw only your email.' : 'You typed your card number into a stranger’s website. The trip was encrypted, but the stranger kept the number.',
  idea: 'A digital wallet can be a trusted middleman. It keeps your card details, so the people you pay never see them.',
  records: ['PayPal launches', 'SSL encrypts card numbers'],
  build(ctx) {
    ctx.steps(['Pick a way to pay', 'Fill in the form', 'See what the seller learned']);
    const tried = new Set((ctx.prev && ctx.prev.tried) || []);
    ctx.root.innerHTML = `
      <div class="win" role="group" aria-label="1999 web browser">
        <div class="bar"><span>Web Browser - Stranger's Beans</span><span><i>_</i><i>□</i><i>x</i></span></div>
        <div class="url">Address <span>http://www.strangers-beans.example/order.html</span></div>
        <div class="page">
          <div>
            <div class="marquee" aria-hidden="true"><span>*** WELCOME TO STRANGER'S BEANS *** FRESH ROASTED *** SECURE ORDERING!!! *** BEST VIEWED AT 800x600 ***</span></div>
            <svg class="gifbean" viewBox="0 0 70 70" aria-hidden="true"><path d="M14 12h42l6 52H8z" fill="#8a5a2b" stroke="#000" stroke-width="2"/><rect x="18" y="26" width="34" height="18" fill="#fffff0" stroke="#000"/><text x="35" y="39" font-size="9" text-anchor="middle" font-family="Comic Sans MS, cursive" font-weight="700">BEANS</text></svg>
            <h3>Stranger's Beans</h3>
            <p style="margin:0 0 6px;font-size:14px">1 bag of coffee beans: <b>$12.00</b> <small style="color:#c00">(example price)</small></p>
            <p style="margin:0;font-size:13px">You have never heard of this shop. How will you pay?</p>
            <div class="paychoice">
              <button class="bevel" data-r="card">Type my card number into their site</button>
              <button class="bevel" data-r="pp">Pay with PayPal (email only)</button>
            </div>
            <div class="construct" aria-hidden="true"></div>
            <div class="counter">Visitors: <b>000417</b> &nbsp;(example)</div>
          </div>
          <div id="right"><div class="learned"><h4>Seller's notebook</h4><p style="margin:4px 0">Empty. Pick a way to pay, then look here to see what the seller learns about you.</p></div></div>
        </div>
      </div>`;
    const right = $('#right', ctx.root);
    ctx.go(0); ctx.hint('Pick a way to pay');
    ctx.say('In August 1994, NetMarket sold a Sting CD over the web with encryption. Many call it the first secure online purchase. But secure travel is not the same as a trustworthy shop.');
    // fake typing fields
    function field(label, val, opts = {}) {
      return `<div class="flabel">${label}</div><button class="ffield empty" data-val="${esc(val)}" data-mask="${opts.mask ? 1 : ''}" data-chunk="${opts.chunk || 0}" aria-label="${label}. Tap to type the example value.">tap to type</button>`;
    }
    function wireFields(box, onAll) {
      const fs = $$('.ffield', box);
      const check = () => { if (fs.every(f => f.dataset.done)) onAll(); };
      fs.forEach(f => {
        let i = 0; const v = f.dataset.val, chunk = +f.dataset.chunk || v.length;
        const typeTo = n => { i = Math.min(v.length, n); f.textContent = f.dataset.mask ? '•'.repeat(i) : v.slice(0, i); f.classList.remove('empty'); if (i >= v.length) { f.dataset.done = 1; check(); } };
        ctx.on(f, 'click', () => { if (i >= v.length) return; const target = Math.min(v.length, i + chunk + (v[i + chunk] === ' ' ? 1 : 0)); let k = i; const step = () => { if (k >= target) return; k++; typeTo(k); Snd.play('type'); ctx.later(step, RM ? 0 : 35); }; step(); });
        ctx.on(f, 'keydown', e => { if (e.key.length === 1 && i < v.length) { e.preventDefault(); typeTo(i + 1 + (v[i + 1] === ' ' ? 1 : 0)); Snd.play('type'); } });
      });
    }
    function pick(r) {
      $$('.bevel[data-r]', ctx.root).forEach(b => b.classList.toggle('on', b.dataset.r === r));
      ctx.go(1);
      const old = $('.popup', ctx.root); if (old) old.remove();
      if (r === 'card') {
        ctx.hint('Tap each field to type (example values only)');
        right.innerHTML = `<div class="learned" style="background:#fffff0;border-style:solid"><h4>Checkout</h4>
          ${field('Name', 'A. N. Example')}${field('Address', '1 Example Lane')}${field('Card number', '4000 1234 5678 9010', { chunk: 4 })}${field('Expiry', '12/01')}
          <button class="bevel" id="sub" disabled>Submit order</button>
          <p style="font-size:11px;margin:6px 0 0">Fake values. Never type a real card number into a page like this.</p></div>`;
        const sub = $('#sub', right);
        wireFields(right, () => { sub.disabled = false; });
        ctx.on(sub, 'click', () => { sub.disabled = true; sub.textContent = 'Sending (encrypted)...'; ctx.later(() => learned('card'), RM ? 200 : 1200); });
        ctx.say('Since 1995, <b>SSL</b> scrambles your card number on its trip across the web. <span class="def">Encryption: scrambling a message so only the receiver can read it.</span>');
      } else {
        ctx.hint('Log in to PayPal in the pop-up window');
        right.innerHTML = `<div class="learned"><h4>Seller's notebook</h4><p style="margin:4px 0">Waiting for PayPal...</p></div>`;
        const pop = document.createElement('div'); pop.className = 'popup';
        pop.innerHTML = `<div class="win"><div class="bar"><span>PayPal - Log in</span><span><i>x</i></span></div><div class="body">
          <p style="margin:0 0 8px;font:13px Verdana,sans-serif">Pay <b>Stranger's Beans</b> $12.00 <small>(example)</small></p>
          ${field('Email', 'you@example.com', { chunk: 5 })}${field('Password', 'examplepw', { mask: 1 })}
          <button class="bevel" id="pp-pay" disabled>Pay $12.00</button>
          <p style="font-size:11px;margin:6px 0 0">You gave PayPal your card once, earlier. Now an email is enough.</p></div></div>`;
        ctx.root.appendChild(pop);
        const pay = $('#pp-pay', pop);
        wireFields(pop, () => { pay.disabled = false; });
        ctx.on(pay, 'click', () => { pop.remove(); learned('pp'); });
        ctx.say('In 1999, PayPal offered another way. You gave your card to PayPal once. After that, you paid people with an <b>email address</b>.');
      }
    }
    function learned(r) {
      tried.add(r); ctx.go(2); ctx.hint('');
      Snd.play(r === 'pp' ? 'ok' : 'beep');
      const rows = r === 'card'
        ? [['Your name', 'A. N. Example'], ['Your address', '1 Example Lane'], ['Card number', '4000 1234 5678 9010'], ['Expiry', '12/01']]
        : [['Your name', 'A. N. Example'], ['Your email', 'you@example.com'], ['Your address', '1 Example Lane'], ['Paid', '$12.00 via PayPal'], ['Card number', 'never sent', 1]];
      const other = r === 'card' ? 'pp' : 'card';
      right.innerHTML = `<div class="learned"><h4>Seller's notebook</h4>
        ${rows.map(x => `<div class="row ${x[2] ? 'safe' : ''}"><span>${x[0]}</span><b>${esc(x[1])}</b></div>`).join('')}
        <p style="margin:8px 0">${r === 'card' ? 'The trip was encrypted. But now a stranger holds your card number. You have to trust them, and their computer, with it.' : 'The seller knows you paid. Your card stayed with PayPal, the middleman you trust.'}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="bevel" id="rcpt">Get my receipt</button>${tried.has(other) ? '' : `<button class="bevel" id="oth">Try the other way</button>`}</div></div>`;
      ctx.on($('#rcpt', right), 'click', () => ctx.finish({ route: r, tried: [...tried] }));
      const o = $('#oth', right); if (o) ctx.on(o, 'click', () => pick(other));
      ctx.say(r === 'card' ? 'Compare: pick <b>Try the other way</b> and watch what changes in the notebook.' : '<b>The big idea:</b> a wallet can be a trusted middleman. It keeps your card details, so the people you pay never see them.');
    }
    $$('.bevel[data-r]', ctx.root).forEach(b => ctx.on(b, 'click', () => pick(b.dataset.r)));
  } },

/* ===== 3 · 2007 ===== */
{ n: 3, year: 2007, short: 'Kenya', place: 'A street in Kenya', color: '#2f8f3a', theme: 't2007',
  title: 'Send it by text', item: '1 coffee for a friend', price: 'KSh 100',
  intro: 'Your friend is across town and wants a coffee. You have no bank account, no card. Just a basic phone and an agent’s shop down the road.',
  method: 'M-Pesa text message',
  seen: 'Your friend got a text with your name. The agent saw her phone, not a bank card.',
  did: 'You typed a number and an amount on a basic phone keypad. Your friend got a text and turned it into cash at an agent’s shop.',
  idea: 'Leapfrogging: many people had a phone but no bank nearby. The corner shop became the bank branch.',
  records: ['M-Pesa launches in Kenya', 'The iPhone ships'],
  build(ctx) {
    ctx.steps(['Open M-Pesa and choose Send money', 'Type her number, the amount and your PIN', 'Your friend cashes out at an agent']);
    const BAL = 500; const FRIEND = '0700000123';
    ctx.root.innerHTML = `
      <div class="l3-wrap">
        <div class="dumb" id="ph" role="group" aria-label="Basic phone">
          <div class="spk"></div>
          <div class="lcd" id="lcd" aria-live="polite"></div>
          <div class="keys" id="keys">
            <button class="ok" data-k="ok" aria-label="OK">OK</button><button data-k="menu">Menu</button><button class="no" data-k="c" aria-label="Clear">C</button>
            ${['1','2abc','3def','4ghi','5jkl','6mno','7pqrs','8tuv','9wxyz','*','0','#'].map(k => `<button data-k="${k[0]}">${k[0]}<small>${k.slice(1)}</small></button>`).join('')}
          </div>
        </div>
        <div class="kiosk-side" id="side">
          <div class="agent"><b>Agent shop (example)</b><br>Earlier you handed the agent KSh 500 in cash. Your phone balance went up by KSh 500. That was <b>cash in</b>.</div>
          <div class="agent" style="background:#fff3c9">Friend: <b>Wanjiku</b> (made up)<br>Phone: <b>0700 000 123</b> (example)</div>
        </div>
      </div>`;
    const lcd = $('#lcd', ctx.root), side = $('#side', ctx.root);
    let scr = 'menu', val = '', num = '', amt = 0, msg = '';
    const draw = () => {
      const S = {
        menu: `<div class="ttl">M-PESA</div>1 Send money<br>2 Withdraw cash<br>3 Buy airtime<div class="sm">${msg}</div><div class="softs"><span>Select</span><span>Back</span></div>`,
        num: `<div class="ttl">Send money</div><div class="sm">Enter phone no.</div><div class="val">${val || '&nbsp;'}</div><div class="sm">${msg}</div><div class="softs"><span>OK</span><span>Clear</span></div>`,
        amt: `<div class="ttl">Send money</div><div class="sm">Enter amount (KSh)</div><div class="val">${val || '&nbsp;'}</div><div class="sm">${msg}</div><div class="softs"><span>OK</span><span>Clear</span></div>`,
        pin: `<div class="ttl">Send money</div><div class="sm">Enter PIN</div><div class="val">${'*'.repeat(val.length) || '&nbsp;'}</div><div class="sm">${msg}</div><div class="softs"><span>OK</span><span>Clear</span></div>`,
        conf: `<div class="ttl">Confirm</div>Send KSh${amt} to ${num}?<div class="softs"><span>OK</span><span>Back</span></div>`,
        wait: `<div class="ttl">M-PESA</div><br>Sending...`,
        sms: `<div class="ttl">1 new message</div><div class="sm" style="font-size:17px;line-height:1">EX7K2Q Confirmed. KSh${amt} sent to WANJIKU ${num}. New M-PESA balance is KSh${BAL - amt}.</div>`,
      };
      lcd.innerHTML = S[scr];
    };
    const hints = { menu: 'Press 1 for Send money', num: 'Type her number: 0700 000 123, then OK', amt: 'Type 100 (example price), then OK', pin: 'Type any 4 digits as your PIN, then OK', conf: 'Press OK to send' };
    const go = s => { scr = s; val = ''; msg = ''; draw(); if (hints[s]) ctx.hint(hints[s]); };
    const press = k => {
      if (!['menu', 'num', 'amt', 'pin', 'conf'].includes(scr)) return;
      Snd.play('key');
      if (scr === 'menu') { if (k === '1' || k === 'ok') { ctx.go(1); go('num'); ctx.say('No app, no internet. M-Pesa runs on the text-message menus of a basic phone.'); } else if (/[23]/.test(k)) { msg = 'Not now. Press 1.'; draw(); } return; }
      if (scr === 'conf') { if (k === 'ok') send(); else if (k === 'c' || k === 'menu') go('menu'); return; }
      if (k === 'menu') { go('menu'); return; }
      if (k === 'c') { val = val.slice(0, -1); msg = ''; draw(); return; }
      if (/^\d$/.test(k)) { const max = scr === 'num' ? 10 : scr === 'amt' ? 5 : 4; if (val.length < max) val += k; msg = ''; draw(); return; }
      if (k === 'ok') {
        if (scr === 'num') { if (val.length !== 10) { msg = 'Need 10 digits'; Snd.play('err'); draw(); return; } num = val; go('amt'); }
        else if (scr === 'amt') { const a = +val; if (!a) { msg = 'Enter an amount'; Snd.play('err'); draw(); return; } if (a > BAL) { msg = 'Not enough money'; Snd.play('err'); draw(); return; } amt = a; go('pin'); }
        else if (scr === 'pin') { if (val.length !== 4) { msg = 'PIN is 4 digits'; Snd.play('err'); draw(); return; } go('conf'); }
      }
    };
    function send() {
      scr = 'wait'; draw(); ctx.hint('');
      ctx.later(() => { scr = 'sms'; draw(); Snd.play('sms'); ctx.go(2);
        ctx.say(`<b>Beep-beep.</b> A text message confirms it. The money moved from your phone balance to hers, as a message. ${amt === 100 ? '' : `(You sent KSh${amt}. Generous!)`}`);
        ctx.later(friend, RM ? 300 : 1400);
      }, RM ? 300 : 1300);
    }
    function friend() {
      side.innerHTML = `
        <div class="agent">Across town, <b>Wanjiku’s phone</b> buzzes too.</div>
        <div class="dumb friend-phone" id="fp" tabindex="0" role="button" aria-label="Wanjiku's phone. Drag it to the agent, or press Enter."><div class="spk"></div><div class="lcd"><div class="ttl">1 new message</div><div class="sm" style="font-size:17px;line-height:1">EX7K2Q Confirmed. You have received KSh${amt} from A N EXAMPLE.</div></div></div>
        <div class="dropzone" id="dz">Agent shop<br>(cash out here)</div>`;
      const fp = $('#fp', side), dz = $('#dz', side);
      ctx.hint('Drag Wanjiku’s phone to the agent shop');
      dragTo(ctx, fp, dz, { min: .2, onHit() {
        fp.style.visibility = 'hidden'; Snd.play('coin');
        dz.innerHTML = `<div><div class="coin" style="margin:0 auto 6px">KSh<br>${amt}</div>The agent checks her text and hands over KSh${amt} in cash.</div>`;
        ctx.hint('');
        ctx.say('That is <b>cash out</b>. Wanjiku buys her coffee. No bank branch was needed at either end. Skipping a step like that is called <b>leapfrogging</b>.');
        ctx.later(() => ctx.finish({ amt }), RM ? 300 : 1300);
      } });
    }
    $$('#keys button', ctx.root).forEach(b => ctx.on(b, 'click', () => press(b.dataset.k)));
    ctx.on(document, 'keydown', e => {
      if (e.target.closest && e.target.closest('input,textarea')) return;
      if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Enter') { if (e.target.tagName !== 'BUTTON') press('ok'); } else if (e.key === 'Backspace') press('c');
    });
    ctx.go(0); go('menu');
    ctx.say('Same year, two phones. In June 2007 the iPhone shipped. Three months earlier, in March, M-Pesa launched in Kenya on phones like this one.');
  } },

/* ===== 4 · 2014 ===== */
{ n: 4, year: 2014, short: 'Tap', place: 'A café, USA', color: '#555', theme: 't2014',
  title: 'Tap, and X-ray it', item: '1 flat white', price: '$3.00',
  intro: 'Your card now lives inside your phone. Unlock it with your finger and hold it near the reader. Then slow the second down and see what really travelled.',
  method: 'Phone tap (token + one-time code)',
  seen: 'The shop saw a stand-in number. Your real card number never reached it.',
  did: 'You unlocked your phone with your finger and tapped it on the reader. The phone sent a token and a one-time code.',
  idea: 'Your phone pays with a stand-in number and a one-time code. If a thief copies them, they are useless.',
  records: ['Apple Pay launches', 'Osaifu-Keitai wallet phones'],
  build(ctx) {
    ctx.steps(['Hold your finger on the button to unlock', 'Drag the phone onto the reader', 'Watch the X-ray replay']);
    ctx.root.innerHTML = `
      <div class="l4-wrap">
        <div class="smart" id="ph" aria-label="Your phone. After unlocking, drag it onto the reader, or press Enter." role="button" tabindex="0">
          <div class="scr"><div class="wcard"><span>Example Bank</span><span class="t">•••• 9010</span></div><div class="msg" id="pmsg">Locked</div></div>
          <button class="homeb" id="hb" aria-label="Fingerprint button. Press and hold.">${FINGER}<span class="ring"></span></button>
        </div>
        <div class="terminal" id="term"><div class="tscr" id="tscr">$3.00<br><small>Hold near reader</small></div><div class="reader" id="rd">${NFC}</div><div class="lights"><i></i><i></i><i></i><i></i></div></div>
      </div>`;
    const ph = $('#ph', ctx.root), hb = $('#hb', ctx.root), pmsg = $('#pmsg', ctx.root), term = $('#term', ctx.root), tscr = $('#tscr', ctx.root);
    let unlocked = false, paid = false;
    ctx.go(0); ctx.hint('Press and hold the round button');
    ctx.say('Japan went first: in 2004, NTT Docomo sold “wallet phones” that paid at shops and train gates. In October 2014, Apple Pay brought tap-to-pay to the iPhone, with a fingerprint check called <b>Touch ID</b>.');
    holdTo(ctx, hb, 900, () => {
      unlocked = true; hb.classList.add('hold'); Snd.play('tick');
      pmsg.textContent = 'Ready. Hold near reader'; pmsg.style.color = '#1a8f4a';
      ctx.go(1); ctx.hint('Drag the phone onto the card reader');
      ctx.say('Your finger proved it is really you. <b>Nothing has left the phone yet.</b>');
    }, () => { hb.classList.add('hold'); }, () => { hb.classList.remove('hold'); });
    dragTo(ctx, ph, () => $('#rd', ctx.root), { min: .25, enabled: () => unlocked && !paid, onBlocked() { if (!unlocked) ctx.hint('Unlock first: hold the round button'); }, onHit() {
      paid = true; Snd.play('beep'); term.classList.add('paid'); tscr.innerHTML = 'APPROVED<br><small>$3.00</small>'; pmsg.textContent = 'Done'; ctx.hint('');
      ctx.go(2); ctx.say('<b>Beep.</b> About a second. Now let’s slow that second down.');
      ctx.later(xray, RM ? 300 : 1300);
    } });
    function xray() {
      const X = [
        { lane: 0, pk: '', cap: 'Unlock. Your finger proves it is you. Nothing has left the phone yet.', data: [] },
        { lane: 1, pk: 'TOKEN + CODE', cap: 'Tap. Over a short-range radio link, the phone hands the terminal a token (a stand-in number) and a one-time code made for this payment only.', data: [['Token (stand-in number)', '4000 0000 0000 7731'], ['One-time code', '9F27 A41C · one use only']] },
        { lane: 2, pk: 'TOKEN + CODE + $3', cap: 'Route. The terminal sends the token, the code and the amount to the card network. Your real card number still has not appeared.', data: [['Token', '4000 0000 0000 7731'], ['Amount', '$3.00']] },
        { lane: 2, pk: 'SWAP', cap: 'Swap. Inside a locked vault, the network checks the code, then looks up the token to find your real card number. This is the only place the swap happens.', data: [['Token', '4000 0000 0000 7731'], ['Real card number (inside the vault only)', '4000 1234 5678 9010', 1]] },
        { lane: 3, pk: 'APPROVED', cap: 'Approve. Your bank checks your account and says yes.', data: [['Bank answer', 'APPROVED']] },
        { lane: 1, pk: 'APPROVED', cap: 'Done. The terminal beeps. The shop got paid, but it only ever saw the stand-in number.', data: [['What the shop keeps', '4000 0000 0000 7731 (token)']] },
      ];
      const ic = {
        0: '<svg viewBox="0 0 28 28"><rect x="8" y="2" width="12" height="24" rx="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
        1: '<svg viewBox="0 0 28 28"><rect x="5" y="4" width="18" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="8" y="7" width="12" height="6" fill="currentColor"/></svg>',
        2: '<svg viewBox="0 0 28 28"><rect x="4" y="10" width="20" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="14" cy="17" r="2" fill="currentColor"/></svg>',
        3: '<svg viewBox="0 0 28 28"><path d="M3 11L14 4l11 7z" fill="currentColor"/><path d="M6 12v9M11 12v9M17 12v9M22 12v9M3 23h22" stroke="currentColor" stroke-width="2"/></svg>',
      };
      const box = document.createElement('div'); box.className = 'xray';
      box.innerHTML = `<h3>X-RAY · ONE SECOND, SLOWED DOWN</h3>
        <div class="lanes">${['Your phone', 'Shop terminal', 'Card network vault', 'Your bank'].map((t, i) => `<div class="lane" data-l="${i}">${ic[i]}<span>${t}</span></div>`).join('')}<div class="packet" id="pk"></div></div>
        <div class="xcap" id="xc" aria-live="polite"></div><div class="xdata" id="xd"></div>
        <div class="xnav"><button class="btn alt" id="xb">Back</button><button class="btn" id="xn">Next</button><span id="xs" style="font:700 13px var(--mono)"></span>
          <button class="btn dark" id="xt">What if a thief copies it?</button></div>
        <div class="xthief" id="xth" hidden>They get the token and the one-time code. The code has already been used, so the bank refuses it next time. The token only works from your phone. Your real card number never reached the shop.</div>`;
      ctx.root.appendChild(box);
      let i = 0;
      const show = () => {
        const s = X[i];
        $$('.lane', box).forEach(l => l.classList.toggle('on', +l.dataset.l === s.lane));
        const pk = $('#pk', box); pk.textContent = s.pk; pk.style.visibility = s.pk ? 'visible' : 'hidden'; pk.style.left = (12.5 + s.lane * 25) + '%';
        $('#xc', box).textContent = s.cap;
        $('#xd', box).innerHTML = s.data.map(d => `<div class="${d[2] ? 'real' : ''}"><span>${d[0]}</span><b>${d[1]}</b></div>`).join('') + (s.data.length ? '<div style="background:none;padding:0 2px;font-size:11px;opacity:.75">All numbers and codes here are fake.</div>' : '');
        $('#xs', box).textContent = `Step ${i + 1} of ${X.length}`;
        $('#xb', box).disabled = i === 0;
        $('#xn', box).textContent = i === X.length - 1 ? 'Get my receipt' : 'Next';
        Snd.play(i === 3 ? 'whoosh' : 'tick');
      };
      ctx.on($('#xn', box), 'click', () => { if (i < X.length - 1) { i++; show(); } else ctx.finish(); });
      ctx.on($('#xb', box), 'click', () => { if (i > 0) { i--; show(); } });
      ctx.on($('#xt', box), 'click', () => { $('#xth', box).hidden = false; });
      show(); $('#xn', box).focus({ preventScroll: true });
      ctx.say('Press <b>Next</b> to follow the payment. Watch for the one place your <b>real</b> number appears.');
    }
  } },

/* ===== 5 · 2018 ===== */
{ n: 5, year: 2018, short: 'China', place: 'A street stall, China', color: '#c8102e', theme: 't2018',
  title: 'Scan the code', item: '1 coffee', price: '¥15',
  intro: 'No card terminal here. The stall has a printed QR code. You open the super app you use all day for chat and taxis, and scan.',
  method: 'QR code in a super app',
  seen: 'You and the stall both had to be inside the same company’s app.',
  did: 'You opened a super app, dragged its camera frame over the stall’s printed QR code, typed the amount and paid.',
  idea: 'Who owns the road matters. A private road is quick to build, but it keeps you inside.',
  records: ['Alipay launches', 'WeChat adds payments'],
  build(ctx) {
    ctx.steps(['Open the scanner in your super app', 'Drag the camera frame over the QR code', 'Type the amount and pay']);
    ctx.root.innerHTML = `
      <div class="l5-wrap">
        <div class="smart" id="ph"><div class="scr" id="scr">
          <div class="apphead">Super App (example)</div>
          <div class="sapp"><span class="tile">Chat</span><span class="tile">Taxi</span><span class="tile">Bills</span><span class="tile">Shop</span><button class="tile scan" id="scan">Scan</button></div>
        </div><div class="homeb" aria-hidden="true">${FINGER}</div></div>
        <div class="qrstand" id="stand">Noodle &amp; Coffee Stall<br><small>(example)</small><span id="qr">${fakeQR(7, '#111')}</span>Scan to pay</div>
      </div>
      <div class="camframe" id="cam" tabindex="0" role="button" aria-label="Camera frame. Drag it over the QR code, or press Enter."><span class="lbl">CAMERA</span></div>`;
    const scan = $('#scan', ctx.root), cam = $('#cam', ctx.root), scr = $('#scr', ctx.root);
    ctx.go(0); ctx.hint('Tap Scan in the super app');
    ctx.say('Alibaba launched Alipay in 2004 as an escrow service for online shoppers. In 2013, Tencent added payments to WeChat. <span class="def">Super app: one app for chat, shopping, taxis, bills and payments.</span>');
    ctx.on(scan, 'click', () => {
      const s = ctx.root.getBoundingClientRect(), p = $('#ph', ctx.root).getBoundingClientRect();
      cam.style.left = (p.left - s.left + p.width / 2 - 59) + 'px'; cam.style.top = (p.top - s.top + p.height / 2 - 70) + 'px';
      cam.classList.add('on'); Snd.play('tick'); ctx.go(1); ctx.hint('Drag the green frame over the QR code'); cam.focus({ preventScroll: true });
    });
    dragTo(ctx, cam, () => $('#qr svg', ctx.root), { min: .55, stay: true, onHit() {
      cam.classList.remove('on'); Snd.play('scan'); ctx.go(2);
      scr.innerHTML = `<div class="apphead" style="background:#1aad19">Pay</div>
        <div style="padding:6px 8px;font-weight:700;font-size:11px">To: Noodle &amp; Coffee Stall (example)</div>
        <div class="amt" id="amt">¥0</div><div class="minipad" id="mp">${['1','2','3','4','5','6','7','8','9','C','0','.'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>
        <button class="paybtn" id="pay" disabled>Pay</button>`;
      ctx.hint('Type 15 (example price), then Pay');
      ctx.say('The QR code is just a printed label that says who the shop is. <span class="def">QR code: a square barcode a phone camera can read.</span> No card terminal needed, just paper.');
      let v = '';
      const amt = $('#amt', scr), pay = $('#pay', scr);
      $$('#mp button', scr).forEach(b => ctx.on(b, 'click', () => { const k = b.dataset.k; Snd.play('key'); if (k === 'C') v = v.slice(0, -1); else if (k === '.') { if (!v.includes('.')) v += v ? '.' : '0.'; } else if (v.length < 6) v += k; amt.textContent = '¥' + (v || '0'); pay.disabled = !(+v > 0); }));
      ctx.on(pay, 'click', () => { Snd.play('ok'); scr.innerHTML = `<div class="apphead" style="background:#1aad19">Paid</div><div style="padding:16px 8px;text-align:center;font-weight:900;font-size:16px">¥${esc(v)}<br><small style="font-weight:700">to Noodle &amp; Coffee Stall</small></div>`; ctx.hint(''); ctx.later(roads, RM ? 300 : 1100); });
    } });
    function roads() {
      const r = document.createElement('div'); r.className = 'roads';
      r.innerHTML = `<p style="font:400 18px Bungee, sans-serif;color:#ffd23f">Private roads</p>
        <svg viewBox="0 0 360 200" role="img" aria-label="Two closed circles. Super app A holds you and the stall. Super app B holds other people and shops. No road connects them.">
          <g font-family="Schibsted Grotesk, sans-serif" font-weight="700" font-size="12" text-anchor="middle">
          <circle cx="95" cy="100" r="80" fill="rgba(26,173,25,.18)" stroke="#3ddc84" stroke-width="3"/><text x="95" y="36" fill="#3ddc84">Super app A</text>
          <circle cx="62" cy="105" r="20" fill="#fff"/><text x="62" y="109" fill="#222">You</text>
          <rect x="102" y="88" width="56" height="34" rx="6" fill="#fff"/><text x="130" y="109" fill="#222">Stall</text>
          <path d="M82 105H102" stroke="#ffd23f" stroke-width="4"/>
          <circle cx="265" cy="100" r="80" fill="rgba(127,224,255,.14)" stroke="#7fe0ff" stroke-width="3"/><text x="265" y="36" fill="#7fe0ff">Super app B</text>
          <circle cx="232" cy="105" r="20" fill="#fff"/><text x="232" y="109" fill="#222">Friend</text>
          <rect x="272" y="88" width="56" height="34" rx="6" fill="#fff"/><text x="300" y="109" fill="#222">Shop</text>
          <path d="M175 100h10M190 100h10" stroke="#ff6f61" stroke-width="4"/><text x="180" y="180" fill="#ff6f61">no road between</text></g>
        </svg>
        <p>You and the stall were both inside one company’s app. That company built the road, and it sets the rules for everyone on it. It was quick to build, and it works well. But it keeps you inside.</p>
        <div><button class="btn" id="rg">Get my receipt</button></div>`;
      ctx.root.appendChild(r); ctx.on($('#rg', r), 'click', () => ctx.finish());
      ctx.say('Those were private roads, owned by two companies. Next level: what if the road belonged to everyone?');
    }
  } },

/* ===== 6 · 2020 ===== */
{ n: 6, year: 2020, short: 'Brazil / India', place: 'A café in Brazil or a chai stall in India', color: '#0f9d8a', theme: 't2020',
  title: 'Any app, one rail', item: '1 coffee', price: 'R$ 8 / ₹80',
  intro: 'Brazil’s Pix and India’s UPI are public rails: shared systems that any bank and any app can join. Pay the same shop with two different apps.',
  method: 'Public rail (Pix / UPI)',
  seen: 'The shop got paid the same way whichever app you picked.',
  did: 'You paid the same shop twice, with two different apps, over one shared public rail.',
  idea: 'A public road lets many apps compete on top of it. Any app can pay any other.',
  records: ['India launches UPI', 'Brazil launches Pix'],
  build(ctx) {
    ctx.steps(['Pick any app', 'Scan the shop’s code and pay', 'Now pay again with a different app']);
    const C = {
      br: { name: 'Brazil · Pix', rail: 'Pix: one public rail', shop: 'Praia Café (example)', price: 'R$ 8,00', bg: BG.brazil, apps: [['Banco Caju', '#e85d2a'], ['Jabuti Pay', '#1b9e5a'], ['Ipê Bank', '#d64fa0'], ['Sabiá Wallet', '#1f5fbf']] },
      in: { name: 'India · UPI', rail: 'UPI: one public rail', shop: 'Chai Corner (example)', price: '₹80', bg: BG.india, apps: [['Mango Bank', '#f29b16'], ['Chai Pay', '#8a4b20'], ['Lotus Wallet', '#d6457a'], ['Peacock Bank', '#13a3a3']] },
    };
    let cc = 'br', app = null, busy = false; const used = new Set();
    function render() {
      const c = C[cc];
      ctx.setBg(c.bg());
      ctx.root.innerHTML = `
        <div class="l6-wrap">
          <div class="ctry" role="group" aria-label="Country">${Object.keys(C).map(k => `<button data-c="${k}" aria-pressed="${k === cc}">${C[k].name}</button>`).join('')}</div>
          <div class="l6-row">
            <div class="apps" role="group" aria-label="Pick an app (made-up apps)">${c.apps.map((a, i) => `<button class="appb ${used.has(cc + i) ? 'used' : ''}" data-a="${i}" aria-pressed="false"><i style="background:${a[1]}"></i><span>${a[0]}<small>${used.has(cc + i) ? 'used ✓' : 'made-up app'}</small></span></button>`).join('')}</div>
            <div class="smart l6-phone" id="ph"><div class="scr" id="scr"><div class="apphead" style="background:#777">No app open</div><div class="msg">Pick an app on the left</div></div></div>
            <div class="shopqr" id="sq">${c.shop}<span id="qr">${fakeQR(cc === 'br' ? 11 : 23)}</span>${cc === 'br' ? 'Pay with Pix' : 'Pay with UPI'}<br>${c.price}</div>
          </div>
          <div class="railmap">${railSVG(c)}</div>
          <div class="tally" id="tally"></div>
        </div>`;
      $$('.ctry button', ctx.root).forEach(b => ctx.on(b, 'click', () => { if (busy) return; cc = b.dataset.c; app = null; render(); Snd.play('tick'); }));
      $$('.appb', ctx.root).forEach(b => ctx.on(b, 'click', () => openApp(+b.dataset.a)));
      tally();
    }
    function railSVG(c) {
      const ys = [28, 64, 100, 136];
      return `<svg viewBox="0 0 360 165" role="img" aria-label="Four different apps all join one shared rail that runs to the shop's bank and the shop.">
        <g font-family="Schibsted Grotesk, sans-serif" font-weight="700" font-size="11">
        ${c.apps.map((a, i) => `<rect x="4" y="${ys[i] - 11}" width="86" height="22" rx="6" fill="${a[1]}"/><text x="47" y="${ys[i] + 4}" text-anchor="middle" fill="#fff">${a[0]}</text><path id="rp${i}" d="M90 ${ys[i]} C 130 ${ys[i]}, 120 82, 160 82 L 262 82" fill="none" stroke="${a[1]}" stroke-width="3" opacity=".7"/>`).join('')}
        <path d="M160 82H262" stroke="#2b1a12" stroke-width="10"/><path d="M160 82H262" stroke="#fffdf7" stroke-width="2" stroke-dasharray="6 6"/>
        <text x="211" y="68" text-anchor="middle" fill="#2b1a12">${c.rail}</text>
        <rect x="262" y="66" width="48" height="32" rx="5" fill="#2b1a12"/><text x="286" y="80" text-anchor="middle" fill="#fff" font-size="9">Shop’s</text><text x="286" y="91" text-anchor="middle" fill="#fff" font-size="9">bank</text>
        <path d="M310 82h14" stroke="#2b1a12" stroke-width="4"/><rect x="324" y="64" width="34" height="36" rx="5" fill="#f2b134" stroke="#2b1a12" stroke-width="2"/><text x="341" y="86" text-anchor="middle" fill="#2b1a12" font-size="10">Shop</text>
        <circle id="dot" r="7" fill="#e2483d" stroke="#fff" stroke-width="2" cx="-20" cy="-20"/></g></svg>`;
    }
    function tally() { const n = used.size; $('#tally', ctx.root).textContent = n === 0 ? 'Apps used: 0. Pick any app.' : n === 1 ? 'Apps used: 1. Now pick a DIFFERENT app and pay the same shop.' : `Apps used: ${n}. Different apps, same shop, same rail.`; }
    function openApp(i) {
      if (busy) return; app = i; const c = C[cc], a = c.apps[i];
      $$('.appb', ctx.root).forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === i));
      Snd.play('tick'); ctx.go(used.size ? 2 : 1);
      $('#scr', ctx.root).innerHTML = `<div class="apphead" style="background:${a[1]}">${a[0]}</div><div style="padding:8px;font-size:11px;font-weight:700">Balance: plenty (example)</div><button class="paybtn" id="sc" style="background:${a[1]}">Scan shop code</button>`;
      ctx.hint('Tap “Scan shop code”');
      ctx.on($('#sc', ctx.root), 'click', () => {
        Snd.play('scan'); bump($('#sq', ctx.root), 'shake');
        $('#scr', ctx.root).innerHTML = `<div class="apphead" style="background:${a[1]}">${a[0]}</div><div style="padding:6px 8px;font-size:11px;font-weight:700">To: ${c.shop}</div><div class="amt" style="border-color:${a[1]}">${c.price}</div><button class="paybtn" id="pp" style="background:${a[1]}">Pay now</button>`;
        ctx.hint('Tap “Pay now”');
        ctx.on($('#pp', ctx.root), 'click', () => pay(i));
      });
    }
    function pay(i) {
      busy = true; const c = C[cc]; const path = $('#rp' + i, ctx.root), dot = $('#dot', ctx.root);
      Snd.play('whoosh'); ctx.hint('');
      const L = path.getTotalLength(), extra = 62, dur = RM ? 50 : 1300; const t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / dur); const d = k * (L + extra); let x, y; if (d <= L) { const p = path.getPointAtLength(d); x = p.x; y = p.y; } else { x = 262 + (d - L); y = 82; } dot.setAttribute('cx', x); dot.setAttribute('cy', y); if (k < 1) requestAnimationFrame(step); else done(); };
      requestAnimationFrame(step);
      function done() {
        busy = false; Snd.play('ok'); used.add(cc + i);
        $('#scr', ctx.root).innerHTML = `<div class="apphead" style="background:${c.apps[i][1]}">${c.apps[i][0]}</div><div style="padding:16px 8px;text-align:center;font-weight:900">Paid ${c.price}<br><small>in seconds</small></div>`;
        const b = $(`.appb[data-a="${i}"]`, ctx.root); b.classList.add('used'); $('small', b).textContent = 'used ✓';
        tally();
        if (used.size === 1) { ctx.go(2); ctx.hint('Now pick a different app'); ctx.say(`${cc === 'br' ? 'Brazil’s central bank launched Pix in November 2020.' : 'India launched UPI in April 2016.'} Now try a <b>different</b> app. Will the shop still get paid?`); }
        else { ctx.hint(''); ctx.say('<b>Yes.</b> Different apps, same shop, same rail. In level 5 you and the shop had to share one company’s app. Here, many apps compete on one public road. That is the difference.'); if (used.size === 2) ctx.later(() => ctx.finish({ used: [...used] }), RM ? 200 : 900); }
      }
    }
    ctx.go(0); render(); ctx.hint('Pick any app');
    ctx.say('India and Brazil built public roads. Any bank and any app can connect, so you can pay anyone, whatever app they use. <span class="def">Rail: the shared system underneath that moves the money.</span> The apps here are made up.');
  } },

/* ===== 7 · 2022 ===== */
{ n: 7, year: 2022, short: 'Crypto', place: 'Anywhere online', color: '#1aa89c', theme: 't2022',
  title: 'Hold your own keys', item: '1 coffee', price: '3.00 USD stablecoin',
  intro: 'A crypto wallet does not hold coins. It holds keys: secret numbers that prove the coins are yours. First prove you saved your recovery phrase. Then sign.',
  method: 'Self-custody crypto wallet',
  seen: 'No bank in the middle. Your key signed it. No one could freeze it, and no one could rescue it.',
  did: 'You proved you saved your recovery phrase, then signed a payment with your own key.',
  idea: '“Not your keys, not your coins.” If you hold your own keys, no one can freeze your money. No one can rescue it either.',
  records: ['FTX collapses', 'Mt. Gox collapses'],
  build(ctx) {
    ctx.steps(['Read your recovery phrase', 'Prove you saved it: tap the right words', 'Hold to sign the payment with your key']);
    const W = ['orbit', 'maple', 'lantern', 'velvet', 'harbor', 'pepper', 'quiet', 'saddle', 'tunnel', 'violet', 'anchor', 'meadow'];
    const DECOY = ['copper', 'puzzle', 'timber', 'walnut', 'signal', 'canyon', 'ribbon', 'falcon'];
    const ASK = [2, 6, 11];
    ctx.root.innerHTML = `
      <div class="l7-wrap">
        <div class="vault" id="v" aria-live="polite"></div>
        <aside class="whatif"><h3>What if...?</h3>
          <div class="wb" role="group" aria-label="What if">
            <button data-w="lose" aria-pressed="false">I lose my phone and my recovery phrase</button>
            <button data-w="fail" aria-pressed="false">The exchange holding my coins fails</button>
            <button data-w="peek" aria-pressed="false">Someone else sees my phrase</button>
          </div><div class="out" id="wo">Tap a question. Compare holding your own keys with letting a company hold them.</div></aside>
      </div>`;
    const v = $('#v', ctx.root), wo = $('#wo', ctx.root);
    const WHAT = {
      lose: `<svg viewBox="0 0 200 84" aria-hidden="true"><rect x="60" y="14" width="80" height="60" rx="4" fill="#fffdf7" stroke="#2b1a12" stroke-width="3"/><path d="M70 30h60M70 42h60M70 54h40" stroke="#999" stroke-width="3"/><path d="M50 80q20-50 50-10q20-40 50 10z" fill="#e2483d" opacity=".85"/></svg>
        <b>Your own keys:</b> the money is gone for good. No bank to call, no reset link.<br><b>A company holds the keys:</b> it could help you get back in. That is the trade.`,
      fail: `<svg viewBox="0 0 200 84" aria-hidden="true"><path d="M40 80V30l60-22 60 22v50z" fill="#d7d7d7" stroke="#2b1a12" stroke-width="3"/><path d="M100 8l-8 26 14 10-10 20 6 16" stroke="#2b1a12" stroke-width="3" fill="none"/><text x="100" y="58" font-size="12" text-anchor="middle" font-weight="700" fill="#e2483d">CLOSED</text></svg>
        <b>A company holds the keys:</b> your money is stuck with it. Mt. Gox, then the largest bitcoin exchange, collapsed in 2014. FTX collapsed in 2022.<br><b>Your own keys:</b> nothing changes for you. That is why people say “not your keys, not your coins.”`,
      peek: `<svg viewBox="0 0 200 84" aria-hidden="true"><path d="M30 42q70-60 140 0q-70 60-140 0z" fill="#fffdf7" stroke="#2b1a12" stroke-width="3"/><circle cx="100" cy="42" r="16" fill="#2b1a12"/><circle cx="106" cy="36" r="5" fill="#fff"/></svg>
        <b>They can take everything.</b> These 12 words are your money. Never type them into a website or show them to anyone.`,
    };
    $$('.whatif button', ctx.root).forEach(b => ctx.on(b, 'click', () => { $$('.whatif button', ctx.root).forEach(x => x.setAttribute('aria-pressed', x === b)); wo.innerHTML = WHAT[b.dataset.w]; Snd.play('tick'); ctx.data.whatif = (ctx.data.whatif || 0) + 1; }));
    const stage1 = () => {
      v.innerHTML = `<h3>MY WALLET (EXAMPLE)</h3><p>Balance: <b>20.00</b> dollar stablecoin <small>(example)</small></p>
        <p>Your <b>recovery phrase</b>. These 12 words can rebuild your keys on any device. <span class="exstamp">EXAMPLE ONLY</span></p>
        <div class="words" id="ws">${W.map((w, i) => `<span><i>${i + 1}</i>${w}</span>`).join('')}</div>
        <button class="btn" id="wrote">I wrote them down on paper</button>`;
      ctx.on($('#wrote', v), 'click', () => { Snd.play('tick'); ctx.go(1); quiz(0); });
    };
    function quiz(q) {
      if (q >= ASK.length) return stage3();
      const n = ASK[q]; const opts = [...new Set([W[n - 1], DECOY[q * 2], DECOY[q * 2 + 1], W[(n + 3) % 12], DECOY[7 - q], W[(n + 6) % 12]])].sort();
      v.innerHTML = `<h3>CONFIRM YOUR BACKUP · ${q + 1} of ${ASK.length}</h3>
        <div class="words hidden">${W.map((w, i) => `<span><i>${i + 1}</i>${w}</span>`).join('')}</div>
        <p class="ask">Which word was #${n}?</p>
        <div class="words" id="opt">${opts.map(o => `<button data-w="${o}">${o}</button>`).join('')}</div>
        <button class="btn alt" id="peek" style="font-size:13px;padding:6px 10px">Peek at my paper</button>`;
      ctx.hint(`Tap word #${n}`);
      ctx.on($('#peek', v), 'click', () => { const h = $('.words.hidden', v); h.classList.remove('hidden'); ctx.later(() => h.classList.add('hidden'), 1600); });
      $$('#opt button', v).forEach(b => ctx.on(b, 'click', () => {
        if (b.dataset.w === W[n - 1]) { b.classList.add('right'); Snd.play('key'); ctx.later(() => quiz(q + 1), 350); }
        else { Snd.play('err'); bump(b, 'shake'); ctx.hint('Not that one. Peek at your paper.'); }
      }));
    }
    function stage3() {
      ctx.go(2); ctx.hint('Press and hold to sign');
      v.innerHTML = `<h3>PAY THE CAFÉ</h3>
        <p>To: <b>0xC0FFEE…7A1</b> <small>(example address)</small><br>Amount: <b>3.00</b> dollar stablecoin <small>(example)</small></p>
        <p style="font-size:12.5px;opacity:.85">A <b>stablecoin</b> is a token tied to the US dollar.</p>
        <button class="holdsign" id="hs"><span class="fill"></span>Hold to sign with my key</button>
        <div class="blocks" id="bl">${[1, 2, 3].map(i => `<i>BLOCK</i>`).join('')}</div>`;
      ctx.say('Signing uses your secret key to approve this one payment. The key never leaves your wallet.');
      const hs = $('#hs', v);
      holdTo(ctx, hs, 1200, () => {
        hs.textContent = 'Signed ✓'; Snd.play('beep');
        const bl = $$('#bl i', v);
        bl.forEach((b, i) => ctx.later(() => { b.classList.add('on'); Snd.play('block'); }, (RM ? 150 : 600) * (i + 1)));
        ctx.later(() => { Snd.play('ok'); ctx.hint(''); ctx.say('Paid. No bank checked it. No one could have stopped it. <b>And if you lose those 12 words, no one can help you.</b> Try the questions on the right.'); ctx.later(() => ctx.finish(), RM ? 300 : 1400); }, (RM ? 150 : 600) * 4);
      }, () => Snd.play('tick'));
    }
    ctx.go(0); stage1(); ctx.hint('Read your 12 words');
    ctx.say('In 2008, Satoshi Nakamoto described digital cash with no bank at all. A crypto wallet holds <b>keys</b>, not coins. <span class="def">Key: a secret number that proves the coins are yours.</span>');
  } },

/* ===== 8 · 2025 ===== */
{ n: 8, year: 2025, short: 'AI agent', place: 'A café in the EU', color: '#1b7f5a', theme: 't2025',
  title: 'Let your agent pay', item: 'Your usual coffee', price: '€3.00',
  intro: 'You don’t tap anything. You tell an AI agent what you want and set a limit. It pays with a token. Then your identity wallet answers a question without telling everything.',
  method: 'AI agent with a token + identity wallet',
  seen: d => d && d.minimal ? 'The café saw a token and one fact: “over 18: yes”.' : 'The café saw a token, and more ID details than it needed.',
  did: d => 'You told an AI agent to buy your usual coffee within a limit. It paid with a token. Then your identity wallet ' + (d && d.minimal ? 'proved you are over 18 and shared nothing else.' : 'proved your age, but you shared extra details.'),
  idea: 'A wallet is no longer a thing you carry. It is a set of keys that prove who you are and what you may spend.',
  records: ['Cards for AI agents', 'eIDAS 2.0 and the EU identity wallet'],
  build(ctx) {
    ctx.steps(['Set your spending limit', 'Tell your agent: “Buy my usual coffee”', 'Prove your age, sharing as little as you can']);
    ctx.root.innerHTML = `
      <div class="l8-wrap">
        <div class="chat" role="group" aria-label="Chat with your AI agent (example)">
          <div class="limit"><label for="lim">My agent may spend at most</label><input id="lim" type="range" min="1" max="10" step="1" value="5"><output id="lo">€5</output></div>
          <div class="log" id="log" aria-live="polite"><div class="bub ai">Hi. I’m your AI agent (example). I can pay for you with a token, inside the limit you set.</div></div>
          <div class="chips"><button id="ask">“Buy my usual coffee, max €5”</button></div>
        </div>
        <div class="idw locked" id="idw" aria-label="Identity wallet (example)">
          <h3>Identity wallet</h3><p class="sub">Example ID. All details are made up.</p>
          <div class="ask2" id="q">Waiting for the café...</div>
          ${[['name', 'Name', 'A. N. Example'], ['dob', 'Date of birth', '01 Jan 1990'], ['addr', 'Home address', '1 Example Lane'], ['idn', 'ID number', 'X1234567'], ['o18', 'Over 18', 'Yes']].map(f => `<div class="fieldt"><span>${f[1]}<span class="v">${f[2]}</span></span><button class="sw" role="switch" aria-checked="false" data-f="${f[0]}" aria-label="Share ${f[1]}"></button></div>`).join('')}
          <div style="margin-top:10px"><button class="btn" id="share">Share selected</button></div>
          <div class="res" id="res" hidden></div>
        </div>
      </div>`;
    const lim = $('#lim', ctx.root), lo = $('#lo', ctx.root), log = $('#log', ctx.root), ask = $('#ask', ctx.root), idw = $('#idw', ctx.root);
    let busy = false, paid = false;
    const L = () => +lim.value;
    ctx.on(lim, 'input', () => { lo.textContent = '€' + L(); ask.textContent = `“Buy my usual coffee, max €${L()}”`; ctx.go(1); });
    const say = (t, cls = 'ai') => { const b = document.createElement('div'); b.className = 'bub ' + cls; b.innerHTML = t; log.appendChild(b); b.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); };
    ctx.on(ask, 'click', () => {
      if (busy || paid) return; busy = true; ctx.go(1); ctx.hint('');
      const m = L(); say(`Buy my usual coffee, max €${m}`, 'me'); Snd.play('tick');
      const steps = [
        () => say('Your usual: one flat white from Corner Café (example).', 'ai step'),
        () => say('Price: €3.00 (example price).', 'ai step'),
      ];
      if (3 > m) steps.push(() => { say(`€3.00 is over your limit of €${m}. I won’t pay. Raise the limit if you want it.`, 'ai stop'); Snd.play('err'); busy = false; ctx.hint('Raise the limit and ask again'); ctx.say('The agent <b>stopped</b>. The limit you set is the rule it pays by.'); });
      else steps.push(
        () => say(`€3.00 is within your limit of €${m}. OK.`, 'ai step'),
        () => say('Paying with my agent token: a stand-in card number for me to use, inside your limit. Your real card number stays with your bank.', 'ai step'),
        () => { say('Paid €3.00. Your coffee is being made.'); Snd.play('beep2'); paid = true; ctx.go(2); },
        () => { say('One more thing: your usual comes with a dash of coffee liqueur (example). Alcohol needs an age check. Over to your identity wallet.'); unlockID(); },
      );
      steps.forEach((f, i) => ctx.later(f, (RM ? 150 : 750) * (i + 1)));
    });
    function unlockID() {
      idw.classList.remove('locked'); $('#q', idw).textContent = 'Corner Café asks: are you over 18?';
      ctx.hint('Turn on only what the café needs, then Share'); Snd.play('sms');
      ctx.say('Under eIDAS 2.0 (2024), every EU country must offer a digital identity wallet. Flip the switches. What does the café really need to know?');
    }
    $$('.sw', idw).forEach(s => ctx.on(s, 'click', () => { s.setAttribute('aria-checked', s.getAttribute('aria-checked') !== 'true'); Snd.play('key'); }));
    ctx.on($('#share', idw), 'click', () => {
      const on = $$('.sw', idw).filter(s => s.getAttribute('aria-checked') === 'true').map(s => s.dataset.f);
      const res = $('#res', idw); res.hidden = false;
      const names = { name: 'your name', dob: 'your date of birth', addr: 'your home address', idn: 'your ID number' };
      if (!on.includes('o18')) { Snd.play('err'); res.innerHTML = on.length ? 'The café still doesn’t know if you are over 18. Share <b>Over 18</b>.' : 'Nothing shared yet. Turn on what the café needs.'; return; }
      const extra = on.filter(f => f !== 'o18');
      if (extra.length) { Snd.play('beep'); res.innerHTML = `Accepted. But you also gave away ${extra.map(f => names[f]).join(', ')}. The café only needed “over 18: yes”. <button class="btn alt" id="redo" style="margin-top:6px;font-size:13px;padding:6px 10px">Try sharing less</button> <button class="btn" id="fin2" style="margin-top:6px;font-size:13px;padding:6px 10px">Get my receipt</button>`;
        ctx.on($('#redo', res), 'click', () => { $$('.sw', idw).forEach(s => s.setAttribute('aria-checked', 'false')); res.hidden = true; });
        ctx.on($('#fin2', res), 'click', () => ctx.finish({ minimal: false }));
        return; }
      Snd.play('ok'); res.innerHTML = 'Accepted. The café learned one fact: you are over 18. Not your name, not your birthday, not your address.';
      ctx.say('<b>The wallet became you.</b> It holds a token to pay with, limits you set, and proofs about who you are.');
      ctx.later(() => ctx.finish({ minimal: true }), RM ? 300 : 1200);
    });
    ctx.go(0); ctx.hint('Set a limit, then ask your agent');
    ctx.say('In 2025, Visa and Mastercard announced programs that let AI agents pay for you, with tokenised cards. <span class="def">Agent: software that acts for you.</span>');
  } },
];

/* ---------------- shell ---------------- */
const strip = $('#strip'), stage = $('#stage'), overlay = $('#receipt'), paper = $('#rc-paper');
let ctx = null;
const cupSVG = c => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 11h17v8a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7z" fill="${c}" stroke="currentColor" stroke-width="2"/><path d="M22 13h2.5a3.5 3.5 0 0 1 0 7H22" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 3c-2 2 2 3 0 6M16 3c-2 2 2 3 0 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
function drawStrip() {
  strip.innerHTML = LEVELS.map((L, i) => {
    const d = state.done[L.n];
    return `<button class="cupbtn" data-i="${i}" aria-current="${state.cur === i}" aria-label="${L.year}, ${L.short}${d ? ', paid' : ''}">${cupSVG(L.color)}<span><span class="y">${L.year}</span><span class="p">${L.short}</span></span>${d ? `<span class="stamp">PAID ${fmtT(d.ms)}</span>` : ''}</button>`;
  }).join('') + `<button class="cupbtn final" data-i="8" aria-current="${state.cur === 8}"><span><span class="y">The long receipt</span><span class="p">${Object.keys(state.done).length} of 8 paid</span></span></button>`;
  $$('.cupbtn', strip).forEach(b => b.addEventListener('click', () => mount(+b.dataset.i, true)));
}
function val(f, r) { return typeof f === 'function' ? f(r) : f; }

function makeCtx(L, sec) {
  const c = { L, timers: [], offs: [], data: {}, t0: null, built: performance.now(), prev: state.done[L.n] || null };
  c.scene = $('.scene', sec); c.root = $('.sc', sec); c.hintEl = $('.hint', sec); c.note = $('.note', sec); c.stepsEl = $('.steps', sec);
  c.steps = arr => { c.stepsEl.innerHTML = arr.map(s => `<li>${s}</li>`).join(''); };
  c.go = i => { $$('li', c.stepsEl).forEach((li, k) => { li.className = k < i ? 'ok' : k === i ? 'on' : ''; }); };
  c.say = h => { c.note.innerHTML = h; };
  c.hint = t => { c.hintEl.textContent = t; };
  c.later = (fn, ms) => { const id = setTimeout(fn, ms); c.timers.push(id); return id; };
  c.on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); c.offs.push(() => t.removeEventListener(ev, fn, o)); };
  c.setBg = svg => { const old = $('.bg', c.scene); const tmp = document.createElement('div'); tmp.innerHTML = svg; old.replaceWith(tmp.firstElementChild); };
  c.finished = false;
  c.finish = (extra = {}) => {
    if (c.finished) return; c.finished = true;
    const ms = performance.now() - (c.t0 || c.built);
    state.done[L.n] = Object.assign({}, c.prev || {}, extra, { ms, at: Date.now() });
    save(); drawStrip(); c.go(99); c.hint('');
    const again = $('.again', sec); if (again) again.hidden = false;
    c.later(() => showReceipt(LEVELS.indexOf(L)), RM ? 100 : 500);
  };
  c.destroy = () => { c.timers.forEach(clearTimeout); c.offs.forEach(f => f()); };
  const startT = () => { if (!c.t0) c.t0 = performance.now(); };
  c.on(sec, 'pointerdown', startT); c.on(sec, 'keydown', startT);
  return c;
}

function mount(i, focus) {
  if (ctx) { ctx.destroy(); ctx = null; }
  closeReceipt(true);
  state.cur = i; save(); drawStrip();
  if (i === 8) return mountFinal(focus);
  const L = LEVELS[i];
  document.body.className = L.theme;
  const d = state.done[L.n];
  stage.innerHTML = `
    <section class="level ${L.theme}" aria-labelledby="lv-h">
      <div class="check check-top">
        <div class="hd"><span>Guest check</span><span>No. ${String(L.n).padStart(3, '0')} of 008</span></div>
        <p class="era">${L.year}</p>
        <h2 id="lv-h">${L.title}</h2>
        <p class="place">${L.place}</p>
        <div class="order"><span>${L.item}</span><span style="text-align:right">${L.price}<small>example price</small></span></div>
      </div>
      <div class="check check-bot">
        <p class="intro">${L.intro}</p>
        <ol class="steps"></ol>
        <div class="note" aria-live="polite"></div>
        <div class="again" ${d ? '' : 'hidden'}><button class="btn alt" data-act="rcpt">See my receipt</button> <button class="btn alt" data-act="replay">Play again</button></div>
      </div>
      <div class="scene" role="region" aria-label="${L.year} counter">
        ${(BG[L.year] || BG.brazil)()}
        <div class="hint" role="status"></div>
        <div class="price-tag">${L.price}<small>example price</small></div>
        <div class="sc"></div>
      </div>
    </section>`;
  const sec = $('section', stage);
  ctx = makeCtx(L, sec);
  const sc = ctx.root; sc.style.cssText = 'flex:1;display:flex;flex-direction:column;position:relative;min-width:0';
  $$('[data-act]', sec).forEach(b => ctx.on(b, 'click', () => b.dataset.act === 'rcpt' ? showReceipt(i) : mount(i, true)));
  try { L.build(ctx); } catch (e) { console.error(e); }
  if (focus) { stage.focus({ preventScroll: true }); stage.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }
}

function recordHTML(t) {
  const r = rec(t); if (!r) return '';
  return `<div class="rc-rec"><b>${r.m ? MONTHS[r.m - 1] + ' ' : ''}${r.y} · ${esc(r.title)}</b><p>${esc(r.text)}</p>${r.src.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">Source: ${esc(s.label)} ↗</a>`).join(' ')}</div>`;
}
let lastFocus = null;
function showReceipt(i) {
  const L = LEVELS[i], d = state.done[L.n]; if (!d) return;
    const next = LEVELS[i + 1];
  lastFocus = document.activeElement;
  paper.innerHTML = `
    <div class="rc-head"><div class="nm">Buy a Coffee</div><div class="sub" id="rc-title">Receipt No. ${String(L.n).padStart(3, '0')} · ${L.year}</div><div style="font-size:13px">${esc(L.place)}</div></div>
    <div class="rc-line"><span>${esc(L.item)}</span><span>${esc(L.price)}*</span></div>
    <div class="rc-line"><span>Paid by</span><span>${esc(val(L.method, d))}</span></div>
    <div class="rc-line"><span>Time at the counter</span><span>${fmtT(d.ms)}</span></div>
    <div class="rc-sec"><h4>What you just did</h4>${esc(val(L.did, d))}</div>
    <div class="rc-sec"><h4>Who saw what</h4>${esc(val(L.seen, d))}</div>
    <div class="rc-sec"><h4>The big idea</h4><div class="rc-idea">${esc(L.idea)}</div></div>
    <div class="rc-sec"><h4>The real records behind it</h4>${L.records.map(recordHTML).join('')}</div>
    <div class="rc-total"><span>TOTAL</span><span>1 coffee</span></div>
    <div style="font-size:11px;margin-top:4px">* Example price. Not a historical price.</div>
    <div class="barcode" aria-hidden="true"></div>
    <div class="thanks">THANK YOU · ${next ? 'SEE YOU IN ' + next.year : 'SEE YOU AT THE LONG RECEIPT'}</div>
    <div class="rc-acts">
      <button class="btn" data-r="next">${next ? 'Next coffee: ' + next.year + ' →' : 'The long receipt →'}</button>
      <button class="btn alt" data-r="again">Play again</button>
      <button class="btn alt" data-r="close">Close</button>
    </div>`;
  overlay.hidden = false; Snd.play('print');
  paper.style.animation = 'none'; void paper.offsetWidth; paper.style.animation = '';
  overlay.scrollTop = 0;
  $$('[data-r]', paper).forEach(b => b.onclick = () => { const r = b.dataset.r; if (r === 'next') mount(i + 1, true); else if (r === 'again') mount(i, true); else closeReceipt(); });
  $('[data-r=next]', paper).focus({ preventScroll: true });
}
function closeReceipt(silent) { if (overlay.hidden) return; overlay.hidden = true; if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
overlay.addEventListener('click', e => { if (e.target === overlay || e.target.classList.contains('rc-wrap')) closeReceipt(); });
document.addEventListener('keydown', e => {
  if (overlay.hidden) return;
  if (e.key === 'Escape') closeReceipt();
  if (e.key === 'Tab') { const f = $$('a,button', paper); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
});

function mountFinal(focus) {
  document.body.className = 'tfinal';
  const n = Object.keys(state.done).length;
  const total = LEVELS.reduce((s, L) => s + (state.done[L.n] ? state.done[L.n].ms : 0), 0);
  const IDEAS = [
    ['Money becomes data', 'A payment is a message. A card points to money at a bank.', [1]],
    ['The web needs a wallet', 'A wallet can be a trusted middleman, so the people you pay never see your card.', [2]],
    ['The phone becomes the wallet', 'Leapfrogging with M-Pesa; tokens and one-time codes with tap-to-pay.', [3, 4]],
    ['Two roads', 'Private super apps vs public rails where any app can pay any other.', [5, 6]],
    ['Money without banks', 'Crypto wallets hold keys, not coins. Not your keys, not your coins.', [7]],
    ['The wallet becomes you', 'Agents that pay inside your limits; ID wallets that prove only what is needed.', [8]],
  ];
  stage.innerHTML = `
    <section class="final" aria-labelledby="fin-h">
      <div class="side-cup" aria-hidden="true"><svg viewBox="0 0 120 160" width="150"><path d="M15 50h80v50a35 35 0 0 1-35 35h-10a35 35 0 0 1-35-35z" fill="#e2483d" stroke="#2b1a12" stroke-width="5"/><path d="M95 62h10a16 16 0 0 1 0 32H95" fill="none" stroke="#2b1a12" stroke-width="5"/><path d="M40 10c-8 10 8 14 0 26M60 10c-8 10 8 14 0 26" stroke="#2b1a12" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="55" cy="146" rx="55" ry="8" fill="#2b1a12" opacity=".2"/></svg></div>
      <div class="longr">
        <div class="rc-head"><div class="sub">Buy a Coffee · The long receipt</div></div>
        <h2 id="fin-h">Same coffee.<br>Fifty years.<br>Eight ways to pay.</h2>
        <p class="big">${n === 8 ? 'You paid all eight. Here is everything you learned.' : `You have paid ${n} of 8. Grey lines are still waiting.`}</p>
        ${LEVELS.map((L, i) => { const d = state.done[L.n]; return `
          <div class="lr-item ${d ? '' : 'todo'}">
            <span class="yr">${L.year}</span><span class="how">${esc(val(L.method, d))}</span><span class="tm">${d ? fmtT(d.ms) : '--:--'}</span>
            <span class="det">${esc(L.place)} · ${esc(L.item)}, ${esc(L.price)} (example). ${d ? esc(val(L.seen, d)) : ''}</span>
            <span class="idea">${esc(L.idea)}</span>
            <span class="det"><button class="btn alt" style="padding:4px 10px;font-size:12.5px" data-go="${i}">${d ? 'Play again' : 'Pay now'}</button></span>
          </div>`; }).join('')}
        <div class="rc-total"><span>TOTAL TIME</span><span>${fmtT(total || 1000)}</span></div>
        <div class="lr-ideas"><b>The six big ideas</b><ol>${IDEAS.map(x => `<li><b>${x[0]}.</b> ${x[1]} <small>(level ${x[2].join(' & ')})</small></li>`).join('')}</ol>
          <p>The wallet did not disappear. It turned into a card, a phone, a code, a key and an identity. The next one may not need you to tap at all.</p>
          <p style="font-size:12.5px">Every price, name and number here is a made-up example. Each level’s receipt links its real records to their sources.</p></div>
        <div class="barcode" aria-hidden="true"></div>
        <div class="thanks">THANK YOU · COME AGAIN</div>
        <div class="rc-acts"><button class="btn" data-go="${LEVELS.findIndex(L => !state.done[L.n]) >= 0 ? LEVELS.findIndex(L => !state.done[L.n]) : 0}">${n === 8 ? 'Back to 1976' : 'Pay the next coffee'}</button></div>
      </div>
    </section>`;
  $$('[data-go]', stage).forEach(b => b.addEventListener('click', () => mount(+b.dataset.go, true)));
  if (focus) { stage.focus({ preventScroll: true }); stage.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }
}

/* sound + reset */
const sndBtn = $('#snd');
const drawSnd = () => { sndBtn.setAttribute('aria-pressed', Snd.on); sndBtn.textContent = Snd.on ? 'Sound: on' : 'Sound: off'; };
sndBtn.addEventListener('click', () => { Snd.on = !Snd.on; if (Snd.on) { Snd.init(); Snd.play('beep'); } drawSnd(); });
drawSnd();
let resetArm = false;
$('#reset').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!resetArm) { resetArm = true; b.textContent = 'Tap again to erase'; setTimeout(() => { resetArm = false; b.textContent = 'Start over'; }, 3000); return; }
  resetArm = false; b.textContent = 'Start over'; state = { done: {}, cur: 0 }; save(); mount(0, true);
});

mount(Math.min(8, Math.max(0, state.cur | 0)), false);
})();
