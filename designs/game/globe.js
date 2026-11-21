/* Paid in Full: the world-map hub. A stylised globe drawn as a ledger page
   (ruled latitude lines, ink coastlines), chapter pins, and a small plane
   that flies between countries. Coastlines are rough, hand-placed outlines,
   not real map data. */
(function () {
  'use strict';
  const LC = window.LC = window.LC || {};
  const T = window.THREE;
  if (!T || !LC.world) return;
  const G = LC.globe = {};
  const R = 10;

  // very rough continent outlines [lon, lat]
  const LAND = [
    [[-168, 65], [-140, 70], [-95, 72], [-80, 63], [-60, 55], [-52, 47], [-67, 44], [-75, 35], [-81, 25], [-90, 29], [-97, 26], [-97, 20], [-87, 15], [-83, 9], [-79, 8], [-92, 15], [-105, 20], [-112, 30], [-117, 33], [-124, 40], [-124, 48], [-135, 58], [-150, 60], [-165, 60]],
    [[-45, 60], [-20, 70], [-25, 82], [-60, 82], [-70, 76], [-55, 68]],
    [[-79, 8], [-60, 10], [-50, 0], [-35, -6], [-38, -15], [-48, -26], [-58, -38], [-65, -42], [-68, -55], [-74, -50], [-71, -30], [-70, -18], [-81, -5]],
    [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [10, 58], [5, 62], [15, 69], [28, 71], [40, 67], [45, 55], [40, 45], [30, 41], [26, 38], [22, 37], [18, 40], [12, 44], [13, 38], [8, 44], [3, 43], [-2, 36]],
    [[-5, 50], [1, 51], [0, 53], [-3, 56], [-5, 58], [-6, 55], [-3, 54]],
    [[-17, 21], [-10, 30], [-6, 35], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 11], [40, -2], [40, -15], [35, -25], [20, -35], [17, -30], [12, -17], [13, -5], [9, 4], [-8, 4], [-16, 12]],
    [[44, -13], [50, -15], [48, -25], [44, -24]],
    [[26, 38], [36, 36], [35, 31], [43, 13], [60, 22], [67, 25], [73, 20], [77, 8], [80, 15], [88, 22], [92, 20], [98, 10], [104, 1], [106, 10], [108, 21], [117, 23], [122, 30], [121, 40], [130, 43], [142, 52], [160, 60], [180, 66], [180, 72], [140, 73], [100, 78], [70, 73], [60, 68], [45, 55], [40, 45]],
    [[130, 31], [132, 34], [136, 34], [140, 35], [141, 39], [142, 44], [145, 44], [141, 41], [140, 37], [137, 37], [133, 35], [130, 33]],
    [[114, -22], [122, -18], [131, -12], [137, -12], [142, -11], [146, -19], [153, -25], [150, -37], [141, -38], [131, -31], [115, -34]],
    [[95, 5], [105, -6], [115, -8], [120, -9], [110, -3], [100, 2]],
    [[110, 1], [118, 7], [119, 0], [116, -4], [110, -2]],
    [[132, -1], [141, -3], [150, -10], [141, -9], [134, -4]]
  ];

  let scene, camera, globe, pinGroup, plane, arc, stars;
  G.pins = {};
  function ll(lon, lat, r) {
    const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180;
    return new T.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
  }
  G.ll = ll;

  G.init = function () {
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(40, 1, 0.1, 500);
    scene.add(new T.HemisphereLight(0xdfe8ff, 0x0a1410, 0.9));
    const key = new T.DirectionalLight(0xfff0d8, 2.2); key.position.set(-20, 14, 24); scene.add(key);
    const rim = new T.DirectionalLight(0x4fe3a6, 1.2); rim.position.set(20, -6, -20); scene.add(rim);
    // texture: equirectangular ledger map
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024;
    const g = cv.getContext('2d');
    g.fillStyle = '#0c2630'; g.fillRect(0, 0, 2048, 1024);
    g.strokeStyle = 'rgba(79,227,166,.16)'; g.lineWidth = 1.5;
    for (let y = 0; y <= 1024; y += 1024 / 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); }
    for (let x = 0; x <= 2048; x += 2048 / 36) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
    const P = (lon, lat) => [(lon + 180) / 360 * 2048, (90 - lat) / 180 * 1024];
    for (const poly of LAND) {
      g.beginPath(); poly.forEach((p, i) => { const [x, y] = P(p[0], p[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
      g.fillStyle = '#e8e6d4'; g.fill();
      g.save(); g.clip();
      g.strokeStyle = 'rgba(31,122,85,.28)'; g.lineWidth = 2;
      for (let y = 0; y < 1024; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); }
      g.restore();
      g.strokeStyle = '#1f7a55'; g.lineWidth = 3; g.stroke();
    }
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
    globe = new T.Mesh(new T.SphereGeometry(R, 96, 64), new T.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.05 }));
    scene.add(globe);
    const atm = new T.Mesh(new T.SphereGeometry(R * 1.04, 64, 32), new T.ShaderMaterial({
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(vec3(0.31,0.89,0.65)*f*1.4, f); }',
      transparent: true, blending: T.AdditiveBlending, side: T.BackSide, depthWrite: false
    }));
    atm.scale.setScalar(1.0); scene.add(atm);
    pinGroup = new T.Group(); globe.add(pinGroup);
    // stars
    const sp = []; const r = LC.rng(3);
    for (let i = 0; i < 1200; i++) { const v = new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(120 + r() * 60); sp.push(v.x, v.y, v.z); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    stars = new T.Points(sg, new T.PointsMaterial({ color: 0xdff6ea, size: 0.6, sizeAttenuation: true }));
    scene.add(stars);
    // plane
    plane = new T.Group();
    const pm = new T.MeshStandardMaterial({ color: '#eef1e4', roughness: 0.4, metalness: 0.3 });
    const body = new T.Mesh(new T.CylinderGeometry(0.07, 0.05, 0.7, 10).rotateX(Math.PI / 2), pm); plane.add(body);
    const wing = new T.Mesh(new T.BoxGeometry(0.9, 0.02, 0.16), pm); wing.position.z = 0.05; plane.add(wing);
    const tail = new T.Mesh(new T.BoxGeometry(0.3, 0.02, 0.08), pm); tail.position.z = -0.3; plane.add(tail);
    const fin = new T.Mesh(new T.BoxGeometry(0.02, 0.14, 0.1), new T.MeshStandardMaterial({ color: '#1f7a55' })); fin.position.set(0, 0.07, -0.3); plane.add(fin);
    plane.visible = false; scene.add(plane);
    G.scene = scene; G.camera = camera;
  };

  G.setPins = function (places, done, current) {
    while (pinGroup.children.length) pinGroup.remove(pinGroup.children[0]);
    places.forEach((p) => {
      const pos = ll(p.lon, p.lat, R);
      const isDone = done.has(p.id), isCur = p.id === current;
      const col = isCur ? '#f4b63f' : (isDone ? '#4fe3a6' : '#d9432b');
      const stem = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.8, 6), new T.MeshBasicMaterial({ color: col }));
      stem.position.copy(pos.clone().multiplyScalar(1.04)); stem.lookAt(0, 0, 0); stem.rotateX(Math.PI / 2); pinGroup.add(stem);
      const head = new T.Mesh(new T.SphereGeometry(isCur ? 0.2 : 0.14, 12, 8), new T.MeshBasicMaterial({ color: col }));
      head.position.copy(pos.clone().multiplyScalar(1.08)); pinGroup.add(head);
      G.pins[p.id] = head;
    });
  };

  // camera looks at a lon/lat from a distance
  function camFor(lon, lat, dist) { return ll(lon, lat, dist); }
  G.idle = function (t, focus) {
    globe.rotation.y = 0;
    const lon = focus ? focus.lon : -40 + t * 6, lat = focus ? focus.lat * 0.6 + 8 : 22;
    camera.position.copy(camFor(lon + (focus ? Math.sin(t * 0.2) * 6 : 0), lat, 30));
    camera.lookAt(0, 0, 0);
    plane.visible = false; if (arc) arc.visible = false;
  };
  // flight: progress p 0..1 from a to b; returns nothing
  G.flight = function (a, b, p, reduced) {
    const va = ll(a.lon, a.lat, 1).normalize(), vb = ll(b.lon, b.lat, 1).normalize();
    const ang = va.angleTo(vb);
    const slerp = (t) => {
      if (ang < 1e-3) return va.clone();
      const s = Math.sin(ang);
      return va.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).add(vb.clone().multiplyScalar(Math.sin(t * ang) / s));
    };
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const h = R + 0.4 + Math.sin(Math.PI * e) * Math.max(1.2, ang * 2.2);
    const pos = slerp(e).multiplyScalar(h);
    const ahead = slerp(Math.min(1, e + 0.01)).multiplyScalar(R + 0.4 + Math.sin(Math.PI * Math.min(1, e + 0.01)) * Math.max(1.2, ang * 2.2));
    plane.visible = ang > 1e-3; plane.position.copy(pos); plane.lookAt(ahead); plane.up.copy(pos.clone().normalize());
    // arc line
    if (!arc || arc.userData.key !== a.id + b.id) {
      if (arc) scene.remove(arc);
      const pts = []; for (let i = 0; i <= 64; i++) { const t = i / 64; pts.push(slerp(t).multiplyScalar(R + 0.4 + Math.sin(Math.PI * t) * Math.max(1.2, ang * 2.2))); }
      arc = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: 0xf4b63f, dashSize: 0.3, gapSize: 0.2 }));
      arc.computeLineDistances(); arc.userData.key = a.id + b.id; scene.add(arc);
    }
    arc.visible = true;
    const camDir = pos.clone().normalize();
    const side = new T.Vector3().crossVectors(camDir, ahead.clone().sub(pos).normalize()).normalize();
    const want = camDir.clone().multiplyScalar(R + 14).add(side.multiplyScalar(reduced ? 0 : 3));
    camera.position.copy(want); camera.lookAt(pos.clone().multiplyScalar(0.7));
    if (ang < 1e-3) { // same place: spin the globe for a "rewind"
      const lonOff = (1 - e) * 360;
      camera.position.copy(ll(a.lon + lonOff, a.lat * 0.6 + 8, 30)); camera.lookAt(0, 0, 0);
    }
  };
  G.resize = function (w, h) { camera.aspect = w / h; camera.fov = w < h ? 58 : 40; camera.updateProjectionMatrix(); };
})();
