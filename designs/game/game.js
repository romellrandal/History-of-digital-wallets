/* Paid in Full: game runtime. Input, driving, camera, missions, HUD,
   dialogue, panels, the world-map flights, sound and saving. */
(function () {
  'use strict';
  const LC = window.LC;
  const $ = (id) => document.getElementById(id);
  const DATA = window.WALLET_DATA || { records: [], forecasts: [] };
  const CH = LC.CHAPTERS || [];
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches);
  if (isTouch) document.body.classList.add('touch');

  // title everywhere from one constant
  if (LC.GAME_TITLE) {
    document.title = LC.GAME_TITLE;
    document.querySelectorAll('[data-title]').forEach((el) => { el.textContent = LC.GAME_TITLE; });
  }

  /* ---------------- save ---------------- */
  const SAVE_KEY = 'paid-in-full.v1';
  let save = { done: [], blocks: [], quality: null, sound: false };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) save = Object.assign(save, s); } catch (e) { /* storage blocked */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

  /* ---------------- boot ---------------- */
  if (!window.THREE || !LC.world || !LC.CHAPTERS || !LC.globe || !LC.globe.init) { $('bootErr').hidden = false; return; }
  const W = LC.world, T = THREE;
  W.isMobile = isTouch;
  const autoQ = isTouch ? ((navigator.hardwareConcurrency || 4) >= 8 ? 'medium' : 'low') : 'high';
  let quality = save.quality || autoQ;
  try { W.init($('view'), quality); } catch (e) { console.error(e); $('bootErr').hidden = false; return; }
  LC.globe.init();
  const camera = W.camera;

  /* ---------------- state ---------------- */
  const S = { mode: 'title', ch: -1, place: 'usa', paused: false, dlg: false, panel: false, card: false, time: 0, focus: 0 };
  const P = { x: 0, z: 0, h: 0, speed: 0, steer: 0, foot: false, fx: 0, fz: 0, fh: 0, roll: 0, pitch: 0, accPrev: 0, skidT: 0 };
  const keys = new Set();
  const touch = { x: 0, y: 0, gas: false, brake: false };
  let car = null, person = null, headlight = null;
  let targets = []; // {x,z,label,act,r,hit,mesh,npc,kind}
  let npcs = [];
  let bars = [];
  let timer = null;
  let bot = null, van = null;
  let camVel = new T.Vector3(), camPos = new T.Vector3(0, 30, 60), camLook = new T.Vector3();
  let passenger = false;

  /* ---------------- run / cancel ---------------- */
  class Halt extends Error {}
  let RUN = null;
  function newRun() { if (RUN) RUN.cancel(); RUN = { dead: false, waits: [], skip: false, cancel() { this.dead = true; const w = this.waits; this.waits = []; w.forEach((x) => x.rej(new Halt())); } }; return RUN; }
  function waitFor(pred) { const run = RUN; return new Promise((res, rej) => { if (!run || run.dead) return rej(new Halt()); run.waits.push({ pred, res, rej }); }); }
  function tickWaits() {
    if (!RUN) return;
    for (const w of RUN.waits.slice()) {
      let ok = false; try { ok = w.pred(); } catch (e) { ok = false; }
      if (ok || RUN.skip) { RUN.skip = false; RUN.waits.splice(RUN.waits.indexOf(w), 1); w.res(); }
    }
  }

  /* ---------------- sound ---------------- */
  const AU = { ctx: null, on: false, eng: null, engGain: null, master: null };
  function soundToggle() {
    AU.on = !AU.on; save.sound = AU.on; persist();
    if (AU.on && !AU.ctx) {
      try {
        const C = new (window.AudioContext || window.webkitAudioContext)(); AU.ctx = C;
        AU.master = C.createGain(); AU.master.gain.value = 0.5; AU.master.connect(C.destination);
        const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 50;
        const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
        const g = C.createGain(); g.gain.value = 0; o.connect(f); f.connect(g); g.connect(AU.master); o.start();
        AU.eng = o; AU.engGain = g;
      } catch (e) { AU.on = false; }
    }
    if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume();
    if (AU.master) AU.master.gain.value = AU.on ? 0.5 : 0;
    document.querySelectorAll('.js-sound').forEach((b) => { b.textContent = 'Sound: ' + (AU.on ? 'on' : 'off'); b.setAttribute('aria-pressed', AU.on); });
    if (AU.on) blip(660);
  }
  function blip(f, d, type) {
    if (!AU.on || !AU.ctx) return;
    const C = AU.ctx, o = C.createOscillator(), g = C.createGain();
    o.type = type || 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.08, C.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, C.currentTime + (d || 0.12));
    o.connect(g); g.connect(AU.master); o.start(); o.stop(C.currentTime + (d || 0.12) + 0.02);
  }
  function jingle(notes) { notes.forEach((n, i) => setTimeout(() => blip(n, 0.18, 'triangle'), i * 140)); }

  /* ---------------- portraits ---------------- */
  function drawFace(cv, key) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, c = LC.CAST[key] || LC.CAST.narr;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#eef1e4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(31,122,85,.25)'; g.lineWidth = 1;
    for (let y = 12; y < h; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = 'rgba(217,67,43,.5)'; g.fillRect(18, 0, 2, h);
    const cx = w / 2, cy = h * 0.46;
    if (c.kind === 'book') {
      g.fillStyle = '#1f7a55'; g.beginPath(); g.moveTo(cx - 52, cy - 30); g.quadraticCurveTo(cx - 26, cy - 44, cx, cy - 30); g.quadraticCurveTo(cx + 26, cy - 44, cx + 52, cy - 30); g.lineTo(cx + 52, cy + 40); g.quadraticCurveTo(cx + 26, cy + 26, cx, cy + 40); g.quadraticCurveTo(cx - 26, cy + 26, cx - 52, cy + 40); g.closePath(); g.fill();
      g.fillStyle = '#eef1e4'; g.fillRect(cx - 2, cy - 30, 4, 70);
      g.strokeStyle = '#eef1e4'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - 44, cy - 14 + i * 13); g.lineTo(cx - 10, cy - 14 + i * 13); g.moveTo(cx + 10, cy - 14 + i * 13); g.lineTo(cx + 44, cy - 14 + i * 13); g.stroke(); }
      g.strokeStyle = '#d9432b'; g.lineWidth = 4; g.beginPath(); g.arc(cx + 40, cy + 44, 18, 0, 7); g.stroke();
      return;
    }
    if (c.kind === 'bot') {
      g.fillStyle = '#12211a'; roundRect(g, cx - 46, cy - 40, 92, 80, 22); g.fill();
      g.fillStyle = '#4fe3a6'; roundRect(g, cx - 28, cy - 12, 18, 22, 6); g.fill(); roundRect(g, cx + 10, cy - 12, 18, 22, 6); g.fill();
      g.fillRect(cx - 2, cy - 64, 4, 24); g.beginPath(); g.arc(cx, cy - 66, 7, 0, 7); g.fill();
      g.fillStyle = '#2b3d33'; g.fillRect(cx - 40, cy + 48, 80, 40); return;
    }
    if (c.kind === 'sign') {
      g.fillStyle = '#7a4ad0'; g.fillRect(cx - 56, cy - 30, 112, 50); g.fillStyle = '#fff'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('KITE ROAD', cx, cy + 2);
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#7a4ad0'; g.fillRect(cx - 64 + i * 16, cy + 40, 16, 10); }
      g.fillStyle = '#2a2a2a'; g.fillRect(cx - 66, cy + 20, 6, 80); g.fillRect(cx + 60, cy + 20, 6, 80); return;
    }
    if (c.kind === 'hood') {
      g.fillStyle = '#5a5e62'; g.beginPath(); g.ellipse(cx, cy + 8, 46, 56, 0, 0, 7); g.fill();
      g.fillStyle = '#5a5e62'; g.fillRect(cx - 62, h * 0.78, 124, h); g.beginPath(); g.ellipse(cx, h * 0.8, 62, 20, 0, 0, 7); g.fill();
      g.fillStyle = '#2a2420'; g.beginPath(); g.ellipse(cx, cy + 14, 30, 38, 0, 0, 7); g.fill();
      g.fillStyle = '#111'; g.fillRect(cx - 24, cy + 4, 20, 8); g.fillRect(cx + 4, cy + 4, 20, 8); g.fillRect(cx - 4, cy + 6, 8, 3);
      return;
    }
    // shoulders
    g.fillStyle = c.shirt; g.beginPath(); g.ellipse(cx, h * 0.98, 60, 36, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 60, h * 0.98, 120, 10);
    g.fillStyle = c.skin; g.fillRect(cx - 10, cy + 30, 20, 22);
    // hair back
    g.fillStyle = c.hair;
    const hr = c.kid ? 44 : 40;
    if (c.style === 'bob' || c.style === 'curly') { g.beginPath(); g.ellipse(cx, cy + 4, hr + 8, hr + 10, 0, 0, 7); g.fill(); }
    if (c.style === 'bun') { g.beginPath(); g.arc(cx, cy - hr - 6, 16, 0, 7); g.fill(); }
    // face
    g.fillStyle = c.skin; g.beginPath(); g.ellipse(cx, cy, hr - 6, hr, 0, 0, 7); g.fill();
    g.fillStyle = c.hair;
    if (c.style === 'wrap') { g.beginPath(); g.ellipse(cx, cy - hr * 0.55, hr + 2, hr * 0.62, 0, Math.PI, 0); g.fill(); g.fillRect(cx - hr - 2, cy - hr * 0.6, (hr + 2) * 2, 10); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - hr, cy - hr * 0.7); g.lineTo(cx + hr, cy - hr * 0.95); g.stroke(); }
    else if (c.style === 'cap') { g.beginPath(); g.ellipse(cx, cy - hr * 0.5, hr - 2, hr * 0.55, 0, Math.PI, 0); g.fill(); g.fillStyle = c.cap; g.beginPath(); g.ellipse(cx, cy - hr * 0.58, hr - 2, hr * 0.55, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 4, cy - hr * 0.62, hr + 14, 8); }
    else if (c.style === 'curly') { for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(cx - hr + i * hr / 4, cy - hr * 0.75 + Math.sin(i) * 4, 12, 0, 7); g.fill(); } }
    else { g.beginPath(); g.ellipse(cx, cy - hr * 0.45, hr - 4, hr * 0.62, 0, Math.PI, 0); g.fill(); }
    // features
    g.fillStyle = '#1a1210';
    g.beginPath(); g.arc(cx - 13, cy + 2, 3.6, 0, 7); g.arc(cx + 13, cy + 2, 3.6, 0, 7); g.fill();
    g.strokeStyle = '#1a1210'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx - 19, cy - 8); g.lineTo(cx - 8, cy - 9); g.moveTo(cx + 8, cy - 9); g.lineTo(cx + 19, cy - 8); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(cx, cy + 4); g.lineTo(cx - 3, cy + 14); g.lineTo(cx + 2, cy + 15); g.stroke();
    g.strokeStyle = '#6a2a24'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy + 18, 9, 0.2, Math.PI - 0.2); g.stroke();
    if (c.beard) { g.fillStyle = c.hair; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(cx, cy + 24, 24, 16, 0, 0, Math.PI); g.fill(); g.globalAlpha = 1; }
    if (c.glasses) { g.strokeStyle = '#2a2a2a'; g.lineWidth = 2.5; g.strokeRect(cx - 22, cy - 5, 17, 13); g.strokeRect(cx + 5, cy - 5, 17, 13); g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx + 5, cy); g.stroke(); }
    if (c.earrings) { g.fillStyle = '#f4b63f'; g.beginPath(); g.arc(cx - hr + 6, cy + 14, 4, 0, 7); g.arc(cx + hr - 6, cy + 14, 4, 0, 7); g.fill(); }
    if (c.headset) { g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy - 4, hr - 2, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.fillStyle = '#2a2a2a'; g.fillRect(cx + hr - 12, cy - 6, 10, 18); g.beginPath(); g.moveTo(cx + hr - 6, cy + 10); g.lineTo(cx + 10, cy + 24); g.stroke(); }
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* ---------------- dialogue ---------------- */
  const D = { lines: [], i: 0, typing: null, full: '', done: true, choice: -1, choices: null };
  function setLetterbox(on) { document.body.classList.toggle('talk', on); S.focus = on ? 1 : 0; }
  function showLine() {
    const [who, text] = D.lines[D.i]; const c = LC.CAST[who] || LC.CAST.narr;
    $('dlgName').innerHTML = esc(c.name) + (c.role ? '<small>' + esc(c.role) + '</small>' : '');
    $('dlgText').classList.toggle('note', who === 'narr');
    drawFace($('dlgFace'), who);
    D.full = text; clearInterval(D.typing);
    $('dlgChoices').innerHTML = '';
    if (reduced) { $('dlgText').textContent = text; D.typing = null; }
    else {
      let n = 0; $('dlgText').textContent = '';
      D.typing = setInterval(() => { n += 2; $('dlgText').textContent = text.slice(0, n); if (n >= text.length) { clearInterval(D.typing); D.typing = null; afterType(); } }, 16);
    }
    if (!D.typing) afterType();
    blip(520, 0.05);
  }
  function afterType() {
    if (D.choices && D.i === D.lines.length - 1) {
      $('dlgNext').hidden = true; $('dlgSkip').hidden = true;
      const box = $('dlgChoices'); box.innerHTML = '';
      D.choices.forEach((t, k) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.onclick = () => { D.choice = k; closeDialog(); }; box.appendChild(b); });
      box.querySelector('button').focus();
    }
  }
  function nextLine() {
    if (D.done) return;
    if (D.typing) { clearInterval(D.typing); D.typing = null; $('dlgText').textContent = D.full; afterType(); return; }
    if (D.choices && D.i === D.lines.length - 1) return;
    D.i++; if (D.i >= D.lines.length) closeDialog(); else showLine();
  }
  function skipDialog() { if (D.choices) { D.i = D.lines.length - 1; showLine(); return; } closeDialog(); }
  function closeDialog() { clearInterval(D.typing); D.typing = null; D.done = true; S.dlg = false; $('dialog').hidden = true; setLetterbox(false); }
  function openDialog(lines, choices) {
    D.lines = lines; D.i = 0; D.done = false; D.choices = choices || null; D.choice = -1;
    S.dlg = true; $('dialog').hidden = false; $('dlgNext').hidden = false; $('dlgSkip').hidden = false; setLetterbox(true);
    showLine(); $('dlgNext').focus({ preventScroll: true });
    return waitFor(() => D.done);
  }
  $('dlgNext').onclick = nextLine; $('dlgSkip').onclick = skipDialog;
  $('dialog').addEventListener('click', (e) => { if (e.target.closest('button')) return; nextLine(); });

  /* ---------------- panels ---------------- */
  let panelResolve = null;
  function showPanel(html, opts) {
    opts = opts || {};
    $('panelInner').innerHTML = html; $('panel').hidden = false; S.panel = true; document.body.classList.add('modal');
    $('panel').classList.toggle('wide', !!opts.wide);
    const first = $('panelInner').querySelector('[data-act]'); if (first) first.focus({ preventScroll: true });
    $('panelInner').scrollTop = 0;
    return new Promise((res) => { panelResolve = res; });
  }
  function hidePanel() { $('panel').hidden = true; S.panel = false; document.body.classList.remove('modal'); }
  $('panelInner').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.getAttribute('data-act');
    if (panelResolve) { const r = panelResolve; const keep = b.hasAttribute('data-keep'); if (!keep) { panelResolve = null; hidePanel(); } r(act, b); }
  });
  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function rec(title) { return DATA.records.find((r) => r.title === title); }
  function recHTML(r) {
    if (!r) return '';
    const d = (r.m ? MONTHS[r.m - 1] + ' ' : '') + r.y;
    return `<li class="hf-rec"><span class="hf-date">${esc(d)}</span><div><b>${esc(r.title)}</b><p>${esc(r.text)}</p>${r.src.map((s) => `<a class="hf-src" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}: ${esc(decodeURIComponent(s.url.split('/wiki/')[1] || s.url).replace(/_/g, ' '))} ↗</a>`).join(' ')}</div></li>`;
  }
  function blockCard(b, small) {
    return `<div class="tk-card${small ? ' sm' : ''}"><span class="tk-n">${b.n}</span><span class="tk-ico tk-${b.icon}" aria-hidden="true"></span><b>${esc(b.name)}</b>${small ? '' : `<span>${esc(b.line)}</span>`}</div>`;
  }

  /* ---------------- HUD ---------------- */
  function obj(text, sub) { $('objText').textContent = text; $('objSub').textContent = sub || ''; }
  function toast(text, cls) {
    const d = document.createElement('div'); d.className = 'toast' + (cls ? ' ' + cls : ''); d.textContent = text;
    $('hudToast').appendChild(d); blip(880, 0.08);
    setTimeout(() => d.remove(), 4200);
    while ($('hudToast').children.length > 3) $('hudToast').firstChild.remove();
  }
  function renderToolkit() {
    const have = new Set(save.blocks);
    $('tkPips').innerHTML = LC.BLOCKS8.map((b) => `<i class="${have.has(b.n) ? 'on' : ''}" title="${esc(b.name)}">${b.n}</i>`).join('');
    $('tkCount').textContent = have.size + '/8';
  }
  async function toolkitPanel() {
    const have = new Set(save.blocks);
    await showPanel(`<div class="sheet-top"><h2>Agent toolkit</h2><button class="btn btn-ghost" data-act="close">Close</button></div>
      <p>Each chapter gives your AI agent one building block it inherits from history.</p>
      <div class="tk-grid">${LC.BLOCKS8.map((b) => have.has(b.n) ? blockCard(b) : `<div class="tk-card locked"><span class="tk-n">${b.n}</span><b>Locked</b><span>Play chapter ${b.n} to unlock.</span></div>`).join('')}</div>`);
  }
  $('tkBtn').onclick = () => { if (S.panel || S.dlg) return; const was = S.paused; S.paused = true; toolkitPanel().then(() => { S.paused = was; }); };

  // minimap
  const mm = $('minimap'), mctx = mm.getContext('2d');
  const mapImg = document.createElement('canvas'); mapImg.width = mapImg.height = 480;
  function prerenderMap(paint) { W.drawMap(mapImg.getContext('2d'), 480, W.kit, { mini: true, paint }); }
  function drawMinimap() {
    const n = mm.width, c = n / 2, k = n / 150, sc = k / 2; // map image is 2 px per unit
    const px = P.foot ? P.fx : P.x, pz = P.foot ? P.fz : P.z, ph = P.foot ? P.fh : P.h;
    const alpha = Math.atan2(Math.cos(ph), Math.sin(ph)), rot = -Math.PI / 2 - alpha;
    mctx.save(); mctx.clearRect(0, 0, n, n);
    mctx.fillStyle = '#0d1a14'; mctx.fillRect(0, 0, n, n);
    mctx.translate(c, c); mctx.rotate(rot); mctx.scale(sc, sc); mctx.translate(-(px + 120) * 2, -(pz + 120) * 2);
    mctx.drawImage(mapImg, 0, 0);
    mctx.restore();
    const toScreen = (x, z) => { const dx = (x - px) * k, dz = (z - pz) * k; const cs = Math.cos(rot), sn = Math.sin(rot); return [c + dx * cs - dz * sn, c + dx * sn + dz * cs]; };
    const dot = (x, z, col, r, shape) => {
      let [sx, sy] = toScreen(x, z); const dx = sx - c, dy = sy - c, d = Math.hypot(dx, dy), lim = c - 10;
      if (d > lim) { sx = c + dx / d * lim; sy = c + dy / d * lim; }
      mctx.fillStyle = col; mctx.strokeStyle = '#0d1a14'; mctx.lineWidth = 2;
      mctx.beginPath(); if (shape === 'diamond') { mctx.moveTo(sx, sy - r - 2); mctx.lineTo(sx + r + 2, sy); mctx.lineTo(sx, sy + r + 2); mctx.lineTo(sx - r - 2, sy); mctx.closePath(); } else mctx.arc(sx, sy, r, 0, 7); mctx.fill(); mctx.stroke();
    };
    for (const b of bars) dot(b.x, b.z, '#a070ff', 3);
    for (const t of targets) if (!t.done) dot(t.x, t.z, t.kind === 'collect' ? '#f4b63f' : '#4fe3a6', t.kind === 'collect' ? 3.5 : 5, 'diamond');
    if (van) dot(van.x, van.z, '#ff6a50', 5);
    if (bot) dot(bot.x, bot.z, '#5ad8ff', 4.5);
    if (P.foot) dot(P.x, P.z, '#eef1e4', 3);
    // player arrow
    mctx.fillStyle = '#eef1e4'; mctx.strokeStyle = '#0d1a14'; mctx.lineWidth = 2;
    mctx.beginPath(); mctx.moveTo(c, c - 8); mctx.lineTo(c + 6, c + 6); mctx.lineTo(c, c + 3); mctx.lineTo(c - 6, c + 6); mctx.closePath(); mctx.fill(); mctx.stroke();
    // north
    const [nx, ny] = toScreen(px, pz - 1000); const nd = Math.hypot(nx - c, ny - c); const nX = c + (nx - c) / nd * (c - 12), nY = c + (ny - c) / nd * (c - 12);
    mctx.fillStyle = '#4fe3a6'; mctx.font = 'bold 12px IBM Plex Mono, monospace'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle'; mctx.fillText('N', nX, nY);
  }

  /* ---------------- world setup ---------------- */
  function clearMission() {
    for (const t of targets) if (t.mesh) W.scene.remove(t.mesh);
    targets = [];
    for (const n of npcs) W.scene.remove(n);
    npcs = [];
    if (bot) { W.scene.remove(bot.mesh); bot = null; }
    if (van) { W.scene.remove(van.mesh); van = null; }
    timer = null; $('hudTimer').hidden = true; $('chaseMeter').hidden = true; $('agentLog').hidden = true; $('btnFast').hidden = true;
    passenger = false; $('hudPassenger').hidden = true;
    S.camMode = 'player';
  }
  function setupWorld(kitId, set, start) {
    clearMission();
    LC.blocked.clear(); bars = [];
    W.setKit(kitId, set);
    const kit = W.kit;
    (set.barriers || []).forEach((b) => {
      const mesh = W.makeBarrier(b);
      const aabb = b.axis === 'x' ? [b.x - b.w / 2, b.x + b.w / 2, b.z - 1, b.z + 1] : [b.x - 1, b.x + 1, b.z - b.w / 2, b.z + b.w / 2];
      bars.push({ x: b.x, z: b.z, aabb, mesh });
      LC.blocked.add(LC.ekey(LC.nearestNode(b.e[0][0], b.e[0][1]), LC.nearestNode(b.e[1][0], b.e[1][1])));
    });
    (set.props || []).forEach((p) => {
      if (p.kind === 'booth') {
        const g = new T.Group(); g.position.set(p.at[0] + 0.4, 0, p.at[1]); g.rotation.y = Math.PI / 2; W.landmarks.add(g);
        W.box(1.4, 2.6, 1.4, W.std('#2f6b4a', { roughness: 0.5 }), 0, 0, 0, g);
        W.box(1.15, 1.7, 0.05, W.std('#cfe4e8', { roughness: 0.05, metalness: 0.3 }), 0, 0.6, 0.71, g, false);
        W.box(1.5, 0.3, 1.5, W.std('#f3e7c4'), 0, 2.6, 0, g);
        W.signPlane(1.3, 0.3, LC.signTex('PHONE', null, '#f3e7c4', '#2f6b4a', 'bold 60px Georgia', 256, 64), 0, 2.75, 0.76, 0, g, 1.2);
      }
    });
    W.resetTraffic(kit.traffic);
    W.clearSkid();
    // player car + walker
    if (car) W.scene.remove(car);
    car = W.makeCar(kit.car, kit.playerColor);
    W.scene.add(car); W.player = car;
    headlight = new T.SpotLight(0xfff0d8, 0, 70, 0.55, 0.5, 1.2);
    headlight.position.set(0, 1.0, car.userData.shape.len / 2); const tg = new T.Object3D(); tg.position.set(0, 0, 25); car.add(tg); headlight.target = tg; car.add(headlight); W.headlight = headlight;
    if (!person) { person = W.makePerson({ skin: '#9a6040', hair: '#1e1612', shirt: '#1f7a55', legs: '#22303a' }); W.scene.add(person); }
    person.visible = false;
    P.x = start.x; P.z = start.z; P.h = start.h; P.speed = 0; P.foot = false; P.roll = P.pitch = 0;
    W.setNight(0, false);
    prerenderMap(set.paint);
    $('districtVal').textContent = kit.name;
    snapCamera();
    $('driveHint').textContent = kit.drive === 'L' ? 'Traffic keeps left' : '';
  }

  function placeNpc(x, z, look, faceTo) {
    const n = W.makePerson(look || { shirt: ['#c8452c', '#3a5aa0', '#e0b030', '#2aa06e'][npcs.length % 4], skin: ['#8d5a3b', '#d9a27a', '#5e3a26', '#f1c9a5'][npcs.length % 4], hair: '#1a1210' });
    n.position.set(x, 0, z); if (faceTo) n.rotation.y = Math.atan2(faceTo[0] - x, faceTo[1] - z);
    W.scene.add(n); npcs.push(n); return n;
  }

  /* ---------------- input ---------------- */
  addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' && e.target.type !== 'range')) return;
    const k = e.code;
    if (S.card && !e.repeat) { S.cardDone = true; return; }
    if (S.dlg) { if (['Enter', 'Space', 'KeyE', 'NumpadEnter'].includes(k)) { if (!document.activeElement || !document.activeElement.closest('.dlg-choices')) { e.preventDefault(); nextLine(); } } return; }
    if (k === 'Escape') { if (S.mode === 'world' && !S.panel) pauseMenu(); return; }
    if (S.panel) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k)) e.preventDefault();
    keys.add(k);
    if (k === 'KeyE' && !e.repeat) act();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  // touch stick
  const stick = $('stick'), knob = $('knob');
  let stickId = null;
  function stickMove(e) {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; }
    touch.x = dx; touch.y = -dy; knob.style.transform = `translate(${dx * r.width * 0.32}px, ${dy * r.height * 0.32}px)`;
  }
  stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); stickMove(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) stickMove(e); });
  const stickEnd = () => { stickId = null; touch.x = touch.y = 0; knob.style.transform = ''; };
  stick.addEventListener('pointerup', stickEnd); stick.addEventListener('pointercancel', stickEnd);
  for (const [id, key] of [['padGas', 'gas'], ['padBrake', 'brake']]) {
    const b = $(id);
    b.addEventListener('pointerdown', (e) => { touch[key] = true; b.classList.add('on'); b.setPointerCapture(e.pointerId); });
    const up = () => { touch[key] = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
  $('padAct').addEventListener('pointerdown', (e) => { e.preventDefault(); act(); });
  $('btnPause').onclick = () => pauseMenu();
  $('btnFast').onclick = () => { S.fast = !S.fast; $('btnFast').textContent = S.fast ? 'Normal speed' : 'Speed up ▸▸'; };

  function controls() {
    const up = keys.has('KeyW') || keys.has('ArrowUp') || touch.gas || touch.y > 0.55;
    const down = keys.has('KeyS') || keys.has('ArrowDown') || touch.brake || touch.y < -0.55;
    let steer = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    if (Math.abs(touch.x) > 0.08) steer = touch.x;
    return { up, down, steer, mx: steer, my: (up ? 1 : 0) - (down ? 1 : 0) + (P.foot ? touch.y * (Math.abs(touch.y) > 0.1 ? 1 : 0) : 0) };
  }
  function canDrive() { return S.mode === 'world' && !S.paused && !S.dlg && !S.panel && !S.card && S.camMode !== 'bot'; }

  function nearTarget() {
    const px = P.foot ? P.fx : P.x, pz = P.foot ? P.fz : P.z;
    let best = null, bd = 1e9;
    for (const t of targets) { if (t.done || !t.act) continue; const d = Math.hypot(t.x - px, t.z - pz); if (d < t.r && d < bd) { bd = d; best = t; } }
    return best;
  }
  function act() {
    if (!canDrive()) return;
    const t = nearTarget();
    if (t) { t.hit = true; blip(990, 0.1); return; }
    if (!P.foot) { // get out
      if (Math.abs(P.speed) > 3) { toast('Slow down to get out.'); return; }
      P.foot = true; P.speed = 0;
      P.fx = P.x + Math.cos(P.h) * 2.2; P.fz = P.z - Math.sin(P.h) * 2.2; P.fh = P.h;
      person.visible = true; blip(400);
    } else if (Math.hypot(P.fx - P.x, P.fz - P.z) < 4.5) { P.foot = false; person.visible = false; blip(500); }
    else toast('Walk back to the car to get in.');
  }

  /* ---------------- physics ---------------- */
  function collideCar(x, z, r) {
    let nx = 0, nz = 0, hit = false;
    const bx = LC.nearestBlock(x), bz = LC.nearestBlock(z), lim = 18 + r;
    const dx = x - bx, dz = z - bz;
    if (Math.abs(dx) < lim && Math.abs(dz) < lim) {
      const px = lim - Math.abs(dx), pz = lim - Math.abs(dz);
      if (px < pz) { x = bx + Math.sign(dx) * lim; nx = Math.sign(dx); } else { z = bz + Math.sign(dz) * lim; nz = Math.sign(dz); }
      hit = true;
    }
    for (const b of bars) {
      const a = b.aabb;
      if (x > a[0] - r && x < a[1] + r && z > a[2] - r && z < a[3] + r) {
        const pl = x - (a[0] - r), pr = a[1] + r - x, pu = z - (a[2] - r), pd = a[3] + r - z, m = Math.min(pl, pr, pu, pd);
        if (m === pl) { x = a[0] - r; nx = -1; } else if (m === pr) { x = a[1] + r; nx = 1; } else if (m === pu) { z = a[2] - r; nz = -1; } else { z = a[3] + r; nz = 1; }
        hit = true; b.touched = true;
      }
    }
    const E = LC.EDGE;
    if (x > E) { x = E; nx = -1; hit = true; } if (x < -E) { x = -E; nx = 1; hit = true; }
    if (z > E) { z = E; nz = -1; hit = true; } if (z < -E) { z = -E; nz = 1; hit = true; }
    return { x, z, nx, nz, hit };
  }
  function updateCar(dt) {
    const c = canDrive() && !P.foot ? controls() : { up: false, down: false, steer: 0 };
    const sp0 = P.speed;
    if (c.up) P.speed += (P.speed < 0 ? 30 : 15 * (1 - P.speed / 30)) * dt;
    if (c.down) P.speed -= (P.speed > 0.5 ? 30 : 9) * dt;
    if (!c.up && !c.down) { P.speed -= P.speed * 0.5 * dt; if (Math.abs(P.speed) < 0.25) P.speed = 0; }
    P.speed = Math.max(-8, Math.min(27, P.speed));
    P.steer += (c.steer - P.steer) * Math.min(1, dt * 7);
    const yawRate = -P.steer * 1.9 * Math.max(-1, Math.min(1, P.speed / 7)) * (1 - 0.35 * Math.min(1, Math.abs(P.speed) / 27));
    P.h += yawRate * dt;
    let nx = P.x + Math.sin(P.h) * P.speed * dt, nz = P.z + Math.cos(P.h) * P.speed * dt;
    const r = collideCar(nx, nz, 1.6);
    if (r.hit && (r.nx || r.nz)) {
      const vn = Math.sin(P.h) * r.nx + Math.cos(P.h) * r.nz;
      if (vn * Math.sign(P.speed) < -0.55) { if (Math.abs(P.speed) > 8) { bump(Math.abs(P.speed)); } P.speed *= -0.25; } else P.speed *= 0.93;
    }
    nx = r.x; nz = r.z;
    // traffic and chase van
    const others = W.traffic.concat(van ? [van] : []);
    for (const o of others) {
      const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz), m = 3.4;
      if (d < m && d > 0.01) { nx = o.x + dx / d * m; nz = o.z + dz / d * m; if (Math.abs(P.speed) > 6) bump(Math.abs(P.speed) * 0.6); P.speed *= 0.6; }
    }
    P.x = nx; P.z = nz;
    // visual: body roll, pitch, bob, wheels
    const acc = (P.speed - sp0) / Math.max(dt, 1e-3);
    P.roll += ((-yawRate * P.speed * 0.012) - P.roll) * Math.min(1, dt * 6);
    P.pitch += ((-acc * 0.004) - P.pitch) * Math.min(1, dt * 5);
    car.position.set(P.x, 0, P.z); car.rotation.y = P.h;
    const body = car.userData.body;
    body.rotation.z = reduced ? 0 : Math.max(-0.08, Math.min(0.08, P.roll));
    body.rotation.x = reduced ? 0 : Math.max(-0.05, Math.min(0.05, P.pitch));
    body.position.y = reduced ? 0 : Math.sin(S.time * 18) * 0.012 * Math.min(1, Math.abs(P.speed) / 10);
    for (let i = 0; i < car.wheels.length; i++) { const w = car.wheels[i]; w.rotation.x += P.speed * dt / 0.42; if (i < 2 && car.wheels.length === 4) w.rotation.y = -P.steer * 0.45; }
    // tyre marks
    P.skidT -= dt;
    if (Math.abs(yawRate * P.speed) > 15 && P.skidT <= 0) {
      P.skidT = 0.04; const s = car.userData.shape, bx2 = -Math.sin(P.h) * (s.len / 2 - 0.9), bz2 = -Math.cos(P.h) * (s.len / 2 - 0.9);
      for (const side of [-1, 1]) W.addSkid(P.x + bx2 + Math.cos(P.h) * side * (s.wid / 2 - 0.2), P.z + bz2 - Math.sin(P.h) * side * (s.wid / 2 - 0.2), P.h);
      if (AU.on && Math.random() < 0.15) blip(180 + Math.random() * 60, 0.06, 'sawtooth');
    }
    if (AU.engGain) { AU.eng.frequency.value = 45 + Math.abs(P.speed) * 4; AU.engGain.gain.value = P.foot ? 0 : 0.05 + Math.abs(P.speed) / 27 * 0.05; }
  }
  let shake = 0;
  function bump(v) { if (!reduced) shake = Math.min(0.6, v * 0.03); blip(90, 0.15, 'sine'); }
  function updateFoot(dt) {
    const c = canDrive() ? controls() : { mx: 0, my: 0 };
    const camYaw = Math.atan2(P.fx - camPos.x, P.fz - camPos.z);
    let mx = c.mx, my = c.my; const m = Math.hypot(mx, my);
    if (m > 0.1) {
      mx /= Math.max(1, m); my /= Math.max(1, m);
      const dirX = Math.sin(camYaw) * my - Math.cos(camYaw) * mx, dirZ = Math.cos(camYaw) * my + Math.sin(camYaw) * mx;
      let nx = P.fx + dirX * 6 * dt, nz = P.fz + dirZ * 6 * dt;
      for (const q of LC.SOLIDS) { if (nx > q[0] - 0.4 && nx < q[1] + 0.4 && nz > q[2] - 0.4 && nz < q[3] + 0.4) { const pl = nx - q[0] + 0.4, pr = q[1] + 0.4 - nx, pu = nz - q[2] + 0.4, pd = q[3] + 0.4 - nz, mn = Math.min(pl, pr, pu, pd); if (mn === pl) nx = q[0] - 0.4; else if (mn === pr) nx = q[1] + 0.4; else if (mn === pu) nz = q[2] - 0.4; else nz = q[3] + 0.4; } }
      nx = Math.max(-LC.EDGE, Math.min(LC.EDGE, nx)); nz = Math.max(-LC.EDGE, Math.min(LC.EDGE, nz));
      P.fx = nx; P.fz = nz; P.fh = Math.atan2(dirX, dirZ);
      const sw = reduced ? 0 : Math.sin(S.time * 10) * 0.5;
      person.userData.legs[0].rotation.x = sw; person.userData.legs[1].rotation.x = -sw;
    }
    person.position.set(P.fx, 0, P.fz); person.rotation.y = P.fh;
    car.position.set(P.x, 0, P.z); car.rotation.y = P.h;
    if (AU.engGain) AU.engGain.gain.value = 0.02;
  }

  /* ---------------- camera ---------------- */
  function snapCamera() {
    const tx = P.x, tz = P.z;
    camPos.set(tx - Math.sin(P.h) * 13, 6, tz - Math.cos(P.h) * 13); camVel.set(0, 0, 0); camLook.set(tx, 1.5, tz);
    camera.position.copy(camPos); camera.lookAt(camLook);
  }
  const _want = new T.Vector3(), _look = new T.Vector3();
  function updateCamera(dt) {
    let tx, tz, th, dist, hgt;
    if (S.camMode === 'bot' && bot) { tx = bot.x; tz = bot.z; th = bot.yaw; dist = 9; hgt = 4.5; }
    else if (P.foot) { tx = P.fx; tz = P.fz; th = P.fh; dist = 6.5; hgt = 3; }
    else { tx = P.x; tz = P.z; th = P.h; dist = 11 + Math.abs(P.speed) * 0.12; hgt = 4.6 + Math.abs(P.speed) * 0.04; }
    if (S.dlg) { // framed side shot for conversations
      const n = npcs.length ? npcs.reduce((a, b) => (Math.hypot(b.position.x - tx, b.position.z - tz) < Math.hypot(a.position.x - tx, a.position.z - tz) ? b : a)) : null;
      let mx = tx, mz = tz;
      if (n && Math.hypot(n.position.x - tx, n.position.z - tz) < 16) { mx = (tx + n.position.x) / 2; mz = (tz + n.position.z) / 2; }
      const side = th + Math.PI / 2;
      _want.set(mx + Math.sin(side) * 8 - Math.sin(th) * 4, 2.6, mz + Math.cos(side) * 8 - Math.cos(th) * 4);
      _look.set(mx, 1.6, mz);
    } else {
      _want.set(tx - Math.sin(th) * dist, hgt, tz - Math.cos(th) * dist);
      _look.set(tx + Math.sin(th) * 5, 1.5, tz + Math.cos(th) * 5);
    }
    // spring-damper
    const k = S.dlg ? 18 : 34, cdamp = 2 * Math.sqrt(k);
    camVel.x += ((_want.x - camPos.x) * k - camVel.x * cdamp) * dt;
    camVel.y += ((_want.y - camPos.y) * k - camVel.y * cdamp) * dt;
    camVel.z += ((_want.z - camPos.z) * k - camVel.z * cdamp) * dt;
    camPos.addScaledVector(camVel, dt);
    camLook.lerp(_look, Math.min(1, dt * 8));
    // keep the camera out of buildings
    const bx = LC.nearestBlock(camPos.x), bz = LC.nearestBlock(camPos.z);
    if (Math.abs(camPos.x - bx) < 16 && Math.abs(camPos.z - bz) < 16 && camPos.y < 30) camPos.y += (Math.min(30, camPos.y + 8) - camPos.y) * Math.min(1, dt * 4);
    camera.position.copy(camPos);
    if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake *= Math.pow(0.02, dt); if (shake < 0.01) shake = 0; }
    camera.lookAt(camLook);
    const fovBase = W._w < W._h ? 70 : 56, f = fovBase + (P.foot || S.dlg ? 0 : Math.abs(P.speed) * 0.25);
    if (Math.abs(camera.fov - f) > 0.05) { camera.fov += (f - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
    W.followShadow(tx, tz);
  }

  /* ---------------- bots and chase ---------------- */
  function routeTo(fromX, fromZ, toX, toZ) {
    const a = LC.nearestNode(fromX, fromZ), b = LC.nearestNode(toX, toZ);
    const ids = LC.path(a, b) || [a, b];
    const pts = [[fromX, fromZ]].concat(ids.map((i) => [LC.NODES[i].x, LC.NODES[i].z])).concat([[toX, toZ]]);
    return pts;
  }
  function makeBotMesh() {
    const g = new T.Group();
    W.box(1.4, 0.9, 1.9, W.std('#e8eef0', { roughness: 0.3, metalness: 0.2 }), 0, 0.35, 0, g);
    W.box(1.2, 0.45, 1.2, W.std('#1f8a60', { roughness: 0.4 }), 0, 1.25, -0.1, g);
    const eye = new T.MeshStandardMaterial({ color: '#4fe3a6', emissive: '#4fe3a6', emissiveIntensity: 2 });
    W.box(0.9, 0.16, 0.05, eye, 0, 0.9, 0.96, g, false);
    for (const [x, z] of [[-0.7, 0.6], [0.7, 0.6], [-0.7, -0.6], [0.7, -0.6]]) { const w = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.2, 10).rotateZ(Math.PI / 2), W.std('#151618')); w.position.set(x, 0.3, z); g.add(w); }
    const flag = new T.Mesh(new T.PlaneGeometry(0.6, 0.35), new T.MeshBasicMaterial({ color: '#4fe3a6', side: T.DoubleSide })); flag.position.set(0, 2.1, -0.5); g.add(flag);
    W.box(0.04, 0.9, 0.04, W.std('#333'), 0, 1.45, -0.5, g, false);
    W.scene.add(g); return g;
  }
  function startBot(pts, speed) {
    if (bot) W.scene.remove(bot.mesh);
    bot = { pts, i: 0, x: pts[0][0], z: pts[0][1], yaw: 0, speed, mesh: makeBotMesh(), done: false };
  }
  function updateBot(dt) {
    if (!bot || bot.done || bot.paused) return;
    const sp = bot.speed * (S.fast ? 3 : 1);
    let move = sp * dt;
    while (move > 0 && bot.i < bot.pts.length - 1) {
      const [ax, az] = [bot.x, bot.z], [bx, bz] = bot.pts[bot.i + 1];
      const d = Math.hypot(bx - ax, bz - az);
      if (d <= move) { bot.x = bx; bot.z = bz; bot.i++; move -= d; }
      else { bot.x += (bx - ax) / d * move; bot.z += (bz - az) / d * move; move = 0; const yaw = Math.atan2(bx - ax, bz - az); let dy = yaw - bot.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; bot.yaw += dy * Math.min(1, dt * 8); }
    }
    if (bot.i >= bot.pts.length - 1) bot.done = true;
    // lane offset for display
    const ls = 1.8 * LC.laneSign();
    bot.mesh.position.set(bot.x - Math.cos(bot.yaw) * ls * (bot.done ? 0 : 1), 0, bot.z + Math.sin(bot.yaw) * ls * (bot.done ? 0 : 1));
    bot.mesh.rotation.y = bot.yaw;
  }
  function startVan() {
    const mesh = W.makeCar('van', '#8a8e92'); W.scene.add(mesh);
    van = { a: LC.nearestNode(-48, 0), b: LC.nearestNode(0, 0), t: 0.55, x: 0, z: 0, yaw: Math.PI / 2, mesh, speed: 15, caught: 0, stopped: false };
  }
  function updateVan(dt) {
    if (!van || van.stopped) return;
    const A = LC.NODES[van.a], B = LC.NODES[van.b];
    const len = Math.hypot(B.x - A.x, B.z - A.z);
    const dp = Math.hypot(P.x - van.x, P.z - van.z);
    const want = dp < 14 ? 19 : (dp > 60 ? 11 : 16);
    van.speed += (want - van.speed) * Math.min(1, dt * 2);
    van.t += van.speed * dt / len;
    if (van.t >= 1) {
      const nb = LC.neighbors(van.b).filter((n) => n !== van.a);
      let best = nb[0], bd = -1;
      for (const n of nb) { const N = LC.NODES[n]; const d = Math.hypot(N.x - P.x, N.z - P.z) + Math.random() * 30; if (d > bd) { bd = d; best = n; } }
      van.a = van.b; van.b = best == null ? van.a : best; van.t = 0;
    }
    const A2 = LC.NODES[van.a], B2 = LC.NODES[van.b], l2 = Math.hypot(B2.x - A2.x, B2.z - A2.z) || 1, ux = (B2.x - A2.x) / l2, uz = (B2.z - A2.z) / l2, ls = 3.1 * LC.laneSign();
    van.x = A2.x + (B2.x - A2.x) * van.t - uz * ls; van.z = A2.z + (B2.z - A2.z) * van.t + ux * ls;
    const yaw = Math.atan2(ux, uz); let dy = yaw - van.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; van.yaw += dy * Math.min(1, dt * 7);
    van.mesh.position.set(van.x, 0, van.z); van.mesh.rotation.y = van.yaw;
    for (const w of van.mesh.wheels) w.rotation.x += van.speed * dt / 0.42;
    // catch meter
    if (dp < 10) van.caught += dt / 2.6; else van.caught = Math.max(0, van.caught - dt / 6);
    $('chaseFill').style.width = Math.min(100, van.caught * 100) + '%';
  }

  /* ---------------- markers ---------------- */
  function addTarget(x, z, o) {
    const t = Object.assign({ x, z, r: 9, act: true, hit: false, done: false, kind: 'go' }, o);
    t.mesh = W.makeMarker(t.kind === 'collect' ? '#f4b63f' : '#4fe3a6', { small: t.kind === 'collect' && !t.word, word: t.word, num: t.num });
    t.mesh.position.set(x, 0, z);
    targets.push(t); return t;
  }
  function removeTarget(t) { t.done = true; if (t.mesh) W.scene.remove(t.mesh); targets = targets.filter((q) => q !== t); }
  function updateTargets(dt) {
    const px = P.foot ? P.fx : P.x, pz = P.foot ? P.fz : P.z;
    for (const t of targets) {
      if (!t.mesh) continue;
      const gem = t.mesh.userData.gem; gem.rotation.y += dt * 1.6; if (!reduced) gem.position.y = 2.6 + Math.sin(S.time * 2.4 + t.x) * 0.25;
      if (!t.act && Math.hypot(t.x - px, t.z - pz) < (t.kind === 'collect' ? 6.5 : t.r)) t.hit = true;
    }
    const n = canDrive() ? nearTarget() : null;
    $('hudPrompt').hidden = !n;
    if (n) { $('promptText').textContent = n.label; $('promptKey').textContent = isTouch ? 'ACT' : 'E'; }
    $('padAct').textContent = n ? 'ACT' : (P.foot ? 'CAR' : 'EXIT');
  }

  /* ---------------- API for chapter scripts ---------------- */
  const A = {
    say: (lines) => openDialog(lines),
    choose: async (who, text, opts) => { await openDialog([[who, text]], opts); return D.choice; },
    obj,
    toast,
    go: async (pt, o) => {
      o = o || {};
      if (o.obj) obj(o.obj);
      const t = addTarget(pt[0], pt[1], { label: o.label || 'Interact', r: o.r || 9.5 });
      const back = [pt[0] - (pt[0] - LC.nearestBlock(pt[0])) * 0.06, pt[1] - (pt[1] - LC.nearestBlock(pt[1])) * 0.06];
      if (!o.race) placeNpc(back[0], back[1], null, [P.x, P.z]);
      t.skipTo = pt;
      await waitFor(() => t.hit || (RUN.skip && (teleportNear(pt), true)));
      removeTarget(t); blip(740, 0.12); blip(990, 0.16);
    },
    collect: async (pts, o) => {
      if (o.obj) obj(o.obj, '0 of ' + pts.length);
      const ts = pts.map((p, i) => addTarget(p[0], p[1], { kind: 'collect', act: false, label: o.label, word: o.words ? o.words[i] : null, num: o.words ? i + 1 : null, idx: i }));
      ts.forEach((t, i) => { if (!o.words) placeNpc(t.x, t.z, null); });
      let got = 0;
      await waitFor(() => {
        for (const t of ts) if (!t.done && (t.hit || RUN.skip)) { removeTarget(t); got++; obj(o.obj, got + ' of ' + pts.length); if (o.onEach) o.onEach(t.idx, got); }
        if (RUN.skip && got >= pts.length) RUN.skip = false;
        return got >= pts.length;
      });
    },
    timer: (sec, o) => { timer = Object.assign({ total: sec, left: sec }, o); $('hudTimer').hidden = false; $('timerLabel').textContent = o.label; },
    stopTimer: () => { if (timer && timer.night) W.setNight(Math.min(0.55, 1 - timer.left / timer.total)); timer = null; $('hudTimer').hidden = true; },
    passenger: (on) => { passenger = on; $('hudPassenger').hidden = !on; if (on) toast('Mama Achieng is riding with you.'); },
    bot: (o) => { const pts = routeTo(o.from[0], o.from[1], o.to[0], o.to[1]); let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); startBot(pts, L / 40); },
    botStop: () => { if (bot) bot.paused = true; },
    chase: async (o) => {
      obj(o.obj); startVan(); $('chaseMeter').hidden = false;
      A.timer(o.time, { label: 'He gets away in', fail: 'The Skimmer got away. Try again.' });
      await waitFor(() => van.caught >= 1 || RUN.skip);
      van.stopped = true; van.speed = 0; A.stopTimer(); $('chaseMeter').hidden = true;
      placeNpc(van.x + Math.cos(van.yaw) * 2.6, van.z - Math.sin(van.yaw) * 2.6, { hood: '#5a5e62', shirt: '#5a5e62', skin: '#6a4a3a', legs: '#2a2a2a' }, [P.x, P.z]);
      P.speed = 0;
    },
    waitBarrier: async (o) => {
      const t = addTarget(o.target[0], o.target[1], { label: 'Deliver', r: 9 });
      const t0 = S.time;
      bars.forEach((b) => { b.touched = false; });
      await waitFor(() => bars.some((b) => b.touched || Math.hypot(b.x - P.x, b.z - P.z) < 10) || S.time - t0 > 75);
      removeTarget(t); P.speed = 0;
    },
    leg: async (placeId, kitId, set, start, year, label) => {
      await flight(S.place, placeId, year + ' · ' + label);
      S.place = placeId;
      setupWorld(kitId, set, start);
      $('hudBadge').textContent = CH[S.ch].n.toUpperCase() + ' · ' + year + ' · ' + label;
      await titleCard({ n: CH[S.ch].n, year, title: CH[S.ch].title, intro: set.intro || W.kit.name });
      $('hud').hidden = false; $('touch').hidden = !isTouch;
    },
    limitPanel: async () => {
      let val = 100;
      const html = `<p class="hf-kicker">Finale · step 1</p><h2>Set your agent's limit</h2>
        <p>Your agent may pay up to this much per purchase without asking you. Above it, it must stop and ask. (Example amounts, no real currency.)</p>
        <p class="limit-out" id="limOut">100</p>
        <input type="range" id="limRange" min="20" max="200" step="10" value="100" aria-label="Spending limit">
        <p class="hf-note">The real 2025 programs let AI agents pay with tokens and limits that the person sets.</p>
        <div class="panel-actions"><button class="btn btn-primary" data-act="ok">Set limit</button></div>`;
      const p = showPanel(html);
      $('limRange').oninput = (e) => { val = +e.target.value; $('limOut').textContent = val; };
      await waitFor(() => !S.panel); await p;
      return val;
    },
    idWallet: async (o) => {
      for (;;) {
        const html = `<p class="hf-kicker">Identity wallet</p><h2>${esc(o.ask)}</h2>
          <p>Tick only what you want to share. Everything here is example data.</p>
          <div class="fieldcard">${o.fields.map((f, i) => `<div class="toggle-row"><label><input type="checkbox" id="idf${i}"> <span>${esc(f[0])}</span></label><span class="hf-note">${esc(f[1])}</span></div>`).join('')}</div>
          <div class="panel-actions"><button class="btn btn-primary" data-act="share">Share selected</button></div>`;
        const p = showPanel(html);
        let picked = [];
        $('panelInner').querySelector('[data-act=share]').addEventListener('click', () => { picked = o.fields.map((f, i) => $('idf' + i).checked); }, { capture: true });
        await waitFor(() => !S.panel); await p;
        if (!picked[o.need]) { await openDialog([[o.who, 'That does not answer my question. I only need to know: ' + o.fields[o.need][0].toLowerCase() + '?']]); continue; }
        const extra = picked.some((v, i) => v && i !== o.need);
        await openDialog([['narr', extra ? o.extra : o.good]]);
        if (extra) continue;
        return;
      }
    },
    agentRun: async (limit) => {
      const shop = LC.faceSpot(-24, 24, 'n'), scam = LC.faceSpot(-72, -72, 'e'), coop = LC.faceSpot(72, 72, 'n');
      S.camMode = 'bot'; $('agentLog').hidden = false; $('agentList').innerHTML = ''; $('btnFast').hidden = false; S.fast = false;
      const log = (t, cls) => { const li = document.createElement('li'); li.textContent = t; if (cls) li.className = cls; $('agentList').appendChild(li); while ($('agentList').children.length > 6) $('agentList').firstChild.remove(); blip(cls === 'no' ? 220 : 760, 0.08); };
      obj('Watch your agent buy rice for the shop', 'Your limit: ' + limit + ' (example)');
      log('Task: buy 20 bags of rice (example).');
      startBot(routeTo(shop[0], shop[1], scam[0], scam[1]), 11);
      await waitFor(() => bot.done || RUN.skip);
      log('SuperDeal offers 900 (example) and asks for your full card number.', 'no');
      log('[8 Identity] Seller cannot prove it is a licensed shop.', 'no');
      log('[5 Tokens] Agent never shares the card number.', 'ok');
      log((900 > limit ? 'Price is above your limit of ' + limit + '. ' : '') + 'REFUSED.', 'no');
      await sleep(1.6);
      startBot(routeTo(scam[0], scam[1], coop[0], coop[1]), 11);
      await waitFor(() => bot.done || RUN.skip);
      log('[8 Identity] Valley Grain Co-op proves: licensed supplier.', 'ok');
      let ok = 60 <= limit;
      if (!ok) {
        S.camMode = 'player';
        const k = await A.choose('agent', 'The co-op price is 60 (example). That is above your limit of ' + limit + '. Approve this one purchase?', ['Approve once', 'Do not buy']);
        S.camMode = 'bot'; ok = k === 0;
        log(ok ? 'You approved 60 (example) once.' : 'You said no. Nothing bought.', ok ? 'ok' : 'no');
      } else log('Price 60 (example) is under your limit of ' + limit + '.', 'ok');
      if (ok) {
        log('[1 Message, 5 Tokens] Pays with a token and a one-time code.', 'ok');
        log('[2 Middleman] The co-op never sees your card.', 'ok');
        log('[6 Open rail] Co-op uses a different app. Paid anyway.', 'ok');
        log('[3 Phone, 7 Keys] Keys stay in your phone. Story future.', 'ok');
        log('[4 Text] Receipt texted to Nana Rosa.', 'ok');
      }
      await sleep(1.4);
      startBot(routeTo(coop[0], coop[1], shop[0], shop[1]), 11);
      await waitFor(() => bot.done || RUN.skip);
      log(ok ? 'Rice delivered. Paid in full.' : 'Back at the shop. Nothing spent.', 'ok');
      await sleep(1.2);
      S.camMode = 'player'; $('btnFast').hidden = true; S.fast = false;
    }
  };
  function sleep(s) { const t0 = S.time; return waitFor(() => S.time - t0 >= s); }
  function teleportNear(pt) {
    const bx = LC.nearestBlock(pt[0]), bz = LC.nearestBlock(pt[1]);
    const nx = Math.sign(pt[0] - bx), nz = Math.sign(pt[1] - bz);
    const off = Math.abs(pt[0] - bx) > Math.abs(pt[1] - bz) ? [nx * 5, 0] : [0, nz * 5];
    P.x = pt[0] + off[0]; P.z = pt[1] + off[1]; P.speed = 0; P.foot = false; if (person) person.visible = false;
    snapCamera();
  }

  /* ---------------- flights, cards, chapter flow ---------------- */
  const FL = { a: null, b: null, p: 0, dur: 3.2, done: true };
  function place(id) { return LC.PLACES.find((p) => p.id === id); }
  function flight(fromId, toId, caption) {
    FL.a = place(fromId); FL.b = place(toId); FL.p = 0; FL.dur = reduced ? 1.4 : (fromId === toId ? 2.4 : 3.6); FL.done = false;
    S.mode = 'flight'; $('hud').hidden = true; $('touch').hidden = true;
    $('flightCap').hidden = false; $('flightTo').textContent = caption;
    LC.globe.setPins(LC.PLACES, new Set(), toId);
    if (AU.on) jingle([392, 494, 587, 784]);
    return waitFor(() => FL.done);
  }
  function titleCard(ch) {
    S.card = true; S.cardDone = false; $('flightCap').hidden = true;
    $('cardCh').textContent = ch.n; $('cardYear').textContent = ch.year; $('cardYear').classList.toggle('range', ch.year.length > 4); $('cardTitle').textContent = ch.title; $('cardPlace').textContent = ch.intro || '';
    $('card').hidden = false;
    S.mode = 'world';
    const t0 = S.time;
    return waitFor(() => S.cardDone || S.time - t0 > 3.2).then(() => { $('card').hidden = true; S.card = false; });
  }
  $('card').addEventListener('click', () => { S.cardDone = true; });

  async function playChapter(i) {
    newRun();
    hidePanel(); closeDialog();
    $('title').hidden = true; $('chapters').hidden = true;
    S.paused = false; S.ch = i;
    const ch = CH[i];
    try {
      const from = S.place || 'usa';
      await flight(from, ch.place, ch.year + ' · ' + place(ch.place).label);
      S.place = ch.place;
      setupWorld(ch.kit, ch.set, ch.start);
      $('hudBadge').textContent = ch.n.toUpperCase() + ' · ' + ch.year + ' · ' + place(ch.place).label;
      await titleCard(ch);
      $('hud').hidden = false; $('touch').hidden = !isTouch;
      obj('…');
      await ch.script(A);
      stopTimers();
      if (!save.done.includes(ch.id)) save.done.push(ch.id);
      if (ch.block && !save.blocks.includes(ch.block)) save.blocks.push(ch.block);
      persist(); renderToolkit();
      if (ch.finale) { await ending(); return; }
      if (!ch.history) { playChapter(i + 1); return; }
      const r = await historyPanel(ch);
      if (r === 'next') playChapter(i + 1); else openChapters();
    } catch (e) {
      if (!(e instanceof Halt)) { console.error(e); }
    }
  }
  function stopTimers() { timer = null; $('hudTimer').hidden = true; }
  async function historyPanel(ch) {
    const b = LC.BLOCKS8[ch.block - 1];
    if (AU.on) jingle([523, 659, 784, 1046]);
    const html = `<p class="hf-kicker">${esc(ch.n)} complete · building block unlocked</p>
      <div class="unlock">${blockCard(b)}<div><h2>${esc(b.name)}</h2><p>Your agent inherits this from ${esc(ch.year)}.</p></div></div>
      <p class="hf-idea">${esc(ch.idea)}</p>
      <h3>History file</h3><p class="hf-note">Real records with sources. ${ch.id === 'c7' ? 'Harbour Exchange in the story is made up; these failures were real.' : 'The people and shops in the story are made up.'}</p>
      <ul class="hf-list">${ch.history.map((t) => recHTML(rec(t))).join('')}</ul>
      <div class="panel-actions"><button class="btn btn-primary" data-act="next">Next: ${esc(CH[CH.indexOf(ch) + 1].n)} ▸</button><button class="btn" data-act="chapters">Chapter select</button></div>`;
    return showPanel(html, { wide: true });
  }
  async function ending() {
    const out = { 'came-true': ['Came true', 'came-true'], late: ['Came true, late', 'late'], partly: ['Partly', 'partly'], wrong: ['Wrong', 'wrong'], pending: ['Open question', 'open'] };
    const fc = DATA.forecasts.map((f) => { const o = out[f.outcome] || out.pending; return `<li class="fc"><span class="who">${esc(f.who)} · ${f.made}${f.where ? ' · ' + esc(f.where) : ''}</span><p>${esc(f.claim)}</p><span class="st st-${o[1]}">${o[0]}${f.outcome === 'pending' && f.due ? ' · due ' + f.due : ''}</span><p class="hf-note">${esc(f.note)}</p>${f.src.map((s) => `<a class="hf-src" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join(' ')}</li>`; }).join('');
    const html = `<p class="hf-kicker">Finale complete · all eight blocks</p><h2>${esc(LC.GAME_TITLE)}</h2>
      <p class="hf-idea">${esc(CH[CH.length - 1].idea)}</p>
      <h3>History file</h3><ul class="hf-list">${CH[CH.length - 1].history.map((t) => recHTML(rec(t))).join('')}</ul>
      <h3>Your agent's toolkit</h3><div class="tk-grid">${LC.BLOCKS8.map((b) => blockCard(b)).join('')}</div>
      <h3>The forecasts board</h3><p class="hf-note">Predictions people made about wallets. Paraphrased, not exact quotes. Outcomes checked November 2026. The open ones are yours to watch.</p>
      <ul class="fc-list">${fc}</ul>
      <h3>What you learned</h3>
      <ol class="recap">
        <li><b>Money becomes data.</b> A card is a pointer to money at a bank; a payment is a message.</li>
        <li><b>The web needs a wallet.</b> A trusted middleman keeps your card, so the people you pay never see it.</li>
        <li><b>The phone becomes the wallet.</b> Wallet phones in Japan, M-Pesa in Kenya (leapfrogging), and tokens with one-time codes.</li>
        <li><b>Two roads.</b> Private super apps keep you inside; public rails like UPI and Pix let any app pay any other.</li>
        <li><b>Money without banks.</b> Crypto wallets hold keys, not coins. Not your keys, not your coins.</li>
        <li><b>The wallet becomes you.</b> Identity wallets prove one fact; AI agents pay with tokens and limits you set.</li>
      </ol>
      <div class="panel-actions"><button class="btn btn-primary" data-act="title">Back to the world map</button><button class="btn" data-act="chapters">Chapter select</button><a class="btn btn-ghost" href="../index.html">All designs</a></div>`;
    const r = await showPanel(html, { wide: true });
    if (r === 'chapters') openChapters(); else goTitle();
  }
  function failChapter(msg) {
    if (!RUN) return;
    RUN.cancel(); closeDialog(); stopTimers(); P.speed = 0;
    showPanel(`<p class="hf-kicker">Try again</p><h2>Not this time</h2><p>${esc(msg)}</p><div class="panel-actions"><button class="btn btn-primary" data-act="retry">Retry chapter</button><button class="btn" data-act="chapters">Chapter select</button></div>`)
      .then((r) => { if (r === 'retry') { S.place = CH[S.ch].place; playChapter(S.ch); } else openChapters(); });
  }

  /* ---------------- menus ---------------- */
  function openChapters() {
    newRun(); hidePanel();
    S.mode = S.mode === 'world' ? 'title' : S.mode; S.mode = 'title';
    $('hud').hidden = true; $('touch').hidden = true; $('title').hidden = true; $('chapters').hidden = false;
    $('chList').innerHTML = CH.map((c, i) => `<li><button class="ch-btn" data-ch="${i}"><span class="n">${esc(c.n)} · ${esc(place(c.place).label)}</span><span class="y">${esc(c.year)}</span><span class="t">${esc(c.title)}</span>${c.block ? `<span class="i">Unlocks: ${esc(LC.BLOCKS8[c.block - 1].name)}</span>` : `<span class="i">${c.finale ? 'Rebuild the purchase with all eight blocks' : 'Your agent almost pays a scammer'}</span>`}${save.done.includes(c.id) ? '<span class="done">Done</span>' : ''}</button></li>`).join('');
    $('chList').querySelector('button').focus({ preventScroll: true });
  }
  $('chList').addEventListener('click', (e) => { const b = e.target.closest('[data-ch]'); if (!b) return; $('chapters').hidden = true; playChapter(+b.dataset.ch); });
  $('btnChBack').onclick = goTitle;
  function goTitle() {
    newRun(); hidePanel(); closeDialog();
    S.mode = 'title'; $('hud').hidden = true; $('touch').hidden = true; $('chapters').hidden = true; $('title').hidden = false; $('card').hidden = true; $('flightCap').hidden = true;
    LC.globe.setPins(LC.PLACES, new Set(CH.filter((c) => save.done.includes(c.id)).map((c) => c.place)), null);
  }
  async function pauseMenu() {
    if (S.panel || S.dlg || S.card) return;
    S.paused = true;
    const html = `<div class="sheet-top"><h2>Paused</h2></div>
      <div class="pause-list">
        <button class="btn btn-primary" data-act="resume">Resume</button>
        <button class="btn" data-act="toolkit">Agent toolkit (${save.blocks.length}/8)</button>
        <button class="btn" data-act="restart">Restart chapter</button>
        <button class="btn" data-act="chapters">Chapter select</button>
        <button class="btn js-sound" data-act="sound" data-keep aria-pressed="${AU.on}">Sound: ${AU.on ? 'on' : 'off'}</button>
        <button class="btn" data-act="quality" data-keep>Graphics: ${quality}</button>
        <a class="btn btn-ghost" href="../index.html">All designs</a>
      </div>
      <p class="kbd-help">${isTouch ? 'Stick: steer or walk · GAS / BRAKE · ACT: talk, get out, get in' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows: drive / walk · <kbd>E</kbd>: act, get out, get in · <kbd>Esc</kbd>: pause'}</p>`;
    const p = showPanel(html);
    for (;;) {
      const r = await new Promise((res) => { panelResolve = (a, b) => res([a, b]); });
      const [a, b] = r;
      if (a === 'sound') { soundToggle(); continue; }
      if (a === 'quality') { quality = { low: 'medium', medium: 'high', high: 'low' }[quality]; save.quality = quality; persist(); W.setQuality(quality); b.textContent = 'Graphics: ' + quality; continue; }
      hidePanel(); S.paused = false;
      if (a === 'toolkit') { S.paused = true; await toolkitPanel(); S.paused = false; }
      if (a === 'restart') { S.place = CH[S.ch].place; playChapter(S.ch); }
      if (a === 'chapters') openChapters();
      break;
    }
    void p;
  }

  /* ---------------- title ---------------- */
  $('btnStart').onclick = () => { S.place = 'usa'; playChapter(0); };
  $('btnChapters').onclick = openChapters;
  document.querySelectorAll('.js-sound').forEach((b) => b.addEventListener('click', (e) => { if (!e.target.closest('#panelInner')) soundToggle(); }));
  $('btnQuality').onclick = () => { quality = { low: 'medium', medium: 'high', high: 'low' }[quality]; save.quality = quality; persist(); W.setQuality(quality); $('btnQuality').textContent = 'Graphics: ' + quality; };
  $('btnQuality').textContent = 'Graphics: ' + quality;
  if (isTouch) $('titleControls').textContent = 'Stick to steer · GAS and BRAKE · ACT to talk. Landscape works best.';
  renderToolkit();
  goTitle();

  /* ---------------- main loop ---------------- */
  function resize() {
    const w = innerWidth, h = innerHeight;
    W.resize(w, h); LC.globe.resize(w, h);
    const ms = w < 700 || h < 500 ? 120 : 172; mm.width = mm.height = ms * Math.min(2, devicePixelRatio || 1);
  }
  addEventListener('resize', resize); resize();
  let last = performance.now();
  let frames = 0, fpsT = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = (now - last) / 1000; last = now; const rawDt = dt; if (dt > 0.05) dt = 0.05;
    S.time += dt;
    if (S.mode === 'title') {
      W.renderer.toneMappingExposure = 1.0;
      LC.globe.idle(S.time, null);
      W.render(LC.globe.scene, LC.globe.camera);
    } else if (S.mode === 'flight') {
      FL.p += dt / FL.dur;
      if (FL.p >= 1) { FL.p = 1; FL.done = true; }
      W.renderer.toneMappingExposure = 1.0;
      LC.globe.flight(FL.a, FL.b, FL.p, reduced);
      W.render(LC.globe.scene, LC.globe.camera);
    } else {
      if (W.kit) W.renderer.toneMappingExposure = W.kit.exposure + (0.7 - W.kit.exposure) * (timer && timer.night ? Math.min(1, 1 - timer.left / timer.total) : 0);
      const live = !S.paused && !S.panel;
      if (live) {
        if (P.foot) updateFoot(dt); else updateCar(dt);
        W.updateTraffic(dt, [{ x: P.x, z: P.z }].concat(P.foot ? [{ x: P.fx, z: P.fz }] : []).concat(bot ? [{ x: bot.x, z: bot.z }] : []));
        W.updatePeds(dt, S.time, reduced);
        updateBot(dt); updateVan(dt); updateTargets(dt);
        if (timer && !S.dlg && !S.card) {
          timer.left -= dt;
          if (timer.night) W.setNight(Math.min(1, Math.max(0, 1 - timer.left / timer.total)));
          const rem = Math.max(0, timer.left);
          $('timerVal').textContent = timer.clock ? timer.clock(rem) : (Math.floor(rem / 60) + ':' + String(Math.floor(rem % 60)).padStart(2, '0'));
          $('hudTimer').classList.toggle('low', rem < 15);
          if (timer.left <= 0) failChapter(timer.fail);
        }
      }
      updateCamera(dt);
      W.setFocus(S.dlg ? Math.min(1, (W._focusV || 0) + dt * 2) : 0); W._focusV = S.dlg ? Math.min(1, (W._focusV || 0) + dt * 2) : 0;
      if (car && !reduced) { const s = car.userData.shape; void s; }
      $('speedVal').textContent = Math.round(Math.abs(P.foot ? 0 : P.speed) * 3.6);
      if (!$('hud').hidden) drawMinimap();
      W.render();
    }
    tickWaits();
    frames++; fpsT += rawDt; if (fpsT > 1) { S.fps = frames / fpsT; frames = 0; fpsT = 0; }
  }
  requestAnimationFrame(loop);

  /* ---------------- debug hook for testing ---------------- */
  window.__game = {
    chapter: (i) => { S.place = CH[i].place; playChapter(i); },
    complete: () => { if (RUN) RUN.skip = true; },
    skipDialog: () => { if (S.dlg) { if (D.choices) { D.choice = 0; closeDialog(); } else closeDialog(); } },
    skipCard: () => { S.cardDone = true; },
    closePanel: () => { const b = $('panelInner').querySelector('[data-act]'); if (b && !$('panel').hidden) b.click(); },
    tp: (x, z) => { P.x = x; P.z = z; P.speed = 0; snapCamera(); },
    state: () => ({ mode: S.mode, ch: S.ch, dlg: S.dlg, panel: S.panel, card: S.card, x: P.x, z: P.z, speed: P.speed, foot: P.foot, targets: targets.length, fps: S.fps, quality, kit: W.kitId }),
    setQuality: (q) => { quality = q; W.setQuality(q); }
  };
})();
