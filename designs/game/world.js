/* Paid in Full: the 3D engine.
   One compact 4 x 4 block neighbourhood with a ring road. Each chapter swaps
   in a "country kit": sky and light, facades, roofs, vehicles, street props,
   signage and which side of the road traffic keeps to.
   Every mesh and texture is generated in code. three.js r147 (global THREE). */
(function () {
  'use strict';
  const LC = window.LC = window.LC || {};
  const T = window.THREE;
  if (!T) return;

  const LINES = [-96, -48, 0, 48, 96];
  const BLOCKS = [-72, -24, 24, 72];
  const EDGE = 101;
  LC.LINES = LINES; LC.BLOCKS = BLOCKS; LC.EDGE = EDGE;

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  LC.rng = rng;
  function nearestBlock(v) { const b = Math.round((v - 24) / 48) * 48 + 24; return Math.max(-72, Math.min(72, b)); }
  LC.nearestBlock = nearestBlock;

  /* ================= vehicle shapes ================= */
  const SH = {
    wagon: { len: 5.5, wid: 2.2, h: 0.72, cabLen: 3.2, cabH: 0.72, cabOff: -0.6, wood: true },
    sedan70: { len: 5.6, wid: 2.2, h: 0.7, cabLen: 2.5, cabH: 0.7, cabOff: -0.3 },
    pickup: { len: 5.2, wid: 2.0, h: 0.85, cabLen: 1.7, cabH: 0.8, cabOff: 0.6 },
    compact: { len: 4.3, wid: 1.9, h: 0.78, cabLen: 2.3, cabH: 0.78, cabOff: -0.1 },
    sedan: { len: 4.7, wid: 1.95, h: 0.8, cabLen: 2.4, cabH: 0.72, cabOff: -0.15 },
    suv: { len: 4.8, wid: 2.05, h: 1.0, cabLen: 2.9, cabH: 0.78, cabOff: -0.25 },
    kei: { len: 3.4, wid: 1.5, h: 0.9, cabLen: 2.3, cabH: 0.9, cabOff: -0.2 },
    taxi: { len: 4.6, wid: 1.8, h: 0.8, cabLen: 2.2, cabH: 0.72, cabOff: -0.1 },
    van: { len: 4.6, wid: 1.9, h: 1.0, cabLen: 3.8, cabH: 0.95, cabOff: -0.3 },
    matatu: { len: 5.6, wid: 2.1, h: 1.2, cabLen: 4.8, cabH: 0.9, cabOff: -0.3, stripe: true },
    tuk: { len: 2.9, wid: 1.4, h: 0.75, cabLen: 2.1, cabH: 1.0, cabOff: -0.25, tuk: true },
    bus: { len: 9.5, wid: 2.4, h: 1.4, cabLen: 9.0, cabH: 1.1, cabOff: 0 },
    jitney: { len: 6.2, wid: 2.1, h: 1.2, cabLen: 5.4, cabH: 0.85, cabOff: -0.2, stripe: true },
    hatch: { len: 4.1, wid: 1.85, h: 0.8, cabLen: 2.4, cabH: 0.75, cabOff: -0.35 },
    ev: { len: 4.7, wid: 2.0, h: 0.82, cabLen: 3.0, cabH: 0.66, cabOff: -0.1, ev: true },
    scooter: { len: 1.9, wid: 0.7, h: 0.6, cabLen: 0.6, cabH: 0.9, cabOff: -0.3 }
  };
  LC.SH = SH;

  /* ================= country kits ================= */
  const BASE = {
    drive: 'R', sky: 'sky', elev: 38, azim: 200, turb: 5, ray: 1.6, exposure: 0.62, night: 0,
    fog: '#d3dad8', fogNear: 110, fogFar: 330, sunCol: '#fff1dc', sunI: 2.6, hemiSky: '#d6e6ff', hemiGround: '#5a5040', hemiI: 0.55,
    grade: [1, 1, 1], sat: 1.0, bloom: 0.45,
    asphalt: '#3a3b3e', line: '#f0f0ea', edge: '#efefe8', walk: '#b5b0a4', lot: '#8d887c', grass: '#6c8a4a', water: null, waterCol: '#2c6f86', sand: '#e6d6a8',
    bld: ['#b8b0a0', '#9aa6aa', '#c8bfae', '#8a8f94'], hRange: [6, 14], tallBlocks: 0, tallH: [20, 40], roof: 'flat', roofCols: ['#6a3a2a'], glass: 0.2,
    car: 'sedan', playerColor: '#1f7a55', vehicles: ['sedan'], vColors: ['#d8d8d0', '#2a2a2a', '#7a1e24', '#24345a', '#9aa0a6'], traffic: 14,
    peds: ['#2a2a2a', '#5a6a7a', '#c8c0b0', '#8a2e2e', '#2e4e6e', '#e8e8e0', '#4e6e4e'], skins: ['#f1c9a5', '#d9a27a', '#b07850', '#8d5a3b', '#5e3a26'],
    trees: 'round', treeCol: '#4f7a38', lamp: '#ffd9a0', props: {}, signFont: '600 56px Arial, Helvetica, sans-serif',
    tracks: false
  };
  const K = (o) => Object.assign({}, BASE, o);
  const KITS = {
    usa76: K({ name: 'Mercer Street, USA', elev: 16, azim: 245, turb: 8, sunCol: '#ffd29a', sunI: 2.4, exposure: 0.6, fog: '#d9bf98', grade: [1.07, 1.0, 0.86], sat: 0.9,
      asphalt: '#4a4640', line: '#e6b532', walk: '#b8aa8f', lot: '#968a73', grass: '#7f8b48', hemiGround: '#6a5030',
      bld: ['#a6563c', '#8f6c4c', '#c59c64', '#b9a27c', '#7c4b37', '#d3b68e', '#956c3f', '#c27c52'], hRange: [6, 13], tallBlocks: 2, tallH: [16, 24], glass: 0,
      car: 'wagon', playerColor: '#2f6b4a', vehicles: ['sedan70', 'wagon', 'pickup', 'sedan70'], vColors: ['#c98a2b', '#6b7a2f', '#8c3b26', '#d9c79a', '#4f6a7a', '#7a5230', '#b0a070'],
      peds: ['#7a4a2a', '#a8742a', '#5a6a3a', '#8a3a2a', '#3a4a5a', '#c9b07a', '#6a5a8a'], treeCol: '#6a7a32', lamp: '#ffcf7a',
      props: { booths: true }, signFont: 'italic bold 58px Georgia, serif' }),
    usa99: K({ name: 'Mercer Street, USA', elev: 58, azim: 160, turb: 3, exposure: 0.58, fog: '#c8dce6', grade: [0.98, 1.0, 1.04],
      bld: ['#c9c2b4', '#9fb3b8', '#d7c9a8', '#7d97a3', '#b8a89a', '#e0d8c8', '#a99482'], tallBlocks: 3, tallH: [22, 40], glass: 0.5,
      car: 'compact', vehicles: ['compact', 'sedan', 'van'], vColors: ['#2f6f8f', '#a7b0b5', '#3f7f5f', '#8f2f3f', '#d0c060', '#5a5f8a', '#c8c8c0'], playerColor: '#2f8a68',
      props: { booths: true }, signFont: 'bold 56px Verdana, Geneva, sans-serif' }),
    japan04: K({ name: 'Station district, Japan', drive: 'L', elev: 2.5, azim: 255, turb: 4, exposure: 0.75, night: 0.55, sunCol: '#ffb88a', sunI: 1.3, fog: '#5d6680', hemiSky: '#7a8ab8', hemiI: 0.45,
      grade: [0.96, 0.98, 1.08], bloom: 0.8, asphalt: '#38393d', walk: '#a8a6a0', lot: '#7a7872', grass: '#5a7a48',
      bld: ['#d8d6d0', '#b8b4aa', '#c8c0b4', '#9aa0a6', '#e4e0d6', '#a89c8a'], hRange: [7, 16], tallBlocks: 3, tallH: [22, 36], glass: 0.35, roof: 'mixed', roofCols: ['#3a3e44', '#4a4038'],
      car: 'kei', playerColor: '#2aa06e', vehicles: ['kei', 'taxi', 'van', 'kei'], vColors: ['#f0f0ea', '#2a4a7a', '#e8c840', '#2a2a2a', '#9aa0a6', '#5a8a6a'],
      trees: 'blossom', treeCol: '#e8c4cc', lamp: '#fff0d0', props: { vending: true, vsigns: true }, signFont: 'bold 54px Arial, sans-serif' }),
    kenya07: K({ name: 'Market road, Kenya', drive: 'L', elev: 48, azim: 120, turb: 4, exposure: 0.58, sunI: 2.8, fog: '#e6d6b8', grade: [1.04, 1.0, 0.94], sat: 1.08,
      asphalt: '#4a4642', walk: '#b08a64', lot: '#a0704a', grass: '#8a9a4a', hemiGround: '#7a5030',
      bld: ['#3a9a6a', '#e0b030', '#4a7ac0', '#d8d0c0', '#c05a3a', '#e8e0c8', '#6aa0b0'], hRange: [4, 8], tallBlocks: 1, tallH: [12, 20], roof: 'mixed', roofCols: ['#8a8f92', '#7a7a70', '#9a5a3a'],
      car: 'pickup', playerColor: '#2aa06e', vehicles: ['matatu', 'sedan', 'pickup', 'matatu'], vColors: ['#f0f0ea', '#e0b030', '#2a6a4a', '#c03a2a', '#3a5aa0', '#2a2a2a'],
      peds: ['#e0a020', '#3a9a7a', '#c03a2a', '#4a7ac0', '#f0e0c0', '#2a2a2a', '#8a3a8a'], skins: ['#5e3a26', '#4a2c1e', '#6e4430', '#3e2418'],
      trees: 'acacia', treeCol: '#5a7a30', props: { kiosks: true, stalls: true } }),
    usa14: K({ name: 'Mercer Street, USA', elev: 3, azim: 250, turb: 6, exposure: 0.72, night: 0.5, sunCol: '#ffb070', sunI: 1.6, fog: '#7d6a6a', hemiSky: '#8090b8', hemiI: 0.45,
      grade: [1.02, 0.98, 1.02], bloom: 0.7, asphalt: '#36373b',
      bld: ['#8a8c90', '#a8a49a', '#6e7880', '#b8b0a2', '#7a6a60', '#9aa4a8'], tallBlocks: 4, tallH: [30, 58], glass: 0.75,
      car: 'hatch', playerColor: '#24865e', vehicles: ['sedan', 'suv', 'hatch'], vColors: ['#202428', '#e8e8e8', '#8a1c1c', '#2a4a7a', '#9aa0a6', '#5a5a5a'] }),
    china13: K({ name: 'Night market, China', sky: 'night', elev: -8, exposure: 0.7, night: 1, sunCol: '#8aa0d0', sunI: 0.35, fog: '#1c2030', fogNear: 70, fogFar: 260, hemiSky: '#3a4870', hemiGround: '#20180e', hemiI: 0.5,
      grade: [1.02, 0.98, 1.0], bloom: 1.0, asphalt: '#2e2f33',
      bld: ['#b8b4ac', '#9a968e', '#c8beb0', '#8a8a86', '#a89a88'], hRange: [8, 18], tallBlocks: 3, tallH: [30, 52], glass: 0.4,
      car: 'compact', playerColor: '#2aa06e', vehicles: ['sedan', 'compact', 'van'], vColors: ['#e8e8e8', '#2a2a2a', '#9aa0a6', '#3a4a6a', '#c0b090'],
      lamp: '#ffe0b0', props: { lanterns: true, stalls: true, vsigns: true, qr: true }, signFont: 'bold 56px Arial, sans-serif' }),
    india16: K({ name: 'Bazaar street, India', drive: 'L', elev: 42, azim: 140, turb: 11, ray: 2.2, exposure: 0.58, sunCol: '#ffe2b0', fog: '#dccaa8', fogNear: 80, fogFar: 300, grade: [1.05, 1.0, 0.92], sat: 1.06,
      asphalt: '#4a4844', walk: '#b8a890', lot: '#a08a6a', grass: '#8a9a5a',
      bld: ['#e0a040', '#3aa0a0', '#d8c8b0', '#c86a4a', '#e8e0d0', '#7a9ac0', '#b0c070'], hRange: [6, 13], tallBlocks: 1, tallH: [16, 26], glass: 0.1, tanks: true,
      car: 'tuk', playerColor: '#2aa06e', vehicles: ['tuk', 'tuk', 'bus', 'sedan', 'scooter'], vColors: ['#e8c020', '#2a8a4a', '#f0f0ea', '#c03a2a', '#3a5aa0'],
      peds: ['#e0a020', '#c03a2a', '#f0e8d8', '#3a7ac0', '#2a8a6a', '#8a3a7a', '#f0c0a0'], skins: ['#8d5a3b', '#a8704a', '#6e4430', '#b07850'],
      props: { stalls: true, qr: true } }),
    brazil20: K({ name: 'Seafront, Brazil', elev: 14, azim: 280, turb: 5, exposure: 0.6, sunCol: '#ffd8a8', fog: '#d8d0c0', grade: [1.04, 1.0, 0.96], sat: 1.05,
      water: 'south', waterCol: '#1f7a8a', bld: ['#f0ece0', '#e8d8a8', '#a8d0c8', '#d8b8a0', '#c8d8e0', '#e8c8a0'], tallBlocks: 3, tallH: [24, 44], glass: 0.45,
      car: 'compact', playerColor: '#2aa06e', vehicles: ['compact', 'sedan', 'bus'], vColors: ['#f0f0ea', '#c8c8c0', '#2a2a2a', '#c03a2a', '#e0c030'],
      trees: 'palm', treeCol: '#3a7a3a', props: { kiosks: true, qr: true } }),
    bahamas20: K({ name: 'Harbour town, The Bahamas', drive: 'L', elev: 30, azim: 230, turb: 3, exposure: 0.6, sunCol: '#fff0d8', fog: '#cfe0e4', grade: [1.0, 1.01, 1.02],
      water: 'south', waterCol: '#2a9ab0', walk: '#d0c8b8', lot: '#c0b8a0', grass: '#7aa05a', sand: '#f0e4c4',
      bld: ['#f0d870', '#8ad0d8', '#f4f0e6', '#e8a888', '#a8d8a8', '#f0c8a0'], hRange: [4, 8], tallBlocks: 0, roof: 'pitched', roofCols: ['#f4f4f0', '#3a7a5a', '#c84a3a'],
      car: 'compact', playerColor: '#2aa06e', vehicles: ['jitney', 'sedan', 'compact'], vColors: ['#f0f0ea', '#2a8ab0', '#e0c030', '#2a2a2a', '#c03a2a'],
      trees: 'palm', treeCol: '#3a7a3a', props: { qr: true } }),
    eu24: K({ name: 'Old town, European Union', elev: 22, azim: 110, turb: 3, exposure: 0.6, sunCol: '#fff4e4', fog: '#d4d8dc', grade: [0.99, 1.0, 1.02],
      asphalt: '#45464a', walk: '#a8a49c', lot: '#8a867e',
      bld: ['#d8b878', '#e8e0cc', '#a8b8c8', '#b8c8a8', '#d89a78', '#c8c0d0', '#e0d0a8'], hRange: [10, 16], tallBlocks: 0, roof: 'pitched', roofCols: ['#3a3e44', '#a8502e', '#5a4a40'], glass: 0.05,
      car: 'ev', playerColor: '#1f8a60', vehicles: ['hatch', 'ev', 'van'], vColors: ['#e8eef0', '#20262a', '#6a7a86', '#3a5a6a', '#b8c0c4', '#8a2a2a'],
      trees: 'cone', treeCol: '#3e6a3a', tracks: true, props: { chargers: true, qr: true } }),
    usa26: K({ name: 'Mercer Street, USA', sky: 'night', elev: -8, exposure: 0.7, night: 1, sunCol: '#9ab8d8', sunI: 0.4, fog: '#1a2832', fogNear: 70, fogFar: 280, hemiSky: '#3a5070', hemiGround: '#151a20', hemiI: 0.5,
      grade: [0.96, 1.0, 1.04], bloom: 0.9, asphalt: '#2c2e32', line: '#d8f0ff', edge: '#d8f0ff', walk: '#7a7e80', lot: '#5e6266', grass: '#3e5a44',
      bld: ['#a8a8a0', '#6e7e86', '#c4beb0', '#5a6a72', '#9a8e80'], tallBlocks: 4, tallH: [34, 64], glass: 0.85,
      car: 'ev', playerColor: '#1f8a60', vehicles: ['ev', 'suv', 'ev'], vColors: ['#e8eef0', '#20262a', '#6a7a86', '#3a5a6a', '#b8c0c4'],
      lamp: '#c8f0ff', props: { chargers: true, qr: true }, signFont: '300 56px "Helvetica Neue", Arial, sans-serif' })
  };
  LC.KITS = KITS;

  /* ================= renderer, scene, post ================= */
  const W = LC.world = {};
  let renderer, scene, camera, sun, hemi, composer, bloomPass, gradePass, fxaaPass, renderPass, pmrem;
  let skyMesh, nightSky, envRT;
  const signMats = [], lampPools = [];
  let nightNow = 0;

  W.init = function (canvas, quality) {
    renderer = new T.WebGLRenderer({ canvas, antialias: quality === 'low', powerPreference: 'high-performance' });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.6;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    pmrem = new T.PMREMGenerator(renderer);
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(58, 1, 0.4, 1200);
    scene.fog = new T.Fog(0xcccccc, 100, 330);
    sun = new T.DirectionalLight(0xffffff, 2.5);
    sun.shadow.camera.left = -70; sun.shadow.camera.right = 70; sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 400; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
    scene.add(sun); scene.add(sun.target);
    hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.5); scene.add(hemi);
    W.renderer = renderer; W.scene = scene; W.camera = camera; W.sun = sun;
    // sky
    if (T.Sky) { skyMesh = new T.Sky(); skyMesh.scale.setScalar(1000); scene.add(skyMesh); }
    nightSky = makeNightSky(); scene.add(nightSky);
    buildGround(); buildStatic();
    W.setQuality(quality);
    return W;
  };

  W.setQuality = function (q) {
    W.quality = q;
    const mobile = W.isMobile;
    const pr = Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : (q === 'medium' ? 1.5 : (mobile ? 1.25 : 1)));
    renderer.setPixelRatio(pr);
    renderer.shadowMap.enabled = q !== 'low';
    sun.castShadow = q !== 'low';
    const ms = q === 'high' ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    composer = null;
    if (q !== 'low' && T.EffectComposer && T.UnrealBloomPass) {
      composer = new T.EffectComposer(renderer);
      renderPass = new T.RenderPass(scene, camera); composer.addPass(renderPass);
      bloomPass = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.5, 0.55, 0.82);
      composer.addPass(bloomPass);
      gradePass = new T.ShaderPass(GRADE); composer.addPass(gradePass);
      if (q === 'high' && T.FXAAShader) { fxaaPass = new T.ShaderPass(T.FXAAShader); composer.addPass(fxaaPass); } else fxaaPass = null;
    }
    if (W._w) W.resize(W._w, W._h);
    if (W.kit) W.applyGrade();
  };

  // colour grade + gamma + optional edge blur for dialogue framing
  const GRADE = {
    uniforms: { tDiffuse: { value: null }, tint: { value: new T.Vector3(1, 1, 1) }, sat: { value: 1 }, focus: { value: 0 }, res: { value: new T.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform vec3 tint; uniform float sat, focus; uniform vec2 res; varying vec2 vUv;',
      'void main(){',
      ' vec3 c = texture2D(tDiffuse, vUv).rgb;',
      ' if (focus > 0.0) {',
      '  float d = smoothstep(0.18, 0.75, length((vUv - vec2(0.5, 0.55)) * vec2(1.4, 1.0))) * focus;',
      '  vec2 px = d * 3.0 / res; vec3 b = vec3(0.0);',
      '  for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; b += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * px * 2.0).rgb; }',
      '  c = mix(c, b / 8.0, min(d * 1.5, 1.0));',
      ' }',
      ' c *= tint; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat);',
      ' c = pow(max(c, 0.0), vec3(1.0 / 2.2));',
      ' gl_FragColor = vec4(c, 1.0); }'
    ].join('\n')
  };
  W.setFocus = function (f) { if (gradePass) gradePass.uniforms.focus.value = f; };
  W.applyGrade = function () {
    const k = W.kit;
    if (gradePass) { gradePass.uniforms.tint.value.set(k.grade[0], k.grade[1], k.grade[2]); gradePass.uniforms.sat.value = k.sat; }
    if (bloomPass) { bloomPass.strength = k.bloom * (0.3 + 0.4 * nightNow); bloomPass.threshold = nightNow > 0.4 ? 0.85 : 0.95; bloomPass.radius = 0.4; }
  };

  function makeNightSky() {
    const mat = new T.ShaderMaterial({
      uniforms: { top: { value: new T.Color('#06101e') }, hor: { value: new T.Color('#1c2a40') }, glow: { value: new T.Color('#3a3040') } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }',
      fragmentShader: [
        'uniform vec3 top, hor, glow; varying vec3 vP;',
        'float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }',
        'void main(){ float y = vP.y; vec3 c = mix(hor, top, smoothstep(-0.02, 0.5, y));',
        ' c += glow * exp(-max(y, 0.0) * 9.0) * 0.6;',
        ' vec3 q = floor(vP * 300.0); c += vec3(step(0.997, h(q)) * smoothstep(0.08, 0.4, y) * (0.6 + 0.4 * h(q + 1.0)));',
        ' gl_FragColor = vec4(c, 1.0);',
        ' #include <tonemapping_fragment>',
        ' #include <encodings_fragment>',
        '}'
      ].join('\n'),
      side: T.BackSide, depthWrite: false, fog: false
    });
    const m = new T.Mesh(new T.SphereGeometry(900, 32, 16), mat); m.renderOrder = -1; m.frustumCulled = false;
    return m;
  }

  /* ================= ground ================= */
  const GSIZE = 240, GPX = 2048;
  let groundCanvas, groundTex, groundMat, outerMat, waterMesh, sandMesh;
  function buildGround() {
    groundCanvas = document.createElement('canvas'); groundCanvas.width = groundCanvas.height = GPX;
    groundTex = new T.CanvasTexture(groundCanvas); groundTex.encoding = T.sRGBEncoding;
    groundTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    groundMat = new T.MeshStandardMaterial({ map: groundTex, roughness: 0.92, metalness: 0 });
    const g = new T.Mesh(new T.PlaneGeometry(GSIZE, GSIZE), groundMat);
    g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
    outerMat = new T.MeshStandardMaterial({ color: 0x6c8a4a, roughness: 1 });
    const outer = new T.Mesh(new T.PlaneGeometry(2400, 2400), outerMat);
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.06; outer.receiveShadow = true; scene.add(outer);
    waterMesh = new T.Mesh(new T.PlaneGeometry(2400, 1200), new T.MeshStandardMaterial({ color: 0x2c6f86, roughness: 0.08, metalness: 0.1 }));
    waterMesh.rotation.x = -Math.PI / 2; waterMesh.position.set(0, -0.03, 120 + 600); scene.add(waterMesh);
  }

  function drawMap(ctx, px, kit, opt) {
    opt = opt || {};
    const s = px / GSIZE, X = (v) => (v + GSIZE / 2) * s;
    const mini = !!opt.mini;
    ctx.save();
    ctx.fillStyle = mini ? '#22382c' : kit.grass; ctx.fillRect(0, 0, px, px);
    if (!mini) { // grass speckle
      const r = rng(5); ctx.globalAlpha = 0.12;
      for (let i = 0; i < 4000; i++) { ctx.fillStyle = r() < 0.5 ? '#000' : '#fff'; ctx.fillRect(r() * px, r() * px, 2, 2); }
      ctx.globalAlpha = 1;
    }
    if (kit.water === 'south') {
      ctx.fillStyle = mini ? '#8a7a50' : kit.sand; ctx.fillRect(0, X(104), px, 6 * s);
      ctx.fillStyle = mini ? '#173040' : kit.waterCol; ctx.fillRect(0, X(110), px, px);
    }
    for (const bx of BLOCKS) for (const bz of BLOCKS) {
      if (mini) { ctx.fillStyle = '#3b4740'; ctx.fillRect(X(bx - 18), X(bz - 18), 36 * s, 36 * s); continue; }
      ctx.fillStyle = kit.walk; ctx.fillRect(X(bx - 18), X(bz - 18), 36 * s, 36 * s);
      ctx.fillStyle = kit.lot; ctx.fillRect(X(bx - 15), X(bz - 15), 30 * s, 30 * s);
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 0.3 * s; ctx.strokeRect(X(bx - 18), X(bz - 18), 36 * s, 36 * s);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 0.12 * s; ctx.strokeRect(X(bx - 17.7), X(bz - 17.7), 35.4 * s, 35.4 * s);
      ctx.strokeStyle = 'rgba(0,0,0,.09)'; ctx.lineWidth = 0.1 * s;
      for (let k = -18; k <= 18; k += 1.5) {
        ctx.beginPath(); ctx.moveTo(X(bx + k), X(bz - 18)); ctx.lineTo(X(bx + k), X(bz - 15)); ctx.moveTo(X(bx + k), X(bz + 15)); ctx.lineTo(X(bx + k), X(bz + 18));
        ctx.moveTo(X(bx - 18), X(bz + k)); ctx.lineTo(X(bx - 15), X(bz + k)); ctx.moveTo(X(bx + 15), X(bz + k)); ctx.lineTo(X(bx + 18), X(bz + k)); ctx.stroke();
      }
    }
    // roads
    ctx.fillStyle = mini ? '#9fb0a6' : kit.asphalt;
    for (const v of LINES) {
      const a = Math.abs(v) === 96 ? (v > 0 ? [90, 104] : [-104, -90]) : [v - 6, v + 6];
      ctx.fillRect(X(a[0]), X(-104), (a[1] - a[0]) * s, 208 * s);
      ctx.fillRect(X(-104), X(a[0]), 208 * s, (a[1] - a[0]) * s);
    }
    if (!mini) { // asphalt texture: grain + patches + oil stains
      const r = rng(11);
      ctx.save(); ctx.beginPath();
      for (const v of LINES) { const a = Math.abs(v) === 96 ? (v > 0 ? [90, 104] : [-104, -90]) : [v - 6, v + 6]; ctx.rect(X(a[0]), X(-104), (a[1] - a[0]) * s, 208 * s); ctx.rect(X(-104), X(a[0]), 208 * s, (a[1] - a[0]) * s); }
      ctx.clip();
      for (let i = 0; i < 26000; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.07)'; ctx.fillRect(r() * px, r() * px, 1.5, 1.5); }
      for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.04})`; ctx.beginPath(); ctx.ellipse(r() * px, r() * px, 4 + r() * 18, 3 + r() * 10, r() * 3, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    if (opt.paint) opt.paint(ctx, X, s, mini);
    if (!mini) {
      ctx.setLineDash([3 * s, 3 * s]); ctx.strokeStyle = kit.line; ctx.lineWidth = 0.28 * s;
      for (const v of LINES) {
        if (Math.abs(v) === 96) continue;
        for (let k = 0; k < 4; k++) {
          const a = LINES[k] + 8, b = LINES[k + 1] - 8;
          ctx.beginPath(); ctx.moveTo(X(v), X(a)); ctx.lineTo(X(v), X(b)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(X(a), X(v)); ctx.lineTo(X(b), X(v)); ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      ctx.lineWidth = 0.22 * s;
      for (const sg of [-1, 1]) for (const o of [-0.35, 0.35]) {
        const c = sg * 97 + o;
        ctx.beginPath(); ctx.moveTo(X(c), X(-97)); ctx.lineTo(X(c), X(97)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(-97), X(c)); ctx.lineTo(X(97), X(c)); ctx.stroke();
      }
      if (kit.tracks) { // tram tracks on the centre avenue
        ctx.strokeStyle = 'rgba(200,200,200,.7)'; ctx.lineWidth = 0.18 * s;
        for (const o of [-3.8, -2.4, 2.4, 3.8]) { ctx.beginPath(); ctx.moveTo(X(o), X(-104)); ctx.lineTo(X(o), X(104)); ctx.stroke(); }
      }
      ctx.fillStyle = kit.edge; ctx.globalAlpha = 0.85;
      for (const vx of LINES) for (const vz of LINES) {
        if (Math.abs(vx) === 96 || Math.abs(vz) === 96) continue;
        for (let k = -5; k <= 4; k += 1.6) {
          ctx.fillRect(X(vx + k), X(vz - 9), 0.8 * s, 2.4 * s); ctx.fillRect(X(vx + k), X(vz + 6.6), 0.8 * s, 2.4 * s);
          ctx.fillRect(X(vx - 9), X(vz + k), 2.4 * s, 0.8 * s); ctx.fillRect(X(vx + 6.6), X(vz + k), 2.4 * s, 0.8 * s);
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  W.drawMap = drawMap;
  W.repaintGround = function (paint) {
    drawMap(groundCanvas.getContext('2d'), GPX, W.kit, { paint });
    groundTex.needsUpdate = true;
  };

  /* ================= buildings ================= */
  const boxGeo = new T.BoxGeometry(1, 1, 1); boxGeo.translate(0, 0.5, 0);
  const prismGeo = (() => {
    const g = new T.BufferGeometry();
    const p = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5];
    const idx = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3];
    const pos = []; for (const i of idx) pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  })();
  const U = { uNight: { value: 0 } };
  const MAXB = 220;
  let bMesh, bGlass, cMesh, rMesh, xMesh;

  function buildingMaterial() {
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.0 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uNight = U.uNight;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aGlass; varying vec3 vLcW; varying vec3 vLcN; varying float vLcG; varying float vLcTop;')
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'vec4 lcW = vec4(transformed, 1.0); vec4 lcT = vec4(0.0, 1.0, 0.0, 1.0);',
          '#ifdef USE_INSTANCING', 'lcW = instanceMatrix * lcW; lcT = instanceMatrix * lcT;', '#endif',
          'vLcW = (modelMatrix * lcW).xyz; vLcTop = (modelMatrix * lcT).y; vLcN = objectNormal; vLcG = aGlass;'
        ].join('\n'));
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vLcW; varying vec3 vLcN; varying float vLcG; varying float vLcTop;\nfloat lcHash(vec2 p){ p = mod(floor(p + 0.5), 113.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'float lcWin = 0.0, lcLit = 0.0, lcShop = 0.0;',
          'vec3 lcN = normalize(vLcN);',
          'if (abs(lcN.y) < 0.5) {',
          ' float u = abs(lcN.x) > 0.5 ? vLcW.z : vLcW.x; float y = vLcW.y;',
          ' float sx = mix(2.6, 2.0, vLcG); float sy = 3.2;',
          ' float fx = fract(u / sx), fy = fract(y / sy);',
          ' vec2 cell = vec2(floor(u / sx) + floor(lcN.x * 31.0 + 0.5) + floor(lcN.z * 17.0 + 0.5), floor(y / sy) + floor(vLcTop + 0.5) * 3.0);',
          ' float win = step(0.25, fx) * step(fx, 0.75) * step(0.3, fy) * step(fy, 0.82);',
          ' float gw = step(0.04, fx) * step(fx, 0.96) * step(0.08, fy) * step(fy, 0.95);',
          ' win = mix(win, gw, vLcG);',
          ' float ground = step(y, 3.4);',
          ' win *= (1.0 - ground) * step(y, vLcTop - 1.0);',
          ' float frame = step(0.21, fx) * step(fx, 0.79) * step(0.25, fy) * step(fy, 0.86) * (1.0 - ground) * step(y, vLcTop - 1.0) * (1.0 - vLcG);',
          ' diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.55 + 0.25, frame * (1.0 - win));',
          ' lcWin = win; lcLit = step(0.42, lcHash(cell));',
          ' vec3 glass = mix(vec3(0.025, 0.035, 0.05), vec3(0.06, 0.09, 0.12), lcHash(cell + 7.0));',
          ' glass = mix(glass, vec3(0.2, 0.16, 0.1), lcLit * uNight * 0.5);',
          ' diffuseColor.rgb = mix(diffuseColor.rgb, glass, win);',
          ' float bay = fract(u / 5.0);',
          ' lcShop = ground * step(0.5, y) * step(y, 2.8) * step(0.1, bay) * step(bay, 0.9);',
          ' diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04, 0.05, 0.06), lcShop);',
          ' diffuseColor.rgb *= 1.0 - 0.14 * step(fract(y / sy), 0.06) * (1.0 - vLcG) * (1.0 - ground);',
          ' diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 1.5, y));',
          ' diffuseColor.rgb *= 0.93 + 0.14 * lcHash(floor(vec2(u / 5.0, y / 3.2)) + 0.5);',
          '} else { diffuseColor.rgb *= 0.7; }'
        ].join('\n'))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.06, max(lcWin, lcShop));')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.5, lcWin * vLcG);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 lcWarm = mix(vec3(1.0, 0.72, 0.4), vec3(0.75, 0.88, 1.0), vLcG * 0.6);\ntotalEmissiveRadiance += (lcWin * lcLit * 0.55 + lcShop * 0.8) * uNight * lcWarm;');
    };
    return m;
  }

  function buildStatic() {
    const geo = boxGeo.clone();
    bGlass = new T.InstancedBufferAttribute(new Float32Array(MAXB), 1);
    geo.setAttribute('aGlass', bGlass);
    bMesh = new T.InstancedMesh(geo, buildingMaterial(), MAXB);
    cMesh = new T.InstancedMesh(boxGeo, new T.MeshStandardMaterial({ roughness: 0.8 }), MAXB); // cornices
    rMesh = new T.InstancedMesh(prismGeo, new T.MeshStandardMaterial({ roughness: 0.7 }), MAXB); // pitched roofs
    xMesh = new T.InstancedMesh(boxGeo, new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0.3 }), MAXB * 2); // rooftop clutter
    for (const m of [bMesh, cMesh, rMesh, xMesh]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, new T.Color(1, 1, 1)); scene.add(m); }
    W.landmarks = new T.Group(); scene.add(W.landmarks);
    W.props = new T.Group(); scene.add(W.props);
    buildLamps(); buildTraffic(); buildPeds(); buildSkid();
  }

  LC.SOLIDS = [];
  function fillBuildings(kit, reserved) {
    const m = new T.Matrix4(), c = new T.Color(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3();
    let n = 0, nc = 0, nr = 0, nx = 0; LC.SOLIDS = [];
    const tallSet = new Set(); const rt = rng(kit.name.length * 97 + 3);
    const order = []; for (const bx of BLOCKS) for (const bz of BLOCKS) order.push([bx, bz]);
    order.sort((a, b) => (Math.hypot(a[0] - 24, a[1] + 24) - Math.hypot(b[0] - 24, b[1] + 24)) + (rt() - 0.5) * 30);
    for (let i = 0; i < kit.tallBlocks; i++) tallSet.add(order[i].join(','));
    for (const bx of BLOCKS) for (const bz of BLOCKS) {
      const r = rng((bx + 200) * 1000 + (bz + 200) + kit.name.length);
      const tall = tallSet.has(bx + ',' + bz);
      const cells = [];
      if (tall && r() < 0.6) cells.push([bx - 13, bx + 13, bz - 13, bz + 13]);
      else {
        const cols = r() < 0.5 ? 2 : 3, rows = 2, w = 30 / cols;
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          const x0 = bx - 15 + i * w, z0 = bz - 15 + j * 15;
          cells.push([x0 + 0.5, x0 + w - 0.5, z0 + 0.5, z0 + 14.5]);
        }
      }
      for (const cl of cells) {
        if (reserved.some((q2) => cl[0] < q2[1] && cl[1] > q2[0] && cl[2] < q2[3] && cl[3] > q2[2])) continue;
        if (n >= MAXB - 1) break;
        let h = kit.hRange[0] + r() * (kit.hRange[1] - kit.hRange[0]);
        if (tall) h = kit.tallH[0] + r() * (kit.tallH[1] - kit.tallH[0]);
        h = Math.round(h / 3.2) * 3.2 + 0.6;
        const inset = r() * 1.0;
        const x0 = cl[0] + inset, x1 = cl[1] - inset * 0.4, z0 = cl[2] + inset * 0.4, z1 = cl[3] - inset;
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
        m.makeScale(w, h, d); m.setPosition(cx, 0, cz); bMesh.setMatrixAt(n, m);
        c.set(kit.bld[Math.floor(r() * kit.bld.length)]); bMesh.setColorAt(n, c);
        bGlass.array[n] = tall ? Math.max(kit.glass, 0.5) : kit.glass * (r() < 0.5 ? 1 : 0.3);
        n++;
        LC.SOLIDS.push([x0, x1, z0, z1]);
        const pitched = kit.roof === 'pitched' || (kit.roof === 'mixed' && r() < 0.5 && !tall);
        if (pitched) {
          const along = w > d;
          q.setFromAxisAngle(new T.Vector3(0, 1, 0), along ? Math.PI / 2 : 0);
          s.set(along ? d + 0.8 : w + 0.8, Math.min(w, d) * 0.32, along ? w + 0.4 : d + 0.4);
          p.set(cx, h, cz); m.compose(p, q, s); rMesh.setMatrixAt(nr, m);
          c.set(kit.roofCols[Math.floor(r() * kit.roofCols.length)]); rMesh.setColorAt(nr, c); nr++;
        } else {
          // cornice / parapet
          m.makeScale(w + 0.5, 0.55, d + 0.5); m.setPosition(cx, h - 0.1, cz); cMesh.setMatrixAt(nc, m);
          c.set(kit.bld[Math.floor(r() * kit.bld.length)]).multiplyScalar(0.7); cMesh.setColorAt(nc, c); nc++;
          if (!tall && h > 8) { m.makeScale(w + 0.25, 0.3, d + 0.25); m.setPosition(cx, 3.3, cz); cMesh.setMatrixAt(nc, m); c.multiplyScalar(1.1); cMesh.setColorAt(nc, c); nc++; }
          const clutter = 1 + Math.floor(r() * 3);
          for (let k = 0; k < clutter && nx < MAXB * 2 - 1; k++) {
            const tw = 1 + r() * 2.2, th = 0.8 + r() * 1.6;
            m.makeScale(tw, th, tw * (0.7 + r() * 0.6)); m.setPosition(cx + (r() - 0.5) * (w - 3), h + 0.4, cz + (r() - 0.5) * (d - 3));
            xMesh.setMatrixAt(nx, m); c.set(kit.tanks && k === 0 ? '#2a2a2a' : (r() < 0.5 ? '#9aa0a4' : '#c8c8c0')); xMesh.setColorAt(nx, c); nx++;
          }
          if (tall && nx < MAXB * 2 - 1) { m.makeScale(w * 0.55, 3.2, d * 0.55); m.setPosition(cx, h, cz); xMesh.setMatrixAt(nx, m); c.set(kit.bld[0]).multiplyScalar(0.6); xMesh.setColorAt(nx, c); nx++; }
        }
      }
    }
    for (const q2 of reserved) LC.SOLIDS.push([q2[0] + 1.5, q2[1] - 1.5, q2[2] + 1.5, q2[3] - 1.5]);
    bMesh.count = n; cMesh.count = nc; rMesh.count = nr; xMesh.count = nx;
    for (const mm of [bMesh, cMesh, rMesh, xMesh]) { mm.instanceMatrix.needsUpdate = true; if (mm.instanceColor) mm.instanceColor.needsUpdate = true; }
    bGlass.needsUpdate = true;
  }

  /* ================= canvas textures ================= */
  function canvasTex(w, h, draw) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  LC.canvasTex = canvasTex;
  function signTex(text, sub, bg, fg, font, w, h) {
    return canvasTex(w || 512, h || 128, (g, W2, H2) => {
      g.fillStyle = bg; g.fillRect(0, 0, W2, H2);
      const grd = g.createLinearGradient(0, 0, 0, H2); grd.addColorStop(0, 'rgba(255,255,255,.12)'); grd.addColorStop(1, 'rgba(0,0,0,.15)');
      g.fillStyle = grd; g.fillRect(0, 0, W2, H2);
      g.strokeStyle = fg; g.globalAlpha = 0.55; g.lineWidth = Math.max(4, H2 / 24); g.strokeRect(H2 / 14, H2 / 14, W2 - H2 / 7, H2 - H2 / 7); g.globalAlpha = 1;
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = font; let size = parseInt(font.match(/(\d+)px/)[1], 10);
      while (g.measureText(text).width > W2 - 40 && size > 12) { size -= 2; g.font = font.replace(/\d+px/, size + 'px'); }
      g.fillText(text, W2 / 2, sub ? H2 * 0.42 : H2 / 2);
      if (sub) { g.font = '600 ' + Math.round(H2 * 0.17) + 'px Arial, sans-serif'; let sz = Math.round(H2 * 0.17); while (g.measureText(sub).width > W2 - 30 && sz > 8) { sz--; g.font = '600 ' + sz + 'px Arial, sans-serif'; } g.fillText(sub, W2 / 2, H2 * 0.78); }
    });
  }
  LC.signTex = signTex;
  function qrTex(seed) { // a made-up pattern that only looks like a QR code; it encodes nothing
    const r = rng(seed);
    return canvasTex(64, 64, (g) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#111';
      for (let i = 0; i < 25; i++) for (let j = 0; j < 25; j++) if (r() < 0.45) g.fillRect(4 + i * 2.25, 4 + j * 2.25, 2.25, 2.25);
      for (const [a, b] of [[4, 4], [44, 4], [4, 44]]) { g.fillStyle = '#111'; g.fillRect(a, b, 16, 16); g.fillStyle = '#fff'; g.fillRect(a + 2.5, b + 2.5, 11, 11); g.fillStyle = '#111'; g.fillRect(a + 5, b + 5, 6, 6); }
    });
  }
  LC.qrTex = qrTex;

  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0 }, o || {}));
  function box(w, h, d, mat, x, y, z, parent, shadow) {
    const m = new T.Mesh(boxGeo, mat); m.scale.set(w, h, d); m.position.set(x, y, z);
    if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
    (parent || W.landmarks).add(m); return m;
  }
  W.box = box; W.std = std;
  function signPlane(w, h, tex, x, y, z, ry, parent, glow) {
    const mat = new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.5, side: T.DoubleSide });
    mat.userData.glow = glow == null ? 1 : glow;
    signMats.push(mat);
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry || 0; (parent || W.landmarks).add(m);
    return m;
  }
  W.signPlane = signPlane;
  function clearGroup(g) {
    while (g.children.length) {
      const o = g.children.pop();
      o.traverse((k) => { if (k.material) { const ms = Array.isArray(k.material) ? k.material : [k.material]; ms.forEach((mm) => { if (mm.map) mm.map.dispose(); mm.dispose(); }); } if (k.geometry && k.geometry !== boxGeo && k.geometry !== prismGeo) k.geometry.dispose(); });
    }
  }

  /* ================= landmarks (from chapter data) ================= */
  // face: which side of the block the front faces. n = toward -z, s = +z, e = +x, w = -x
  const FACE = {
    n: { ry: Math.PI, nx: 0, nz: -1 }, s: { ry: 0, nx: 0, nz: 1 }, e: { ry: Math.PI / 2, nx: 1, nz: 0 }, w: { ry: -Math.PI / 2, nx: -1, nz: 0 }
  };
  LC.faceSpot = function (bx, bz, face, off) {
    const f = FACE[face]; off = off || 0;
    const tx = -f.nz, tz = f.nx; // tangent
    return [bx + f.nx * 16.5 + tx * off, bz + f.nz * 16.5 + tz * off];
  };
  function landmarkRect(L) {
    const f = FACE[L.face], off = L.off || 0, w = L.w || 12, d = L.d || 10;
    const tx = -f.nz, tz = f.nx;
    const fx = L.block[0] + f.nx * 15 + tx * off, fz = L.block[1] + f.nz * 15 + tz * off; // front centre
    const cx = fx - f.nx * d / 2, cz = fz - f.nz * d / 2;
    const hw = Math.abs(tx) * w / 2 + Math.abs(f.nx) * d / 2, hd = Math.abs(tz) * w / 2 + Math.abs(f.nz) * d / 2;
    return { cx, cz, hw, hd, fx, fz, f, tx, tz, rect: [cx - hw - 1, cx + hw + 1, cz - hd - 1, cz + hd + 1] };
  }
  function buildLandmark(L, kit) {
    const R = landmarkRect(L), h = L.h || 6, f = R.f;
    const col = L.color || kit.bld[0];
    const g = new T.Group(); W.landmarks.add(g);
    const style = L.style || 'shop';
    if (style === 'bank') {
      const stone = std('#d8cfb8', { roughness: 0.6 });
      box(R.hw * 2, h, R.hd * 2, stone, R.cx, 0, R.cz, g);
      box(R.hw * 2 + 1, 1.1, R.hd * 2 + 1, stone, R.cx, h, R.cz, g);
      box(R.hw * 2 + 1.6, 0.6, R.hd * 2 + 1.6, stone, R.cx, 0, R.cz, g);
      const cols = 6, span = (L.w || 20) - 4;
      for (let i = 0; i < cols; i++) {
        const t = -span / 2 + span * i / (cols - 1);
        const cm = new T.Mesh(new T.CylinderGeometry(0.5, 0.6, h - 1, 12), stone); cm.castShadow = true;
        cm.position.set(R.fx + R.tx * t + f.nx * 1.2, (h - 1) / 2 + 0.6, R.fz + R.tz * t + f.nz * 1.2); g.add(cm);
      }
      box(Math.abs(R.tx) * (span + 3) + Math.abs(f.nx) * 3, 1, Math.abs(R.tz) * (span + 3) + Math.abs(f.nz) * 3, stone, R.fx + f.nx * 1.2, h - 0.6, R.fz + f.nz * 1.2, g);
    } else if (style === 'tower') {
      const glass = std(L.color || '#2a4058', { roughness: 0.15, metalness: 0.6 });
      box(R.hw * 2, h, R.hd * 2, glass, R.cx, 0, R.cz, g);
      for (let y = 4; y < h; y += 3.2) box(R.hw * 2 + 0.2, 0.3, R.hd * 2 + 0.2, std('#9ab0c4', { metalness: 0.5, roughness: 0.3 }), R.cx, y, R.cz, g, false);
      box(R.hw * 1.3, 6, R.hd * 1.3, glass, R.cx, h, R.cz, g);
      const beacon = new T.Mesh(new T.SphereGeometry(0.5, 8, 8), new T.MeshBasicMaterial({ color: '#ff5a3a' })); beacon.position.set(R.cx, h + 7, R.cz); g.add(beacon);
    } else if (style === 'stall' || style === 'kiosk') {
      box(R.hw * 2, h, R.hd * 2, std(col), R.cx, 0, R.cz, g);
      const aw = box(Math.abs(R.tx) * (L.w || 6) + Math.abs(f.nx) * 2.2, 0.2, Math.abs(R.tz) * (L.w || 6) + Math.abs(f.nz) * 2.2, std(L.awning || '#d9432b'), R.fx + f.nx * 0.9, h - 0.4, R.fz + f.nz * 0.9, g);
      aw.rotation.set(f.nz * -0.2, 0, f.nx * 0.2);
    } else if (style === 'station') {
      box(R.hw * 2, h, R.hd * 2, std(col), R.cx, 0, R.cz, g);
      box(R.hw * 2 + 2, 0.5, R.hd * 2 + 2, std('#3a3e44'), R.cx, h, R.cz, g);
      // ticket gates on the sidewalk
      for (let i = -2; i <= 2; i++) {
        const gx2 = R.fx + R.tx * i * 1.4 + f.nx * 0.8, gz2 = R.fz + R.tz * i * 1.4 + f.nz * 0.8;
        box(Math.abs(R.tx) * 0.35 + Math.abs(f.nx) * 1.2, 1.1, Math.abs(R.tz) * 0.35 + Math.abs(f.nz) * 1.2, std('#c8ccd0', { metalness: 0.5, roughness: 0.3 }), gx2, 0, gz2, g);
        box(Math.abs(R.tx) * 0.36 + Math.abs(f.nx) * 0.3, 0.06, Math.abs(R.tz) * 0.36 + Math.abs(f.nz) * 0.3, new T.MeshBasicMaterial({ color: '#4fe3a6' }), gx2, 1.12, gz2, g, false);
      }
    } else {
      box(R.hw * 2, h, R.hd * 2, std(col), R.cx, 0, R.cz, g);
      box(R.hw * 2 + 0.4, 0.5, R.hd * 2 + 0.4, std('#3a3a36'), R.cx, h, R.cz, g);
      // awning
      if (L.awning) {
        const aw = box(Math.abs(R.tx) * ((L.w || 12) - 1) + Math.abs(f.nx) * 2.4, 0.18, Math.abs(R.tz) * ((L.w || 12) - 1) + Math.abs(f.nz) * 2.4, std(L.awning), R.fx + f.nx * 1.1, 3.3, R.fz + f.nz * 1.1, g);
        aw.rotation.set(f.nz * -0.25, 0, f.nx * 0.25);
      }
      // shop window: glowing at night
      const wm = new T.MeshStandardMaterial({ color: '#1a2228', emissive: '#ffd9a0', emissiveIntensity: 0, roughness: 0.1, metalness: 0.2 });
      wm.userData.glow = 1.4; signMats.push(wm);
      box(Math.abs(R.tx) * ((L.w || 12) * 0.75) + Math.abs(f.nx) * 0.12, 2.2, Math.abs(R.tz) * ((L.w || 12) * 0.75) + Math.abs(f.nz) * 0.12, wm, R.fx + f.nx * 0.03, 0.5, R.fz + f.nz * 0.03, g, false);
    }
    if (L.sign) {
      const s = L.sign;
      const sw = Math.min((L.w || 12) - 1, s.w || 11), shh = s.h || sw / 5;
      const sy = s.y || (style === 'tower' ? Math.min(h - 4, 22) : h - shh / 2 - 0.3 + (style === 'shop' ? 0 : 0));
      signPlane(sw, shh, signTex(s.t, s.s, s.bg, s.fg, s.font || kit.signFont), R.fx + f.nx * 0.08, sy, R.fz + f.nz * 0.08, f.ry, g, s.glow);
    }
    if (L.banner) {
      const b = L.banner;
      signPlane(Math.min((L.w || 12) - 1, 14), 2.6, signTex(b.t, b.s, b.bg, b.fg, 'bold 56px Arial, sans-serif'), R.fx + f.nx * 0.12, 5, R.fz + f.nz * 0.12, f.ry, g, 1.2);
    }
    if (kit.props.qr && style !== 'tower' && style !== 'bank') signPlane(0.8, 0.8, qrTex(L.id.length * 13), R.fx + f.nx * 0.1 + R.tx * ((L.w || 10) * 0.3), 1.6, R.fz + f.nz * 0.1 + R.tz * ((L.w || 10) * 0.3), f.ry, g, 0.6);
    return R;
  }

  /* ================= kit props ================= */
  function buildProps(kit) {
    const P = W.props, r = rng(31);
    const sidewalkSpots = [];
    for (const bx of BLOCKS) for (const bz of BLOCKS) for (const face of ['n', 's', 'e', 'w']) for (const off of [-9, 9]) sidewalkSpots.push([bx, bz, face, off]);
    const spot = (s, d) => { const f = FACE[s[2]]; const p = LC.faceSpot(s[0], s[1], s[2], s[3]); return [p[0] + f.nx * (d || 0), p[1] + f.nz * (d || 0), f]; };
    const free = (x, z) => !W.reservedSpots.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 25) && !LC.SOLIDS.some((q) => x > q[0] - 0.5 && x < q[1] + 0.5 && z > q[2] - 0.5 && z < q[3] + 0.5);
    let used = 0;
    const pick = (n, fn) => { for (let i = 0; i < n; i++) { const s = sidewalkSpots[Math.floor(r() * sidewalkSpots.length)]; const [x, z, f] = spot(s, -0.6); if (!free(x, z)) continue; fn(x, z, f); used++; } };
    if (kit.props.booths) pick(6, (x, z, f) => {
      const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = f.ry; P.add(g);
      box(1.3, 2.5, 1.3, std(kit.name.includes('USA') && kit.signFont.includes('Georgia') ? '#2f6b4a' : '#6a7a86'), 0, 0, 0, g);
      box(1.05, 1.6, 0.05, std('#cfe4e8', { roughness: 0.05, metalness: 0.2 }), 0, 0.6, 0.66, g, false);
      box(1.4, 0.3, 1.4, std('#f3e7c4'), 0, 2.5, 0, g);
    });
    if (kit.props.vending) pick(14, (x, z, f) => {
      const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = f.ry; P.add(g);
      box(1.0, 1.9, 0.8, std(['#d8dde0', '#c83a2a', '#2a5aa0'][Math.floor(r() * 3)]), 0, 0, 0, g);
      const fm = new T.MeshStandardMaterial({ color: '#eaf4ff', emissive: '#dff0ff', emissiveIntensity: 0, roughness: 0.2 }); fm.userData.glow = 1.6; signMats.push(fm);
      box(0.8, 1.1, 0.04, fm, 0, 0.6, 0.41, g, false);
    });
    if (kit.props.kiosks) pick(8, (x, z, f) => {
      const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = f.ry; P.add(g);
      box(2.2, 2.2, 1.6, std(['#2aa06e', '#e0b030', '#3a7ac0', '#d8d0c0'][Math.floor(r() * 4)]), 0, 0, 0, g);
      box(2.6, 0.15, 2.2, std('#c84a2a'), 0, 2.3, 0.2, g);
    });
    if (kit.props.stalls) {
      const cols = ['#e0a020', '#d65a3a', '#3a9a7a', '#4a7ac0', '#e8d06a'];
      pick(22, (x, z, f) => {
        const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = f.ry; P.add(g);
        box(2.6, 0.16, 2.2, std(cols[Math.floor(r() * cols.length)]), 0, 2.3, 0, g);
        for (const [a, b] of [[-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]]) box(0.08, 2.3, 0.08, std('#3a3a3a'), a, 0, b, g, false);
        box(2.2, 0.9, 1.3, std('#7a5a3a'), 0, 0, 0, g);
        if (kit.night > 0.5) { const bulb = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), new T.MeshBasicMaterial({ color: '#ffe0a0' })); bulb.position.set(0, 2.1, 0); g.add(bulb); }
      });
    }
    if (kit.props.lanterns) { // strings of paper lanterns across the streets
      const lg = new T.SphereGeometry(0.45, 10, 8); lg.scale(1, 1.25, 1);
      const lm = new T.MeshBasicMaterial({ color: '#ff5030' });
      const pts = [];
      for (const v of [-48, 0, 48]) for (let t = -88; t <= 88; t += 4) { if (LINES.some((l) => Math.abs(l - t) < 7)) continue; pts.push([v - 5 + ((t * 7) % 10 + 10) % 10, t]); pts.push([t, v - 5 + ((t * 3) % 10 + 10) % 10]); }
      const im = new T.InstancedMesh(lg, lm, pts.length); const m = new T.Matrix4();
      pts.forEach((p, i) => { m.makeTranslation(p[0], 6.5 + Math.sin(i) * 0.3, p[1]); im.setMatrixAt(i, m); }); P.add(im);
    }
    if (kit.props.vsigns) { // vertical blade signs on building corners
      const words = kit.name.includes('Japan') ? ['RAMEN', 'KARAOKE', 'BOOKS', 'CAFE', 'PHONES', 'RICE', 'TEA', 'PHOTO'] : ['NOODLES', 'DUMPLINGS', 'TEA', 'PHONES', 'FRUIT', 'HOTPOT', 'BAKERY', 'SNACKS'];
      const bgs = ['#c8282a', '#2a6ac8', '#e8b820', '#2aa06e', '#f0f0f0', '#8a2ac8'];
      let k = 0;
      for (const bx of BLOCKS) for (const bz of BLOCKS) for (const [dx, dz, ry] of [[-15.3, -15.3, Math.PI / 4], [15.3, 15.3, -Math.PI * 3 / 4]]) {
        if (r() < 0.35) continue;
        const x = bx + dx, z = bz + dz;
        if (W.reservedSpots.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 40)) continue;
        const word = words[k % words.length], bg = bgs[k % bgs.length]; k++;
        const tex = canvasTex(96, 384, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = bg === '#f0f0f0' ? '#c8282a' : '#fff'; g.font = 'bold 52px Arial'; g.textAlign = 'center'; [...word].forEach((ch, i) => g.fillText(ch, w / 2, 60 + i * (300 / word.length))); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); });
        const sm = signPlane(1.4, 5.6, tex, x, 6 + r() * 3, z, ry, P, 1.5);
        sm.position.y = 5 + r() * 4;
      }
    }
    if (kit.props.chargers) pick(6, (x, z, f) => {
      const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = f.ry; P.add(g);
      box(0.55, 1.6, 0.45, std('#e8eef0', { roughness: 0.3 }), 0, 0, 0, g);
      box(0.4, 0.25, 0.05, new T.MeshBasicMaterial({ color: '#4fe3a6' }), 0, 1.2, 0.24, g, false);
    });
    // trees
    const tpts = [];
    for (const s of sidewalkSpots) { if (r() < 0.45) continue; const [x, z] = spot(s, -0.2); const f2 = FACE[s[2]]; const x2 = x + (-f2.nz) * 4.5, z2 = z + f2.nx * 4.5; if (free(x2, z2)) tpts.push([x2, z2, 0.85 + r() * 0.3]); }
    for (let i = 0; i < 90; i++) { const a = r() * Math.PI * 2, d = 112 + r() * 70; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (kit.water === 'south' && z > 100) continue; tpts.push([x, z, 1.2 + r()]); }
    makeTrees(kit, tpts);
    // distant hills / skyline ring so the horizon is not empty
    const hm = std(kit.night > 0.5 ? '#1a2028' : '#7a8a80', { roughness: 1 });
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2; const x = Math.cos(a) * 330, z = Math.sin(a) * 330;
      if (kit.water === 'south' && z > 150) continue;
      const hh = 14 + r() * 40;
      box(30 + r() * 40, hh, 30 + r() * 30, hm, x, -2, z, P, false).rotation.y = a;
    }
    // billboards from chapter data
    (W.billboards || []).forEach((b) => {
      const g = new T.Group(); g.position.set(b.x, 0, b.z); g.rotation.y = b.ry; P.add(g);
      box(0.5, 8, 0.5, std('#3a3a3a', { metalness: 0.4 }), -6, 0, -0.5, g); box(0.5, 8, 0.5, std('#3a3a3a', { metalness: 0.4 }), 6, 0, -0.5, g);
      box(16.6, 6.6, 0.4, std('#2a2a2a'), 0, 7.7, -0.4, g);
      signPlane(16, 6, signTex(b.t, b.s, b.bg, b.fg, 'bold 76px ' + (kit.signFont.split('px ')[1] || 'Arial'), 1024, 384), 0, 11, -0.15, 0, g, 0.9);
    });
  }

  function makeTrees(kit, pts) {
    const trunk = new T.CylinderGeometry(0.16, 0.28, 2.4, 6); trunk.translate(0, 1.2, 0);
    let crown;
    if (kit.trees === 'palm') {
      trunk.scale(0.8, 2.6, 0.8);
      crown = new T.ConeGeometry(2.8, 1.2, 7, 1, true); crown.rotateX(Math.PI); crown.translate(0, 6.6, 0);
    } else if (kit.trees === 'acacia') {
      crown = new T.CylinderGeometry(3.0, 2.2, 0.9, 9); crown.translate(0, 3.6, 0); trunk.scale(1, 1.4, 1);
    } else if (kit.trees === 'cone') {
      crown = new T.ConeGeometry(1.5, 4.2, 8); crown.translate(0, 4.0, 0);
    } else {
      crown = new T.IcosahedronGeometry(1.8, 1); crown.translate(0, 3.6, 0);
    }
    const tm = new T.InstancedMesh(trunk, std('#5a4030', { roughness: 0.9 }), pts.length);
    const cm = new T.InstancedMesh(crown, std(kit.treeCol, { roughness: 0.85, flatShading: true }), pts.length);
    const m = new T.Matrix4(), c = new T.Color(), q = new T.Quaternion(), e = new T.Euler();
    pts.forEach((p, i) => { q.setFromEuler(e.set(0, p[0] * 3.1, 0)); m.compose(new T.Vector3(p[0], 0, p[1]), q, new T.Vector3(p[2], p[2], p[2])); tm.setMatrixAt(i, m); cm.setMatrixAt(i, m); c.set(kit.treeCol).multiplyScalar(0.85 + ((i * 37) % 10) / 30); cm.setColorAt(i, c); });
    for (const mm of [tm, cm]) { mm.castShadow = true; mm.receiveShadow = true; W.props.add(mm); }
  }

  /* ================= street lamps + light pools ================= */
  let lampHeads, lampMat, poolMesh, poolMat;
  function buildLamps() {
    const pts = [];
    for (const bx of BLOCKS) for (const bz of BLOCKS) for (const [dx, dz] of [[-16.8, -16.8], [16.8, -16.8], [-16.8, 16.8], [16.8, 16.8], [0, -16.8], [0, 16.8], [-16.8, 0], [16.8, 0]]) pts.push([bx + dx, bz + dz]);
    const poleGeo = new T.CylinderGeometry(0.1, 0.15, 6, 6); poleGeo.translate(0, 3, 0);
    const poles = new T.InstancedMesh(poleGeo, std('#2e3032', { metalness: 0.5, roughness: 0.5 }), pts.length);
    poles.castShadow = true;
    lampMat = new T.MeshBasicMaterial({ color: '#ffcf7a' });
    lampHeads = new T.InstancedMesh(new T.BoxGeometry(0.8, 0.22, 0.5), lampMat, pts.length);
    const pt = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,220,160,.9)'); gr.addColorStop(0.5, 'rgba(255,200,130,.3)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    poolMat = new T.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 });
    const pg = new T.PlaneGeometry(9, 9); pg.rotateX(-Math.PI / 2);
    poolMesh = new T.InstancedMesh(pg, poolMat, pts.length);
    const m = new T.Matrix4();
    pts.forEach((p, i) => { m.makeTranslation(p[0], 0, p[1]); poles.setMatrixAt(i, m); m.makeTranslation(p[0], 6.05, p[1]); lampHeads.setMatrixAt(i, m); m.makeTranslation(p[0] * 0.97, 0.04, p[1] * 0.97); poolMesh.setMatrixAt(i, m); });
    scene.add(poles); scene.add(lampHeads); scene.add(poolMesh);
  }

  /* ================= skid marks ================= */
  let skidMesh, skidI = 0; const SKID = 300;
  function buildSkid() {
    const g = new T.PlaneGeometry(0.35, 0.9); g.rotateX(-Math.PI / 2);
    skidMesh = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false }), SKID);
    const m = new T.Matrix4().makeTranslation(0, -10, 0); for (let i = 0; i < SKID; i++) skidMesh.setMatrixAt(i, m);
    skidMesh.renderOrder = 1; scene.add(skidMesh);
  }
  const _sm = new T.Matrix4(), _sq = new T.Quaternion(), _sv = new T.Vector3(1, 1, 1), _se = new T.Euler();
  W.addSkid = function (x, z, yaw) {
    _sq.setFromEuler(_se.set(0, yaw, 0)); _sm.compose(new T.Vector3(x, 0.03, z), _sq, _sv);
    skidMesh.setMatrixAt(skidI, _sm); skidI = (skidI + 1) % SKID; skidMesh.instanceMatrix.needsUpdate = true;
  };
  W.clearSkid = function () { const m = new T.Matrix4().makeTranslation(0, -10, 0); for (let i = 0; i < SKID; i++) skidMesh.setMatrixAt(i, m); skidMesh.instanceMatrix.needsUpdate = true; };

  /* ================= road graph ================= */
  const NODES = [];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) NODES.push({ i, j, x: LINES[i], z: LINES[j] });
  LC.NODES = NODES;
  const nid = (i, j) => j * 5 + i; LC.nid = nid;
  LC.blocked = new Set();
  const ekey = (a, b) => a < b ? a + '-' + b : b + '-' + a; LC.ekey = ekey;
  function neighbors(id) {
    const n = NODES[id], out = [];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = n.i + di, j = n.j + dj; if (i < 0 || j < 0 || i > 4 || j > 4) continue;
      const k = nid(i, j); if (LC.blocked.has(ekey(id, k))) continue; out.push(k);
    }
    return out;
  }
  LC.neighbors = neighbors;
  LC.nearestNode = function (x, z) { let best = 0, bd = 1e9; NODES.forEach((n, k) => { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = k; } }); return best; };
  LC.path = function (a, b) {
    const prev = new Map([[a, -1]]), q = [a];
    while (q.length) { const c = q.shift(); if (c === b) break; for (const k of neighbors(c)) if (!prev.has(k)) { prev.set(k, c); q.push(k); } }
    if (!prev.has(b)) return null;
    const out = []; for (let c = b; c !== -1; c = prev.get(c)) out.unshift(c); return out;
  };
  LC.laneSign = function () { return W.kit && W.kit.drive === 'L' ? -1 : 1; };

  /* ================= vehicles ================= */
  W.makeCar = function (shapeName, color, opts) {
    opts = opts || {};
    const s = SH[shapeName] || SH.sedan, g = new T.Group(), body = new T.Group(); g.add(body);
    const paint = std(color, { roughness: 0.28, metalness: 0.55 });
    const dark = std('#151618', { roughness: 0.8 });
    const glass = std('#0e161e', { roughness: 0.05, metalness: 0.8 });
    const lift = 0.45;
    if (s.tuk) {
      box(s.wid, s.h, s.len, paint, 0, lift, 0, body);
      box(s.wid * 0.98, 0.1, s.cabLen + 0.2, std('#e8c020'), 0, lift + s.h + s.cabH, s.cabOff, body);
      for (const x of [-1, 1]) box(0.08, s.cabH, 0.08, dark, x * s.wid / 2.2, lift + s.h, s.cabOff + s.cabLen / 2, body);
      box(s.wid * 0.9, s.cabH * 0.5, 0.05, glass, 0, lift + s.h + s.cabH * 0.4, s.cabOff + s.cabLen / 2, body);
    } else {
      box(s.wid, s.h, s.len, paint, 0, lift, 0, body);
      box(s.wid * 0.86, s.cabH, s.cabLen, glass, 0, lift + s.h, s.cabOff, body);
      box(s.wid * 0.88, 0.07, s.cabLen * 0.9, paint, 0, lift + s.h + s.cabH, s.cabOff, body);
      // pillars
      for (const x of [-1, 1]) box(0.08, s.cabH, 0.12, paint, x * s.wid * 0.43, lift + s.h, s.cabOff + s.cabLen / 2 - 0.1, body);
    }
    if (s.wood) box(s.wid + 0.04, s.h * 0.42, s.len * 0.6, std('#7a4a26', { roughness: 0.6 }), 0, lift + s.h * 0.22, -0.3, body);
    if (s.stripe) box(s.wid + 0.04, 0.22, s.len * 0.96, std(opts.stripe || '#e0b030'), 0, lift + s.h * 0.55, 0, body);
    const chrome = std(s.wood ? '#d8d8d0' : '#202224', { metalness: s.wood ? 0.9 : 0.2, roughness: 0.25 });
    box(s.wid + 0.08, 0.24, 0.22, chrome, 0, lift - 0.02, s.len / 2, body); box(s.wid + 0.08, 0.24, 0.22, chrome, 0, lift - 0.02, -s.len / 2, body);
    const hl = new T.MeshStandardMaterial({ color: '#fff6dc', emissive: '#fff2d0', emissiveIntensity: 0.4 });
    const tl = new T.MeshStandardMaterial({ color: '#a01810', emissive: '#ff2a18', emissiveIntensity: 0.3 });
    g.userData.hl = hl; g.userData.tl = tl;
    if (s.ev) box(s.wid * 0.92, 0.1, 0.05, hl, 0, lift + s.h - 0.18, s.len / 2 + 0.02, body, false);
    else for (const x of [-1, 1]) box(0.4, 0.22, 0.05, hl, x * (s.wid / 2 - 0.32), lift + s.h * 0.55, s.len / 2 + 0.02, body, false);
    box(s.wid * 0.9, 0.14, 0.05, tl, 0, lift + s.h * 0.62, -s.len / 2 - 0.02, body, false);
    const wg = new T.CylinderGeometry(0.42, 0.42, 0.3, 14); wg.rotateZ(Math.PI / 2);
    g.wheels = [];
    const wz = s.tuk ? [[0, s.len / 2 - 0.5], [-1, -s.len / 2 + 0.6], [1, -s.len / 2 + 0.6]] : [[-1, s.len / 2 - 0.85], [1, s.len / 2 - 0.85], [-1, -s.len / 2 + 0.85], [1, -s.len / 2 + 0.85]];
    for (const [x, z] of wz) {
      const w = new T.Mesh(wg, dark); w.castShadow = true; w.position.set(x * (s.wid / 2 - 0.04), 0.42, z); g.add(w); g.wheels.push(w);
      const hub = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.32, 8).rotateZ(Math.PI / 2), std('#b8bcc0', { metalness: 0.9, roughness: 0.3 })); w.add(hub);
    }
    if (opts.roofSign) {
      const t = signTex(opts.roofSign, null, '#f4b63f', '#12211a', 'bold 64px Arial', 256, 96);
      const p1 = new T.Mesh(new T.PlaneGeometry(1.5, 0.55), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }));
      p1.position.set(0, lift + s.h + s.cabH + 0.4, s.cabOff); p1.rotation.y = Math.PI / 2; body.add(p1);
    }
    g.userData.body = body; g.userData.shape = s;
    return g;
  };

  const MAXT = 24;
  let tBody, tCab, tLight, tTail;
  W.traffic = [];
  function buildTraffic() {
    tBody = new T.InstancedMesh(boxGeo, std('#fff', { roughness: 0.3, metalness: 0.5 }), MAXT);
    tCab = new T.InstancedMesh(boxGeo, std('#10161c', { roughness: 0.08, metalness: 0.7 }), MAXT);
    tLight = new T.InstancedMesh(boxGeo, new T.MeshBasicMaterial({ color: '#fff4d0' }), MAXT);
    tTail = new T.InstancedMesh(boxGeo, new T.MeshBasicMaterial({ color: '#ff3020' }), MAXT);
    for (const m of [tBody, tCab, tLight, tTail]) { m.frustumCulled = false; scene.add(m); }
    tBody.castShadow = tCab.castShadow = true;
    tBody.setColorAt(0, new T.Color(1, 1, 1));
  }
  W.resetTraffic = function (count) {
    const kit = W.kit; W.traffic = [];
    const r = rng(9), c = new T.Color();
    for (let k = 0; k < Math.min(count, MAXT); k++) {
      const a = Math.floor(r() * 25), nb = neighbors(a); if (!nb.length) continue;
      const b = nb[Math.floor(r() * nb.length)];
      const shape = SH[kit.vehicles[k % kit.vehicles.length]];
      W.traffic.push({ a, b, t: r(), speed: 0, max: 8 + r() * 5, yaw: 0, x: 999, z: 999, s: shape });
      c.set(kit.vColors[k % kit.vColors.length]); tBody.setColorAt(W.traffic.length - 1, c);
    }
    tBody.count = tCab.count = tLight.count = tTail.count = W.traffic.length;
    tBody.instanceColor.needsUpdate = true;
  };
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3(), _e = new T.Euler();
  W.updateTraffic = function (dt, avoid) {
    const lane = 3.1 * LC.laneSign();
    W.traffic.forEach((car, k) => {
      const A = NODES[car.a], B = NODES[car.b];
      const len = Math.hypot(B.x - A.x, B.z - A.z), dx = (B.x - A.x) / len, dz = (B.z - A.z) / len;
      let target = car.max;
      const fx = car.x + dx * (car.s.len / 2 + 4), fz = car.z + dz * (car.s.len / 2 + 4);
      for (const o of avoid) if ((o.x - fx) ** 2 + (o.z - fz) ** 2 < 30) target = 0;
      for (const o of W.traffic) if (o !== car && (o.x - fx) ** 2 + (o.z - fz) ** 2 < 16) target = 0;
      car.speed += Math.max(-20 * dt, Math.min(7 * dt, target - car.speed));
      car.t += car.speed * dt / len;
      if (car.t >= 1) {
        const nb = neighbors(car.b).filter((n) => n !== car.a), prev = car.a;
        car.a = car.b; car.b = nb.length ? nb[Math.floor(Math.random() * nb.length)] : prev; car.t = 0;
      }
      const A2 = NODES[car.a], B2 = NODES[car.b];
      const l2 = Math.hypot(B2.x - A2.x, B2.z - A2.z) || 1, ux = (B2.x - A2.x) / l2, uz = (B2.z - A2.z) / l2;
      car.x = A2.x + (B2.x - A2.x) * car.t - uz * lane;
      car.z = A2.z + (B2.z - A2.z) * car.t + ux * lane;
      const yaw = Math.atan2(ux, uz);
      let dy = yaw - car.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
      car.yaw += dy * Math.min(1, dt * 7);
      const s = car.s, lift = 0.45, sy = Math.sin(car.yaw), cy = Math.cos(car.yaw);
      _q.setFromEuler(_e.set(0, car.yaw, 0));
      _p.set(car.x, lift - 0.15, car.z); _s.set(s.wid, s.h + 0.15, s.len); _m.compose(_p, _q, _s); tBody.setMatrixAt(k, _m);
      _p.set(car.x + sy * s.cabOff, lift + s.h, car.z + cy * s.cabOff); _s.set(s.wid * 0.86, s.cabH, s.cabLen); _m.compose(_p, _q, _s); tCab.setMatrixAt(k, _m);
      _p.set(car.x + sy * s.len / 2, lift + s.h * 0.45, car.z + cy * s.len / 2); _s.set(s.wid * 0.84, 0.18, 0.06); _m.compose(_p, _q, _s); tLight.setMatrixAt(k, _m);
      _p.set(car.x - sy * s.len / 2, lift + s.h * 0.5, car.z - cy * s.len / 2); _s.set(s.wid * 0.84, 0.14, 0.06); _m.compose(_p, _q, _s); tTail.setMatrixAt(k, _m);
    });
    tBody.instanceMatrix.needsUpdate = tCab.instanceMatrix.needsUpdate = tLight.instanceMatrix.needsUpdate = tTail.instanceMatrix.needsUpdate = true;
  };

  /* ================= pedestrians ================= */
  const MAXP = 56;
  let pBody, pHead, pLegs;
  W.peds = [];
  function buildPeds() {
    pBody = new T.InstancedMesh(boxGeo, std('#fff', { roughness: 0.9 }), MAXP);
    pLegs = new T.InstancedMesh(boxGeo, std('#2a2a30', { roughness: 0.9 }), MAXP);
    pHead = new T.InstancedMesh(new T.SphereGeometry(0.5, 10, 8).translate(0, 0.5, 0), std('#fff', { roughness: 0.7 }), MAXP);
    for (const m of [pBody, pLegs, pHead]) { m.frustumCulled = false; m.castShadow = true; scene.add(m); m.setColorAt(0, new T.Color()); }
    const r = rng(77);
    for (let k = 0; k < MAXP; k++) {
      W.peds.push({ bx: BLOCKS[Math.floor(r() * 4)], bz: BLOCKS[Math.floor(r() * 4)], t: r() * 4, sp: (0.012 + r() * 0.01) * (r() < 0.5 ? 1 : -1), off: 16.3 + r() * 1.1, si: Math.floor(r() * 9), ci: Math.floor(r() * 7), ph: r() * 6, hs: 0.92 + r() * 0.16 });
    }
  }
  function stylePeds(kit) {
    const c = new T.Color();
    W.peds.forEach((p, k) => { c.set(kit.peds[p.ci % kit.peds.length]); pBody.setColorAt(k, c); c.set(kit.skins[p.si % kit.skins.length]); pHead.setColorAt(k, c); });
    pBody.instanceColor.needsUpdate = pHead.instanceColor.needsUpdate = true;
  }
  W.updatePeds = function (dt, time, reduced) {
    W.peds.forEach((p, k) => {
      p.t = (p.t + p.sp * dt * 4 + 4) % 4;
      const side = Math.floor(p.t), f = p.t - side, o = p.off;
      let x, z, yaw;
      if (side === 0) { x = p.bx - o + 2 * o * f; z = p.bz - o; yaw = Math.PI / 2; }
      else if (side === 1) { x = p.bx + o; z = p.bz - o + 2 * o * f; yaw = 0; }
      else if (side === 2) { x = p.bx + o - 2 * o * f; z = p.bz + o; yaw = -Math.PI / 2; }
      else { x = p.bx - o; z = p.bz + o - 2 * o * f; yaw = Math.PI; }
      if (p.sp < 0) yaw += Math.PI;
      const bob = reduced ? 0 : Math.abs(Math.sin(time * 6 + p.ph)) * 0.07, hs = p.hs;
      _q.setFromEuler(_e.set(0, yaw, 0));
      _p.set(x, 0, z); _s.set(0.46, 0.85 * hs, 0.28); _m.compose(_p, _q, _s); pLegs.setMatrixAt(k, _m);
      _p.set(x, 0.85 * hs + bob, z); _s.set(0.6, 0.78 * hs, 0.36); _m.compose(_p, _q, _s); pBody.setMatrixAt(k, _m);
      _p.set(x, 1.63 * hs + bob, z); _s.set(0.36, 0.4, 0.36); _m.compose(_p, _q, _s); pHead.setMatrixAt(k, _m);
    });
    pBody.instanceMatrix.needsUpdate = pLegs.instanceMatrix.needsUpdate = pHead.instanceMatrix.needsUpdate = true;
  };

  W.makePerson = function (o) {
    const g = new T.Group();
    const legs = []; const lm = std(o.legs || '#2a2a30', { roughness: 0.9 });
    for (const x of [-0.15, 0.15]) { const l = new T.Mesh(boxGeo, lm); l.scale.set(0.2, 0.85, 0.24); l.position.set(x, 0, 0); l.castShadow = true; g.add(l); legs.push(l); }
    box(0.62, 0.8, 0.36, std(o.shirt || '#2f6b4a', { roughness: 0.9 }), 0, 0.85, 0, g);
    const head = new T.Mesh(new T.SphereGeometry(0.21, 14, 10), std(o.skin || '#b07850', { roughness: 0.6 })); head.position.y = 1.86; head.castShadow = true; g.add(head);
    if (o.hair) { const hm = new T.Mesh(new T.SphereGeometry(0.225, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(o.hair, { roughness: 0.8 })); hm.position.y = 1.9; g.add(hm); }
    if (o.hood) { const hm = new T.Mesh(new T.SphereGeometry(0.27, 12, 8), std(o.hood, { roughness: 0.9 })); hm.position.set(0, 1.88, -0.04); g.add(hm); }
    g.userData.legs = legs;
    return g;
  };

  /* ================= markers ================= */
  const ringGeo = new T.RingGeometry(2.0, 2.6, 48); ringGeo.rotateX(-Math.PI / 2);
  const beamGeo = new T.CylinderGeometry(0.55, 0.9, 30, 20, 1, true); beamGeo.translate(0, 15, 0);
  const beamTex = canvasTex(4, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); });
  beamTex.encoding = T.LinearEncoding;
  const gemGeo = new T.OctahedronGeometry(0.8, 0);
  W.makeMarker = function (color, opts) {
    opts = opts || {};
    const g = new T.Group();
    const ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false })); ring.position.y = 0.06; g.add(ring);
    if (!opts.small) g.add(new T.Mesh(beamGeo, new T.MeshBasicMaterial({ color, map: beamTex, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })));
    let gem;
    if (opts.word) {
      const t = signTex(opts.word, opts.num ? 'word ' + opts.num + ' · example' : null, '#eef1e4', '#12211a', 'bold 64px "IBM Plex Mono", monospace', 256, 128);
      gem = new T.Mesh(new T.PlaneGeometry(2.6, 1.3), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }));
    } else gem = new T.Mesh(gemGeo, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2, roughness: 0.3 }));
    gem.position.y = 2.6; g.add(gem); g.userData.gem = gem;
    scene.add(g);
    return g;
  };

  /* ================= barriers (two roads) ================= */
  W.makeBarrier = function (bar) {
    const g = new T.Group(); g.position.set(bar.x, 0, bar.z);
    if (bar.axis === 'z') g.rotation.y = Math.PI / 2;
    const across = bar.w, post = std('#2a2a2a', { metalness: 0.5 });
    box(0.5, 3.4, 0.5, post, -across / 2, 0, 0, g); box(0.5, 3.4, 0.5, post, across / 2, 0, 0, g);
    const boomTex = canvasTex(256, 32, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#7a4ad0'; c.fillRect(i * 16, 0, 16, 32); } });
    const boom = new T.Mesh(new T.BoxGeometry(across, 0.42, 0.28).translate(across / 2, 0, 0), new T.MeshStandardMaterial({ map: boomTex, emissiveMap: boomTex, emissive: 0xffffff, emissiveIntensity: 0.3 }));
    boom.position.set(-across / 2, 1.5, 0); g.add(boom);
    const sm = signPlane(5, 1.6, signTex('KITE ROAD', 'Kite members only', '#7a4ad0', '#ffffff', 'bold 60px Arial'), 0, 3.0, 0, 0, g, 1.3);
    g.userData = { boom, sign: sm };
    W.landmarks.add(g);
    return g;
  };

  /* ================= set kit ================= */
  W.reservedSpots = [];
  W.setKit = function (kitId, chapterSet) {
    const kit = KITS[kitId]; W.kit = kit; W.kitId = kitId;
    chapterSet = chapterSet || {};
    signMats.length = 0;
    clearGroup(W.landmarks); clearGroup(W.props);
    W.billboards = chapterSet.billboards || [];
    const reserved = [], rects = {};
    W.reservedSpots = [];
    (chapterSet.landmarks || []).forEach((L) => { const R = landmarkRect(L); reserved.push(R.rect); rects[L.id] = R; W.reservedSpots.push(LC.faceSpot(L.block[0], L.block[1], L.face, L.off)); });
    (chapterSet.spots || []).forEach((s) => W.reservedSpots.push(s));
    fillBuildings(kit, reserved);
    (chapterSet.landmarks || []).forEach((L) => buildLandmark(L, kit));
    buildProps(kit);
    stylePeds(kit);
    W.repaintGround(chapterSet.paint);
    outerMat.color.set(kit.grass);
    waterMesh.visible = kit.water === 'south'; waterMesh.material.color.set(kit.waterCol);
    renderer.toneMappingExposure = kit.exposure;
    W.setNight(0, true);
    return rects;
  };

  const ca = new T.Color(), cb = new T.Color();
  W.setNight = function (t, rebuildEnv) {
    const k = W.kit;
    const n = Math.max(k.night, t); nightNow = n;
    U.uNight.value = n;
    const useNight = k.sky === 'night' || t > 0.6;
    const elev = k.sky === 'night' ? -8 : k.elev + (-10 - k.elev) * t;
    const phi = T.MathUtils.degToRad(90 - elev), theta = T.MathUtils.degToRad(k.azim);
    const sunPos = new T.Vector3().setFromSphericalCoords(1, phi, theta);
    if (skyMesh) {
      const u = skyMesh.material.uniforms;
      u.turbidity.value = k.turb; u.rayleigh.value = k.ray; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8;
      u.sunPosition.value.copy(sunPos);
      skyMesh.visible = !useNight;
    }
    nightSky.visible = useNight || !skyMesh;
    // light
    const sunElev = Math.max(elev, 4);
    sun.position.setFromSphericalCoords(150, T.MathUtils.degToRad(90 - (k.sky === 'night' ? 40 : sunElev)), theta);
    ca.set(k.sunCol); cb.set('#7088c0'); sun.color.copy(ca).lerp(cb, t);
    sun.intensity = k.sunI * (1 - t) + 0.35 * t;
    hemi.color.set(k.hemiSky).lerp(cb.set('#3a4870'), t); hemi.groundColor.set(k.hemiGround); hemi.intensity = k.hemiI;
    ca.set(k.fog); cb.set('#141c2a'); scene.fog.color.copy(ca).lerp(cb, t); scene.fog.near = k.fogNear; scene.fog.far = k.fogFar;
    renderer.toneMappingExposure = k.exposure + (0.7 - k.exposure) * t;
    lampMat.color.set(n > 0.3 ? k.lamp : '#9a9a90');
    poolMat.opacity = Math.max(0, (n - 0.3) / 0.7) * 0.85;
    signMats.forEach((m) => { m.emissiveIntensity = n * (m.userData.glow || 1) * 0.7; });
    if (W.player && W.player.userData.hl) { W.player.userData.hl.emissiveIntensity = 0.4 + n * 3; W.player.userData.tl.emissiveIntensity = 0.3 + n * 2; }
    tLight.material.color.set(n > 0.3 ? '#fff4d0' : '#c8c0b0');
    if (W.headlight) W.headlight.intensity = n * 3;
    if (rebuildEnv || Math.abs((W._envT || 0) - t) > 0.2) {
      W._envT = t;
      const envScene = new T.Scene();
      if (useNight) envScene.add(nightSky.clone()); else if (skyMesh) { const s2 = new T.Sky(); s2.scale.setScalar(1000); s2.material.uniforms.sunPosition.value.copy(sunPos); s2.material.uniforms.turbidity.value = k.turb; s2.material.uniforms.rayleigh.value = k.ray; envScene.add(s2); }
      if (envRT) envRT.dispose();
      envRT = pmrem.fromScene(envScene, 0, 0.5, 2000);
      scene.environment = envRT.texture;
    }
    W.applyGrade();
  };

  W.followShadow = function (x, z) {
    const snap = 140 / (sun.shadow.mapSize.x || 1024) * 2;
    x = Math.round(x / snap) * snap; z = Math.round(z / snap) * snap;
    const d = sun.position.clone().normalize().multiplyScalar(150);
    sun.target.position.set(x, 0, z); sun.position.set(x + d.x, d.y, z + d.z);
  };

  W.resize = function (w, h) {
    W._w = w; W._h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w < h ? 70 : 56; camera.updateProjectionMatrix();
    if (composer) {
      composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
      const pr = renderer.getPixelRatio();
      if (fxaaPass) fxaaPass.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr));
      if (gradePass) gradePass.uniforms.res.value.set(w * pr, h * pr);
      if (bloomPass) bloomPass.resolution.set(w / 2, h / 2);
    }
  };
  W.render = function (sc, cam) {
    sc = sc || scene; cam = cam || camera;
    if (composer && sc === scene) { renderPass.scene = sc; renderPass.camera = cam; composer.render(); }
    else renderer.render(sc, cam);
  };
})();
