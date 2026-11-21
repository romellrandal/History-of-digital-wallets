// The Museum of Money: a tiny hand-written WebGL renderer, the building, and the visitor controls.
(function () {
  'use strict';
  const MM = window.MM;
  const rooms = MM.rooms, exhibits = MM.exhibits;
  const RW = 12, HW = RW / 2, RH = 6.5, GLEN = 16, ENT0 = -12, LAST = 6;
  const DOOR_HW = 1.6, DOOR_H = 4.2, WT = 0.15, EYE = 1.6;
  const z0Of = (i) => (i === 0 ? ENT0 : (i - 1) * GLEN);
  const z1Of = (i) => (i === 0 ? 0 : i * GLEN);
  const roomAt = (z) => (z < 0 ? 0 : Math.min(LAST, 1 + Math.floor(z / GLEN)));
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);

  // ---------- small math ----------
  const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const lerpAng = (a, b, t) => a + angDiff(a, b) * t;
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function ident() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function mul(a, b) { // column-major a*b
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  const mT = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const mRY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const mRX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const mRZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const xp = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  const xv = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];
  function perspective(fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
  }
  function lookAt(e, c, up) {
    const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(up, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }

  // ---------- lights (baked into vertex colours) ----------
  const lights = [];
  const beams = [];
  function addLight(room, p, target, k, outerDeg, innerDeg, beam) {
    const r = rooms[room];
    const dir = norm([target[0] - p[0], target[1] - p[1], target[2] - p[2]]);
    const L = { room, p, dir, col: hex(r.light), k, co: Math.cos(outerDeg * Math.PI / 180), ci: Math.cos(innerDeg * Math.PI / 180) };
    lights.push(L);
    if (beam) beams.push({ L, len: Math.hypot(target[0] - p[0], target[1] - p[1], target[2] - p[2]) * 1.05, rad: Math.tan(outerDeg * Math.PI / 180 * 0.55) });
    return L;
  }
  const ambCache = rooms.map((r) => { const l = hex(r.light); return l.map((c) => (0.35 + 0.65 * c) * r.amb); });
  function shade(p, n, em) {
    if (em >= 1) return [1, 1, 1];
    const room = roomAt(p[2]);
    const a = ambCache[room];
    const hemi = 0.68 + 0.32 * n[1] - 0.14 * clamp((p[1] - 3.2) / 3.3, 0, 1);
    let r = a[0] * hemi, g = a[1] * hemi, b = a[2] * hemi;
    for (let i = 0; i < lights.length; i++) {
      const L = lights[i];
      if (L.room !== room) continue;
      const dx = L.p[0] - p[0], dy = L.p[1] - p[1], dz = L.p[2] - p[2];
      const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2);
      const lx = dx / d, ly = dy / d, lz = dz / d;
      const ndl = n[0] * lx + n[1] * ly + n[2] * lz;
      if (ndl <= 0) continue;
      const sc = -(lx * L.dir[0] + ly * L.dir[1] + lz * L.dir[2]);
      const sp = smooth(L.co, L.ci, sc);
      if (sp <= 0) continue;
      const f = L.k * ndl * sp / (1 + d2 * 0.045);
      r += L.col[0] * f; g += L.col[1] * f; b += L.col[2] * f;
    }
    if (em > 0) { r = lerp(r, 1, em); g = lerp(g, 1, em); b = lerp(b, 1, em); }
    return [r, g, b];
  }

  // ---------- geometry builder ----------
  function Mesh() { this.d = []; }
  Mesh.prototype.v = function (p, c, a, u, v) { this.d.push(p[0], p[1], p[2], c[0], c[1], c[2], a, u, v); };
  let atlas = null; // name -> uv rect
  const meshes = { op: new Mesh(), floor: new Mesh(), dec: new Mesh(), beam: new Mesh() };
  const dynamics = [];
  const B = {
    m: ident(), st: [], tgt: meshes,
    save() { this.st.push(this.m); }, restore() { this.m = this.st.pop(); },
    tr(x, y, z) { this.m = mul(this.m, mT(x, y, z)); }, ry(a) { this.m = mul(this.m, mRY(a)); },
    rx(a) { this.m = mul(this.m, mRX(a)); }, rz(a) { this.m = mul(this.m, mRZ(a)); },
    white() { const t = atlas.white; return [(t.u0 + t.u1) / 2, (t.v0 + t.v1) / 2]; },
    face(mesh, pts, n, col, em, a, uvs) {
      const wn = norm(xv(this.m, n));
      const wp = pts.map((p) => xp(this.m, p));
      const base = typeof col === 'string' ? hex(col) : col;
      const w = this.white();
      const cs = wp.map((p) => { const s = shade(p, wn, em || 0); return [s[0] * base[0], s[1] * base[1], s[2] * base[2]]; });
      const idx = [0, 1, 2, 0, 2, 3];
      idx.forEach((i) => mesh.v(wp[i], cs[i], a == null ? 1 : a, uvs ? uvs[i][0] : w[0], uvs ? uvs[i][1] : w[1]));
    },
    box(x, y, z, w, h, d, col, o) {
      o = o || {};
      const X = w / 2, Y = h / 2, Z = d / 2, me = this.tgt.op;
      const P = (a, b, c) => [x + a * X, y + b * Y, z + c * Z];
      this.face(me, [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [0, 0, 1], col, o.em);
      this.face(me, [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)], [0, 0, -1], col, o.em);
      this.face(me, [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], [1, 0, 0], col, o.em);
      this.face(me, [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], [-1, 0, 0], col, o.em);
      this.face(me, [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], [0, 1, 0], col, o.em);
      this.face(me, [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], [0, -1, 0], col, o.em);
    },
    cyl(x, y, z, r, h, seg, col, o) {
      o = o || {};
      const me = this.tgt.op, y0 = y - h / 2, y1 = y + h / 2;
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const am = (a0 + a1) / 2;
        this.face(me, [[x + c0 * r, y0, z + s0 * r], [x + c1 * r, y0, z + s1 * r], [x + c1 * r, y1, z + s1 * r], [x + c0 * r, y1, z + s0 * r]], [Math.cos(am), 0, Math.sin(am)], col, o.em);
        this.face(me, [[x, y1, z], [x, y1, z], [x + c1 * r, y1, z + s1 * r], [x + c0 * r, y1, z + s0 * r]], [0, 1, 0], col, o.em);
        this.face(me, [[x, y0, z], [x, y0, z], [x + c0 * r, y0, z + s0 * r], [x + c1 * r, y0, z + s1 * r]], [0, -1, 0], col, o.em);
      }
    },
    quad(x, y, z, nx, ny, nz, w, h, tex, col, o) {
      o = o || {};
      const n = norm([nx, ny, nz]);
      const up = o.up || (Math.abs(n[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0]);
      const rgt = norm(cross(up, n)), u = cross(n, rgt);
      const hw = w / 2, hh = h / 2;
      const P = (a, b) => [x + rgt[0] * a * hw + u[0] * b * hh, y + rgt[1] * a * hw + u[1] * b * hh, z + rgt[2] * a * hw + u[2] * b * hh];
      const t = atlas[tex] || atlas.white;
      const uvs = [[t.u0, t.v1], [t.u1, t.v1], [t.u1, t.v0], [t.u0, t.v0]];
      this.face(o.mesh || this.tgt.dec, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], n, col || '#ffffff', o.em, o.a, uvs);
    },
    dynamic(kind, pivot, fn, phase) {
      const saved = this.tgt;
      const dm = { op: new Mesh(), dec: new Mesh(), kind, pivot: xp(this.m, pivot), phase: phase || 0 };
      this.tgt = dm; fn(); this.tgt = saved; dynamics.push(dm);
    },
  };
  // A flat subdivided surface so the baked spotlights make soft pools.
  function grid(mesh, o, U, V, ul, vl, step, n, colFn, skip, alpha) {
    const nu = Math.max(1, Math.round(ul / step)), nv = Math.max(1, Math.round(vl / step));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = (i / nu) * ul, b = ((i + 1) / nu) * ul, c = (j / nv) * vl, d = ((j + 1) / nv) * vl;
      const P = (s, t) => [o[0] + U[0] * s + V[0] * t, o[1] + U[1] * s + V[1] * t, o[2] + U[2] * s + V[2] * t];
      const mid = P((a + b) / 2, (c + d) / 2);
      if (skip && skip(mid)) continue;
      B.face(mesh, [P(a, c), P(b, c), P(b, d), P(a, d)], n, colFn(mid), 0, alpha);
    }
  }

  // ---------- exhibit placement ----------
  exhibits.forEach((e, i) => {
    e.index = i;
    e.wz = z0Of(e.room) + e.z;
    e.side = e.x > 0 ? 1 : -1;
    e.f = [-e.side, 0]; // facing toward the aisle
    e.rot = Math.atan2(e.f[0], e.f[1]);
    e.lookY = e.wall ? 2.6 : e.model === 'exchanges' ? 0.75 : e.model === 'vault' ? 1.05 : e.model === 'qrcounter' ? 1.2 : 1.3;
    const dist = e.view || 2.3;
    e.vx = e.x + e.f[0] * dist; e.vz = e.wz;
    e.vyaw = Math.atan2(-e.f[0], -e.f[1]);
    e.vpitch = Math.atan2(e.lookY - EYE, dist);
    e.pick = [e.wall ? e.x - e.side * 0.1 : e.x, e.lookY, e.wz];
    e.pr = e.r || 0.62;
    e.coll = e.wall ? 0 : e.model === 'vault' ? 1.05 : e.model === 'exchanges' ? 1.15 : e.model === 'qrcounter' ? 0.95 : 0.78;
  });
  const roomExhibits = rooms.map((_, i) => exhibits.filter((e) => e.room === i));

  // ---------- the building ----------
  function buildLights() {
    for (let i = 0; i <= LAST; i++) {
      const z0 = z0Of(i), z1 = z1Of(i), far = z1 - WT;
      // wash on the statement wall: title and the two panels
      addLight(i, [0, RH - 0.15, far - 3.2], [0, 5.3, far], 2.4, 34, 14);
      addLight(i, [3.6, RH - 0.15, far - 3.0], [3.8, 2.0, far], 2.0, 32, 12);
      addLight(i, [-3.6, RH - 0.15, far - 3.0], [-3.8, 2.0, far], 2.0, 32, 12);
      // soft downlights along the aisle
      addLight(i, [0, RH - 0.1, z0 + 4], [0, 0, z0 + 4.4], 0.9, 55, 10);
      addLight(i, [0, RH - 0.1, z0 + 11], [0, 0, z0 + 11.4], 0.9, 55, 10);
      roomExhibits[i].forEach((e) => {
        if (e.wall) {
          [-1.4, 1.4].forEach((dz) => addLight(i, [e.x * 0.45, RH - 0.15, e.wz + dz], [e.x, 2.6, e.wz + dz * 0.8], 2.6, 30, 12));
        } else {
          const big = e.model === 'vending' || e.model === 'vault' || e.model === 'exchanges' || e.model === 'qrcounter';
          addLight(i, [e.x * 0.42, RH - 0.15, e.wz], [e.x, big ? 1.0 : 1.2, e.wz], i === 5 ? 3.4 : 2.7, big ? 24 : 19, 8, true);
        }
      });
    }
    // entrance extras
    addLight(0, [3.4, RH - 0.15, -6], [6, 2.4, -6], 2.0, 34, 12);
    addLight(0, [-1.5, RH - 0.15, -6], [-3.6, 1.2, -6], 2.6, 20, 8, true);
  }

  function buildRoom(i) {
    const r = rooms[i], z0 = z0Of(i), z1 = z1Of(i), len = z1 - z0;
    const wl = r.wallL || r.wall, wr = r.wallR || r.wall;
    const colX = (p) => hex(p[0] > 0 ? wl : wr);
    const floorC = hex(r.floor);
    // floor (polished, reflective)
    grid(meshes.floor, [-HW, 0, z0], [1, 0, 0], [0, 0, 1], RW, len, 0.5, [0, 1, 0], (p) => {
      // a subtle stone inlay: darker band along the walls
      const edge = Math.abs(p[0]) > HW - 0.9 ? 0.75 : 1;
      return [floorC[0] * edge, floorC[1] * edge, floorC[2] * edge];
    }, null, 0.74);
    // ceiling
    grid(meshes.op, [-HW, RH, z0], [1, 0, 0], [0, 0, 1], RW, len, 1.0, [0, -1, 0], () => hex(r.ceil));
    // side walls
    grid(meshes.op, [HW, 0, z0], [0, 0, 1], [0, 1, 0], len, RH, 0.5, [-1, 0, 0], () => hex(wl));
    grid(meshes.op, [-HW, 0, z0], [0, 0, 1], [0, 1, 0], len, RH, 0.5, [1, 0, 0], () => hex(wr));
    // far wall (statement wall) and near wall, with doorways
    const doorHole = (p) => Math.abs(p[0]) < DOOR_HW && p[1] < DOOR_H;
    const far = z1 - WT, near = z0 + (i === 0 ? 0 : WT);
    grid(meshes.op, [-HW, 0, far], [1, 0, 0], [0, 1, 0], RW, RH, 0.4, [0, 0, -1], colX, i < LAST ? doorHole : null);
    grid(meshes.op, [-HW, 0, near], [1, 0, 0], [0, 1, 0], RW, RH, 0.4, [0, 0, 1], colX, i > 0 ? doorHole : null);
    // baseboards
    const bb = '#141414';
    B.box(HW - 0.02, 0.06, (z0 + z1) / 2, 0.04, 0.12, len, bb);
    B.box(-HW + 0.02, 0.06, (z0 + z1) / 2, 0.04, 0.12, len, bb);
    // ceiling tracks for the spotlights
    B.box(1.51, RH - 0.03, (z0 + z1) / 2, 0.05, 0.05, len - 1, '#202020');
    B.box(-1.51, RH - 0.03, (z0 + z1) / 2, 0.05, 0.05, len - 1, '#202020');
  }

  function buildDoors() {
    for (let i = 0; i < LAST; i++) {
      const b = z1Of(i), trim = '#2a2622';
      // jambs and lintel
      B.box(DOOR_HW + 0.06, DOOR_H / 2, b, 0.12, DOOR_H, WT * 2 + 0.06, trim);
      B.box(-DOOR_HW - 0.06, DOOR_H / 2, b, 0.12, DOOR_H, WT * 2 + 0.06, trim);
      B.box(0, DOOR_H + 0.06, b, DOOR_HW * 2 + 0.24, 0.12, WT * 2 + 0.06, trim);
      // threshold
      B.box(0, 0.004, b, DOOR_HW * 2, 0.008, WT * 2, '#3a3632');
    }
  }

  function buildStatementWalls() {
    for (let i = 0; i <= LAST; i++) {
      const far = z1Of(i) - WT - 0.012;
      B.quad(0, i === LAST ? 5.0 : 5.35, far, 0, 0, -1, 10.8, 10.8 * 208 / 1024, 'title' + i, '#ffffff', { em: 0.6 });
      if (i === 0) {
        B.quad(3.9, 2.05, far, 0, 0, -1, 3.0, 1.875, 'welcome', '#ffffff', { em: 0.45 });
        B.quad(-3.9, 2.05, far, 0, 0, -1, 3.0, 1.875, 'howto', '#ffffff', { em: 0.45 });
      } else {
        B.quad(3.9, 2.05, far, 0, 0, -1, 3.0, 1.875, 'note' + i, '#ffffff', { em: 0.45 });
        B.quad(-3.9, 2.05, far, 0, 0, -1, 3.0, 1.875, 'list' + i, '#ffffff', { em: 0.45 });
      }
    }
    B.quad(0, 2.2, z1Of(LAST) - WT - 0.012, 0, 0, -1, 3.0, 1.5, 'farewell', '#ffffff', { em: 0.45 });
    // entrance: gallery directory on the left wall, a leather wallet on the right
    B.quad(HW - 0.012, 2.5, -6, -1, 0, 0, 6.0, 3.0, 'directory', '#ffffff', { em: 0.35 });
    B.save(); B.tr(-3.6, 0, -6); B.ry(Math.PI / 2); MM.models.leather(B); B.restore();
  }

  function buildFixtures() {
    lights.forEach((L) => {
      if (L.p[1] < RH - 0.5) return;
      B.cyl(L.p[0], L.p[1] + 0.02, L.p[2], 0.07, 0.16, 10, '#1b1b1b', { em: 0 });
      B.quad(L.p[0], L.p[1] - 0.065, L.p[2], 0, -1, 0, 0.22, 0.22, 'lens', rooms[L.room].light, { em: 1, mesh: meshes.beam });
    });
    // light beams: faint additive cones
    beams.forEach(({ L, len, rad }) => {
      const seg = 12, d = L.dir;
      const side = norm(Math.abs(d[1]) > 0.95 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0])), up2 = cross(side, d);
      const col = L.col, w = B.white();
      for (let s = 0; s < seg; s++) {
        const a0 = (s / seg) * Math.PI * 2, a1 = ((s + 1) / seg) * Math.PI * 2;
        const ring = (a, r, t) => [L.p[0] + d[0] * t + (side[0] * Math.cos(a) + up2[0] * Math.sin(a)) * r,
          L.p[1] + d[1] * t + (side[1] * Math.cos(a) + up2[1] * Math.sin(a)) * r,
          L.p[2] + d[2] * t + (side[2] * Math.cos(a) + up2[2] * Math.sin(a)) * r];
        const pa = ring(a0, 0.05, 0.05), pb = ring(a1, 0.05, 0.05), pc = ring(a1, rad * len, len), pd = ring(a0, rad * len, len);
        const top = 0.075, bot = 0.0;
        const m = meshes.beam;
        const ct = [col[0] * top, col[1] * top, col[2] * top], cb = [col[0] * bot, col[1] * bot, col[2] * bot];
        m.v(pa, ct, 1, w[0], w[1]); m.v(pb, ct, 1, w[0], w[1]); m.v(pc, cb, 1, w[0], w[1]);
        m.v(pa, ct, 1, w[0], w[1]); m.v(pc, cb, 1, w[0], w[1]); m.v(pd, cb, 1, w[0], w[1]);
      }
    });
  }

  function buildExhibits() {
    exhibits.forEach((e) => {
      const fn = MM.models[e.model];
      B.save(); B.tr(e.wall ? e.x - e.side * 0.0 : e.x, 0, e.wz); B.ry(e.rot);
      if (fn) fn(B, e);
      B.restore();
      if (!e.wall) {
        const s = e.coll * 2.6;
        B.quad(e.x, 0.006, e.wz, 0, 1, 0, s, s, 'blob', '#000000', { a: 0.9 });
      }
    });
    // blob under the entrance wallet plinth
    B.quad(-3.6, 0.006, -6, 0, 1, 0, 2.0, 2.0, 'blob', '#000000', { a: 0.9 });
  }

  // ---------- texture atlas ----------
  function buildAtlas(maxTex) {
    const entries = [];
    MM.drawTextures((name, w, h, draw) => entries.push({ name, w, h, draw }));
    const W = 2048, pad = 6;
    entries.sort((a, b) => b.h - a.h);
    let x = 0, y = 0, rowH = 0;
    entries.forEach((e) => {
      if (x + e.w + pad > W) { x = 0; y += rowH + pad; rowH = 0; }
      e.x = x + pad / 2; e.y = y + pad / 2; x += e.w + pad; rowH = Math.max(rowH, e.h);
    });
    const used = y + rowH + pad;
    let H = 512; while (H < used) H *= 2;
    const scale = Math.min(1, maxTex / Math.max(W, H));
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    const ctx = cv.getContext('2d');
    const map = {};
    entries.forEach((e) => {
      ctx.save(); ctx.scale(scale, scale); ctx.translate(e.x, e.y);
      ctx.beginPath(); ctx.rect(0, 0, e.w, e.h); ctx.clip();
      e.draw(ctx, e.w, e.h);
      ctx.restore();
      const inset = 0.5;
      map[e.name] = { u0: (e.x + inset) / W, v0: (e.y + inset) / H, u1: (e.x + e.w - inset) / W, v1: (e.y + e.h - inset) / H };
    });
    return { canvas: cv, map };
  }

  // ---------- WebGL ----------
  const canvas = $('scene');
  let gl = null;
  try { gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: false }) || canvas.getContext('experimental-webgl'); } catch (err) { gl = null; }

  const VS = `attribute vec3 a_p; attribute vec4 a_c; attribute vec2 a_uv;
uniform mat4 u_vp; uniform mat4 u_m; uniform vec3 u_eye;
varying vec4 v_c; varying vec2 v_uv; varying float v_y; varying float v_d;
void main(){ vec4 w = u_m * vec4(a_p,1.0); v_y = w.y; v_d = distance(w.xyz, u_eye); v_c = a_c; v_uv = a_uv; gl_Position = u_vp * w; }`;
  const FS = `precision mediump float;
uniform sampler2D u_t; uniform float u_refl; uniform float u_fog; uniform vec3 u_fogc;
varying vec4 v_c; varying vec2 v_uv; varying float v_y; varying float v_d;
void main(){ vec4 t = texture2D(u_t, v_uv); vec3 c = v_c.rgb * t.rgb; float a = t.a * v_c.a;
 if (u_refl > 0.0) { c *= u_refl * exp(-v_y * 0.42); }
 float f = 1.0 / (1.0 + v_d * v_d * u_fog);
 c = c * f + u_fogc * (1.0 - f) * a;
 gl_FragColor = vec4(c * v_c.a, a); }`;

  let prog, loc = {}, bufs = {}, dynBufs = [];
  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function upload(mesh) {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.d), gl.STATIC_DRAW);
    const n = mesh.d.length / 9; mesh.d = null; return { b, n };
  }
  function initGL(tex) {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    ['a_p', 'a_c', 'a_uv'].forEach((n) => { loc[n] = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(loc[n]); });
    ['u_vp', 'u_m', 'u_eye', 'u_t', 'u_refl', 'u_fog', 'u_fogc'].forEach((n) => (loc[n] = gl.getUniformLocation(prog, n)));
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.uniform1i(loc.u_t, 0);
    gl.uniform3f(loc.u_fogc, 0.035, 0.033, 0.032);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    bufs.op = upload(meshes.op); bufs.floor = upload(meshes.floor); bufs.dec = upload(meshes.dec); bufs.beam = upload(meshes.beam); for (const k in bufs) bufs[k].tag = k;
    dynBufs = dynamics.map((d) => ({ d, op: upload(d.op), dec: upload(d.dec) }));
  }
  function draw(buf, model) {
    if (!buf.n) return;
    if (window.SKIP && window.SKIP.includes(buf.tag)) return;
    gl.uniformMatrix4fv(loc.u_m, false, model || IDM);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.b);
    gl.vertexAttribPointer(loc.a_p, 3, gl.FLOAT, false, 36, 0);
    gl.vertexAttribPointer(loc.a_c, 4, gl.FLOAT, false, 36, 12);
    gl.vertexAttribPointer(loc.a_uv, 2, gl.FLOAT, false, 36, 28);
    gl.drawArrays(gl.TRIANGLES, 0, buf.n);
  }
  const IDM = new Float32Array(ident());

  // ---------- camera ----------
  const cam = { x: 0, z: -11.2, yaw: 0, pitch: 0.12 };
  let W = 1, H = 1, dpr = 1, fovy = 1, tanX = 1, tanY = 1;
  const isSmall = () => Math.min(innerWidth, innerHeight) < 600;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, isSmall() ? 1.75 : 2);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const asp = W / H;
    // keep at least ~64 degrees across, even on a tall phone
    fovy = clamp(2 * Math.atan(Math.tan(32 * Math.PI / 180) / asp), 58 * Math.PI / 180, 92 * Math.PI / 180);
    tanY = Math.tan(fovy / 2); tanX = tanY * asp;
    dirty = true;
  }
  function basis() {
    const cp = Math.cos(cam.pitch);
    const f = [Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp];
    const r = norm(cross(f, [0, 1, 0]));
    const u = cross(r, f);
    return { f, r, u };
  }

  let dirty = true;
  function render(t) {
    const eye = [cam.x, EYE + bobY, cam.z];
    const { f } = basis();
    const P = perspective(fovy, W / H, 0.08, 140);
    const V = lookAt(eye, [eye[0] + f[0], eye[1] + f[1], eye[2] + f[2]], [0, 1, 0]);
    const VP = mul(P, V);
    const VPm = mul(VP, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.035, 0.033, 0.032, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(loc.u_fog, 0.00045);
    const dynM = dynBufs.map(({ d }) => new Float32Array(dynMatrix(d, t)));
    // 1. reflection (mirror the world under the floor)
    gl.uniformMatrix4fv(loc.u_vp, false, new Float32Array(VPm));
    gl.uniform3f(loc.u_eye, eye[0], -eye[1], eye[2]);
    gl.uniform1f(loc.u_refl, 0.8);
    gl.disable(gl.BLEND); gl.depthMask(true);
    draw(bufs.op); dynBufs.forEach((d, i) => draw(d.op, dynM[i]));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    draw(bufs.dec); dynBufs.forEach((d, i) => draw(d.dec, dynM[i]));
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    // 2. the polished floor over the reflection
    gl.uniformMatrix4fv(loc.u_vp, false, new Float32Array(VP));
    gl.uniform3f(loc.u_eye, eye[0], eye[1], eye[2]);
    gl.uniform1f(loc.u_refl, 0);
    draw(bufs.floor);
    // 3. the room
    gl.disable(gl.BLEND);
    draw(bufs.op); dynBufs.forEach((d, i) => draw(d.op, dynM[i]));
    // 4. labels, screens and pictures
    gl.enable(gl.BLEND); gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2);
    draw(bufs.dec); dynBufs.forEach((d, i) => draw(d.dec, dynM[i]));
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 5. light beams
    gl.blendFunc(gl.ONE, gl.ONE);
    draw(bufs.beam);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function dynMatrix(d, t) {
    const p = d.pivot, a = reduce ? 0 : t;
    if (d.kind === 'spin') return mul(mT(p[0], 0, p[2]), mul(mRY(a * 0.6 + d.phase), mT(-p[0], 0, -p[2])));
    if (d.kind === 'sway') return mul(mT(p[0], 0, p[2]), mul(mRY(Math.sin(a * 0.5) * 0.5), mT(-p[0], 0, -p[2])));
    if (d.kind === 'bob') return mT(0, Math.sin(a * 1.4) * 0.03, 0);
    return ident();
  }

  // ---------- movement and collision ----------
  function constrain(nx, nz, ox, oz) {
    nz = clamp(nz, ENT0 + 0.5, z1Of(LAST) - WT - 0.45);
    nx = clamp(nx, -HW + 0.45, HW - 0.45);
    for (let i = 0; i < LAST; i++) {
      const b = z1Of(i);
      if (Math.abs(nz - b) < WT + 0.4 && Math.abs(nx) > DOOR_HW - 0.35) {
        if (Math.abs(oz - b) >= WT + 0.4 || Math.abs(ox) > DOOR_HW - 0.35) nz = oz < b ? b - WT - 0.4 : b + WT + 0.4;
        else nx = clamp(nx, -(DOOR_HW - 0.35), DOOR_HW - 0.35);
      }
    }
    const obs = exhibits.filter((e) => e.coll).concat([{ x: -3.6, wz: -6, coll: 0.78 }]);
    obs.forEach((e) => {
      const dx = nx - e.x, dz = nz - e.wz, d = Math.hypot(dx, dz), m = e.coll + 0.25;
      if (d < m && d > 1e-4) { nx = e.x + dx / d * m; nz = e.wz + dz / d * m; }
    });
    return [nx, nz];
  }

  const keys = new Set();
  const pad = { fwd: 0, back: 0, left: 0, right: 0 };
  let glide = null, bobY = 0, walkPhase = 0;

  function routeTo(x1, z1) {
    const pts = [[cam.x, cam.z]];
    const ra = roomAt(cam.z), rb = roomAt(z1);
    if (ra !== rb) {
      const dir = rb > ra ? 1 : -1;
      for (let i = ra; i !== rb; i += dir) {
        const b = dir > 0 ? z1Of(i) : z0Of(i);
        pts.push([0, b - dir * 1.4], [0, b + dir * 1.4]);
      }
    }
    pts.push([x1, z1]);
    return pts;
  }
  function glideTo(x, z, yaw, pitch, done) {
    const pts = routeTo(x, z);
    const segs = []; let L = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); L += l; }
    if (reduce) {
      fadeFlash();
      cam.x = x; cam.z = z; cam.yaw = yaw; cam.pitch = pitch; dirty = true; glide = null;
      if (done) setTimeout(done, 60);
      return;
    }
    glide = { pts, segs, L, t: 0, dur: clamp(0.8 + L / 5.2, 1.0, 7.5), y0: cam.yaw, p0: cam.pitch, y1: yaw, p1: pitch, done };
  }
  function pointAt(g, s) {
    s = clamp(s, 0, g.L);
    for (let i = 0; i < g.segs.length; i++) {
      if (s <= g.segs[i] || i === g.segs.length - 1) {
        const k = g.segs[i] ? clamp(s / g.segs[i], 0, 1) : 1, a = g.pts[i], b = g.pts[i + 1];
        return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
      }
      s -= g.segs[i];
    }
    return g.pts[g.pts.length - 1];
  }
  function fadeFlash() {
    const f = $('fade'); f.classList.remove('off'); f.style.transition = 'none'; f.style.opacity = '0.6';
    requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = '0'; });
  }
  function updateGlide(dt) {
    const g = glide; g.t = Math.min(1, g.t + dt / g.dur);
    const e = g.t < 0.5 ? 4 * g.t * g.t * g.t : 1 - Math.pow(-2 * g.t + 2, 3) / 2;
    const s = e * g.L;
    const p = pointAt(g, s);
    cam.x = p[0]; cam.z = p[1];
    let yaw;
    if (g.L > 1.6) {
      const ahead = pointAt(g, s + 1.8), back = pointAt(g, s);
      let hy = Math.atan2(ahead[0] - back[0], ahead[1] - back[1]);
      if (Math.hypot(ahead[0] - back[0], ahead[1] - back[1]) < 0.05) hy = g.y1;
      yaw = lerpAng(lerpAng(g.y0, hy, smooth(0, 0.22, g.t)), g.y1, smooth(0.62, 1, g.t));
      cam.pitch = lerp(lerp(g.p0, 0, smooth(0, 0.25, g.t)), g.p1, smooth(0.62, 1, g.t));
    } else {
      yaw = lerpAng(g.y0, g.y1, smooth(0, 1, g.t)); cam.pitch = lerp(g.p0, g.p1, smooth(0, 1, g.t));
    }
    cam.yaw = yaw;
    bobY = reduce ? 0 : Math.sin(g.t * g.L * 2.2) * 0.012 * Math.sin(g.t * Math.PI);
    if (g.t >= 1) { glide = null; bobY = 0; if (g.done) g.done(); }
    dirty = true;
  }

  function stepWalk(dt) {
    const k = (c) => keys.has(c);
    const fwd = (k('KeyW') || k('ArrowUp') || pad.fwd ? 1 : 0) - (k('KeyS') || k('ArrowDown') || pad.back ? 1 : 0);
    const strafe = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0);
    const turn = (k('ArrowRight') || k('KeyE') || pad.right ? 1 : 0) - (k('ArrowLeft') || k('KeyQ') || pad.left ? 1 : 0);
    if (!fwd && !strafe && !turn) { if (bobY) { bobY *= 0.8; dirty = true; } return false; }
    userActed();
    cam.yaw -= turn * 1.7 * dt;
    const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.2 : 3.0) * dt;
    const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
    const nx = cam.x + (sy * fwd - cy * strafe) * sp, nz = cam.z + (cy * fwd + sy * strafe) * sp;
    const c = constrain(nx, nz, cam.x, cam.z);
    cam.x = c[0]; cam.z = c[1];
    if (fwd || strafe) { walkPhase += dt * 8; bobY = reduce ? 0 : Math.sin(walkPhase) * 0.02; }
    cam.pitch *= 1 - Math.min(1, dt * 0.6) * (fwd ? 1 : 0);
    dirty = true;
    return true;
  }

  // ---------- projection helpers for tapping ----------
  function project(p) {
    const { f, r, u } = basis();
    const d = [p[0] - cam.x, p[1] - EYE, p[2] - cam.z];
    const z = dot(d, f);
    if (z < 0.2) return null;
    const x = dot(d, r) / (z * tanX), y = dot(d, u) / (z * tanY);
    return { sx: (x + 1) / 2 * W, sy: (1 - y) / 2 * H, z, scale: (H / 2) / (z * tanY) };
  }
  function visibleFrom(x, z) {
    // is the straight line from the visitor to (x,z) free of partition walls (only doorways)?
    const a = Math.min(cam.z, z), b = Math.max(cam.z, z);
    for (let i = 0; i < LAST; i++) {
      const w = z1Of(i);
      if (w > a && w < b) {
        const t = (w - cam.z) / (z - cam.z), xi = cam.x + (x - cam.x) * t;
        if (Math.abs(xi) > DOOR_HW) return false;
      }
    }
    return true;
  }
  function pickAt(px, py) {
    let best = null;
    exhibits.forEach((e) => {
      const s = project(e.pick);
      if (!s || s.z > 26 || !visibleFrom(e.pick[0], e.pick[2])) return;
      const rad = Math.max(30, e.pr * s.scale * 1.15);
      const d = Math.hypot(s.sx - px, s.sy - py);
      if (d < rad && (!best || s.z < best.z)) best = { e, z: s.z };
    });
    return best && best.e;
  }
  function floorAt(px, py) {
    const { f, r, u } = basis();
    const nx = (px / W) * 2 - 1, ny = 1 - (py / H) * 2;
    const d = [f[0] + r[0] * nx * tanX + u[0] * ny * tanY, f[1] + r[1] * nx * tanX + u[1] * ny * tanY, f[2] + r[2] * nx * tanX + u[2] * ny * tanY];
    if (d[1] > -0.02) return null;
    const t = -EYE / d[1];
    let x = cam.x + d[0] * t, z = cam.z + d[2] * t;
    const L = Math.hypot(x - cam.x, z - cam.z);
    if (L > 14) { x = cam.x + (x - cam.x) * 14 / L; z = cam.z + (z - cam.z) * 14 / L; }
    if (!visibleFrom(x, z)) return null;
    const c = constrain(x, z, x, z);
    return c;
  }

  // ---------- UI: placards ----------
  let current = null, openMode = null, dismissed = null;
  const placard = $('placard');
  function wikiLabel(s) { try { return decodeURIComponent(s.url.split('/wiki/')[1] || '').replace(/_/g, ' '); } catch (e) { return s.label; } }
  function openPlacard(e, mode) {
    if (current === e && openMode === mode && !placard.hidden) return;
    current = e; openMode = mode;
    const r = rooms[e.room];
    const list = roomExhibits[e.room], k = list.indexOf(e);
    $('plKicker').textContent = `Gallery ${r.n} · ${r.short}`;
    $('plTitle').textContent = e.title;
    $('plYear').textContent = e.year;
    const body = $('plBody'); body.textContent = '';
    e.text.forEach((t) => { const p = document.createElement('p'); p.textContent = t; body.appendChild(p); });
    if (e.forecasts) {
      const ol = document.createElement('ol');
      MM.forecasts.forEach((f) => {
        const li = document.createElement('li');
        li.innerHTML = `<b>${f.made}</b> · ${esc(f.who)}, ${esc(f.where)}: ${esc(f.claim)} <span class="oc oc-${f.outcome}">${MM.outcomeLabel[f.outcome]}</span><span class="note2">${esc(f.note)} <a href="${f.src[0].url}" target="_blank" rel="noopener">Source ↗</a></span>`;
        ol.appendChild(li);
      });
      body.appendChild(ol);
    }
    const srcs = e.src || [];
    $('plSrc').innerHTML = srcs.length ? 'Source: ' + srcs.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}: ${esc(wikiLabel(s))} ↗</a>`).join(' · ') : 'Sources are linked on each line above.';
    $('plCount').textContent = `${e.index + 1} of ${exhibits.length}`;
    placard.hidden = false; placard.classList.remove('show'); void placard.offsetWidth; placard.classList.add('show');
    document.body.classList.add('placard-open');
    placard.scrollTop = 0;
  }
  function closePlacard(byUser) {
    if (placard.hidden) return;
    if (byUser && current) dismissed = current;
    placard.hidden = true; current = null; openMode = null;
    document.body.classList.remove('placard-open');
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function viewFor(e) {
    // desktop: placard sits on the right, so turn a little to put the exhibit left of centre.
    // phone: the placard is a bottom sheet, so tilt down to lift the exhibit up the screen.
    if (W > 760) return [e.vyaw - Math.atan(0.26 * tanX) * 0.9, e.vpitch];
    return [e.vyaw, e.vpitch - Math.atan(0.36 * tanY) * 0.9];
  }
  function goExhibit(e, mode) {
    closePlacard();
    const v = viewFor(e);
    glideTo(e.vx, e.vz, v[0], v[1], () => openPlacard(e, mode || 'tap'));
  }
  $('plClose').addEventListener('click', () => { closePlacard(true); if (tour) pauseTour(true); canvas.focus({ preventScroll: true }); });
  $('plPrev').addEventListener('click', () => { if (!current) return; if (tour) { tourStep(-1); return; } goExhibit(exhibits[(current.index - 1 + exhibits.length) % exhibits.length]); });
  $('plNext').addEventListener('click', () => { if (!current) return; if (tour) { tourStep(1); return; } goExhibit(exhibits[(current.index + 1) % exhibits.length]); });

  // proximity: placards open when you walk up to an exhibit and face it
  function proximity() {
    if (glide || tour) return;
    const { f } = basis();
    let best = null, bd = 1e9;
    const room = roomAt(cam.z);
    roomExhibits[room].forEach((e) => {
      const tx = e.wall ? e.x : e.x, dx = tx - cam.x, dz = e.wz - cam.z;
      const d = Math.hypot(dx, dz);
      const lim = e.wall ? 5.6 : 3.1;
      if (d > lim) { if (dismissed === e && d > lim + 0.8) dismissed = null; return; }
      const ang = Math.abs(angDiff(Math.atan2(f[0], f[2]), Math.atan2(dx, dz)));
      if (ang > 0.8) return;
      if (d < bd) { bd = d; best = e; }
    });
    if (best && best !== dismissed && best !== current && openMode !== 'tap') openPlacard(best, 'prox');
    else if (!best && current && openMode === 'prox') closePlacard();
    else if (current && openMode === 'tap' && Math.hypot(current.x - cam.x, current.wz - cam.z) > 7.5) closePlacard();
  }

  // ---------- UI: rooms, curator's note, minimap ----------
  let lastRoom = -1;
  function roomChanged(i) {
    const r = rooms[i];
    document.documentElement.style.setProperty('--accent', r.wallL || r.wall);
    $('where').textContent = i === 0 ? 'Entrance hall · 1976–2026' : `Gallery ${r.n} · ${r.short} · ${r.years}`;
    const note = $('note');
    if (i === 0) {
      $('noteKicker').textContent = 'Welcome';
      $('noteText').textContent = 'Six galleries, fifty years. Each room holds one big idea about how the wallet came apart.';
    } else {
      $('noteKicker').textContent = `Curator’s note · Gallery ${r.n}`;
      $('noteText').textContent = r.note;
    }
    note.classList.remove('flash'); void note.offsetWidth; note.classList.add('flash');
    document.querySelectorAll('.room-hit').forEach((g) => g.setAttribute('aria-current', String(+g.dataset.room === i)));
  }

  const SVGNS = 'http://www.w3.org/2000/svg';
  function planSVG(big) {
    const totalL = z1Of(LAST) - ENT0;
    const s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', `${ENT0 - 0.5} -0.5 ${totalL + 1} ${RW + 1}`);
    s.setAttribute('role', 'group');
    for (let i = 0; i <= LAST; i++) {
      const r = rooms[i], z0 = z0Of(i), z1 = z1Of(i);
      const g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', 'room-hit'); g.dataset.room = i; g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
      g.setAttribute('aria-label', i === 0 ? 'Entrance hall' : `Gallery ${r.n}: ${r.short}, ${r.years}`);
      const rect = document.createElementNS(SVGNS, 'rect');
      rect.setAttribute('class', 'room'); rect.setAttribute('x', z0 + 0.15); rect.setAttribute('y', 0); rect.setAttribute('width', z1 - z0 - 0.3); rect.setAttribute('height', RW);
      rect.setAttribute('fill', r.wallL || r.wall); rect.setAttribute('stroke', '#111'); rect.setAttribute('stroke-width', 0.35);
      g.appendChild(rect);
      if (r.wallL) { const p = document.createElementNS(SVGNS, 'rect'); p.setAttribute('x', z0 + 0.15); p.setAttribute('y', RW / 2); p.setAttribute('width', z1 - z0 - 0.3); p.setAttribute('height', RW / 2); p.setAttribute('fill', r.wallR); p.setAttribute('pointer-events', 'none'); g.appendChild(p); }
      const tx = document.createElementNS(SVGNS, 'text');
      tx.setAttribute('x', (z0 + z1) / 2); tx.setAttribute('y', RW / 2 + (big ? 1.2 : 2.2)); tx.setAttribute('text-anchor', 'middle');
      tx.setAttribute('font-size', big ? (i === 0 ? 2.1 : 3.0) : 6); tx.setAttribute('font-weight', 800); tx.setAttribute('font-family', 'Archivo, Arial, sans-serif');
      const light = ['entrance', 'g6', 'g3'].includes(r.id);
      tx.setAttribute('fill', light ? '#111' : '#fff'); tx.setAttribute('pointer-events', 'none');
      tx.textContent = i === 0 ? (big ? 'Entrance' : 'E') : big ? `${r.n}` : String(r.n);
      g.appendChild(tx);
      g.addEventListener('click', () => goRoom(i));
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); goRoom(i); } });
      s.appendChild(g);
    }
    // doorways
    for (let i = 0; i < LAST; i++) {
      const d = document.createElementNS(SVGNS, 'rect');
      d.setAttribute('x', z1Of(i) - 0.5); d.setAttribute('y', HW - DOOR_HW); d.setAttribute('width', 1); d.setAttribute('height', DOOR_HW * 2);
      d.setAttribute('fill', '#fbfaf8'); d.setAttribute('pointer-events', 'none'); s.appendChild(d);
    }
    exhibits.forEach((e) => {
      const c = document.createElementNS(SVGNS, big ? 'g' : 'circle');
      const cx = e.wz, cy = HW - e.x;
      if (big) {
        c.setAttribute('class', 'exh-dot'); c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button');
        c.setAttribute('aria-label', `${e.title}, ${e.year}`);
        const ci = document.createElementNS(SVGNS, 'circle');
        ci.setAttribute('cx', cx); ci.setAttribute('cy', clamp(cy, 0.9, RW - 0.9)); ci.setAttribute('r', 0.75); ci.setAttribute('fill', '#fff'); ci.setAttribute('stroke', '#111'); ci.setAttribute('stroke-width', 0.25);
        const t = document.createElementNS(SVGNS, 'title'); t.textContent = `${e.title} (${e.year})`;
        c.appendChild(ci); c.appendChild(t);
        c.addEventListener('click', (ev) => { ev.stopPropagation(); closeMap(); goExhibit(e); });
        c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); closeMap(); goExhibit(e); } });
      } else {
        c.setAttribute('cx', cx); c.setAttribute('cy', clamp(cy, 0.9, RW - 0.9)); c.setAttribute('r', 0.7); c.setAttribute('fill', '#fff'); c.setAttribute('pointer-events', 'none'); c.setAttribute('opacity', 0.85);
      }
      s.appendChild(c);
    });
    const me = document.createElementNS(SVGNS, 'g'); me.setAttribute('class', 'me'); me.setAttribute('pointer-events', 'none');
    const halo = document.createElementNS(SVGNS, 'circle'); halo.setAttribute('r', big ? 1.6 : 2.2); halo.setAttribute('fill', '#ffb000'); halo.setAttribute('opacity', 0.35);
    const arrow = document.createElementNS(SVGNS, 'path'); arrow.setAttribute('d', big ? 'M0 -1.3 L1.1 1.1 L0 0.5 L-1.1 1.1 Z' : 'M0 -1.8 L1.5 1.5 L0 0.7 L-1.5 1.5 Z');
    arrow.setAttribute('fill', '#111'); arrow.setAttribute('stroke', '#ffb000'); arrow.setAttribute('stroke-width', 0.35);
    me.appendChild(halo); me.appendChild(arrow); s.appendChild(me);
    return s;
  }
  let miniSVG, bigSVG;
  function buildMinimap() {
    const mm = $('minimap');
    const cap = document.createElement('div'); cap.className = 'mm-cap';
    cap.innerHTML = '<span>Floor plan</span><span id="mmWhere">You are here</span>';
    mm.appendChild(cap);
    miniSVG = planSVG(false); mm.appendChild(miniSVG);
    bigSVG = planSVG(true); $('mpPlan').appendChild(bigSVG);
    const list = $('mpList');
    rooms.forEach((r, i) => {
      if (i === 0) return;
      const div = document.createElement('div'); div.className = 'mp-room';
      div.innerHTML = `<h3><span class="sw" style="background:${r.wallL || r.wall}"></span><button type="button">${r.n}. ${esc(r.short)} <span style="font-weight:500;color:#666">${r.years}</span></button></h3><ul></ul>`;
      div.querySelector('h3 button').addEventListener('click', () => { closeMap(); goRoom(i); });
      const ul = div.querySelector('ul');
      roomExhibits[i].forEach((e) => {
        const li = document.createElement('li');
        const b = document.createElement('button'); b.type = 'button';
        b.innerHTML = `<span class="y">${esc(e.year.split(' ')[0])}</span>${esc(e.title)}`;
        b.addEventListener('click', () => { closeMap(); goExhibit(e); });
        li.appendChild(b); ul.appendChild(li);
      });
      list.appendChild(div);
    });
  }
  function updateMarkers() {
    [miniSVG, bigSVG].forEach((s) => {
      if (!s) return;
      const me = s.querySelector('.me');
      // plan x = world z, plan y = HW - world x; heading (sin yaw, cos yaw) -> plan (cos yaw, -sin yaw)
      const ang = Math.atan2(-Math.sin(cam.yaw), Math.cos(cam.yaw)) * 180 / Math.PI + 90;
      me.setAttribute('transform', `translate(${cam.z.toFixed(2)} ${(HW - cam.x).toFixed(2)}) rotate(${ang.toFixed(1)})`);
    });
  }
  function goRoom(i) {
    closePlacard();
    if (tour) stopTour();
    const z = z0Of(i) + (i === 0 ? 1.4 : 1.2);
    glideTo(0, z, 0, 0.12);
  }

  // ---------- map panel ----------
  const mapPanel = $('mapPanel');
  function openMap() { mapPanel.hidden = false; $('mapBtn').setAttribute('aria-expanded', 'true'); $('mapClose').focus(); }
  function closeMap() { mapPanel.hidden = true; $('mapBtn').setAttribute('aria-expanded', 'false'); }
  $('mapBtn').addEventListener('click', () => (mapPanel.hidden ? openMap() : closeMap()));
  $('mapClose').addEventListener('click', () => { closeMap(); $('mapBtn').focus(); });
  mapPanel.addEventListener('click', (ev) => { if (ev.target === mapPanel) closeMap(); });

  // ---------- guided tour ----------
  let tour = null;
  const tourStops = [];
  for (let i = 1; i <= LAST; i++) {
    tourStops.push({ room: i });
    roomExhibits[i].forEach((e) => tourStops.push({ e }));
  }
  function startTour() {
    closeMap();
    tour = { i: -1, playing: true, timer: null };
    $('tourbar').hidden = false; document.body.classList.add('touring');
    $('tourBtn').setAttribute('aria-pressed', 'true');
    userActed();
    tourStep(1);
  }
  function stopTour() {
    if (!tour) return;
    clearTimeout(tour.timer); tour = null;
    $('tourbar').hidden = true; document.body.classList.remove('touring');
    $('tourBtn').setAttribute('aria-pressed', 'false');
  }
  function setPlayIcon() {
    const p = tour && tour.playing;
    $('tbPlay').setAttribute('aria-label', p ? 'Pause tour' : 'Resume tour');
    $('tbPlayIcon').innerHTML = p ? '<path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/>' : '<path d="M4 2.5v11l9-5.5z" fill="currentColor"/>';
  }
  function pauseTour(paused) { if (!tour) return; tour.playing = !paused; clearTimeout(tour.timer); if (tour.playing) schedule(); setPlayIcon(); }
  function schedule() {
    clearTimeout(tour.timer);
    if (!tour.playing || glide) return;
    const st = tourStops[tour.i];
    const ms = st.e ? 4000 + (st.e.text.join(' ').length * 32) + (st.e.forecasts ? 9000 : 0) : 6000;
    tour.timer = setTimeout(() => tourStep(1), ms);
  }
  function tourStep(d) {
    if (!tour) return;
    clearTimeout(tour.timer);
    tour.i += d;
    if (tour.i >= tourStops.length) { stopTour(); closePlacard(); glideTo(0, z1Of(LAST) - 6, 0, 0.1); return; }
    if (tour.i < 0) tour.i = 0;
    const st = tourStops[tour.i];
    const r = rooms[st.room || st.e.room];
    $('tbText').textContent = `Tour · Gallery ${r.n} · ${tour.i + 1}/${tourStops.length}`;
    closePlacard();
    if (st.e) glideTo(st.e.vx, st.e.vz, viewFor(st.e)[0], viewFor(st.e)[1], () => { openPlacard(st.e, 'tour'); schedule(); });
    else glideTo(0, z0Of(st.room) + 1.6, 0, 0.2, () => { const n = $('note'); n.classList.remove('flash'); void n.offsetWidth; n.classList.add('flash'); schedule(); });
    setPlayIcon();
  }
  $('tourBtn').addEventListener('click', () => (tour ? stopTour() : startTour()));
  $('tbStop').addEventListener('click', () => { stopTour(); closePlacard(); });
  $('tbNext').addEventListener('click', () => tourStep(1));
  $('tbPrev').addEventListener('click', () => tourStep(-1));
  $('tbPlay').addEventListener('click', () => pauseTour(tour && tour.playing));

  // ---------- input ----------
  let firstAct = false;
  function userActed() {
    if (firstAct) return; firstAct = true;
    setTimeout(() => $('hint').classList.add('gone'), 2500);
  }
  window.addEventListener('keydown', (ev) => {
    if (ev.target.closest && ev.target.closest('input, textarea')) return;
    if (ev.key === 'Escape') { if (!mapPanel.hidden) closeMap(); else if (current) closePlacard(true); else if (tour) stopTour(); return; }
    if (!mapPanel.hidden) return;
    const moveKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
    if (!moveKeys.includes(ev.code)) { if (ev.key === 'm' || ev.key === 'M') openMap(); return; }
    const onButton = ev.target.closest && ev.target.closest('button, a, [role=button]');
    if (onButton && ev.code.startsWith('Arrow')) return;
    ev.preventDefault();
    if (ev.code.startsWith('Shift')) { keys.add(ev.code); return; }
    keys.add(ev.code);
    if (glide) glide = null;
    if (tour) stopTour();
    if (openMode === 'tour') closePlacard();
  });
  window.addEventListener('keyup', (ev) => keys.delete(ev.code));
  window.addEventListener('blur', () => { keys.clear(); Object.keys(pad).forEach((k) => (pad[k] = 0)); });

  document.querySelectorAll('.pad-btn').forEach((b) => {
    const k = b.dataset.move;
    const on = (ev) => { ev.preventDefault(); pad[k] = 1; b.classList.add('on'); if (glide) glide = null; if (tour) stopTour(); try { b.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } };
    const off = () => { pad[k] = 0; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    b.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pad[k] = 1; b.classList.add('on'); } });
    b.addEventListener('keyup', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') off(); });
    b.addEventListener('contextmenu', (ev) => ev.preventDefault());
  });

  let drag = null;
  canvas.addEventListener('pointerdown', (ev) => {
    if (drag) return;
    drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY, t: performance.now(), moved: false };
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    drag.x = ev.clientX; drag.y = ev.clientY;
    if (!drag.moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) > 6) { drag.moved = true; userActed(); if (glide) glide = null; if (tour) pauseTour(true); }
    if (!drag.moved) return;
    const k = (fovy / H) * 1.1;
    cam.yaw += dx * k; cam.pitch = clamp(cam.pitch + dy * k, -1.0, 1.0);
    dirty = true;
  });
  const endDrag = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const wasTap = !drag.moved && performance.now() - drag.t < 600;
    drag = null;
    if (!wasTap) return;
    userActed();
    const rect = canvas.getBoundingClientRect();
    const px = ev.clientX - rect.left, py = ev.clientY - rect.top;
    const e = pickAt(px, py);
    if (tour) stopTour();
    if (e) { goExhibit(e, 'tap'); return; }
    const fp = floorAt(px, py);
    if (fp) { if (openMode !== 'tap') closePlacard(); glideTo(fp[0], fp[1], cam.yaw, cam.pitch * 0.5); }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', (ev) => { if (drag && ev.pointerId === drag.id) drag = null; });
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault(); userActed();
    const d = clamp(-ev.deltaY * 0.004, -0.6, 0.6);
    const c = constrain(cam.x + Math.sin(cam.yaw) * d, cam.z + Math.cos(cam.yaw) * d, cam.x, cam.z);
    cam.x = c[0]; cam.z = c[1]; dirty = true;
  }, { passive: false });
  window.addEventListener('resize', resize);

  // ---------- main loop ----------
  let last = performance.now(), proxT = 0, uiT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (glide) updateGlide(dt); else stepWalk(dt);
    proxT += dt; uiT += dt;
    if (proxT > 0.15) { proxT = 0; proximity(); }
    const room = roomAt(cam.z);
    if (room !== lastRoom) { lastRoom = room; roomChanged(room); }
    if (uiT > 0.05) { uiT = 0; updateMarkers(); }
    if (!document.hidden && gl) render(now / 1000);
    requestAnimationFrame(frame);
  }

  // ---------- boot ----------
  function noGL(err) {
    if (err) console.warn(err);
    $('nogl').hidden = false; $('fade').classList.add('off');
    buildMinimap(); roomChanged(0); lastRoom = 0;
    requestAnimationFrame(frame);
  }
  async function boot() {
    if (!gl) { noGL(); return; }
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.race([
          Promise.all(['500 20px Archivo', '600 20px Archivo', '700 20px Archivo', '800 20px Archivo'].map((f) => document.fonts.load(f))),
          new Promise((r) => setTimeout(r, 2200)),
        ]);
      }
    } catch (e) { /* fall back to system fonts */ }
    try {
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
      const A = buildAtlas(maxTex);
      atlas = A.map;
      buildLights();
      for (let i = 0; i <= LAST; i++) buildRoom(i);
      buildDoors();
      buildStatementWalls();
      buildExhibits();
      buildFixtures();
      initGL(A.canvas);
    } catch (err) { gl = null; noGL(err); return; }
    buildMinimap();
    resize();
    roomChanged(0); lastRoom = 0;
    requestAnimationFrame((t) => { last = t; frame(t); requestAnimationFrame(() => $('fade').classList.add('off')); });
    MM.debug = { jump(i) { const e = exhibits[i]; glide = null; cam.x = e.vx; cam.z = e.vz; const v = viewFor(e); cam.yaw = v[0]; cam.pitch = v[1]; openPlacard(e, 'tap'); }, cam, goExhibit, startTour, exhibits, glideTo, pickAt, project, get glide() { return glide; }, get current() { return current; } };
  }
  boot();
})();
