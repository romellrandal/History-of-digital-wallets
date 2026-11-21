(() => {
'use strict';
const D = window.WALLET_DATA, TR = window.TREE;
const NS = 'http://www.w3.org/2000/svg';
const T0 = 1976, PRESENT = 2026.85, TEND = 2030.6, K = 21, TOP = 70;
const GROUND = TOP + (2031 - T0) * K;
const C = 760, WORLD_W = 1500, SPREAD = 1.2;
const SOIL_TOP = GROUND + 10, SOIL_BOT = GROUND + 225;
const WORLD_H = SOIL_BOT + 20;
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const yOf = t => GROUND - (t - T0) * K;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fan = t => 0.72 + 0.28 * clamp((t - T0) / 50, 0, 1.1);
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = id => document.getElementById(id);
function el(name, attrs, parent) {
  const e = document.createElementNS(NS, name);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const fmt = n => n.toFixed(1);

/* ---------------- model ---------------- */
const B = {};
TR.branches.forEach(b => { B[b.id] = Object.assign({}, b, { lane: C + (b.lane - 680) * SPREAD, end: b.end || PRESENT, members: [] }); });
Object.values(B).forEach(b => { b.parB = b.par ? B[b.par] : null; });
const ORDER = ['trunk', 'tap', 'phone', 'id', 'mm', 'web', 'apps', 'agents', 'qr', 'rails', 'dcash', 'btc', 'eth', 'stable', 'libra', 'cbdc'];

function own(b, t) {
  return C + (b.lane - C) * fan(t) + b.amp * (Math.sin(t * 0.55 + b.seed) + 0.45 * Math.sin(t * 1.7 + b.seed * 2.3));
}
function bx(b, t) {
  if (!b.parB) return own(b, t);
  if (t <= b.fork) return bx(b.parB, b.fork);
  const u = (t - b.fork) / b.T;
  const o = own(b, t);
  if (u >= 1) return o;
  const p = bx(b.parB, t), e = u * u * (3 - 2 * u);
  return p + (o - p) * e;
}
function bw(b, t) {
  const f = clamp((t - b.fork) / (PRESENT + 1 - b.fork), 0, 1);
  let w = Math.max(1.6, b.w0 * (1 - 0.55 * f));
  if (!b.parB && t - b.fork < 1.4) w *= 1 + (1.4 - (t - b.fork)) * 0.45;
  return w;
}

const nodes = [];
const byTitle = {};
D.records.forEach((r, i) => {
  const t = r.y + ((r.m || 6.5) - 0.5) / 12;
  const bid = TR.assign[r.title] || (r.th === 'rules' ? 'soil' : 'trunk');
  const n = { id: 'r' + i, no: i + 1, kind: bid === 'soil' ? 'soil' : 'rec', rec: r, t, b: bid === 'soil' ? null : B[bid],
    key: !!r.key, extinct: TR.extinct.includes(r.title), title: r.title };
  if (r.title === 'BankAmericard becomes Visa') { n.root = true; n.t = 1976.2; }
  nodes.push(n); byTitle[r.title] = n;
});
D.forecasts.forEach((f, i) => {
  const b = B[TR.forecastBranch[i]];
  const bud = f.due && f.outcome === 'pending';
  const n = { id: 'f' + i, no: 'F' + (i + 1), kind: bud ? 'bud' : 'seed', fc: f, b, key: false,
    title: f.who + (bud ? ': forecast' : ': prediction'), t: bud ? Math.max(f.due + 0.5, PRESENT + 0.45) : f.made + 0.62 };
  nodes.push(n);
});

// place leaves on branches, alternating sides
Object.values(B).forEach(b => {
  const ms = nodes.filter(n => n.b === b && n.kind !== 'bud').sort((a, z) => a.t - z.t);
  b.members = ms;
  let side = b.lane < C ? -1 : 1;
  const lastOnSide = { '-1': -99, '1': -99 };
  ms.forEach(n => {
    if (n.root) { n.side = 1; n.x = bx(b, n.t); n.y = yOf(n.t) - 4; n.bx = n.x; n.by = n.y; return; }
    side = -side;
    let L = bw(b, n.t) / 2 + 13;
    if (n.t - lastOnSide[side] < 1.05) L += 20;
    lastOnSide[side] = n.t;
    n.side = side;
    n.bx = bx(b, n.t); n.by = yOf(n.t);
    n.x = n.bx + side * L; n.y = n.by - L * 0.32;
  });
});
nodes.filter(n => n.kind === 'bud').forEach(n => {
  n.side = 1; n.x = own(n.b, n.t); n.y = yOf(n.t); n.bx = n.x; n.by = n.y;
});
// soil stones
const soilNodes = nodes.filter(n => n.kind === 'soil').sort((a, z) => a.t - z.t);
soilNodes.forEach((n, i) => {
  const info = TR.soilInfo[n.title] || [n.title, null];
  n.short = info[0]; n.feeds = info[1] ? B[info[1]] : null;
  n.x = 110 + (n.t - T0) / 50 * (WORLD_W - 230);
  n.y = SOIL_TOP + 62 + (i % 3) * 46 + (i % 2) * 6;
  n.side = 1;
});

/* ---------------- svg scaffolding ---------------- */
const svg = $('plate');
const defs = el('defs', null, svg);
defs.innerHTML = `
  <pattern id="stipple" width="14" height="14" patternUnits="userSpaceOnUse">
    <circle cx="2" cy="3" r=".8" fill="#d2b07c" opacity=".35"/><circle cx="9" cy="8" r=".6" fill="#d2b07c" opacity=".25"/>
    <circle cx="5" cy="12" r=".5" fill="#d2b07c" opacity=".3"/><circle cx="12" cy="1" r=".4" fill="#d2b07c" opacity=".3"/>
  </pattern>
  <radialGradient id="fruitShine" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
const world = el('g', { id: 'world' }, svg);
const gGrid = el('g', { class: 'grid' }, world);
const gSoil = el('g', { class: 'soil' }, world);
const gBr = el('g', { class: 'branches' }, world);
const gBuds = el('g', { class: 'buds' }, world);
const gHits = el('g', { class: 'hits' }, world);
const gBrLbl = el('g', { class: 'brlabels' }, world);
const gStalk = el('g', { class: 'stalks' }, world);
const gTrace = el('g', { class: 'trace' }, world);
const gNodes = el('g', { class: 'nodes' }, world);
const gLbl = el('g', { class: 'labels' }, world);
const gTop = el('g', { class: 'top' }, world);

/* grid, ruler, present line */
const rulerX = 58;
el('line', { x1: rulerX, x2: rulerX, y1: yOf(T0), y2: yOf(2031), class: 'ruler' }, gGrid);
const rulerLabels = [];
for (let yr = T0; yr <= 2031; yr++) {
  const big = yr % 5 === 0 || yr === T0;
  el('line', { x1: rulerX - (big ? 9 : 4), x2: rulerX, y1: yOf(yr), y2: yOf(yr), class: 'tick' }, gGrid);
  if (yr % 10 === 6) el('line', { x1: rulerX + 8, x2: WORLD_W - 10, y1: yOf(yr), y2: yOf(yr), class: 'decade' }, gGrid);
  if (big) rulerLabels.push(el('text', { x: rulerX - 12, y: yOf(yr), class: 'rlabel', 'text-anchor': 'end' }, gGrid));
  if (big) rulerLabels[rulerLabels.length - 1].textContent = yr;
}
const presentY = yOf(PRESENT);
el('rect', { x: rulerX, y: yOf(2031.2), width: WORLD_W - rulerX - 6, height: presentY - yOf(2031.2), class: 'future' }, gGrid);
el('line', { x1: rulerX, x2: WORLD_W - 6, y1: presentY, y2: presentY, class: 'present' }, gGrid);
const presentLbl = el('text', { x: WORLD_W - 12, y: presentY - 6, class: 'plabel', 'text-anchor': 'end' }, gGrid);
presentLbl.textContent = 'TODAY · NOV 2026';
const futureLbl = el('text', { x: WORLD_W - 12, y: yOf(2030.7), class: 'flabel', 'text-anchor': 'end' }, gGrid);
futureLbl.textContent = 'Conjectural growth: forecasts';

/* soil */
const soilPath = (() => {
  let d = `M0 ${GROUND}`;
  for (let x = 0; x <= WORLD_W; x += 20) d += ` L${x} ${GROUND + Math.sin(x * 0.05) * 2 + Math.sin(x * 0.013) * 3}`;
  return d + ` L${WORLD_W} ${SOIL_BOT} L0 ${SOIL_BOT} Z`;
})();
el('path', { d: soilPath, class: 'soil-bed' }, gSoil);
el('path', { d: soilPath, class: 'soil-dots' }, gSoil);
const soilHit = el('path', { d: soilPath, class: 'soil-hit', 'data-kind': 'branch', 'data-id': 'soil' }, gSoil);
soilHit.setAttribute('aria-hidden', 'true');
// strata lines
for (let k = 1; k <= 3; k++) {
  let d = '';
  for (let x = 0; x <= WORLD_W; x += 26) d += (x ? ' L' : 'M') + x + ' ' + (GROUND + k * 52 + Math.sin(x * 0.02 + k) * 5);
  el('path', { d, class: 'stratum' }, gSoil);
}
// roots
const rootEnds = [[-520, 150], [-380, 70], [-250, 175], [-130, 95], [-40, 190], [70, 120], [170, 185], [300, 80], [420, 160], [540, 100]];
rootEnds.forEach(([dx, dy], i) => {
  const x0 = C + dx * 0.04, y0 = GROUND - 2;
  const x1 = C + dx, y1 = GROUND + dy;
  const w = 7 - Math.abs(dx) / 120;
  const cx = C + dx * 0.25, cy = GROUND + dy * 0.9;
  el('path', { d: `M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`, class: 'root', 'stroke-width': Math.max(1.2, w) }, gSoil);
  el('path', { d: `M${x1} ${y1} q${dx > 0 ? 18 : -18} ${8 + i % 3 * 6} ${dx > 0 ? 34 : -34} ${2 + i % 4 * 5}`, class: 'root fine' }, gSoil);
});
const soilTitle = el('text', { x: 24, y: SOIL_BOT - 14, class: 'soil-title' }, gSoil);
soilTitle.innerHTML = '<tspan class="lat">Humus legum</tspan><tspan dx="8">· the soil: rules &amp; standards, laid down 1976 → 2025</tspan>';
let feedLine;

/* branches */
Object.values(B).forEach(b => {
  const g = el('g', { class: 'branch', 'data-b': b.id, style: `--pig:${b.pig}` }, gBr);
  b.gFill = el('path', { class: 'br-fill' }, g);
  b.gHatch = el('path', { class: 'br-hatch' }, g);
  b.gInk2 = el('path', { class: 'br-ink br-ink2', transform: 'translate(.9 .7)' }, g);
  b.gInk = el('path', { class: 'br-ink' }, g);
  b.g = g;
  b.hit = el('path', { class: 'br-hit', 'data-kind': 'branch', 'data-id': b.id, tabindex: '-1' }, gHits);
  if (b.extinct) b.dagger = el('text', { class: 'dagger', 'text-anchor': 'middle' }, g);
  // label
  b.lbl = el('text', { class: 'brlbl', 'data-kind': 'branch', 'data-id': b.id, style: `--pig:${b.pig}` }, gBrLbl);
  b.lblL = el('tspan', { class: 'lat' }, b.lbl); b.lblL.textContent = b.latin + (b.extinct ? ' †' : '');
  b.lblC = el('tspan', { class: 'com' }, b.lbl); b.lblC.textContent = (b.short || b.common).toUpperCase() + (b.cousin ? ' (COUSIN)' : '');
});

function branchGeom(b, tEnd, taper) {
  const pts = [];
  for (let t = b.fork; t < tEnd; t += 0.2) pts.push(t);
  pts.push(tEnd);
  const L = [], R = [];
  let hatch = '';
  pts.forEach((t, i) => {
    const x = bx(b, t), y = yOf(t);
    const xa = bx(b, t - 0.06), xb = bx(b, t + 0.06);
    let tx = xb - xa, ty = -0.12 * K; const len = Math.hypot(tx, ty); tx /= len; ty /= len;
    const nx = -ty, ny = tx;
    let w = bw(b, t) / 2;
    const rem = tEnd - t;
    if (taper && rem < 0.9) w *= Math.max(0.1, rem / 0.9);
    const j = 0.45 * Math.sin(i * 2.1 + b.seed * 3);
    L.push([x + nx * (w + j), y + ny * (w + j)]);
    R.push([x - nx * (w - j), y - ny * (w - j)]);
    if (i % 3 === 1 && w > 2.2) {
      const hx = x - nx * w, hy = y - ny * w;
      const hl = Math.min(w * 0.9, 7);
      hatch += `M${fmt(hx)} ${fmt(hy)}l${fmt(nx * hl + 1.5)} ${fmt(ny * hl - 2.5)}`;
    }
  });
  const d = 'M' + L.map(p => fmt(p[0]) + ' ' + fmt(p[1])).join('L') + 'L' + R.reverse().map(p => fmt(p[0]) + ' ' + fmt(p[1])).join('L') + 'Z';
  return { d, hatch };
}
function centerLine(b, t1, t2, useOwn) {
  let d = '';
  const n = Math.max(2, Math.ceil((t2 - t1) / 0.2));
  for (let i = 0; i <= n; i++) {
    const t = t1 + (t2 - t1) * i / n;
    d += (i ? 'L' : 'M') + fmt(useOwn ? own(b, t) : bx(b, t)) + ' ' + fmt(yOf(t));
  }
  return d;
}

/* buds (dashed forecast growth) */
nodes.filter(n => n.kind === 'bud').forEach(n => {
  n.ext = el('path', { class: 'bud-ext', style: `--pig:${n.b.pig}` }, gBuds);
});

/* nodes */
const leafD = 'M0 0C4 -5.2 11 -5.6 16 0C11 5.6 4 5.2 0 0Z';
nodes.forEach(n => {
  const pig = n.b ? n.b.pig : TR.soil.pig;
  const g = el('g', { class: `node k-${n.kind}${n.key ? ' key' : ''}${n.extinct ? ' extinct' : ''}${n.root ? ' root' : ''}`,
    'data-kind': 'node', 'data-id': n.id, 'data-b': n.b ? n.b.id : 'soil', style: `--pig:${pig}`, tabindex: '0', role: 'button',
    'aria-label': labelFor(n) }, gNodes);
  n.g = g;
  const inner = el('g', { class: 'inner' }, g);
  n.inner = inner;
  if (n.kind !== 'soil' && n.kind !== 'bud' && !n.root) {
    n.stalk = el('path', { class: 'stalk', 'data-b': n.b.id, d: `M${fmt(n.bx)} ${fmt(n.by)}Q${fmt((n.bx + n.x) / 2)} ${fmt(n.by - 1)} ${fmt(n.x)} ${fmt(n.y)}`, style: `--pig:${pig}` }, gStalk);
  }
  if (n.root) {
    el('circle', { r: 21, class: 'root-ring' }, inner);
    el('circle', { r: 14, class: 'fruit' }, inner);
    el('circle', { r: 14, fill: 'url(#fruitShine)' }, inner);
    el('circle', { r: 4, class: 'root-core' }, inner);
  } else if (n.kind === 'soil') {
    let d = '';
    for (let a = 0; a < 9; a++) {
      const ang = a / 9 * Math.PI * 2, r = 8 + Math.sin(a * 2.7 + n.t) * 2.2;
      d += (a ? 'L' : 'M') + fmt(Math.cos(ang) * r * 1.25) + ' ' + fmt(Math.sin(ang) * r * 0.85);
    }
    el('path', { d: d + 'Z', class: 'stone' }, inner);
    el('path', { d: 'M-5 -1q3 -3 7 -1', class: 'stone-mark' }, inner);
  } else if (n.kind === 'bud') {
    el('path', { d: 'M0 0C-8 -6 -7 -18 0 -25C7 -18 8 -6 0 0Z', class: 'bud' }, inner);
    el('path', { d: 'M0 -2V-20', class: 'bud-vein' }, inner);
  } else if (n.kind === 'seed') {
    el('ellipse', { rx: 5.5, ry: 7.5, class: 'seed', transform: `rotate(${n.side * 25})` }, inner);
    el('circle', { r: 1.6, class: 'seed-dot' }, inner);
  } else if (n.key) {
    el('circle', { r: 7, class: 'fruit' }, inner);
    el('circle', { r: 7, fill: 'url(#fruitShine)' }, inner);
  } else {
    const rot = n.side > 0 ? -28 : 208;
    el('path', { d: leafD, class: 'leaf', transform: `rotate(${rot})` }, inner);
    el('path', { d: 'M1 0H15', class: 'midrib', transform: `rotate(${rot})` }, inner);
  }
  if (n.extinct) { const dg = el('text', { class: 'dagger', x: n.side * 11, y: -7, 'text-anchor': 'middle' }, inner); dg.textContent = '†'; }
  el('circle', { r: 13, class: 'hit' }, inner);
  // label
  const lt = el('text', { class: `lbl${n.key || n.root ? ' key' : ''} k-${n.kind}`, 'data-for': n.id }, gLbl);
  const yrT = el('tspan', { class: 'yr' }, lt);
  yrT.textContent = n.kind === 'bud' ? 'due ' + n.fc.due : n.kind === 'seed' ? n.fc.made : String(n.rec.y);
  const tt = el('tspan', { dx: '0.4em' }, lt);
  tt.textContent = n.root ? 'ROOT · BankAmericard becomes Visa' : n.kind === 'soil' ? n.short : n.title;
  n.lbl = lt;
});
function labelFor(n) {
  if (n.kind === 'bud') return `Forecast by ${n.fc.who}, due ${n.fc.due}`;
  if (n.kind === 'seed') return `Prediction by ${n.fc.who}, ${n.fc.made}`;
  return `${n.rec.y}: ${n.title}`;
}
feedLine = el('path', { class: 'feedline', d: '' }, gTop);
const selRing = el('circle', { class: 'selring', r: 16 }, gTop);
selRing.style.display = 'none';
const growLine = el('line', { class: 'growline', x1: rulerX, x2: WORLD_W - 6 }, gTop);
const growTxt = el('text', { class: 'growtxt', x: rulerX + 8 }, gTop);
const tracePath = el('path', { class: 'trace-path' }, gTrace);
const traceGlow = el('path', { class: 'trace-glow' }, gTrace);
gTrace.insertBefore(traceGlow, tracePath);
const sap = el('circle', { class: 'sap', r: 5 }, gTrace);
sap.style.display = 'none';

/* ---------------- time ---------------- */
let now = TEND;
const visible = new Set();
function render(popping) {
  Object.values(B).forEach(b => {
    if (now <= b.fork + 0.02) { b.g.style.display = 'none'; b.hit.style.display = 'none'; b.tip = null; return; }
    b.g.style.display = ''; b.hit.style.display = '';
    const tEnd = Math.min(now, b.end);
    const taper = !(b.cont && now >= b.end);
    const { d, hatch } = branchGeom(b, tEnd, taper);
    b.gFill.setAttribute('d', d); b.gInk.setAttribute('d', d); b.gInk2.setAttribute('d', d); b.gHatch.setAttribute('d', hatch);
    b.hit.setAttribute('d', centerLine(b, b.fork + (b.parB ? 0.6 : 0), tEnd));
    b.tip = tEnd;
    if (b.dagger) {
      b.dagger.style.display = now >= b.end ? '' : 'none';
      b.dagger.setAttribute('x', fmt(bx(b, b.end) + 1)); b.dagger.setAttribute('y', fmt(yOf(b.end) - 6));
      b.dagger.textContent = '†';
    }
  });
  nodes.forEach(n => {
    let show = now >= n.t - 0.02;
    if (n.kind === 'bud') {
      const t2 = Math.min(now, n.t);
      if (now > PRESENT) { n.ext.style.display = ''; n.ext.setAttribute('d', centerLine(n.b, PRESENT - 0.15, t2, true)); }
      else n.ext.style.display = 'none';
    }
    if (show !== visible.has(n.id)) {
      n.g.style.display = show ? '' : 'none';
      if (n.stalk) n.stalk.style.display = show ? '' : 'none';
      if (show) {
        visible.add(n.id);
        if (popping && !reduce) n.g.classList.add('pop');
        if (popping) pluck(n);
      } else { visible.delete(n.id); n.g.classList.remove('pop'); }
    }
  });
  // grow line
  const growing = now < TEND - 0.01;
  growLine.style.display = growTxt.style.display = growing ? '' : 'none';
  if (growing) {
    const y = yOf(now);
    growLine.setAttribute('y1', y); growLine.setAttribute('y2', y);
    growTxt.setAttribute('y', y - 5); growTxt.textContent = Math.floor(now);
  }
  const yr = Math.min(2026, Math.floor(now));
  $('yearNum').textContent = now > PRESENT ? (now >= TEND - 0.01 ? '2026' : Math.floor(now)) : yr;
  $('yearSub').textContent = now >= TEND - 0.01 ? 'today + forecasts' : now > PRESENT ? 'forecasts' : now >= 2026 ? 'today' : 'growing';
  $('slider').value = now;
  scheduleLabels();
}

/* ---------------- view (pan / zoom) ---------------- */
const stage = $('stage');
const view = { s: 0.5, tx: 0, ty: 0 };
let fitS = 0.5;
function isPhone() { return window.innerWidth < 900; }
function stageBox() {
  const r = stage.getBoundingClientRect();
  let bottomPad = 0;
  if (isPhone()) {
    // use the sheet's target height, not its mid-transition height
    const tb = $('timebar').getBoundingClientRect();
    const open = $('panel').classList.contains('open') && !document.body.classList.contains('listmode');
    const h = open ? Math.min(window.innerHeight * 0.58, window.innerHeight - 54 - tb.height - 40) : 132;
    bottomPad = Math.max(0, r.bottom - (tb.top - h));
  }
  return { w: r.width, h: r.height, bottomPad, left: r.left, top: r.top };
}
function fitRect(x0, y0, x1, y1, maxS) {
  const sb = stageBox();
  const pad = isPhone() ? 10 : 24;
  const aw = sb.w - pad * 2, ah = sb.h - sb.bottomPad - pad * 2 - (isPhone() ? 0 : 10);
  const s = Math.min(aw / (x1 - x0), ah / (y1 - y0), maxS || 99);
  return { s, tx: pad + (aw - (x1 - x0) * s) / 2 - x0 * s, ty: pad + (ah - (y1 - y0) * s) / 2 - y0 * s };
}
function fitAll(animate) {
  const v = fitRect(0, yOf(TEND + 0.4), WORLD_W, WORLD_H);
  fitS = v.s;
  setView(v, animate);
}
function clampView() {
  const sb = stageBox();
  view.s = clamp(view.s, fitS * 0.7, 5);
  const ww = WORLD_W * view.s, wh = WORLD_H * view.s;
  view.tx = clamp(view.tx, Math.min(sb.w * 0.35 - ww, (sb.w - ww) / 2), Math.max(sb.w * 0.65, (sb.w - ww) / 2));
  view.ty = clamp(view.ty, Math.min(sb.h * 0.35 - wh, (sb.h - wh) / 2), Math.max(sb.h * 0.65, (sb.h - wh) / 2));
}
let lastZ = -1;
function applyView() {
  clampView();
  world.setAttribute('transform', `translate(${view.tx.toFixed(2)} ${view.ty.toFixed(2)}) scale(${view.s.toFixed(4)})`);
  const z = clamp(0.62 / view.s, 1, 2.4);
  if (Math.abs(z - lastZ) > 0.01) {
    lastZ = z;
    nodes.forEach(n => n.g.setAttribute('transform', `translate(${fmt(n.x)} ${fmt(n.y)}) scale(${z.toFixed(3)})`));
  }
  svg.style.setProperty('--s', view.s);
  const rf = Math.min(24, 11 / view.s);
  rulerLabels.forEach(t => t.setAttribute('font-size', rf));
  presentLbl.setAttribute('font-size', Math.min(24, 10.5 / view.s));
  futureLbl.setAttribute('font-size', Math.min(26, 12 / view.s));
  soilTitle.setAttribute('font-size', Math.min(24, 11.5 / view.s));
  growTxt.setAttribute('font-size', Math.min(30, 13 / view.s));
  Object.values(B).forEach(b => b.hit.setAttribute('stroke-width', Math.max(14, 22 / view.s)));
  if (selected) placeSel();
  scheduleLabels();
}
let tween = null;
function setView(v, animate) {
  if (!animate || reduce) { Object.assign(view, v); applyView(); return; }
  const from = Object.assign({}, view), t0 = performance.now(), dur = 650;
  if (tween) cancelAnimationFrame(tween);
  const step = ts => {
    const u = clamp((ts - t0) / dur, 0, 1), e = 1 - Math.pow(1 - u, 3);
    view.s = from.s + (v.s - from.s) * e; view.tx = from.tx + (v.tx - from.tx) * e; view.ty = from.ty + (v.ty - from.ty) * e;
    applyView();
    if (u < 1) tween = requestAnimationFrame(step); else tween = null;
  };
  tween = requestAnimationFrame(step);
}
function zoomAt(cx, cy, f) {
  const sb = stageBox();
  const px = cx - sb.left, py = cy - sb.top;
  const ns = clamp(view.s * f, fitS * 0.7, 5);
  const wx = (px - view.tx) / view.s, wy = (py - view.ty) / view.s;
  view.s = ns; view.tx = px - wx * ns; view.ty = py - wy * ns;
  applyView();
}

/* labels: greedy placement so nothing overlaps */
const mctx = document.createElement('canvas').getContext('2d');
const widthCache = new Map();
function textW(str, font) {
  const k = font + '|' + str;
  if (!widthCache.has(k)) { mctx.font = font; widthCache.set(k, mctx.measureText(str).width); }
  return widthCache.get(k);
}
let labelQueued = false;
function scheduleLabels() {
  if (labelQueued) return;
  labelQueued = true;
  requestAnimationFrame(() => { labelQueued = false; layoutLabels(); });
}
function overlaps(a, list) {
  for (const b of list) if (a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0) return true;
  return false;
}
function layoutLabels() {
  const s = view.s, placed = [];
  const z = clamp(0.62 / s, 1, 2.4);
  // branch labels first (vertical along the stem when there is room)
  const LF = 11.5, CF = 9.5;
  ORDER.map(id => B[id]).forEach(b => {
    if (!b.tip) { b.lbl.style.display = 'none'; return; }
    const wl = textW(b.lblL.textContent, `italic ${LF}px "IM Fell English", Georgia, serif`);
    const wc = textW(b.lblC.textContent, `${CF}px "IM Fell English SC", Georgia, serif`) * 1.08;
    const len = Math.max(wl, wc) / s;
    const tA = b.parB ? b.fork + b.T + 0.4 : 1977.6;
    const tB = tA + len / K + 0.3;
    const lineH = (LF + 2) / s;
    const fs = LF / s;
    b.lbl.style.display = '';
    b.lbl.setAttribute('font-size', fs.toFixed(2));
    b.lblC.setAttribute('font-size', (CF / s).toFixed(2));
    if (tB < b.tip - 0.6) {
      const tm = (tA + tB) / 2;
      const off = bw(b, tm) / 2 + 4 / s;
      const outer = b.lane < C ? -1 : 1;
      const x = bx(b, tm) - outer * 0 + (outer > 0 ? off + lineH * 0.85 : -off - lineH * 1.05);
      const y = yOf(tA);
      b.lbl.setAttribute('transform', `translate(${fmt(x)} ${fmt(y)}) rotate(-90)`);
      b.lbl.removeAttribute('text-anchor');
      b.lblL.setAttribute('x', 0); b.lblL.setAttribute('y', 0);
      b.lblC.setAttribute('x', 0); b.lblC.setAttribute('y', (lineH).toFixed(2));
      const box = { x0: x - lineH * 1.0, x1: x + lineH * 1.3, y0: y - len, y1: y };
      placed.push(box);
    } else {
      const x = bx(b, b.tip), y = yOf(b.tip) - 12 / s - lineH;
      b.lbl.setAttribute('transform', `translate(${fmt(x)} ${fmt(y)})`);
      b.lbl.setAttribute('text-anchor', 'middle');
      b.lblL.setAttribute('x', 0); b.lblL.setAttribute('y', 0);
      b.lblC.setAttribute('x', 0); b.lblC.setAttribute('y', lineH.toFixed(2));
      const box = { x0: x - len / 2, x1: x + len / 2, y0: y - fs, y1: y + lineH + 2 / s };
      if (overlaps(box, placed)) b.lbl.style.display = 'none'; else placed.push(box);
    }
  });
  // node labels
  const fs = 12 / s, yfs = 10.5 / s;
  const cand = nodes.filter(n => visible.has(n.id)).sort((a, b2) => (pri(b2) - pri(a)) || (b2.t - a.t));
  const hide = new Set(nodes.map(n => n.id));
  const fontT = `12px Spectral, Georgia, serif`, fontY = `10.5px "Courier Prime", monospace`;
  cand.forEach(n => {
    const title = n.lbl.lastChild.textContent, yr = n.lbl.firstChild.textContent;
    const w = (textW(title, n.key ? `600 ${fontT}` : fontT) + textW(yr, fontY) + 6) / s;
    const r = (n.root ? 22 : n.kind === 'bud' ? 9 : 9) * z;
    const sides = n.kind === 'soil' || n.root ? [0] : [n.side, -n.side];
    for (const sd of sides) {
      let x0, x1, y0, y1, ax, anchor;
      if (sd === 0) {
        x0 = n.x - w / 2; x1 = n.x + w / 2; y0 = n.y + r + 2 / s; y1 = y0 + fs * 1.15; ax = n.x; anchor = 'middle';
      } else {
        const by = n.kind === 'bud' ? n.y - 14 * z : n.y;
        ax = n.x + sd * (r + 3 / s);
        x0 = sd > 0 ? ax : ax - w; x1 = sd > 0 ? ax + w : ax; y0 = by - fs * 0.62; y1 = by + fs * 0.5; anchor = sd > 0 ? 'start' : 'end';
      }
      const box = { x0, x1, y0, y1 };
      if (!overlaps(box, placed) && x0 > rulerX && x1 < WORLD_W + 40) {
        placed.push(box);
        hide.delete(n.id);
        n.lbl.setAttribute('x', fmt(ax)); n.lbl.setAttribute('y', fmt(sd === 0 ? y0 + fs * 0.85 : (y0 + y1) / 2 + fs * 0.33));
        n.lbl.setAttribute('text-anchor', anchor);
        n.lbl.setAttribute('font-size', fs.toFixed(2));
        n.lbl.firstChild.setAttribute('font-size', yfs.toFixed(2));
        break;
      }
    }
    // dots themselves are obstacles for later labels
    placed.push({ x0: n.x - 6 * z, x1: n.x + 6 * z, y0: n.y - 6 * z, y1: n.y + 6 * z });
  });
  nodes.forEach(n => { n.lbl.style.display = hide.has(n.id) ? 'none' : ''; });
}
function pri(n) {
  if (n.root) return 10;
  if (selected === n) return 9;
  if (n.kind === 'bud') return 6;
  if (n.key) return 5;
  if (n.kind === 'soil') return 2;
  if (n.kind === 'seed') return 1;
  return 3;
}

/* ---------------- pointer input ---------------- */
const ptrs = new Map();
let gesture = null;
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
svg.addEventListener('pointerdown', e => {
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  hideTip();
  if (ptrs.size === 1) gesture = { type: 'tap', sx: e.clientX, sy: e.clientY, tx: view.tx, ty: view.ty, target: e.target, id: e.pointerId };
  else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    gesture = { type: 'pinch', d0: Math.max(10, dist(a, b)), s0: view.s, c0: mid(a, b), tx: view.tx, ty: view.ty };
    for (const id of ptrs.keys()) { try { svg.setPointerCapture(id); } catch (_) {} }
  }
});
svg.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse') hover(e); return; }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!gesture) return;
  if (gesture.type === 'tap' || gesture.type === 'pan') {
    const dx = e.clientX - gesture.sx, dy = e.clientY - gesture.sy;
    if (gesture.type === 'tap' && Math.hypot(dx, dy) > 6) {
      gesture.type = 'pan'; svg.classList.add('grabbing');
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    }
    if (gesture.type === 'pan') { view.tx = gesture.tx + dx; view.ty = gesture.ty + dy; applyView(); }
  } else if (gesture.type === 'pinch' && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()];
    const sb = stageBox();
    const ns = clamp(gesture.s0 * dist(a, b) / gesture.d0, fitS * 0.7, 5);
    const c = mid(a, b);
    const wx = (gesture.c0.x - sb.left - gesture.tx) / gesture.s0, wy = (gesture.c0.y - sb.top - gesture.ty) / gesture.s0;
    view.s = ns; view.tx = c.x - sb.left - wx * ns; view.ty = c.y - sb.top - wy * ns;
    applyView();
  }
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return;
  const wasTap = gesture && gesture.type === 'tap' && ptrs.size === 1;
  ptrs.delete(e.pointerId);
  if (wasTap && e.type === 'pointerup') handleTap(gesture.target);
  if (ptrs.size === 0) { gesture = null; svg.classList.remove('grabbing'); }
  else if (ptrs.size === 1 && gesture && gesture.type === 'pinch') {
    const [p] = [...ptrs.values()];
    gesture = { type: 'pan', sx: p.x, sy: p.y, tx: view.tx, ty: view.ty };
  }
}
svg.addEventListener('pointerup', endPtr);
svg.addEventListener('pointercancel', endPtr);
svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideTip(); });
svg.addEventListener('wheel', e => {
  e.preventDefault();
  const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
  zoomAt(e.clientX, e.clientY, f);
}, { passive: false });
svg.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const t = e.target.closest && e.target.closest('[data-kind]');
  if (t) { e.preventDefault(); handleTap(t); }
});
svg.addEventListener('focusin', e => {
  const t = e.target.closest && e.target.closest('[data-kind="node"]');
  if (!t) return;
  const n = nodeById[t.getAttribute('data-id')];
  if (n) ensureVisible(n);
});
$('zIn').onclick = () => { const sb = stageBox(); zoomAt(sb.left + sb.w / 2, sb.top + (sb.h - sb.bottomPad) / 2, 1.45); };
$('zOut').onclick = () => { const sb = stageBox(); zoomAt(sb.left + sb.w / 2, sb.top + (sb.h - sb.bottomPad) / 2, 1 / 1.45); };
$('zFit').onclick = () => fitAll(true);

const nodeById = {};
nodes.forEach(n => { nodeById[n.id] = n; });
function handleTap(target) {
  const t = target && target.closest && target.closest('[data-kind]');
  if (!t) return;
  const kind = t.getAttribute('data-kind'), id = t.getAttribute('data-id');
  if (kind === 'node') openNode(nodeById[id]);
  else if (kind === 'branch') openBranch(id);
}
// hover tooltip (mouse only)
const tip = $('tip');
function hover(e) {
  const t = e.target.closest && e.target.closest('[data-kind]');
  if (!t) { hideTip(); return; }
  const kind = t.getAttribute('data-kind'), id = t.getAttribute('data-id');
  let html;
  if (kind === 'node') { const n = nodeById[id]; html = `<b>${esc(n.kind === 'soil' ? n.title : n.kind === 'bud' || n.kind === 'seed' ? n.fc.who + ' predicts' : n.title)}</b><span>${n.kind === 'bud' ? 'due ' + n.fc.due : n.kind === 'seed' ? n.fc.made : esc(dateOf(n.rec))}</span>`; }
  else { const b = id === 'soil' ? TR.soil : B[id]; html = `<i>${esc(b.latin)}</i><b>${esc(b.common)}</b><span>tap for the branch story</span>`; }
  const sb = stageBox();
  tip.innerHTML = html; tip.hidden = false;
  const x = clamp(e.clientX - sb.left + 14, 6, sb.w - 230), y = clamp(e.clientY - sb.top + 14, 6, sb.h - 70);
  tip.style.transform = `translate(${x}px, ${y}px)`;
}
function hideTip() { tip.hidden = true; }

/* ---------------- panel ---------------- */
const panel = $('panel'), body = $('panelBody');
let selected = null, mode = 'intro';
function setSheet(open) {
  panel.classList.toggle('open', open); panel.classList.toggle('peek', !open);
  $('sheetHandle').setAttribute('aria-expanded', String(open));
  $('sheetHandle').setAttribute('aria-label', open ? 'Collapse field notes' : 'Expand field notes');
}
$('sheetHandle').onclick = () => setSheet(!panel.classList.contains('open'));
function show(html, opts) {
  if (!playing) note.hidden = true;
  body.innerHTML = html;
  body.scrollTop = 0;
  if (isPhone() && !(opts && opts.keepSheet)) setSheet(true);
  wirePanel();
}
function dateOf(r) { return r.m ? `${MONTHS[r.m - 1]} ${r.y}` : String(r.y); }
function srcLinks(src) {
  return src.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}: ${esc(decodeURIComponent(s.url.split('/wiki/')[1] || s.url).replace(/_/g, ' '))} <span aria-hidden="true">↗</span></a>`).join('');
}
function glossFor(text, max) {
  const out = [];
  for (const [term, re, def] of TR.glossary) {
    if (re.test(text) && !out.some(o => o[0] === term)) out.push([term, def]);
    if (out.length >= (max || 3)) break;
  }
  if (!out.length) return '';
  return `<div class="gloss"><h4>Words to know</h4><dl>${out.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></div>`;
}
const backBtn = `<button class="back" data-act="intro" type="button">← Plate notes</button>`;
function legendSVG(kind) {
  const m = {
    fruit: '<circle cx="12" cy="12" r="6.5" fill="#f0c35a" stroke="#efe7cf"/>',
    leaf: '<g transform="translate(4 14) rotate(-25)"><path d="' + leafD + '" fill="#cfa6e3" stroke="#efe7cf" stroke-width=".7"/></g>',
    dagger: '<g transform="translate(2 14) rotate(-25)"><path d="' + leafD + '" fill="#8b8f80" stroke="#efe7cf" stroke-width=".7"/></g><text x="17" y="10" fill="#efe7cf" font-size="11">†</text>',
    seed: '<ellipse cx="12" cy="12" rx="5" ry="7" fill="none" stroke="#e3d9a6" stroke-dasharray="2 2"/><circle cx="12" cy="12" r="1.6" fill="#e3d9a6"/>',
    bud: '<path d="M12 21C5 16 6 6 12 1C18 6 19 16 12 21Z" fill="rgba(245,181,106,.15)" stroke="#f5b56a" stroke-dasharray="2.4 2"/>',
    stone: '<path d="M3 12L7 6L15 5L21 10L18 17L9 18Z" fill="#4c3b28" stroke="#d2b07c"/>',
    branch: '<path d="M2 21C8 15 10 9 12 2" stroke="#efe7cf" stroke-width="3" fill="none"/>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${m[kind]}</svg>`;
}
function introHTML() {
  return `
  <div class="intro">
    <p class="kicker">Plate I · a natural history of paying</p>
    <h2>Every wallet has ancestors.</h2>
    <p class="lede">Fifty years of digital wallets, drawn as one family tree.</p>
    <div class="cta">
      <button class="pill gold" data-act="play" type="button">▶ Grow it from 1976</button>
      <button class="pill" data-act="trace" type="button">Trace a wallet’s ancestry</button>
    </div>
    <p>The tree grows from a single root. In 1976, BankAmericard took a new name: Visa. The card did not hold money. It held a number that <em>pointed</em> to your account at a bank.</p>
    <p>Each branch is a new idea that grew out of an older one. Read it from the roots (1976) up to today (2026). Tap any dot for its story and source. Tap a branch to see what it inherited from its parent.</p>
    <h3>Six big ideas to find on the tree</h3>
    <ol class="ideas">${TR.ideas.map(i => `<li><button type="button" data-idea="${i.n}"><span class="inum">${i.n}</span><span><b>${esc(i.title)}</b><small>${esc(i.years)}</small></span></button></li>`).join('')}</ol>
    <h3>How to read the plate</h3>
    <ul class="legend">
      <li>${legendSVG('branch')}<span><b>Branch</b> a lineage. Tap it to see what it inherited.</span></li>
      <li>${legendSVG('fruit')}<span><b>Fruit</b> a turning point</span></li>
      <li>${legendSVG('leaf')}<span><b>Leaf</b> a dated moment</span></li>
      <li>${legendSVG('dagger')}<span><b>†</b> it died out or collapsed</span></li>
      <li>${legendSVG('seed')}<span><b>Seed</b> a prediction someone made</span></li>
      <li>${legendSVG('bud')}<span><b>Dashed bud</b> a prediction still waiting, above “today”</span></li>
      <li>${legendSVG('stone')}<span><b>Stone</b> a rule or standard in the soil</span></li>
    </ul>
    <p class="fine">84 dated moments and 8 predictions, each linked to its source. The tree shape is our reading of how ideas passed down; real history is messier. The explanations simplify how payments work.</p>
  </div>`;
}
function openIntro() {
  mode = 'intro'; clearSelection(); clearDim();
  show(introHTML(), { keepSheet: true });
}
function wirePanel() {
  body.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
    const a = b.getAttribute('data-act');
    if (a === 'intro') { openIntro(); if (isPhone()) setSheet(false); }
    else if (a === 'play') { if (isPhone()) setSheet(false); startPlay(true); }
    else if (a === 'trace') openTracePicker();
    else if (a === 'clear-trace') { clearTrace(); openTracePicker(); }
  }));
  body.querySelectorAll('[data-node]').forEach(b => b.addEventListener('click', () => {
    const n = nodeById[b.getAttribute('data-node')];
    if (n) { openNode(n); ensureVisible(n); }
  }));
  body.querySelectorAll('[data-branch]').forEach(b => b.addEventListener('click', () => openBranch(b.getAttribute('data-branch'))));
  body.querySelectorAll('[data-trace]').forEach(b => b.addEventListener('click', () => traceTo(nodeById[b.getAttribute('data-trace')])));
  body.querySelectorAll('[data-idea]').forEach(b => b.addEventListener('click', () => openIdea(+b.getAttribute('data-idea'))));
}
function branchChip(b) {
  return `<button class="chip" type="button" data-branch="${b.id}" style="--pig:${b.pig}"><i>${esc(b.latin)}</i> ${esc(b.common)} →</button>`;
}
function openNode(n) {
  if (!n) return;
  if (mode === 'trace') clearTrace();
  mode = 'node'; selected = n; clearDim(); placeSel(); scheduleLabels();
  feedLine.setAttribute('d', '');
  let html = backBtn;
  const pig = n.b ? n.b.pig : TR.soil.pig;
  if (n.kind === 'rec' || n.kind === 'soil') {
    const r = n.rec, b = n.b;
    const genus = b ? b.latin : TR.soil.latin;
    html += `<article class="specimen" style="--pig:${pig}">
      <header><span class="no">No. ${String(n.no).padStart(3, '0')}</span><span class="genus"><i>${esc(genus)}</i></span></header>
      <h2>${n.root ? '<span class="rootmark">The root · </span>' : ''}${esc(r.title)}</h2>
      <p class="date">${esc(dateOf(r))}${n.key ? ' · <span class="keymark">turning point</span>' : ''}</p>
      <p class="text">${esc(r.text)}</p>
      ${n.root ? '<p class="text emph">This is the seed of the whole tree. A card is a pointer to money held at a bank. A payment is a message. Every branch above is a new way to send that message.</p>' : ''}
      ${n.extinct ? '<p class="extinct-note">† This specimen did not survive.</p>' : ''}
      ${glossFor(r.text + (n.root ? ' ' : ''), 3)}
      <div class="src"><h4>Source</h4>${srcLinks(r.src)}</div>
    </article>`;
    if (n.kind === 'soil') {
      html += `<p class="rel">This rule sits in the soil, under the tree. ${n.feeds ? `It feeds the <b>${esc(n.feeds.common)}</b> branch.` : 'It touched many wallets at once.'}</p>
      <div class="row">${n.feeds ? branchChip(n.feeds) : ''}<button class="chip" type="button" data-branch="soil" style="--pig:${TR.soil.pig}"><i>${esc(TR.soil.latin)}</i> About the soil →</button></div>`;
      if (n.feeds && now >= n.t) {
        const tx = bx(n.feeds, Math.max(n.t, n.feeds.fork + 0.3)), ty = yOf(Math.max(n.t, n.feeds.fork + 0.3));
        feedLine.setAttribute('d', `M${fmt(n.x)} ${fmt(n.y)}C${fmt(n.x)} ${fmt(GROUND - 20)} ${fmt(tx)} ${fmt((GROUND + ty) / 2)} ${fmt(tx)} ${fmt(ty)}`);
      }
    } else {
      html += `<p class="rel">Grows on the <b>${esc(b.common)}</b> branch.</p><div class="row">${branchChip(b)}${n.root ? '' : `<button class="pill small" type="button" data-trace="${n.id}">Trace back to the root</button>`}</div>`;
    }
  } else {
    const f = n.fc, b = n.b;
    const oc = { 'came-true': 'Came true', late: 'Came true, but late', partly: 'Partly true', wrong: 'Wrong', pending: 'Still open' }[f.outcome];
    html += `<article class="specimen forecast" style="--pig:${pig}">
      <header><span class="no">${n.kind === 'bud' ? 'Bud' : 'Seed'} ${esc(n.no)}</span><span class="genus"><i>${esc(b.latin)}</i></span></header>
      <h2>${esc(f.who)} predicts</h2>
      <p class="date">Said in ${f.made}${f.where ? ' · ' + esc(f.where) : ''}${f.due ? ' · points to ' + f.due : ''}</p>
      <blockquote>${esc(f.claim)}</blockquote>
      <p class="fine">A short paraphrase, not an exact quote.</p>
      <p class="outcome o-${f.outcome}"><b>${oc}.</b> ${esc(f.note)}</p>
      <p class="text">${n.kind === 'bud' ? 'Dashed buds grow above the “today” line. They show where people expect a branch to go. They have not happened yet.' : 'Seeds are predictions planted in the year they were made. Check how they grew.'}</p>
      <div class="src"><h4>Source</h4>${srcLinks(f.src)}</div>
    </article>
    <div class="row">${branchChip(b)}</div>`;
  }
  show(html);
  setTimeout(() => ensureVisible(n, true), isPhone() && !reduce ? 330 : 0);
}
function openBranch(id) {
  if (mode === 'trace') clearTrace();
  mode = 'branch'; clearSelection();
  feedLine.setAttribute('d', '');
  if (id === 'soil') {
    const s = TR.soil;
    dim(['__none__'], true);
    const items = soilNodes.map(n => `<li><button type="button" data-node="${n.id}"><span class="y">${n.rec.y}</span>${esc(n.rec.title)}</button></li>`).join('');
    show(`${backBtn}<article class="specimen branchcard" style="--pig:${s.pig}">
      <header><span class="no">Soil</span><span class="genus"><i>${esc(s.latin)}</i></span></header>
      <h2>${esc(s.common)}</h2><p class="date">1978 → 2025, under the whole tree</p>
      <p class="text">${esc(s.idea)}</p></article>
      <h3 class="sub">Stones in the soil</h3><ul class="members">${items}</ul>`);
    return;
  }
  const b = B[id];
  dim([b.id], false);
  const first = b.members.find(m => m.kind === 'rec');
  const span = `${first ? first.rec.y : Math.round(b.fork)} → ${b.extinct ? b.members[b.members.length - 1].rec.y + ' †' : 'today'}`;
  const kids = Object.values(B).filter(x => x.parB === b);
  const items = b.members.map(n => `<li><button type="button" data-node="${n.id}"><span class="y">${n.kind === 'seed' ? n.fc.made : n.rec.y}</span>${n.kind === 'seed' ? esc(n.fc.who) + ' predicts…' : esc(n.rec.title)}${n.extinct ? ' †' : ''}</button></li>`).join('');
  const buds = nodes.filter(n => n.kind === 'bud' && n.b === b).map(n => `<li><button type="button" data-node="${n.id}"><span class="y">${n.fc.due}?</span>${esc(n.fc.who)}: forecast</button></li>`).join('');
  show(`${backBtn}<article class="specimen branchcard" style="--pig:${b.pig}">
    <header><span class="no">Branch</span><span class="genus"><i>${esc(b.latin)}</i>${b.extinct ? ' †' : ''}</span></header>
    <h2>${esc(b.common)}${b.cousin ? ' <small>(a cousin branch)</small>' : ''}</h2>
    <p class="date">${span}</p>
    <p class="text big">${esc(b.idea)}</p>
    ${b.parB ? `<div class="inherit"><p><span class="tag">Inherited from ${esc(b.parB.common)}</span> ${esc(cap(b.inherit))}</p><p><span class="tag add">It added</span> ${esc(cap(b.added))}</p></div>`
      : `<div class="inherit"><p><span class="tag">The trunk</span> Every other branch grows out of this one, directly or through a parent.</p><p><span class="tag add">It added</span> ${esc(cap(b.added))}</p></div>`}
    ${glossFor(b.idea + ' ' + (b.added || ''), 3)}
  </article>
  ${b.parB || kids.length ? `<div class="row">${b.parB ? `<span class="lead">Parent:</span>${branchChip(b.parB)}` : ''}${kids.length ? `<span class="lead">Children:</span>${kids.map(branchChip).join('')}` : ''}</div>` : ''}
  <h3 class="sub">On this branch</h3><ul class="members">${items}${buds}</ul>`);
  if (isPhone()) setTimeout(() => {
    let x0 = 1e9, x1 = -1e9;
    for (let t = b.fork; t <= Math.min(now, b.end); t += 0.5) { const x = bx(b, t); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    setView(fitRect(x0 - 120, yOf(Math.min(now, b.end) + 1), x1 + 120, yOf(b.fork - 0.5), 1.1), true);
  }, reduce ? 0 : 330);
}
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
function openIdea(k) {
  const i = TR.ideas.find(x => x.n === k);
  if (mode === 'trace') clearTrace();
  mode = 'idea'; clearSelection();
  dim(i.branches, false);
  show(`${backBtn}<article class="specimen idea">
    <header><span class="no">Big idea ${i.n} of 6</span><span class="genus">${esc(i.years)}</span></header>
    <h2>${esc(i.title)}</h2><p class="text big">${esc(i.text)}</p>
    ${glossFor(i.text, 3)}</article>
    <h3 class="sub">Where it grows</h3><div class="row wrap">${i.branches.map(id => branchChip(B[id])).join('')}</div>
    <div class="row">${i.n > 1 ? `<button class="pill small" data-idea="${i.n - 1}" type="button">← Idea ${i.n - 1}</button>` : ''}${i.n < 6 ? `<button class="pill small" data-idea="${i.n + 1}" type="button">Idea ${i.n + 1} →</button>` : ''}</div>`);
  const bs = i.branches.map(id => B[id]);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  bs.forEach(b => {
    for (let t = b.fork; t <= b.end; t += 1) { const x = bx(b, t); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    y0 = Math.min(y0, yOf(b.end + 1.5)); y1 = Math.max(y1, yOf(b.fork - 1));
  });
  if (now < TEND - 0.01) { now = TEND; render(false); }
  setView(fitRect(x0 - 160, y0, x1 + 160, y1 + 30, 1.4), true);
}
function dim(ids, soilOn) {
  svg.classList.add('dim');
  const on = new Set(ids);
  Object.values(B).forEach(b => b.g.classList.toggle('on', on.has(b.id)));
  nodes.forEach(n => n.g.classList.toggle('on', n.b ? on.has(n.b.id) : !!soilOn));
  nodes.forEach(n => n.stalk && n.stalk.classList.toggle('on', on.has(n.b.id)));
  nodes.forEach(n => n.lbl.classList.toggle('on', n.b ? on.has(n.b.id) : !!soilOn));
  gBrLbl.querySelectorAll('.brlbl').forEach(t => t.classList.toggle('on', on.has(t.getAttribute('data-id'))));
  svg.classList.toggle('soil-on', !!soilOn);
}
function clearDim() { svg.classList.remove('dim', 'soil-on'); }
function clearSelection() { selected = null; selRing.style.display = 'none'; }
function placeSel() {
  if (!selected) return;
  const z = clamp(0.62 / view.s, 1, 2.4);
  selRing.style.display = '';
  selRing.setAttribute('cx', fmt(selected.x)); selRing.setAttribute('cy', fmt(selected.y - (selected.kind === 'bud' ? 12 * z : 0)));
  selRing.setAttribute('r', (selected.root ? 27 : 14) * z);
}
function ensureVisible(n, noZoom) {
  const sb = stageBox();
  const sx = view.tx + n.x * view.s, sy = view.ty + n.y * view.s;
  const m = 40, bottom = sb.h - sb.bottomPad;
  if (sx < m || sx > sb.w - m || sy < m || sy > bottom - m || (!noZoom && view.s < 0.45)) {
    const s = Math.max(view.s, Math.min(1.1, fitS * 2.4));
    setView({ s, tx: sb.w / 2 - n.x * s, ty: bottom / 2 - n.y * s }, true);
  }
}

/* ---------------- trace ancestry ---------------- */
let traceAnim = null;
function openTracePicker() {
  if (mode === 'trace') clearTrace();
  mode = 'tracepick'; clearSelection(); clearDim();
  const chips = TR.traceTargets.map(t => byTitle[t]).filter(Boolean)
    .map(n => `<button class="chip" type="button" data-trace="${n.id}" style="--pig:${n.b.pig}">${esc(TR.traceShort[n.title] || n.title)}</button>`).join('');
  show(`${backBtn}<div class="tracepick"><p class="kicker">Trace ancestry</p><h2>Where did it come from?</h2>
    <p>Pick a modern wallet. The tree lights up its line back to the root, and tells the story of each step.</p>
    <div class="row wrap">${chips}</div>
    <p class="fine">You can also open any dot on the tree and press “Trace back to the root”.</p></div>`);
}
function traceTo(n) {
  if (!n || !n.b) return;
  if (traceAnim) cancelAnimationFrame(traceAnim);
  if (now < TEND - 0.01) { stopPlay(); now = TEND; render(false); }
  mode = 'trace'; selected = n; placeSel();
  const chain = []; for (let x = n.b; x; x = x.parB) chain.unshift(x);
  dim(chain.map(b => b.id), false);
  nodes.forEach(m => { const o = m === n || !!m.root; m.g.classList.toggle('on', o); m.lbl.classList.toggle('on', o); });
  // path from root up through each branch
  let d = '';
  const pts = [];
  chain.forEach((b, i) => {
    const t1 = i === 0 ? T0 + 0.2 : b.fork;
    const t2 = i < chain.length - 1 ? chain[i + 1].fork : n.t;
    const steps = Math.max(2, Math.ceil((t2 - t1) / 0.2));
    for (let k = 0; k <= steps; k++) { const t = t1 + (t2 - t1) * k / steps; pts.push([bx(b, t), yOf(t)]); }
  });
  if (!n.root) pts.push([n.x, n.y]);
  d = 'M' + pts.map(p => fmt(p[0]) + ' ' + fmt(p[1])).join('L');
  tracePath.setAttribute('d', d); traceGlow.setAttribute('d', d);
  gTrace.style.display = '';
  // narration
  const steps = [{ y: 1976, h: 'The root', p: 'BankAmericard becomes Visa. A card is a pointer to money held at a bank. A payment is a message.', pig: B.trunk.pig }];
  chain.slice(1).forEach(b => {
    const f = b.members.find(m => m.kind === 'rec');
    steps.push({ y: f ? f.rec.y : Math.round(b.fork), h: b.common + ' sprouts', p: `It inherited ${b.inherit} It added ${b.added}`, pig: b.pig, lat: b.latin });
  });
  if (!n.root) steps.push({ y: n.rec.y, h: n.rec.title, p: n.rec.text, pig: n.b.pig, last: true });
  const short = TR.traceShort[n.title] || n.title;
  show(`${backBtn}<div class="tracepick"><p class="kicker">Trace ancestry</p><h2>The family line of ${esc(short)}</h2>
    <ol class="lineage">${steps.map((s, i) => `<li class="step${s.last ? ' last' : ''}" style="--pig:${s.pig}" data-step="${i}"><span class="sy">${s.y}</span><div><b>${esc(s.h)}</b>${s.lat ? ` <i>${esc(s.lat)}</i>` : ''}<p>${esc(s.p)}</p></div></li>`).join('')}</ol>
    <p class="summary">${chain.length > 1 ? `${esc(short)} is ${chain.length - 1} branching${chain.length > 2 ? 's' : ''} away from the root. Every step kept something old and added one new idea.` : 'This one grows straight from the trunk: the card as a pointer to money.'}</p>
    <div class="row"><button class="pill small" type="button" data-node="${n.id}">Open its card</button><button class="pill small" type="button" data-act="clear-trace">Trace another</button></div></div>`);
  // frame it
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
  setView(fitRect(x0 - 200, y0 - 60, x1 + 200, y1 + 40, 1.2), true);
  // animate
  const len = tracePath.getTotalLength();
  const lis = [...body.querySelectorAll('.lineage .step')];
  const stepAt = steps.map((s, i) => i / Math.max(1, steps.length - 1));
  if (reduce) {
    tracePath.style.strokeDasharray = 'none'; lis.forEach(li => li.classList.add('lit')); sap.style.display = 'none'; return;
  }
  tracePath.style.strokeDasharray = `${len} ${len}`;
  const t0 = performance.now(), dur = 900 + steps.length * 700;
  sap.style.display = '';
  const frame = ts => {
    const u = clamp((ts - t0) / dur, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    tracePath.style.strokeDashoffset = len * (1 - e);
    const p = tracePath.getPointAtLength(len * e);
    sap.setAttribute('cx', p.x); sap.setAttribute('cy', p.y);
    sap.setAttribute('r', 5 / Math.max(0.5, view.s));
    lis.forEach((li, i) => li.classList.toggle('lit', e >= stepAt[i] - 0.001));
    if (u < 1) traceAnim = requestAnimationFrame(frame); else { traceAnim = null; sap.style.display = 'none'; }
  };
  traceAnim = requestAnimationFrame(frame);
}
function clearTrace() {
  if (traceAnim) cancelAnimationFrame(traceAnim);
  traceAnim = null; tracePath.setAttribute('d', ''); traceGlow.setAttribute('d', ''); sap.style.display = 'none';
  clearDim(); clearSelection(); mode = 'intro';
}

/* ---------------- play ---------------- */
let playing = false, lastTs = 0, raf = null, ideaShown = -1;
const btnPlay = $('btnPlay'), note = $('fieldnote');
const captions = TR.ideas.slice().sort((a, b) => a.at - b.at).concat([{ at: PRESENT, title: 'Today', text: 'Above this line, dashed buds are predictions still waiting for an answer.', n: 0 }]);
function startPlay(fromStart) {
  if (mode === 'trace') clearTrace();
  if (mode !== 'intro') { mode = 'intro'; show(introHTML(), { keepSheet: true }); }
  clearSelection(); clearDim();
  if (fromStart || now >= TEND - 0.01) { now = T0; ideaShown = -1; }
  playing = true; btnPlay.classList.add('on'); btnPlay.setAttribute('aria-label', 'Pause growing');
  btnPlay.querySelector('.play-lbl').textContent = 'Pause';
  lastTs = 0;
  render(false);
  if (isPhone()) { setSheet(false); setTimeout(() => fitAll(true), reduce ? 0 : 330); }
  else if (view.s > fitS * 1.05) fitAll(true);
  raf = requestAnimationFrame(tick);
}
function stopPlay() {
  playing = false; btnPlay.classList.remove('on'); btnPlay.setAttribute('aria-label', 'Grow the tree from 1976');
  btnPlay.querySelector('.play-lbl').textContent = now >= TEND - 0.01 ? 'Grow' : 'Play';
  if (raf) cancelAnimationFrame(raf); raf = null;
}
function tick(ts) {
  if (!playing) return;
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.1, (ts - lastTs) / 1000); lastTs = ts;
  const speed = now < 1993.5 ? 2.5 : now > PRESENT ? 1.2 : 1.45;
  now = Math.min(TEND, now + dt * speed);
  // captions
  let idx = -1;
  captions.forEach((c, i) => { if (now >= c.at) idx = i; });
  if (idx !== ideaShown) { ideaShown = idx; if (idx >= 0) showCaption(captions[idx]); }
  render(true);
  if (now >= TEND) { stopPlay(); setTimeout(() => { if (!playing) note.hidden = true; }, 6000); return; }
  raf = requestAnimationFrame(tick);
}
function showCaption(c) {
  note.innerHTML = `<span class="fn-k">${c.n ? 'Big idea ' + c.n + ' · ' + Math.floor(c.at) : 'Nov 2026'}</span><b>${esc(c.title)}</b><span class="fn-t">${esc(c.text)}</span>`;
  note.hidden = false;
  note.classList.remove('in'); void note.offsetWidth; note.classList.add('in');
}
btnPlay.onclick = () => { playing ? stopPlay() : startPlay(false); };
$('slider').addEventListener('input', e => {
  stopPlay(); now = +e.target.value; note.hidden = true; render(false);
  btnPlay.querySelector('.play-lbl').textContent = now >= TEND - 0.01 ? 'Grow' : 'Play';
});
// slider ticks
(() => {
  const ticks = document.querySelector('.ticks');
  ticks.innerHTML = [1976, 1986, 1996, 2006, 2016, 2026].map(y => `<span style="left:${((y - 1976) / (TEND - 1976) * 100).toFixed(2)}%">${y}</span>`).join('');
})();

/* ---------------- sound (off until the user turns it on) ---------------- */
let actx = null, soundOn = false, lastPluck = 0;
try { soundOn = localStorage.getItem('tree-sound') === 'on'; } catch (_) {}
soundOn = false; // never start with sound; the user must tap
const btnSound = $('btnSound');
function setSound(on) {
  soundOn = on;
  btnSound.setAttribute('aria-pressed', String(on));
  btnSound.setAttribute('aria-label', on ? 'Sound is on. Mute' : 'Sound is off. Turn sound on');
  btnSound.classList.toggle('on', on);
  try { localStorage.setItem('tree-sound', on ? 'on' : 'off'); } catch (_) {}
}
btnSound.onclick = () => {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} }
  if (actx && actx.state === 'suspended') actx.resume();
  setSound(!soundOn);
  if (soundOn) pluck({ b: B.trunk, key: true });
};
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function pluck(n) {
  if (!soundOn || !actx) return;
  const t = actx.currentTime;
  if (t - lastPluck < 0.06) return;
  lastPluck = t;
  const idx = n.b ? ORDER.indexOf(n.b.id) : 3;
  const f = 196 * Math.pow(2, SCALE[(idx * 3) % SCALE.length] / 12) * (n.key ? 1 : 2);
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = 'triangle'; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(n.key ? 0.07 : 0.035, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (n.key ? 0.9 : 0.4));
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1);
}

/* ---------------- list view ---------------- */
const listView = $('listView');
function buildList() {
  const sec = (b, items, extra) => `<section class="lsec" style="--pig:${b.pig}">
    <header><span class="sw"></span><div><i>${esc(b.latin)}</i><h3>${esc(b.common)}</h3>${extra || ''}</div><button class="chip" type="button" data-branch="${b.id}" style="--pig:${b.pig}">Branch story →</button></header>
    <ul>${items}</ul></section>`;
  const item = n => `<li><button type="button" data-node="${n.id}"><span class="y">${n.kind === 'rec' || n.kind === 'soil' ? n.rec.y : n.kind === 'bud' ? n.fc.due + '?' : n.fc.made}</span><span>${n.kind === 'rec' || n.kind === 'soil' ? esc(n.rec.title) : esc(n.fc.who) + (n.kind === 'bud' ? ': forecast' : ': prediction')}${n.extinct ? ' †' : ''}${n.key ? ' <em>· turning point</em>' : ''}</span></button></li>`;
  let html = `<div class="list-intro"><h2>The tree, as a list</h2><p>Every branch, from the trunk outward. Each moment opens its card and its source.</p></div>`;
  ORDER.forEach(id => {
    const b = B[id];
    const ms = b.members.concat(nodes.filter(n => n.kind === 'bud' && n.b === b));
    html += sec(b, ms.map(item).join(''), b.parB ? `<small>grows from ${esc(b.parB.common)}</small>` : '<small>the trunk</small>');
  });
  html += sec({ id: 'soil', pig: TR.soil.pig, latin: TR.soil.latin, common: TR.soil.common }, soilNodes.map(item).join(''), '<small>the soil under the tree</small>');
  listView.innerHTML = html;
  listView.querySelectorAll('[data-node]').forEach(b => b.addEventListener('click', () => openNode(nodeById[b.getAttribute('data-node')])));
  listView.querySelectorAll('[data-branch]').forEach(b => b.addEventListener('click', () => openBranch(b.getAttribute('data-branch'))));
}
buildList();
const btnView = $('btnView');
btnView.onclick = () => {
  const toList = listView.hidden;
  stopPlay();
  listView.hidden = !toList; stage.hidden = toList;
  document.body.classList.toggle('listmode', toList);
  btnView.setAttribute('aria-pressed', String(toList));
  btnView.querySelector('span').textContent = toList ? 'Tree' : 'List';
  btnView.setAttribute('aria-label', toList ? 'Show the tree' : 'Show as a list');
  btnView.querySelector('svg').innerHTML = toList ? '<path d="M10 18V8M10 11c-3 0-5-2-6-5M10 9c2 0 4-2 5-5"/>' : '<path d="M4 5h12M4 10h12M4 15h12"/>';
  if (!toList) requestAnimationFrame(() => fitAll(false));
};
$('btnTrace').onclick = () => {
  if (!listView.hidden) btnView.click();
  openTracePicker();
};

/* ---------------- boot ---------------- */
openIntro();
render(false);
if (isPhone()) setSheet(false);
requestAnimationFrame(() => fitAll(false));
let rz = null;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => fitAll(false), 120); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { widthCache.clear(); scheduleLabels(); });
window.__tree = { B, nodes, view, openNode, openBranch, traceTo, startPlay, stopPlay, render: () => render(false), setNow: t => { now = t; render(false); }, fitAll };
})();
