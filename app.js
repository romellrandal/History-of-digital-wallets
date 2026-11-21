// Wallet Histomap renderer.
// A small custom 3D engine: world points are projected by hand onto two 2D
// canvases. "geo" holds the spiral and tiles; "ink" holds text and markers.
// One loop of the spiral is one year. The spiral widens over time, and past
// 2026 it turns into a dashed ghost that carries forecasts.
(() => {
  'use strict';

  const DATA = window.WALLET_DATA;
  const THREADS = DATA.threads;
  const RECORDS = DATA.records;
  const FORECASTS = DATA.forecasts;
  const TH = Object.fromEntries(THREADS.map((t) => [t.id, t]));

  const START = 1976;
  const END = 2026;     // last year of history
  const GHOST = 2031;   // spiral continues as a ghost for forecasts
  const MID = (START + END) / 2;
  const PITCH = 0.42;   // world units per year along the axis
  const TAU = Math.PI * 2;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const OUTCOME = {
    'came-true': 'Came true',
    late: 'Came true, late',
    partly: 'Partly',
    wrong: 'Wrong',
    pending: 'Pending',
  };
  const OUTCOME_COLOR = {
    'came-true': '#3fd17f', late: '#3fd17f', partly: '#f2c94c', wrong: '#ff6f61', pending: '#8fa6ff',
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (id) => document.getElementById(id);
  const stage = $('stage');
  const geo = $('geo');
  const ink = $('ink');
  const axis = $('axis');
  const g = geo.getContext('2d');
  const k = ink.getContext('2d');
  const a2 = axis.getContext('2d');

  // ---------- Place records on the spiral ----------
  RECORDS.forEach((r, i) => { r.id = i; });
  const byYear = new Map();
  for (const r of RECORDS) {
    if (!byYear.has(r.y)) byYear.set(r.y, []);
    byYear.get(r.y).push(r);
  }
  for (const list of byYear.values()) {
    list.sort((a, b) => (a.m || 6.5) - (b.m || 6.5));
    let prev = -1;
    for (const r of list) {
      let f = ((r.m || 6.5) - 0.5) / 12;
      if (f < prev + 0.085) f = prev + 0.085;
      r.f = f;
      prev = f;
    }
    const over = prev - 0.96;
    if (over > 0) list.forEach((r) => { r.f -= over; });
  }
  RECORDS.forEach((r) => { r.t = r.y + r.f; });
  const ORDER = RECORDS.slice().sort((a, b) => a.t - b.t);

  const radius = (t) => 0.85 + 0.05 * (t - START);
  function helix(t, dr = 0) {
    const ang = (t - START) * TAU - Math.PI / 2;
    const r = radius(t) + dr;
    return { p: [(t - MID) * PITCH, r * Math.cos(ang), r * Math.sin(ang)], ang };
  }

  function makeTile(t, dr, halfW, halfH) {
    const { p, ang } = helix(t, dr);
    const ty = -Math.sin(ang), tz = Math.cos(ang);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [
      p[0] + v * halfH, p[1] + ty * u * halfW, p[2] + tz * u * halfW,
    ]);
    return { c: p, n: [0, Math.cos(ang), Math.sin(ang)], corners };
  }

  // Ambient tiles: one per month. Brightness = how many records sit near it.
  const ambient = [];
  for (let y = START; y < END + 1; y++) {
    for (let mo = 0; mo < 12; mo++) {
      const t = y + (mo + 0.5) / 12;
      if (t > END + 0.95) break;
      let activity = 0;
      for (const r of RECORDS) {
        const d = Math.abs(r.t - t);
        if (d < 1.5) activity += 1 - d / 1.5;
      }
      const tile = makeTile(t, -0.02, radius(t) * TAU / 12 * 0.36, PITCH * 0.2);
      tile.activity = Math.min(1, activity / 3);
      tile.seed = Math.abs(Math.sin(y * 12.9898 + mo * 78.233) * 43758.5453) % 1;
      ambient.push(tile);
    }
  }
  for (const r of RECORDS) {
    const big = r.key ? 1.25 : 1;
    r.tile = makeTile(r.t, 0.14, 0.2 * big, 0.15 * big);
    r.anchor = helix(r.t, 0.26).p;
  }
  for (const fc of FORECASTS) {
    fc.a = helix(fc.made + 0.5, 0.55).p;
    fc.b = fc.due ? helix(Math.min(fc.due, GHOST) + 0.5, 0.55).p : null;
  }

  // ---------- State ----------
  const state = {
    threads: new Set(THREADS.map((t) => t.id)),
    query: '',
    selected: null,
    hovered: null,
    forecast: null,
    tab: 'records',
  };
  const OVERVIEW = { yaw: 0.62, pitch: 0.3, dist: 27, focus: MID, roll: 0 };
  const cam = { ...OVERVIEW };
  const goal = { ...OVERVIEW };
  let lastInteract = 0;
  let needsDraw = true;

  function matches(r) {
    if (!state.threads.has(r.th)) return false;
    if (!state.query) return true;
    const q = state.query;
    return (r.title + ' ' + r.text + ' ' + TH[r.th].label + ' ' + r.y).toLowerCase().includes(q);
  }

  // ---------- Camera and projection ----------
  let W = 0, H = 0, DPR = 1, focal = 1, cx = 0, cy = 0;
  let eye = [0, 0, 0], fw = [0, 0, 1], rt = [1, 0, 0], up = [0, 1, 0];
  let cr = 1, sr = 0;

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function setupCamera() {
    const tx = (cam.focus - MID) * PITCH;
    const cp = Math.cos(cam.pitch);
    eye = [tx + cam.dist * cp * Math.sin(cam.yaw), cam.dist * Math.sin(cam.pitch), cam.dist * cp * Math.cos(cam.yaw)];
    fw = norm(sub([tx, 0, 0], eye));
    rt = norm(cross(fw, [0, 1, 0]));
    up = cross(rt, fw);
    cr = Math.cos(cam.roll);
    sr = Math.sin(cam.roll);
    focal = Math.min(W * 1.3, H * 1.7);
    cx = W / 2;
    cy = H * 0.47;
  }
  // Roll turns the spiral around its own axis.
  const rollP = (p) => [p[0], p[1] * cr - p[2] * sr, p[1] * sr + p[2] * cr];
  function project(p) {
    const q = rollP(p);
    const d = sub(q, eye);
    const z = dot(d, fw);
    if (z < 0.3) return null;
    return [cx + (dot(d, rt) * focal) / z, cy - (dot(d, up) * focal) / z, z];
  }
  function facing(tile) {
    const n = rollP(tile.n);
    const c = rollP(tile.c);
    return dot(n, norm(sub(eye, c)));
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    for (const c of [geo, ink]) {
      c.width = Math.round(W * DPR);
      c.height = Math.round(H * DPR);
    }
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    k.setTransform(DPR, 0, 0, DPR, 0, 0);
    const ar = axis.getBoundingClientRect();
    axis.width = Math.round(ar.width * DPR);
    axis.height = Math.round(ar.height * DPR);
    a2.setTransform(DPR, 0, 0, DPR, 0, 0);
    needsDraw = true;
  }

  // ---------- Drawing ----------
  let hitList = [];   // records drawn this frame, front-most last
  let inView = 0;

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${clamp(a, 0, 1).toFixed(3)})`;
  }
  function fog(z) { return clamp(1.35 - z / (cam.dist * 1.55), 0.18, 1); }

  function drawSpiral() {
    const steps = 48;
    const total = (GHOST - START) * steps;
    let prev = null;
    g.lineWidth = 1;
    for (let i = 0; i <= total; i++) {
      const t = START + i / steps;
      const pr = project(helix(t, -0.06).p);
      if (prev && pr) {
        const ghost = t > END + 1;
        g.strokeStyle = ghost ? hexA('#8fa6ff', 0.22 * fog(pr[2])) : hexA('#7f8cff', 0.42 * fog(pr[2]));
        if (ghost && i % 6 < 3) { prev = pr; continue; }
        g.beginPath();
        g.moveTo(prev[0], prev[1]);
        g.lineTo(pr[0], pr[1]);
        g.stroke();
      }
      prev = pr;
    }
  }

  function polyOf(tile) {
    const pts = [];
    for (const c of tile.corners) {
      const p = project(c);
      if (!p) return null;
      pts.push(p);
    }
    return pts;
  }

  function draw() {
    setupCamera();
    g.clearRect(0, 0, W, H);
    k.clearRect(0, 0, W, H);
    drawSpiral();

    const items = [];
    for (const tile of ambient) {
      const pts = polyOf(tile);
      if (!pts) continue;
      const z = (pts[0][2] + pts[2][2]) / 2;
      items.push({ pts, z, tile, kind: 0 });
    }
    for (const r of RECORDS) {
      const pts = polyOf(r.tile);
      if (!pts) continue;
      const z = (pts[0][2] + pts[2][2]) / 2;
      items.push({ pts, z, r, kind: 1 });
    }
    items.sort((a, b) => b.z - a.z);

    hitList = [];
    inView = 0;
    for (const it of items) {
      const f = fog(it.z);
      g.beginPath();
      g.moveTo(it.pts[0][0], it.pts[0][1]);
      for (let i = 1; i < 4; i++) g.lineTo(it.pts[i][0], it.pts[i][1]);
      g.closePath();
      if (it.kind === 0) {
        const fa = facing(it.tile);
        const a = (0.05 + 0.1 * it.tile.seed + 0.42 * it.tile.activity) * (fa > 0 ? 1 : 0.45) * f;
        g.fillStyle = hexA(it.tile.activity > 0.55 ? '#a7b4ff' : '#5865d8', a);
        g.fill();
      } else {
        const r = it.r;
        const on = matches(r);
        const fa = facing(r.tile);
        const col = TH[r.th].color;
        const sel = state.selected === r || state.hovered === r;
        let a = on ? (fa > 0 ? 0.95 : 0.42) * (0.45 + 0.55 * f) : 0.06;
        if (sel) a = 1;
        g.fillStyle = hexA(col, a);
        g.fill();
        if (on) {
          g.lineWidth = sel ? 2 : 0.8;
          g.strokeStyle = sel ? '#ffffff' : hexA('#ffffff', 0.25 * a);
          g.stroke();
          hitList.push({ r, pts: it.pts });
          const c = it.pts;
          const mx = (c[0][0] + c[2][0]) / 2, my = (c[0][1] + c[2][1]) / 2;
          if (mx >= 0 && mx <= W && my >= 0 && my <= H) inView++;
        }
      }
    }

    drawForecasts();
    drawLabels();
    updateStatus();
    drawAxis();
  }

  function drawForecasts() {
    const active = state.tab === 'forecasts';
    for (const fc of FORECASTS) {
      const sel = state.forecast === fc;
      const col = OUTCOME_COLOR[fc.outcome];
      const base = sel ? 1 : active ? 0.6 : 0.22;
      const A = project(fc.a);
      if (!A) continue;
      if (fc.b) {
        const lift = 0.5 + 0.035 * (fc.due - fc.made);
        k.setLineDash(fc.outcome === 'pending' ? [4, 4] : []);
        k.strokeStyle = hexA(col, base * 0.9);
        k.lineWidth = sel ? 1.8 : 1;
        k.beginPath();
        let started = false;
        for (let i = 0; i <= 32; i++) {
          const s = i / 32;
          const p = [
            fc.a[0] + (fc.b[0] - fc.a[0]) * s,
            fc.a[1] + (fc.b[1] - fc.a[1]) * s + Math.sin(Math.PI * s) * lift,
            fc.a[2] + (fc.b[2] - fc.a[2]) * s,
          ];
          const pr = project(p);
          if (!pr) { started = false; continue; }
          if (!started) { k.moveTo(pr[0], pr[1]); started = true; } else k.lineTo(pr[0], pr[1]);
        }
        k.stroke();
        k.setLineDash([]);
        const B = project(fc.b);
        if (B) diamond(B[0], B[1], sel ? 6 : 4, col, base, false);
      }
      diamond(A[0], A[1], sel ? 6 : 4.5, col, base, true);
      if (sel) {
        label(A[0] + 10, A[1] - 10, `${fc.who}, ${fc.made}`, '#ffffff', 12, true);
      }
    }
  }

  function diamond(x, y, s, col, a, filled) {
    k.beginPath();
    k.moveTo(x, y - s); k.lineTo(x + s, y); k.lineTo(x, y + s); k.lineTo(x - s, y); k.closePath();
    if (filled) { k.fillStyle = hexA(col, a); k.fill(); }
    k.strokeStyle = hexA(col, Math.min(1, a + 0.2));
    k.lineWidth = 1.2;
    k.stroke();
  }

  function label(x, y, text, color, size, bold) {
    k.font = `${bold ? 600 : 400} ${size}px "IBM Plex Sans", system-ui, sans-serif`;
    const w = k.measureText(text).width;
    k.fillStyle = 'rgba(7,9,20,0.72)';
    k.fillRect(x - 3, y - size + 1, w + 6, size + 5);
    k.fillStyle = color;
    k.fillText(text, x, y);
    return w;
  }

  function drawLabels() {
    // Year markers at the start of each loop.
    const yearStep = cam.dist < 11 ? 1 : cam.dist < 18 ? 2 : 5;
    k.font = '500 10px "IBM Plex Mono", ui-monospace, monospace';
    k.textAlign = 'center';
    for (let y = START; y <= GHOST; y++) {
      if ((y - START) % yearStep !== 0 && y !== END) continue;
      const p = project(helix(y, 0.62).p);
      if (!p || p[0] < -20 || p[0] > W + 20) continue;
      const near = Math.abs(y - cam.focus) < 0.6;
      k.fillStyle = y > END ? 'rgba(143,166,255,0.55)' : near ? '#f2c94c' : `rgba(160,168,210,${0.35 + 0.5 * fog(p[2])})`;
      k.fillText(String(y), p[0], p[1]);
    }
    k.textAlign = 'left';

    // Record labels, greedy placement without overlap.
    const zoomed = cam.dist < 12;
    const cands = [];
    for (const h of hitList) {
      const r = h.r;
      let pri = 0;
      if (r === state.selected) pri = 100;
      else if (r === state.hovered) pri = 90;
      else if (r.key) pri = 10 + (zoomed ? 5 : 0);
      if (zoomed && Math.abs(r.t - cam.focus) < 3) pri += 20 - Math.abs(r.t - cam.focus) * 4;
      if (state.query) pri += 15;
      if (pri <= 0) continue;
      if (pri < 90 && facing(r.tile) < -0.15) continue;
      cands.push({ r, pri });
    }
    cands.sort((a, b) => b.pri - a.pri);
    const boxes = [];
    const maxLabels = W < 500 ? 9 : 22;
    let count = 0;
    for (const { r, pri } of cands) {
      if (count >= maxLabels && pri < 90) break;
      const p = project(r.anchor);
      if (!p) continue;
      const strong = pri >= 90;
      const size = strong ? 13 : 11.5;
      k.font = `${strong ? 600 : 400} ${size}px "IBM Plex Sans", system-ui, sans-serif`;
      const text = r.title;
      const w = k.measureText(text).width + 14;
      const right = p[0] + w + 16 < W;
      const x = right ? p[0] + 14 : p[0] - 14 - w;
      const y = p[1] - 8;
      const box = [x - 4, y - size, x + w + 4, y + 6];
      if (!strong && (box[0] < 0 || box[2] > W || box[1] < 0 || box[3] > H)) continue;
      if (!strong && boxes.some((b) => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) continue;
      boxes.push(box);
      count++;
      const col = TH[r.th].color;
      k.strokeStyle = hexA(col, 0.6);
      k.lineWidth = 1;
      k.beginPath();
      k.moveTo(p[0], p[1]);
      k.lineTo(right ? x - 2 : x + w + 2, y - size / 3);
      k.stroke();
      k.fillStyle = col;
      k.beginPath();
      k.arc(x + 4, y - size / 3, 3, 0, TAU);
      k.fill();
      label(x + 11, y, text, strong ? '#ffffff' : '#dfe3f7', size, strong);
    }
  }

  // ---------- Timeline axis ----------
  const AX_PAD = 18;
  function axisX(t, w) { return AX_PAD + ((t - START) / (GHOST + 1 - START)) * (w - AX_PAD * 2); }
  function axisT(x, w) { return START + ((x - AX_PAD) / (w - AX_PAD * 2)) * (GHOST + 1 - START); }

  function drawAxis() {
    const w = axis.width / DPR, h = axis.height / DPR;
    a2.clearRect(0, 0, w, h);
    a2.fillStyle = '#0d1022';
    a2.fillRect(0, 0, w, h);
    const base = h - 22;
    // Forecast zone
    const gx = axisX(END + 1, w);
    a2.fillStyle = 'rgba(143,166,255,0.07)';
    a2.fillRect(gx, 0, w - gx, h);
    a2.fillStyle = 'rgba(143,166,255,0.6)';
    a2.font = '500 9px "IBM Plex Mono", monospace';
    a2.fillText('FORECASTS', gx + 4, 11);
    // Ticks
    a2.strokeStyle = '#242a4a';
    a2.beginPath();
    a2.moveTo(AX_PAD, base + 0.5);
    a2.lineTo(w - AX_PAD, base + 0.5);
    a2.stroke();
    const labelStep = w < 520 ? 10 : 5;
    a2.font = '10px "IBM Plex Mono", monospace';
    a2.textAlign = 'center';
    for (let y = START; y <= GHOST + 1; y++) {
      const x = axisX(y, w);
      const major = (y - START) % labelStep === 0 || y === END + 1;
      a2.strokeStyle = major ? '#5d6488' : '#242a4a';
      a2.beginPath();
      a2.moveTo(x + 0.5, base);
      a2.lineTo(x + 0.5, base + (major ? 6 : 3));
      a2.stroke();
      if (major && y <= GHOST && y !== END + 1) {
        a2.fillStyle = '#9097b8';
        a2.fillText(String(y), x, base + 17);
      }
    }
    a2.textAlign = 'left';
    // Record dots, stacked per year
    const stack = new Map();
    for (const r of ORDER) {
      const n = stack.get(r.y) || 0;
      stack.set(r.y, n + 1);
      const x = axisX(r.t, w);
      const y = base - 5 - n * 6;
      a2.fillStyle = hexA(TH[r.th].color, matches(r) ? (r === state.selected ? 1 : 0.85) : 0.12);
      a2.fillRect(x - 2, y - 2, 4, 4);
      if (r === state.selected) {
        a2.strokeStyle = '#fff';
        a2.strokeRect(x - 3.5, y - 3.5, 7, 7);
      }
    }
    // Forecast diamonds
    for (const fc of FORECASTS) {
      const col = OUTCOME_COLOR[fc.outcome];
      const pts = [fc.made + 0.5];
      if (fc.due) pts.push(fc.due + 0.5);
      for (const t of pts) {
        const x = axisX(t, w), y = 22;
        a2.beginPath();
        a2.moveTo(x, y - 3.5); a2.lineTo(x + 3.5, y); a2.lineTo(x, y + 3.5); a2.lineTo(x - 3.5, y); a2.closePath();
        a2.fillStyle = hexA(col, state.forecast === fc ? 1 : 0.55);
        a2.fill();
      }
    }
    // Focus handle
    const fx = axisX(cam.focus, w);
    a2.strokeStyle = '#f2c94c';
    a2.lineWidth = 1.5;
    a2.beginPath();
    a2.moveTo(fx, 4);
    a2.lineTo(fx, base);
    a2.stroke();
    a2.lineWidth = 1;
    a2.fillStyle = '#f2c94c';
    a2.beginPath();
    a2.moveTo(fx - 5, 2); a2.lineTo(fx + 5, 2); a2.lineTo(fx, 8); a2.closePath();
    a2.fill();
    axis.setAttribute('aria-valuenow', String(Math.round(cam.focus)));
  }

  // ---------- Status and readout ----------
  const elStatus = $('status');
  const elYear = $('readYear');
  const elSub = $('readSub');
  let lastStatus = '';
  function updateStatus() {
    const shown = RECORDS.filter(matches).length;
    const s = `${shown} of ${RECORDS.length} records · ${state.threads.size} of ${THREADS.length} threads · ${inView} in view · ${FORECASTS.length} forecasts`;
    if (s !== lastStatus) { elStatus.textContent = s; lastStatus = s; }
    const fy = Math.floor(cam.focus);
    const yr = cam.dist > 20 ? `${START}–${END}` : String(Math.min(fy, GHOST));
    if (elYear.textContent !== yr) elYear.textContent = yr;
    const subText = state.threads.size === THREADS.length
      ? (state.query ? `Matching “${state.query}”` : 'All threads')
      : [...state.threads].map((id) => TH[id].label).join(' · ') || 'No threads';
    if (elSub.textContent !== subText) elSub.textContent = subText;
  }

  // ---------- Animation loop ----------
  function step() {
    const idle = performance.now() - lastInteract > 5000;
    if (!reduceMotion && idle && !state.selected && !state.forecast && !document.hidden) {
      goal.yaw += 0.0007;
    }
    let moving = false;
    const ease = reduceMotion ? 1 : 0.11;
    for (const key of ['yaw', 'pitch', 'dist', 'focus', 'roll']) {
      const d = goal[key] - cam[key];
      if (Math.abs(d) > 1e-4) { cam[key] += d * ease; moving = true; } else cam[key] = goal[key];
    }
    if (moving || needsDraw) { draw(); needsDraw = false; }
    requestAnimationFrame(step);
  }

  // ---------- Picking ----------
  function inPoly(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function pick(x, y) {
    for (let i = hitList.length - 1; i >= 0; i--) {
      if (inPoly(x, y, hitList[i].pts)) return hitList[i].r;
    }
    let best = null, bd = 16;
    for (const h of hitList) {
      const c = h.pts;
      const mx = (c[0][0] + c[2][0]) / 2, my = (c[0][1] + c[2][1]) / 2;
      const d = Math.hypot(mx - x, my - y);
      if (d < bd) { bd = d; best = h.r; }
    }
    return best;
  }

  // Turn the spiral so a record's tile faces the camera.
  function faceRecord(r) {
    const ang = (r.t - START) * TAU - Math.PI / 2;
    const cp = Math.cos(goal.pitch);
    const want = Math.atan2(cp * Math.cos(goal.yaw), Math.sin(goal.pitch));
    let roll = want - ang;
    roll -= Math.round((roll - cam.roll) / TAU) * TAU;
    goal.roll = roll;
  }

  function selectRecord(r, opts = {}) {
    state.selected = r;
    state.forecast = null;
    if (r) {
      goal.focus = r.t;
      goal.dist = Math.min(goal.dist, W < 500 ? 9 : 11.5);
      faceRecord(r);
      if (opts.showDetail !== false) setTab('detail');
    }
    renderPanel();
    needsDraw = true;
  }

  function selectForecast(fc) {
    state.forecast = fc;
    state.selected = null;
    const end = fc.due ? Math.min(fc.due, GHOST) : fc.made;
    goal.focus = (fc.made + end) / 2 + 0.5;
    goal.dist = clamp(8 + (end - fc.made) * 0.75, 9, 24);
    renderPanel();
    needsDraw = true;
  }

  // ---------- Pointer input on the stage ----------
  const pointers = new Map();
  let drag = null;
  let pinch = null;

  ink.addEventListener('pointerdown', (e) => {
    ink.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
    lastInteract = performance.now();
    if (pointers.size === 1) {
      drag = { x: e.offsetX, y: e.offsetY, yaw: goal.yaw, pitch: goal.pitch, moved: false };
    } else if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      pinch = { d: Math.hypot(p1[0] - p2[0], p1[1] - p2[1]), dist: goal.dist };
      drag = null;
    }
  });
  ink.addEventListener('pointermove', (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (pinch && pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      const d = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]);
      goal.dist = clamp(pinch.dist * (pinch.d / Math.max(20, d)), 3.5, 40);
      lastInteract = performance.now();
      return;
    }
    if (drag) {
      const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; ink.classList.add('dragging'); }
      if (drag.moved) {
        goal.yaw = drag.yaw - dx * 0.006;
        goal.pitch = clamp(drag.pitch + dy * 0.005, -1.2, 1.3);
        lastInteract = performance.now();
      }
      return;
    }
    if (e.pointerType === 'mouse') {
      const r = pick(e.offsetX, e.offsetY);
      if (r !== state.hovered) {
        state.hovered = r;
        ink.classList.toggle('pointing', !!r);
        needsDraw = true;
      }
    }
  });
  function endPointer(e) {
    const wasTap = drag && !drag.moved && pointers.size === 1;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (wasTap && e.type === 'pointerup') {
      const r = pick(e.offsetX, e.offsetY);
      if (r) selectRecord(r);
    }
    if (pointers.size === 0) { drag = null; ink.classList.remove('dragging'); }
  }
  ink.addEventListener('pointerup', endPointer);
  ink.addEventListener('pointercancel', endPointer);
  ink.addEventListener('pointerleave', () => {
    if (state.hovered) { state.hovered = null; ink.classList.remove('pointing'); needsDraw = true; }
  });
  ink.addEventListener('wheel', (e) => {
    e.preventDefault();
    lastInteract = performance.now();
    if (e.shiftKey) {
      goal.focus = clamp(goal.focus + e.deltaY * 0.01, START, GHOST);
    } else {
      goal.dist = clamp(goal.dist * Math.exp(e.deltaY * 0.0012), 3.5, 40);
    }
  }, { passive: false });

  $('btnOverview').addEventListener('click', () => {
    Object.assign(goal, OVERVIEW, { roll: goal.roll - (goal.roll % TAU) });
    state.selected = null;
    state.forecast = null;
    lastInteract = performance.now();
    renderPanel();
    needsDraw = true;
  });
  $('btnIn').addEventListener('click', () => { goal.dist = clamp(goal.dist / 1.35, 3.5, 40); lastInteract = performance.now(); });
  $('btnOut').addEventListener('click', () => { goal.dist = clamp(goal.dist * 1.35, 3.5, 40); lastInteract = performance.now(); });

  // ---------- Axis input ----------
  let axisDrag = false;
  function axisSet(e) {
    const w = axis.width / DPR;
    goal.focus = clamp(axisT(e.offsetX, w), START, GHOST + 0.99);
    if (goal.dist > 12) goal.dist = 11;
    lastInteract = performance.now();
  }
  axis.addEventListener('pointerdown', (e) => { axis.setPointerCapture(e.pointerId); axisDrag = true; axisSet(e); });
  axis.addEventListener('pointermove', (e) => { if (axisDrag) axisSet(e); });
  axis.addEventListener('pointerup', () => { axisDrag = false; });
  axis.addEventListener('pointercancel', () => { axisDrag = false; });
  axis.addEventListener('keydown', (e) => {
    let d = 0;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = 1;
    if (e.key === 'PageDown') d = -5;
    if (e.key === 'PageUp') d = 5;
    if (!d) return;
    e.preventDefault();
    goal.focus = clamp(Math.round(goal.focus) + d, START, GHOST);
    if (goal.dist > 12) goal.dist = 11;
    lastInteract = performance.now();
  });

  // ---------- Threads ----------
  const elThreads = $('threads');
  function renderThreads() {
    elThreads.innerHTML = '';
    const all = document.createElement('button');
    all.type = 'button';
    all.className = 'chip all';
    all.textContent = state.threads.size === THREADS.length ? 'Show one thread: tap a chip' : 'Show all threads';
    all.addEventListener('click', () => {
      state.threads = new Set(THREADS.map((t) => t.id));
      renderThreads(); renderPanel(); needsDraw = true;
    });
    elThreads.appendChild(all);
    for (const t of THREADS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.style.setProperty('--c', t.color);
      b.setAttribute('aria-pressed', String(state.threads.has(t.id)));
      const n = RECORDS.filter((r) => r.th === t.id).length;
      b.innerHTML = `<i></i>${t.label} <b>${n}</b>`;
      b.addEventListener('click', () => {
        // First tap isolates a thread; later taps add or remove threads.
        if (state.threads.size === THREADS.length) state.threads = new Set([t.id]);
        else if (state.threads.has(t.id)) state.threads.delete(t.id);
        else state.threads.add(t.id);
        if (state.threads.size === 0) state.threads = new Set(THREADS.map((x) => x.id));
        renderThreads(); renderPanel(); needsDraw = true;
      });
      elThreads.appendChild(b);
    }
  }

  // ---------- Panel ----------
  const panes = { records: $('pane-records'), forecasts: $('pane-forecasts'), detail: $('pane-detail') };
  function setTab(tab) {
    state.tab = tab;
    for (const b of document.querySelectorAll('.tabs button')) {
      b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    }
    for (const [name, el] of Object.entries(panes)) el.hidden = name !== tab;
    renderPanel();
    needsDraw = true;
  }
  for (const b of document.querySelectorAll('.tabs button')) {
    b.addEventListener('click', () => setTab(b.dataset.tab));
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Dates read like a card expiry: MM/YY. Year-only records show the year.
  const shortDate = (r) => (r.m ? `${String(r.m).padStart(2, '0')}/${String(r.y).slice(2)}` : String(r.y));
  const longDate = (r) => (r.m ? `${MONTHS[r.m - 1]} ${r.y}` : `${r.y}`);

  function renderPanel() {
    if (state.tab === 'records') renderRecords();
    else if (state.tab === 'forecasts') renderForecasts();
    else renderDetail();
  }

  function renderRecords() {
    const list = ORDER.filter(matches);
    const el = panes.records;
    if (!list.length) {
      el.innerHTML = '<p class="empty">No records match. Clear the search or show all threads.</p>';
      return;
    }
    let html = `<div class="pane-head"><h2>Fifty years of wallets</h2><p>${list.length} records, oldest first</p></div>`;
    let year = null;
    for (const r of list) {
      if (r.y !== year) {
        if (year !== null) html += '</ul></div>';
        year = r.y;
        html += `<div class="year-group"><div class="year-label">${year}</div><ul class="list">`;
      }
      html += `<li><button type="button" class="row${state.selected === r ? ' sel' : ''}" data-id="${r.id}" style="--c:${TH[r.th].color}">
        <span class="d">${shortDate(r)}</span><span class="dot"></span><span class="t">${esc(r.title)}</span></button></li>`;
    }
    html += '</ul></div>';
    el.innerHTML = html;
    el.querySelectorAll('.row').forEach((b) => b.addEventListener('click', () => selectRecord(RECORDS[+b.dataset.id])));
  }

  function renderForecasts() {
    const el = panes.forecasts;
    const counts = {};
    for (const f of FORECASTS) counts[f.outcome] = (counts[f.outcome] || 0) + 1;
    let html = `<div class="pane-head"><h2>${FORECASTS.length} dated forecasts</h2><p>Said ${FORECASTS[0].made}–${FORECASTS[FORECASTS.length - 1].made} · checked Nov 2026</p></div>`;
    html += '<div class="fc-summary">' + Object.keys(OUTCOME).filter((o) => counts[o])
      .map((o) => `<span class="pill ${o}">${OUTCOME[o]} ${counts[o]}</span>`).join('') + '</div>';
    FORECASTS.forEach((f, i) => {
      html += `<button type="button" class="fc${state.forecast === f ? ' sel' : ''}" data-i="${i}">
        <span class="meta"><span>${f.made}${f.due ? ` → ${f.due}` : ''}</span><span class="pill ${f.outcome}">${OUTCOME[f.outcome]}</span></span>
        <span class="claim">“${esc(f.claim)}”</span>
        <span class="who">${esc(f.who)} · ${esc(f.where)}. ${esc(f.note)}</span>
      </button>`;
    });
    html += '<p class="note">Claims are short paraphrases. Follow the record sources and check the original wording before you quote them.</p>';
    el.innerHTML = html;
    el.querySelectorAll('.fc').forEach((b) => b.addEventListener('click', () => selectForecast(FORECASTS[+b.dataset.i])));
  }

  function renderDetail() {
    const el = panes.detail;
    const r = state.selected;
    if (!r) {
      el.innerHTML = '<div class="pane-head"><h2>No record selected</h2><p>Tap a tile on the spiral or a row in Records.</p></div>';
      return;
    }
    const t = TH[r.th];
    const idx = ORDER.indexOf(r);
    const prev = ORDER[idx - 1], next = ORDER[idx + 1];
    el.innerHTML = `<article class="detail" style="--c:${t.color}">
      <div class="eyebrow"><i></i>${esc(t.label)}</div>
      <h2>${esc(r.title)}</h2>
      <div class="when">${longDate(r)}${r.m ? ` · ${shortDate(r)}` : ''}</div>
      <p>${esc(r.text)}</p>
      <div class="src">${r.src.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}: ${esc(decodeURIComponent(s.url.split('/').pop()).replace(/_/g, ' '))}</a>`).join('')}</div>
      <div class="nav">
        <button type="button" data-go="${prev ? prev.id : ''}" ${prev ? '' : 'disabled'}>← ${prev ? esc(prev.title) : 'Start'}</button>
        <button type="button" data-go="${next ? next.id : ''}" ${next ? '' : 'disabled'}>${next ? esc(next.title) : 'End'} →</button>
      </div>
    </article>`;
    el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.go !== '') selectRecord(RECORDS[+b.dataset.go]);
    }));
  }

  // ---------- Search ----------
  const q = $('q');
  q.addEventListener('input', () => {
    state.query = q.value.trim().toLowerCase();
    if (state.tab === 'detail' && state.query) setTab('records');
    else renderPanel();
    needsDraw = true;
  });

  // ---------- Keyboard on the page ----------
  window.addEventListener('keydown', (e) => {
    if (e.target.closest('input, button, [tabindex]')) return;
    if (e.key === 'ArrowLeft') goal.focus = clamp(goal.focus - 1, START, GHOST);
    else if (e.key === 'ArrowRight') goal.focus = clamp(goal.focus + 1, START, GHOST);
    else if (e.key === '+' || e.key === '=') goal.dist = clamp(goal.dist / 1.35, 3.5, 40);
    else if (e.key === '-') goal.dist = clamp(goal.dist * 1.35, 3.5, 40);
    else if (e.key === 'Escape') selectRecord(null);
    else return;
    lastInteract = performance.now();
  });

  // ---------- Boot ----------
  new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { needsDraw = true; });
  resize();
  renderThreads();
  renderPanel();
  requestAnimationFrame(step);
})();
