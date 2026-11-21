'use strict';
(function () {
  const DATA = window.WALLET_DATA;
  const PLACES = window.GLOBE_PLACES;
  const GEO = window.GLOBE_LAND;
  const DEG = Math.PI / 180;
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ------------------------------------------------------------------ */
  /* Content                                                             */
  /* ------------------------------------------------------------------ */
  const ROADS = {
    card:   { name: 'Card-first',          color: '#d49a1f',
              line: 'Plastic cards came first. Chips, taps and phones later copied the card.',
              places: ['usa', 'france', 'uk', 'hongkong', 'japan'] },
    phone:  { name: 'Phone-first leapfrog', color: '#3c9a58',
              line: 'Many people had a phone but no bank nearby, so money went straight from cash to the phone.',
              places: ['kenya', 'philippines'] },
    super:  { name: 'Private super app',   color: '#d04a2b',
              line: 'One company’s app does chat, shopping and paying, and a printed QR code is all a shop needs.',
              places: ['china'] },
    rail:   { name: 'Public rail',         color: '#2d6bb3',
              line: 'A shared system where any bank and any app can pay any other, whatever app you use.',
              places: ['india', 'brazil', 'eu'] },
    crypto: { name: 'Crypto & CBDC',       color: '#8a48a6',
              line: 'New digital money from code (crypto) or straight from the central bank (CBDC).',
              places: ['elsalvador', 'bahamas', 'nigeria'] },
  };
  const ROAD_OF = {};
  Object.keys(ROADS).forEach((k) => ROADS[k].places.forEach((p) => { ROAD_OF[p] = k; }));

  const CHAPTERS = [
    { kind: 'intro', short: 'Start', view: { lon: -35, lat: 24, zoom: 0.92 } },
    { place: 'usa', years: '1976–1978', road: 'card', short: 'USA',
      title: 'Money becomes data',
      lede: 'In 1976, the BankAmericard network took a new name: Visa. Now banks in many countries could issue one shared card brand.',
      body: ['That card held no money. It held a number that pointed to your account at a bank. Shops pressed the card onto paper slips. For big purchases, a clerk phoned to check you were good for it.',
             'Bit by bit, the paper turned into electronic messages. In 1978, the United States set consumer rules for electronic transfers, ATM cards and debit cards.'],
      idea: 'A payment is a message. Your card is a pointer to money held somewhere else.',
      terms: [['Card network', 'the shared rules and computers that carry card messages between banks.'],
              ['Debit card', 'a card that takes money straight from your bank account.']],
      recs: ['BankAmericard becomes Visa', 'US Electronic Fund Transfer Act'],
      view: { lon: -97, lat: 38, zoom: 1.65 } },
    { place: 'france', years: '1982 & 1992', road: 'card', short: 'France',
      title: 'A screen at home, a chip in the card',
      lede: 'France wired its homes early. In 1982 it rolled out Minitel: small terminals that worked over phone lines.',
      body: ['Millions of homes later used Minitel to check bank accounts and buy tickets.',
             'Then, in 1992, the Cartes Bancaires network moved French bank cards to a microchip. France became an early leader in chip cards. In 1996, Europay, Mastercard and Visa published EMV, a chip-card specification that became the global standard.'],
      idea: 'France put the bank on a home screen, and a tiny computer on the card. The world’s chip standard followed.',
      terms: [['Microchip', 'a tiny computer built into the card.'],
              ['Terminal', 'a machine with a screen or card slot that talks to a bank over a line.']],
      recs: ['Minitel rolls out in France', 'French bank cards move to chips', 'EMV chip specification'],
      view: { lon: 2.4, lat: 46.6, zoom: 3.4 } },
    { place: 'usa', years: '1994–1999', road: 'card', short: 'The web',
      title: 'The web needs a wallet',
      lede: 'In August 1994, a site called NetMarket sold a Sting CD over the web, protected by encryption. Many call it the first secure online purchase.',
      body: ['In 1995, Netscape released SSL, which encrypts card numbers sent across the web. It became the base of HTTPS.',
             'But the web still had a trust problem. Would you type your card number into a stranger’s website? In 1999, PayPal offered another way. You gave your card to PayPal once. After that, you paid people with just an email address.'],
      idea: 'A wallet can be a trusted middleman. It keeps your card details, so the people you pay never see them.',
      terms: [['Encryption', 'scrambling a message so only the right receiver can read it.'],
              ['Middleman', 'a company that stands between you and the person you pay.']],
      recs: ['First secure online purchase', 'SSL encrypts card numbers', 'PayPal launches'],
      view: { lon: -104, lat: 40, zoom: 1.45 } },
    { place: 'hongkong', years: '1997', road: 'card', short: 'Hong Kong',
      title: 'Tap and go',
      lede: 'In September 1997, Hong Kong launched the Octopus card for transit.',
      body: ['It was one of the first contactless stored-value cards used at mass scale. Later, it worked in shops too.',
             'Two years earlier, in Swindon, England, a trial called Mondex let people load cash value onto a chip and pay shops with it.'],
      idea: 'Not every card points to a bank. A stored-value card carries the balance itself, and one tap pays.',
      terms: [['Contactless', 'pays by short-range radio when you hold it near a reader. No swipe, no slot.'],
              ['Stored value', 'the money balance is loaded onto the card itself.']],
      recs: ['Octopus card in Hong Kong', 'Mondex electronic purse trial'],
      view: { lon: 114.15, lat: 22.35, zoom: 4.2 } },
    { place: 'japan', years: '2004', road: 'card', short: 'Japan',
      title: 'The phone becomes the wallet',
      lede: 'Japan went first. In July 2004, NTT Docomo launched Osaifu-Keitai: the “wallet phone”.',
      body: ['Its phones carried a FeliCa chip, so people could pay at shops and pass train gates with a tap.',
             'The same year, Nokia, Philips and Sony founded the NFC Forum to set standards for tap-to-pay. Ten years later, in 2014, Apple Pay brought tap-to-pay to the iPhone in the US. Its trick was a token, so the shop never sees the real card number.'],
      idea: 'Put the card’s chip inside the phone, and the phone becomes the wallet.',
      terms: [['NFC', 'near-field communication: the short-range radio link behind tap-to-pay.'],
              ['Token', 'a stand-in number. If a thief copies it, it is useless elsewhere.']],
      recs: ['Osaifu-Keitai wallet phones', 'NFC Forum is founded', 'Apple Pay launches'],
      view: { lon: 137.5, lat: 36.5, zoom: 2.9 } },
    { place: 'kenya', years: '2007', road: 'phone', short: 'Kenya',
      title: 'Leapfrog',
      lede: 'In March 2007, Safaricom and Vodafone launched M-Pesa in Kenya.',
      body: ['People sent money by text message, on basic phones. Many had a phone but no bank nearby. So the corner shop became the bank branch.',
             'You handed cash to a local agent and your phone balance went up. You texted it to your mother. She walked to an agent in her village and turned the text back into cash.',
             'Kenya was not alone. In the Philippines, GCash had launched an early mobile money service in 2004.'],
      idea: 'Leapfrogging means skipping a step that other countries went through. Kenya went from cash straight to the phone.',
      terms: [['Mobile money', 'a money balance kept by the phone company, sent by text.'],
              ['Agent', 'a local shop that swaps cash for phone money and back.']],
      recs: ['M-Pesa launches in Kenya', 'GCash in the Philippines'],
      fcs: ['Gates annual letter'],
      view: { lon: 37.9, lat: 0.2, zoom: 3.1 } },
    { place: 'china', years: '2004–2014', road: 'super', short: 'China',
      title: 'The private super app',
      lede: 'In 2004, Alibaba launched Alipay as an escrow service for online shoppers in China.',
      body: ['In August 2013, Tencent added payments to WeChat. Chat, shopping and bills moved into one app. At Chinese New Year 2014, WeChat’s digital red envelopes went viral and pushed millions of people to link bank cards.',
             'A shop needed only a printed QR code. No card terminal. But these were private roads, owned by two companies. In 2020, China halted Ant Group’s planned record IPO days before listing.'],
      idea: 'A private road is quick to build, but it keeps you inside.',
      terms: [['Escrow', 'a middleman holds the buyer’s money until the goods arrive.'],
              ['Super app', 'one app for chat, shopping, bills and payments.'],
              ['QR code', 'a printed square pattern that a phone camera can read.']],
      recs: ['Alipay launches', 'WeChat adds payments', 'WeChat red envelopes go viral'],
      view: { lon: 108, lat: 33, zoom: 2.0 } },
    { place: 'india', years: '2016', road: 'rail', short: 'India',
      title: 'The public rail',
      lede: 'In April 2016, India launched the Unified Payments Interface, or UPI.',
      body: ['UPI is a shared system. Any bank account can pay any other in real time from a phone. Any bank and any app can connect, so you can pay anyone, whatever app they use.',
             'In November 2016, India withdrew ₹500 and ₹1,000 notes overnight. Use of Paytm and other wallets surged.'],
      idea: 'Who owns the road matters. A public road lets many apps compete on top of it.',
      terms: [['Payment rail', 'the shared tracks that payments run on, like a railway any train can use.'],
              ['Real time', 'the money arrives in seconds, not days.'],
              ['Demonetisation', 'a government taking banknotes out of use.']],
      recs: ['India launches UPI', 'India demonetisation'],
      view: { lon: 79, lat: 22, zoom: 2.5 } },
    { place: 'brazil', years: '2020', road: 'rail', short: 'Brazil',
      title: 'Pix: a rail from the central bank',
      lede: 'In November 2020, Brazil’s central bank launched Pix.',
      body: ['Instant payments by QR code or phone number spread fast.',
             'Like India’s UPI, Pix is a public road. The road is not owned by one app. Banks and apps connect to it and compete on top.'],
      idea: 'When the central bank builds the road, every app can drive on it.',
      terms: [['Central bank', 'a country’s own bank for money. It issues the currency.'],
              ['Instant payment', 'a bank transfer that arrives in seconds.']],
      recs: ['Brazil launches Pix'],
      view: { lon: -52, lat: -11, zoom: 1.9 } },
    { place: 'bahamas', years: '2020', road: 'crypto', short: 'Bahamas',
      title: 'Digital cash from the state',
      lede: 'In October 2020, the Bahamas launched the Sand Dollar.',
      body: ['It is often called the first nationwide retail central bank digital currency, or CBDC.',
             'One year later, in October 2021, Nigeria launched the eNaira, the first central bank digital currency in Africa.'],
      idea: 'Governments tried their own digital cash. Here the money comes from the central bank, not from a bank or an app.',
      terms: [['CBDC', 'central bank digital currency: digital money issued by the country’s central bank itself.'],
              ['Retail', 'for everyday people and shops, not only for banks.']],
      recs: ['Bahamas Sand Dollar', 'Nigeria launches the eNaira'],
      view: { lon: -76.5, lat: 24.2, zoom: 4.0 } },
    { place: 'elsalvador', years: '2021', road: 'crypto', short: 'El Salvador',
      title: 'Bitcoin by law',
      lede: 'In September 2021, El Salvador made bitcoin legal tender and launched a government wallet called Chivo.',
      body: ['Bitcoin was not born in any country. In 2008, Satoshi Nakamoto described it as peer-to-peer electronic cash without a bank. Thirteen years later, a country wrote it into law.',
             'A crypto wallet does not hold coins. It holds keys: secret numbers that prove the coins are yours.'],
      idea: 'Here a government handed out the wallet for a money that no government issues.',
      terms: [['Legal tender', 'money the law says can be used to pay debts.'],
              ['Peer-to-peer', 'from one person straight to another, with no bank in the middle.']],
      recs: ['Bitcoin is legal tender in El Salvador', 'Bitcoin white paper'],
      view: { lon: -88.9, lat: 13.8, zoom: 4.4 } },
    { place: 'eu', years: '2024 → 2029', road: 'rail', short: 'EU',
      title: 'The wallet becomes you',
      lede: 'In May 2024, eIDAS 2.0 entered into force. Each EU country must offer a European Digital Identity Wallet to its people.',
      body: ['Your ID could soon sit next to your cards. The same year, the EU required banks to offer instant euro transfers at no more than the price of normal transfers.',
             'Two forecasts point ahead. Both are still open.'],
      idea: 'A wallet is no longer a thing you carry. It is a set of keys that prove who you are and what you may spend.',
      terms: [['Identity wallet', 'an app that holds official proof of who you are, like an ID card.'],
              ['Digital euro', 'a planned CBDC for the euro area.']],
      recs: ['eIDAS 2.0 and the EU identity wallet', 'EU Instant Payments Regulation'],
      fcs: ['eIDAS 2.0', 'Digital euro project'],
      view: { lon: 12, lat: 49, zoom: 2.3 } },
    { kind: 'ring', short: 'Everywhere', years: '1982–2025', road: 'crypto',
      title: 'The internet’s own money',
      name: 'Everywhere',
      lede: 'Some roads belong to no country. They circle the whole planet on the internet.',
      body: ['In 2008, Satoshi Nakamoto published the Bitcoin white paper: peer-to-peer electronic cash without a bank. In 2014, Tether tied a token to the US dollar, an early stablecoin. In 2015, Ethereum went live, and smart contracts turned wallets into keys for apps and tokens.',
             'Trusting a company with your keys failed more than once. Mt. Gox collapsed in 2014. FTX collapsed in 2022. And in 2025, Visa and Mastercard announced programs that let AI agents pay on a person’s behalf with tokenised cards.'],
      idea: '“Not your keys, not your coins.” If you hold your own keys, no one can freeze your money. No one can rescue it either.',
      terms: [['Key', 'a secret number that proves the coins are yours. Lose it and the money is gone.'],
              ['Stablecoin', 'a crypto token tied to a currency such as the US dollar.'],
              ['Smart contract', 'a small program that runs on the Ethereum network itself.'],
              ['AI agent', 'software that can act, and pay, for you within limits you set.']],
      recs: ['Bitcoin white paper', 'FTX collapses', 'Cards for AI agents'],
      fcs: ['The Times interview'],
      view: { lon: null, lat: 16, zoom: 0.6 } },
    { kind: 'compare', short: 'Compare', title: 'Five roads to one wallet', name: 'Compare the roads',
      view: { lon: 30, lat: 22, zoom: 0.95 } },
  ];
  CHAPTERS.forEach((c, i) => { c.no = i; });

  const RING_NODES = [
    { y: 1982, t: 'Blind signatures' }, { y: 2008, t: 'Bitcoin paper' }, { y: 2014, t: 'Mt. Gox falls' },
    { y: 2014, t: 'Tether' }, { y: 2015, t: 'Ethereum' }, { y: 2022, t: 'FTX falls' },
    { y: 2025, t: 'AI agents pay' }, { y: 2025, t: 'GENIUS Act' },
  ];

  const recByTitle = (t) => {
    const r = DATA.records.find((x) => x.title === t);
    if (!r) console.warn('Missing record', t);
    return r;
  };
  const fcByWhere = (w) => DATA.forecasts.find((f) => f.where === w);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ------------------------------------------------------------------ */
  /* Geometry                                                            */
  /* ------------------------------------------------------------------ */
  const V = (lon, lat) => {
    const a = lon * DEG, b = lat * DEG, cb = Math.cos(b);
    return [cb * Math.cos(a), cb * Math.sin(a), Math.sin(b)];
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const slerp = (a, b, t) => {
    const d = Math.min(1, Math.max(-1, dot(a, b)));
    const w = Math.acos(d);
    if (w < 1e-6) return a.slice();
    const s = Math.sin(w), k1 = Math.sin((1 - t) * w) / s, k2 = Math.sin(t * w) / s;
    return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
  };
  const toLL = (v) => [Math.atan2(v[1], v[0]) / DEG, Math.asin(Math.max(-1, Math.min(1, v[2]))) / DEG];

  function isCCW(ring) {
    let area = 0, prev = ring[0][0], unwrapped = [];
    ring.forEach(([lon, lat], i) => {
      let L = lon;
      if (i) { while (L - prev > 180) L -= 360; while (L - prev < -180) L += 360; }
      unwrapped.push([L, lat]); prev = L;
    });
    for (let i = 0; i < unwrapped.length; i++) {
      const a = unwrapped[i], b = unwrapped[(i + 1) % unwrapped.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    return area > 0;
  }

  function densify(ring, step, closed) {
    const out = [];
    out.ccw = isCCW(ring);
    const n = ring.length;
    for (let i = 0; i < n; i++) {
      const a = V(ring[i][0], ring[i][1]);
      out.push(a);
      if (!closed && i === n - 1) break;
      const nb = ring[(i + 1) % n];
      const b = V(nb[0], nb[1]);
      const w = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
      const k = Math.ceil(w / (step * DEG));
      for (let j = 1; j < k; j++) out.push(slerp(a, b, j / k));
    }
    return out;
  }

  const LAND = Object.values(GEO.land).map((r) => densify(r, 1.5, true));
  const WATER = Object.values(GEO.water).map((r) => densify(r, 1.5, true));
  const COUNTRY = {};
  Object.keys(GEO.countries).forEach((k) => {
    COUNTRY[k] = { rings: GEO.countries[k].map((r) => densify(r, 1, true)), ll: GEO.countries[k] };
  });
  const GRAT = [];
  for (let lon = -180; lon < 180; lon += 15) {
    const pts = []; for (let lat = -80; lat <= 80; lat += 2) pts.push(V(lon, lat));
    GRAT.push(pts);
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const pts = []; for (let lon = -180; lon <= 180; lon += 2) pts.push(V(lon, lat));
    GRAT.push(pts);
  }
  const TROPICS = [23.44, -23.44, 66.56].map((lat) => { const pts = []; for (let lon = -180; lon <= 180; lon += 2) pts.push(V(lon, lat)); return pts; });
  const placeV = (key) => { const p = PLACES[key]; return V(p.lon, p.lat); };
  const pinV = (key) => { const p = PLACES[key]; const q = p.pin || p; return V(q.lon, q.lat); };

  /* ------------------------------------------------------------------ */
  /* View state                                                          */
  /* ------------------------------------------------------------------ */
  const canvas = document.getElementById('globe');
  const ctx = canvas.getContext('2d');
  const cardEl = document.getElementById('card');
  const railEl = document.getElementById('rail');
  const coordsEl = document.getElementById('coords');
  const starEl = document.querySelector('.c-star');
  const hintEl = document.getElementById('hint');

  const view = { lon: -35, lat: 24, zoom: 0.92 };
  let vel = { lon: 0, lat: 0 };
  let W = 0, H = 0, DPR = 1, cx = 0, cy = 0, R = 100, base = 100;
  let lay = null; // smoothed layout centre
  let B = null; // basis
  let flight = null;
  let trail = null;
  const routes = []; // past voyages: [{A,B,color}]
  let current = 0;
  let lastPlace = null;
  const seen = new Set([0]);
  let arrival = { t: -1e9, place: null };
  let ringAmt = 0, compareAmt = 0;
  let roadFocus = null;
  let lastInteract = 0;
  let hoverPin = null;
  let bgCache = null, grain = null;

  function basis(lon, lat) {
    const l = lon * DEG, p = lat * DEG;
    const cl = Math.cos(l), sl = Math.sin(l), cp = Math.cos(p), sp = Math.sin(p);
    return { c: [cp * cl, cp * sl, sp], e: [-sl, cl, 0], n: [-sp * cl, -sp * sl, cp] };
  }
  const P = (v) => [dot(v, B.e), dot(v, B.n), dot(v, B.c)];
  const SX = (x) => cx + R * x;
  const SY = (y) => cy - R * y;

  function cut(p, q) {
    const t = p[2] / (p[2] - q[2]);
    const x = p[0] + t * (q[0] - p[0]), y = p[1] + t * (q[1] - p[1]);
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  }

  // Clip a closed ring to the visible hemisphere. Visible runs are stitched
  // together along the horizon in the ring's own turning direction.
  const TAU = Math.PI * 2;
  function traceRing(path, ring) {
    const n = ring.length;
    const pr = new Array(n);
    let anyIn = false, anyOut = false;
    for (let i = 0; i < n; i++) { pr[i] = P(ring[i]); if (pr[i][2] > 0) anyIn = true; else anyOut = true; }
    if (!anyIn) return false;
    if (!anyOut) {
      path.moveTo(SX(pr[0][0]), SY(pr[0][1]));
      for (let i = 1; i < n; i++) path.lineTo(SX(pr[i][0]), SY(pr[i][1]));
      path.closePath();
      return true;
    }
    let s = 0;
    while (!(pr[s][2] <= 0 && pr[(s + 1) % n][2] > 0)) s++;
    const segs = [];
    let cur = null;
    for (let k = 0; k < n; k++) {
      const p = pr[(s + k) % n], q = pr[(s + k + 1) % n];
      const pin = p[2] > 0, qin = q[2] > 0;
      if (!pin && qin) {
        const X = cut(p, q);
        cur = { a0: Math.atan2(X[1], X[0]), pts: [X, q] };
      } else if (pin && qin) cur.pts.push(q);
      else if (pin && !qin) {
        const X = cut(p, q);
        cur.pts.push(X); cur.a1 = Math.atan2(X[1], X[0]);
        segs.push(cur); cur = null;
      }
    }
    const ccw = ring.ccw;
    const used = new Array(segs.length).fill(false);
    for (let i0 = 0; i0 < segs.length; i0++) {
      if (used[i0]) continue;
      let i = i0;
      path.moveTo(SX(segs[i].pts[0][0]), SY(segs[i].pts[0][1]));
      for (let guard = 0; guard <= segs.length; guard++) {
        used[i] = true;
        const sg = segs[i];
        for (let k = 1; k < sg.pts.length; k++) path.lineTo(SX(sg.pts[k][0]), SY(sg.pts[k][1]));
        // Find the next entry along the horizon.
        let best = -1, bd = Infinity;
        for (let j = 0; j < segs.length; j++) {
          const d = ccw ? (((segs[j].a0 - sg.a1) % TAU) + TAU) % TAU : (((sg.a1 - segs[j].a0) % TAU) + TAU) % TAU;
          if (d < bd && (j === i0 || !used[j])) { bd = d; best = j; }
        }
        const start = -sg.a1;
        path.arc(cx, cy, R, start, ccw ? start - bd : start + bd, ccw);
        if (best === i0 || best < 0) break;
        i = best;
      }
      path.closePath();
    }
    return true;
  }

  function traceLine(path, pts, closed) {
    let pen = false;
    const n = pts.length;
    const lim = closed ? n + 1 : n;
    for (let i = 0; i < lim; i++) {
      const p = P(pts[i % n]);
      if (p[2] > 0) {
        if (pen) path.lineTo(SX(p[0]), SY(p[1])); else path.moveTo(SX(p[0]), SY(p[1]));
        pen = true;
      } else pen = false;
    }
  }

  // Elevated arc between two surface points (for the flight trail).
  function arcPoints(A, Bv, upto, lift) {
    const pts = [];
    const steps = 80;
    const m = Math.max(1, Math.round(steps * upto));
    for (let i = 0; i <= m; i++) {
      const t = (i / steps);
      const v = slerp(A, Bv, Math.min(t, upto));
      const h = 1 + lift * Math.sin(Math.PI * Math.min(t, 1));
      pts.push([v[0] * h, v[1] * h, v[2] * h]);
    }
    return pts;
  }

  /* ------------------------------------------------------------------ */
  /* Layout                                                              */
  /* ------------------------------------------------------------------ */
  function isPhone() { return W <= 760; }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    buildBackground();
    if (!grain) buildGrain();
  }

  function targetLayout() {
    const rr = railEl.getBoundingClientRect();
    if (isPhone()) {
      const top = 48, bottom = rr.top - 4;
      const h = Math.max(120, bottom - top);
      return { x: W / 2, y: top + h / 2, b: Math.min(W * 0.9, h) * 0.47 };
    }
    const cr = cardEl.getBoundingClientRect();
    const right = cr.left - 16, bottom = rr.top - 8, top = 24;
    const w = right, h = bottom - top;
    return { x: w / 2 + 10, y: top + h / 2, b: Math.min(w, h) * 0.44 };
  }

  function buildBackground() {
    bgCache = document.createElement('canvas');
    bgCache.width = canvas.width; bgCache.height = canvas.height;
    const g = bgCache.getContext('2d');
    g.scale(DPR, DPR);
    const grad = g.createLinearGradient(0, 0, W * 0.3, H);
    grad.addColorStop(0, '#0b3035'); grad.addColorStop(0.55, '#072227'); grad.addColorStop(1, '#04161a');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    // Portolan rhumb lines from two wind roses.
    const roses = [[W * 0.12, H * 0.82], [W * 0.66, H * 0.1]];
    const big = Math.hypot(W, H);
    g.lineWidth = 0.7;
    roses.forEach(([x, y], ri) => {
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        g.strokeStyle = i % 4 === 0 ? 'rgba(201,154,60,0.11)' : (i % 2 === 0 ? 'rgba(159,211,199,0.06)' : 'rgba(159,211,199,0.035)');
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * big, y + Math.sin(a) * big); g.stroke();
      }
      g.strokeStyle = 'rgba(201,154,60,0.12)';
      g.beginPath(); g.arc(x, y, 34 + ri * 6, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.stroke();
    });
    // Neatline frame.
    g.strokeStyle = 'rgba(201,154,60,0.25)'; g.lineWidth = 1;
    g.strokeRect(6.5, 6.5, W - 13, H - 13);
    g.strokeStyle = 'rgba(201,154,60,0.12)';
    g.strokeRect(10.5, 10.5, W - 21, H - 21);
    // Vignette.
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, big * 0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  function buildGrain() {
    const c = document.createElement('canvas');
    c.width = c.height = 160;
    const g = c.getContext('2d');
    const img = g.createImageData(160, 160);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rnd();
      img.data[i] = 90; img.data[i + 1] = 70; img.data[i + 2] = 40;
      img.data[i + 3] = v > 0.86 ? 40 : v > 0.6 ? 14 : 0;
    }
    g.putImageData(img, 0, 0);
    grain = ctx.createPattern(c, 'repeat');
  }

  /* ------------------------------------------------------------------ */
  /* Drawing                                                             */
  /* ------------------------------------------------------------------ */
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function placeAlpha(key, now) {
    // How strongly a country is lit (0..1).
    const ch = CHAPTERS[current];
    let a = 0.0;
    const isChapterPlace = CHAPTERS.some((c) => c.place === key) || key === 'nigeria' || key === 'philippines' || key === 'uk';
    if (CHAPTERS.some((c) => c.place === key)) a = 0.3;
    if (compareAmt > 0 && isChapterPlace) {
      const f = roadFocus && ROAD_OF[key] !== roadFocus ? 0.18 : 0.88;
      a = a + (f - a) * compareAmt;
    }
    if (ch.place === key) {
      const t = Math.min(1, (now - arrival.t) / 900);
      a = Math.max(a, 0.3 + 0.55 * (reduce ? 1 : t));
    }
    if (ch.kind === 'ring' && ROAD_OF[key] === 'crypto') a = Math.max(a, 0.6);
    return a;
  }

  function draw(now) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(bgCache, 0, 0, W, H);
    B = basis(view.lon, view.lat);
    R = base * view.zoom;

    const ch = CHAPTERS[current];
    const ringT = now * (reduce ? 0 : 0.00006);

    // Ring: back half
    if (ringAmt > 0.01) drawRing(false, ringT);

    // Atmosphere
    const atm = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.16);
    atm.addColorStop(0, 'rgba(140,215,200,0.32)'); atm.addColorStop(1, 'rgba(140,215,200,0)');
    ctx.fillStyle = atm; ctx.beginPath(); ctx.arc(cx, cy, R * 1.16, 0, Math.PI * 2); ctx.fill();

    // Ocean
    const oc = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);
    oc.addColorStop(0, '#2f8a84'); oc.addColorStop(0.55, '#17605f'); oc.addColorStop(1, '#0b3a40');
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = oc; ctx.fill();
    ctx.clip();

    // Graticule over the sea
    const grat = new Path2D();
    GRAT.forEach((g) => traceLine(grat, g, false));
    ctx.strokeStyle = 'rgba(200,240,230,0.10)'; ctx.lineWidth = 0.8; ctx.stroke(grat);
    const trop = new Path2D();
    TROPICS.forEach((g) => traceLine(trop, g, false));
    ctx.setLineDash([4, 5]); ctx.strokeStyle = 'rgba(230,200,140,0.16)'; ctx.stroke(trop); ctx.setLineDash([]);

    // Land
    const landPath = new Path2D();
    LAND.forEach((r) => traceRing(landPath, r));
    const coast = new Path2D();
    LAND.forEach((r) => traceLine(coast, r, true));
    // Water-lining: concentric lines along the coast, like an engraved chart.
    const zl = Math.min(1.6, Math.max(0.7, view.zoom));
    [15, 10, 5.5].forEach((w, i) => {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(200,240,228,${0.16 - i * 0.02})`; ctx.lineWidth = w * zl; ctx.stroke(coast);
      ctx.strokeStyle = oc; ctx.lineWidth = w * zl - 1.4; ctx.stroke(coast);
    });
    ctx.fillStyle = '#ece0c2'; ctx.fill(landPath);
    ctx.fillStyle = grain; ctx.fill(landPath);

    // Inland seas
    const wp = new Path2D();
    WATER.forEach((r) => traceRing(wp, r));
    ctx.fillStyle = '#1a6462'; ctx.fill(wp);

    // Countries
    Object.keys(COUNTRY).forEach((key) => {
      const a = placeAlpha(key, now);
      if (a < 0.02) return;
      const road = ROAD_OF[key];
      if (!road) return;
      const col = ROADS[road].color;
      const cp = new Path2D();
      let any = false;
      COUNTRY[key].rings.forEach((r) => { any = traceRing(cp, r) || any; });
      if (!any) return;
      ctx.fillStyle = hexA(col, a);
      ctx.fill(cp, 'evenodd');
      if (ch.place === key) {
        ctx.save();
        const pulse = reduce ? 0.8 : 0.6 + 0.4 * Math.sin(now * 0.003);
        ctx.shadowColor = col; ctx.shadowBlur = 18 * pulse;
        ctx.strokeStyle = hexA(col, 0.95); ctx.lineWidth = 2;
        ctx.stroke(cp);
        ctx.restore();
      } else if (a > 0.5) {
        ctx.strokeStyle = hexA(col, 0.9); ctx.lineWidth = 1; ctx.stroke(cp);
      }
    });

    // Graticule over land, faint ink
    ctx.save(); ctx.clip(landPath);
    ctx.strokeStyle = 'rgba(60,50,30,0.13)'; ctx.lineWidth = 0.7; ctx.stroke(grat);
    ctx.restore();

    // Coastline ink
    ctx.strokeStyle = 'rgba(70,58,36,0.75)'; ctx.lineWidth = 0.9; ctx.stroke(coast);

    // Past voyages: dashed route lines on the surface
    if (routes.length) {
      const rp = new Path2D();
      routes.forEach((r) => {
        const pts = []; for (let i = 0; i <= 60; i++) pts.push(slerp(r.A, r.B, i / 60));
        traceLine(rp, pts, false);
      });
      ctx.setLineDash([2, 5]); ctx.strokeStyle = 'rgba(40,30,15,0.55)'; ctx.lineWidth = 1.3; ctx.stroke(rp);
      ctx.setLineDash([]);
    }

    // Arrival sonar ring
    if (arrival.place && !reduce) {
      const t = (now - arrival.t) / 1800;
      if (t > 0 && t < 1) {
        const c = placeV(arrival.place);
        const bb = basis(PLACES[arrival.place].lon, PLACES[arrival.place].lat);
        const rad = (2 + t * 14) * DEG;
        const pts = [];
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          const s = Math.sin(rad), co = Math.cos(rad);
          pts.push([c[0] * co + s * (Math.cos(a) * bb.e[0] + Math.sin(a) * bb.n[0]),
                    c[1] * co + s * (Math.cos(a) * bb.e[1] + Math.sin(a) * bb.n[1]),
                    c[2] * co + s * (Math.cos(a) * bb.e[2] + Math.sin(a) * bb.n[2])]);
        }
        const sp = new Path2D(); traceLine(sp, pts, false);
        ctx.strokeStyle = hexA(ROADS[CHAPTERS[current].road || 'card'].color, 1 - t);
        ctx.lineWidth = 2; ctx.stroke(sp);
      }
    }

    // Shading
    const sh = ctx.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.05, cx, cy, R * 1.02);
    sh.addColorStop(0, 'rgba(255,248,225,0.16)'); sh.addColorStop(0.45, 'rgba(255,248,225,0)');
    sh.addColorStop(0.8, 'rgba(0,20,25,0.12)'); sh.addColorStop(1, 'rgba(0,15,20,0.55)');
    ctx.fillStyle = sh; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();

    // Rim
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(201,154,60,0.45)'; ctx.lineWidth = 1; ctx.stroke();

    // Flight trail (elevated, glowing)
    if (trail) drawTrail(now);

    // Pins and labels
    drawPins(now);

    // Ring: front half
    if (ringAmt > 0.01) drawRing(true, ringT);
  }

  function drawTrail(now) {
    const e = trail.dur ? Math.min(1, (now - trail.t0) / trail.dur) : 1;
    const pe = easeInOut(e);
    const pts = arcPoints(trail.A, trail.B, pe, trail.lift);
    ctx.save();
    ctx.lineCap = 'round';
    const segs = [];
    let curSeg = [];
    pts.forEach((v) => {
      const p = P(v);
      const r2 = p[0] * p[0] + p[1] * p[1];
      const vis = p[2] > 0 || r2 > 1;
      if (vis) curSeg.push([SX(p[0]), SY(p[1])]);
      else { if (curSeg.length) segs.push(curSeg); curSeg = []; }
    });
    if (curSeg.length) segs.push(curSeg);
    const col = trail.color;
    const fade = e >= 1 ? Math.max(0, 1 - (now - trail.t0 - trail.dur) / 2500) : 1;
    if (fade <= 0) { trail = null; ctx.restore(); return; }
    [[10, 0.12], [5, 0.3], [2, 0.95]].forEach(([w, a]) => {
      ctx.strokeStyle = hexA(col, a * fade); ctx.lineWidth = w;
      segs.forEach((s) => { ctx.beginPath(); s.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); });
    });
    ctx.strokeStyle = `rgba(255,250,235,${0.8 * fade})`; ctx.lineWidth = 1;
    segs.forEach((s) => { ctx.beginPath(); s.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); });
    // Comet head
    if (e < 1) {
      const head = P(pts[pts.length - 1]);
      const hx = SX(head[0]), hy = SY(head[1]);
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 16);
      g.addColorStop(0, 'rgba(255,252,240,1)'); g.addColorStop(0.3, hexA(col, 0.8)); g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 16, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  const pinHits = [];
  function drawPins(now) {
    pinHits.length = 0;
    const ch = CHAPTERS[current];
    const showAll = ch.kind === 'intro' || ch.kind === 'compare' || view.zoom < 1.25;
    const byPlace = new Map();
    CHAPTERS.forEach((c) => {
      if (!c.place) return;
      if (!byPlace.has(c.place)) byPlace.set(c.place, c);
      if (ch.place === c.place) byPlace.set(c.place, ch);
    });
    byPlace.forEach((c, key) => pinHits.push({ key, no: c.no, v: pinV(key), road: c.road }));
    // Compare-only places
    if (compareAmt > 0.5) {
      ['uk', 'philippines', 'nigeria'].forEach((k) => pinHits.push({ key: k, no: null, v: pinV(k), road: ROAD_OF[k] }));
    }
    ctx.save();
    ctx.textBaseline = 'middle';
    pinHits.forEach((h) => {
      const p = P(h.v);
      h.vis = p[2] > 0.08;
      if (!h.vis) return;
      h.x = SX(p[0]); h.y = SY(p[1]);
      const active = ch.place === h.key;
      const col = ROADS[h.road].color;
      const dim = compareAmt > 0.5 && roadFocus && ROAD_OF[h.key] !== roadFocus;
      ctx.globalAlpha = (dim ? 0.35 : 1) * Math.min(1, p[2] * 4);
      if (h.no == null) {
        ctx.fillStyle = col; ctx.strokeStyle = '#1d292c'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(h.x, h.y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        const r = active ? 14 : (hoverPin === h.key ? 13 : 11);
        if (active && !reduce) {
          const t = (now % 2000) / 2000;
          ctx.strokeStyle = hexA(col, 0.7 * (1 - t)); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(h.x, h.y, r + 4 + t * 18, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(h.x, h.y, r + 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = active ? '#1d292c' : '#f1e7cf';
        ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1d292c'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = active ? '#f1e7cf' : '#1d292c';
        ctx.font = `500 ${active ? 13 : 11.5}px "DM Mono", ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(String(h.no).padStart(2, '0'), h.x, h.y + 0.5);
      }
      if (showAll || active || hoverPin === h.key) {
        const name = PLACES[h.key].name;
        ctx.textAlign = 'left';
        ctx.font = `italic ${active ? 19 : 15}px "IM Fell English", Georgia, serif`;
        const lx = h.x + (h.no == null ? 9 : (active ? 22 : 18)), ly = h.y;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(5,25,29,0.78)'; ctx.lineWidth = 4; ctx.strokeText(name, lx, ly);
        ctx.fillStyle = '#f6eedb'; ctx.fillText(name, lx, ly);
      }
    });
    ctx.restore();
  }

  function drawRing(front, t) {
    const k = R * 1.38;
    const tilt = -0.2;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const pt = (th) => {
      const x = Math.cos(th) * k, y = Math.sin(th) * k * 0.3;
      return [cx + x * ct - y * st, cy + x * st + y * ct, Math.sin(th)];
    };
    const col = ROADS.crypto.color;
    ctx.save();
    ctx.globalAlpha = ringAmt;
    ctx.lineCap = 'round';
    // band
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i <= 180; i++) {
        const th = (i / 180) * Math.PI * 2;
        const q = pt(th);
        if ((q[2] >= 0) === front) { if (pen) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); pen = true; } else pen = false;
      }
      if (pass === 0) { ctx.strokeStyle = hexA(col, front ? 0.35 : 0.18); ctx.lineWidth = 10; }
      else { ctx.strokeStyle = front ? 'rgba(241,231,207,0.85)' : 'rgba(241,231,207,0.35)'; ctx.lineWidth = 1.2; ctx.setLineDash([6, 4]); }
      ctx.stroke(); ctx.setLineDash([]);
    }
    // nodes
    ctx.textBaseline = 'middle';
    RING_NODES.forEach((n, i) => {
      const th = (i / RING_NODES.length) * Math.PI * 2 + t;
      const q = pt(th);
      if ((q[2] >= 0) !== front) return;
      const s = front ? 1 : 0.7;
      ctx.globalAlpha = ringAmt * (front ? 1 : 0.55);
      ctx.fillStyle = '#f1e7cf'; ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(q[0], q[1], 6 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = `500 ${front ? 11 : 10}px "DM Mono", ui-monospace, monospace`;
      ctx.textAlign = q[0] > cx ? 'left' : 'right';
      const dx = q[0] > cx ? 11 : -11;
      const label = `${n.y} ${n.t}`;
      ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(5,25,29,0.85)'; ctx.lineWidth = 4;
      ctx.strokeText(label, q[0] + dx, q[1] - 1);
      ctx.fillStyle = front ? '#f6eedb' : 'rgba(246,238,219,0.8)';
      ctx.fillText(label, q[0] + dx, q[1] - 1);
    });
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Motion                                                              */
  /* ------------------------------------------------------------------ */
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function flyTo(target, trailFrom, trailTo, color) {
    const A = V(view.lon, view.lat);
    const lon = target.lon == null ? view.lon + 40 : target.lon;
    const Bv = V(lon, target.lat);
    const ang = Math.acos(Math.min(1, Math.max(-1, dot(A, Bv))));
    const dur = reduce ? 0 : Math.min(3400, 1300 + ang * 1100);
    const hop = Math.min(0.5, 0.12 + ang * 0.3);
    flight = { A, B: Bv, z0: view.zoom, z1: target.zoom, t0: performance.now(), dur, hop, lon1: lon, lat1: target.lat };
    vel = { lon: 0, lat: 0 };
    if (trailFrom && trailTo && trailFrom !== trailTo) {
      const ta = placeV(trailFrom), tb = placeV(trailTo);
      const tang = Math.acos(Math.min(1, Math.max(-1, dot(ta, tb))));
      trail = { A: ta, B: tb, t0: performance.now(), dur: dur * 0.92, color, lift: Math.min(0.35, 0.05 + tang * 0.16) };
      routes.push({ A: ta, B: tb });
      if (routes.length > 14) routes.shift();
      sound.whoosh(dur);
    } else if (dur > 0) sound.whoosh(dur * 0.8);
    if (!dur) finishFlight();
  }

  function finishFlight() {
    if (!flight) return;
    view.lon = flight.lon1; view.lat = flight.lat1; view.zoom = flight.z1;
    flight = null;
    onArrive();
  }

  function stepFlight(now) {
    if (!flight) return;
    const t = flight.dur ? Math.min(1, (now - flight.t0) / flight.dur) : 1;
    const e = easeInOut(t);
    const v = slerp(flight.A, flight.B, e);
    const ll = toLL(v);
    view.lon = ll[0]; view.lat = ll[1];
    view.zoom = (flight.z0 + (flight.z1 - flight.z0) * e) * (1 - flight.hop * Math.sin(Math.PI * e));
    if (t >= 1) finishFlight();
  }

  function onArrive() {
    const ch = CHAPTERS[current];
    if (ch.place) { arrival = { t: performance.now(), place: ch.place }; sound.chime(); }
  }

  /* ------------------------------------------------------------------ */
  /* Card                                                                */
  /* ------------------------------------------------------------------ */
  function recHTML(r) {
    if (!r) return '';
    const when = (r.m ? MONTHS[r.m - 1] + ' ' : '') + r.y;
    const src = r.src.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}<span aria-hidden="true"> ↗</span><span class="sr"> (opens in a new tab)</span></a>`).join(' · ');
    return `<li class="rec"><span class="yr">${esc(when)}</span><span class="rt">${esc(r.title)}</span><p class="rx">${esc(r.text)}</p><span class="src">Source: ${src}</span></li>`;
  }
  function fcHTML(f) {
    if (!f) return '';
    const st = { pending: 'Still open', partly: 'Partly true', late: 'Came true late', wrong: 'Wrong', 'came-true': 'Came true' }[f.outcome] || f.outcome;
    const src = f.src.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}<span aria-hidden="true"> ↗</span></a>`).join(' · ');
    return `<div class="fc"><span class="who">${esc(f.who)}, ${f.made} · ${esc(f.where)}</span><span class="claim">${esc(f.claim)}</span><span class="badge">${esc(st)}</span> ${esc(f.note)} <span class="src">Source: ${src}</span></div>`;
  }
  function navHTML(i) {
    const prev = i > 0 ? CHAPTERS[i - 1] : null;
    const next = i < CHAPTERS.length - 1 ? CHAPTERS[i + 1] : null;
    return `<div class="nav">
      <button class="btn" type="button" data-go="${i - 1}" ${prev ? '' : 'disabled'} aria-label="Previous chapter">← Back</button>
      <button class="btn primary" type="button" data-go="${next ? i + 1 : 0}">${next ? 'Fly to ' + esc(next.place ? PLACES[next.place].name : (next.name || next.short)) + ' →' : 'Start the voyage again'}</button>
    </div>`;
  }
  const collapseBtn = '<button class="collapse" type="button" data-collapse aria-expanded="true">Hide card</button>';

  function renderCard(i) {
    const ch = CHAPTERS[i];
    let h = '';
    if (ch.kind === 'intro') {
      h = `<div class="card-head"><span class="no" style="--road: var(--brass)">00</span><span class="road-chip" style="--road:#1d292c">The voyage</span>${collapseBtn}</div>
        <h2>Where wallets were born</h2>
        <p class="when">An atlas in 14 plates</p>
        <p class="lede">There was no single birthplace of the digital wallet. Each country took its own road, shaped by what it already had: cards, phones, banks, or none of these.</p>
        <p>Fly to twelve places, and one place that is everywhere. At each stop, the country lights up in the colour of its road.</p>
        <ul class="roads">${Object.keys(ROADS).map((k) => `<li style="--road:${ROADS[k].color}"><span class="swatch"></span><span><b>${ROADS[k].name}.</b> ${esc(ROADS[k].line)}</span></li>`).join('')}</ul>
        <p class="note-small">Explore freely too: tap any numbered place or coloured country on the globe.</p>
        <div class="nav"><button class="btn primary" type="button" data-go="1">Begin the voyage →</button></div>`;
    } else if (ch.kind === 'compare') {
      h = `<div class="card-head"><span class="no" style="--road: var(--brass)">${String(i).padStart(2, '0')}</span><span class="road-chip" style="--road:#1d292c">Legend</span>${collapseBtn}</div>
        <h2>Five roads to one wallet</h2>
        <p class="when">Compare the roads</p>
        <p class="lede">Every place on this globe ended up with money on a phone. They got there by very different roads.</p>
        <p>Tap a road to pick out its countries. Drag the globe to see them all.</p>
        <div class="roads" role="group" aria-label="Roads">${Object.keys(ROADS).map((k) => `<button type="button" class="roadbtn" data-road="${k}" aria-pressed="${roadFocus === k}" style="--road:${ROADS[k].color}"><span class="swatch"></span><span><b>${ROADS[k].name}.</b> ${esc(ROADS[k].line)}<span class="places">${ROADS[k].places.map((p) => esc(PLACES[p].name)).join(' · ')}${k === 'crypto' ? ' · the internet ring' : ''}</span></span></button>`).join('')}</div>
        <div class="idea" style="--road:var(--brass)"><b>The big idea</b><p>Who owns the road matters. A card network, a phone company, one big app, the state, or open code: each makes a different kind of wallet.</p></div>
        <p class="note-small">A simplification. Each place is coloured by the road it is known for in this story, and most countries now use several roads at once. France is shown card-first inside the EU. The United Kingdom, the Philippines and Nigeria appear only here, because the record mentions them.</p>
        ${navHTML(i)}`;
    } else {
      const col = ROADS[ch.road].color;
      const name = ch.place ? PLACES[ch.place].name : ch.name;
      const p = ch.place ? PLACES[ch.place] : null;
      const coord = p ? `${Math.abs(p.lat).toFixed(1)}°${p.lat >= 0 ? 'N' : 'S'} ${Math.abs(p.lon).toFixed(1)}°${p.lon >= 0 ? 'E' : 'W'}` : 'The whole planet';
      const fcs = (ch.fcs || []).map(fcByWhere);
      h = `<div class="card-head" style="--road:${col}"><span class="no">${String(i).padStart(2, '0')}</span><span class="road-chip">${ROADS[ch.road].name} road</span>${collapseBtn}</div>
        <h2>${esc(name)}</h2>
        <p class="when">${esc(ch.years)} · ${coord}</p>
        <h3>${esc(ch.title)}</h3>
        <p class="lede">${esc(ch.lede)}</p>
        ${ch.body.map((b) => `<p>${esc(b)}</p>`).join('')}
        ${fcs.length ? `<p class="kicker">Forecasts (paraphrased, not exact quotes)</p>${fcs.map(fcHTML).join('')}` : ''}
        <div class="idea" style="--road:${col}"><b>The big idea</b><p>${esc(ch.idea)}</p></div>
        <dl class="terms">${ch.terms.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
        <p class="kicker">From the record</p>
        <ul class="recs">${ch.recs.map((t) => recHTML(recByTitle(t))).join('')}</ul>
        ${navHTML(i)}`;
    }
    cardEl.innerHTML = `<div class="card-inner">${h}</div>`;
    cardEl.scrollTop = 0;
    const c = document.body.classList.contains('collapsed');
    const cb = cardEl.querySelector('[data-collapse]');
    if (cb) { cb.textContent = c ? 'Show card' : 'Hide card'; cb.setAttribute('aria-expanded', String(!c)); }
  }

  cardEl.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go && !go.disabled) { setChapter(+go.dataset.go); return; }
    const rb = e.target.closest('[data-road]');
    if (rb) {
      roadFocus = roadFocus === rb.dataset.road ? null : rb.dataset.road;
      cardEl.querySelectorAll('[data-road]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.road === roadFocus)));
      if (roadFocus) aimAtRoad(roadFocus);
      return;
    }
    const cb = e.target.closest('[data-collapse]');
    if (cb) {
      const c = document.body.classList.toggle('collapsed');
      cb.textContent = c ? 'Show card' : 'Hide card';
      cb.setAttribute('aria-expanded', String(!c));
    }
  });

  function aimAtRoad(road) {
    // Turn the globe to the average position of the road's places.
    const ps = ROADS[road].places.map(placeV);
    const s = ps.reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]);
    const ll = toLL(s);
    lastInteract = performance.now();
    flyTo({ lon: ll[0], lat: Math.max(-40, Math.min(50, ll[1])), zoom: 0.95 });
  }

  /* ------------------------------------------------------------------ */
  /* Rail                                                                */
  /* ------------------------------------------------------------------ */
  function buildRail() {
    railEl.innerHTML = CHAPTERS.map((c, i) => {
      const col = c.road ? ROADS[c.road].color : 'var(--brass)';
      const label = c.kind === 'intro' ? 'Start' : c.short;
      const full = c.kind === 'intro' ? 'Start' : (c.place ? `${PLACES[c.place].name}, ${c.years}: ${c.title}` : c.name || c.title);
      return `<button type="button" data-ch="${i}" style="--road:${col}" aria-label="${String(i).padStart(2, '0')}. ${esc(full)}"><span class="dot">${String(i).padStart(2, '0')}</span><span class="lbl">${esc(label)}</span></button>`;
    }).join('');
    railEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ch]');
      if (b) setChapter(+b.dataset.ch);
    });
  }
  function updateRail() {
    railEl.querySelectorAll('[data-ch]').forEach((b) => {
      const i = +b.dataset.ch;
      if (i === current) {
        b.setAttribute('aria-current', 'step');
        const r = railEl.getBoundingClientRect(), br = b.getBoundingClientRect();
        if (br.left < r.left || br.right > r.right) railEl.scrollBy({ left: br.left - r.left - r.width / 2 + br.width / 2, behavior: reduce ? 'auto' : 'smooth' });
      } else b.removeAttribute('aria-current');
    });
  }

  /* ------------------------------------------------------------------ */
  /* Chapters                                                            */
  /* ------------------------------------------------------------------ */
  function setChapter(i, opts) {
    i = Math.max(0, Math.min(CHAPTERS.length - 1, i));
    const ch = CHAPTERS[i];
    const from = lastPlace;
    if (ch.place) lastPlace = ch.place;
    current = i;
    seen.add(i);
    if (ch.kind !== 'compare') roadFocus = null;
    renderCard(i);
    updateRail();
    const color = ch.road ? ROADS[ch.road].color : '#c99a3c';
    if (!(opts && opts.instant)) flyTo(ch.view, from, ch.place, color);
    else { view.lon = ch.view.lon ?? view.lon; view.lat = ch.view.lat; view.zoom = ch.view.zoom; onArrive(); }
    try { history.replaceState(null, '', '#' + i); } catch (e) { /* sandboxed */ }
    lastInteract = performance.now() - (ch.kind === 'intro' || ch.kind === 'compare' || ch.kind === 'ring' ? 2000 : 0);
  }

  /* ------------------------------------------------------------------ */
  /* Input                                                               */
  /* ------------------------------------------------------------------ */
  const ptrs = new Map();
  let drag = null, pinch = null;

  function cancelFlight() {
    if (flight) { flight = null; }
  }
  const clampZoom = (z) => Math.max(0.45, Math.min(7, z));

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastInteract = performance.now();
    hideHint();
    if (ptrs.size === 1) {
      drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 };
      vel = { lon: 0, lat: 0 };
      cancelFlight();
      canvas.classList.add('grabbing');
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: view.zoom };
      drag = null;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) { hover(e.clientX, e.clientY); return; }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastInteract = performance.now();
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      view.zoom = clampZoom(pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    const now = performance.now();
    const dt = Math.max(1, now - drag.t);
    const dl = (-dx / R) / DEG, dp = (dy / R) / DEG;
    view.lon += dl; view.lat = Math.max(-85, Math.min(85, view.lat + dp));
    vel = { lon: 0.6 * vel.lon + 0.4 * (dl / dt), lat: 0.6 * vel.lat + 0.4 * (dp / dt) };
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
  });
  const endPtr = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (drag && ptrs.size === 0) {
      if (drag.moved < 8) { vel = { lon: 0, lat: 0 }; tap(e.clientX, e.clientY); }
      else if (performance.now() - drag.t > 80 || reduce) vel = { lon: 0, lat: 0 };
      drag = null;
    }
    if (ptrs.size === 0) canvas.classList.remove('grabbing');
  };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cancelFlight();
    lastInteract = performance.now();
    view.zoom = clampZoom(view.zoom * Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });

  function pickPin(x, y) {
    let best = null, bd = 22;
    pinHits.forEach((h) => {
      if (!h.vis) return;
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < bd) { bd = d; best = h; }
    });
    return best;
  }
  function pointInRing(lon, lat, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function pickCountry(x, y) {
    const px = (x - cx) / R, py = -(y - cy) / R;
    const r2 = px * px + py * py;
    if (r2 > 1) return null;
    const pz = Math.sqrt(1 - r2);
    const w = [px * B.e[0] + py * B.n[0] + pz * B.c[0], px * B.e[1] + py * B.n[1] + pz * B.c[1], px * B.e[2] + py * B.n[2] + pz * B.c[2]];
    const [lon, lat] = toLL(w);
    // Smaller places first, so France wins over the EU.
    const order = ['hongkong', 'elsalvador', 'bahamas', 'france', 'uk', 'japan', 'kenya', 'philippines', 'nigeria', 'india', 'china', 'brazil', 'usa', 'eu'];
    for (const k of order) {
      const c = COUNTRY[k];
      let inside = false;
      c.ll.forEach((ring) => { if (pointInRing(lon, lat, ring)) inside = !inside; });
      if (inside) return k;
    }
    return null;
  }
  function chapterForPlace(key) {
    // For the USA, prefer the chapter you are on, then the first one.
    const list = CHAPTERS.filter((c) => c.place === key);
    if (!list.length) return null;
    const on = list.find((c) => c.no === current);
    if (on) return list[(list.indexOf(on) + 1) % list.length].no;
    return list[0].no;
  }
  function tap(x, y) {
    const pin = pickPin(x, y);
    const key = pin ? pin.key : pickCountry(x, y);
    if (!key) return;
    const ch = CHAPTERS[current];
    if (ch.kind === 'compare' && ROAD_OF[key]) {
      roadFocus = ROAD_OF[key];
      cardEl.querySelectorAll('[data-road]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.road === roadFocus)));
      return;
    }
    const n = chapterForPlace(key);
    if (n != null) setChapter(n);
  }
  function hover(x, y) {
    const pin = pickPin(x, y);
    const key = pin ? pin.key : (B ? pickCountry(x, y) : null);
    hoverPin = pin ? pin.key : null;
    canvas.classList.toggle('pointer', !!key && (!!chapterForPlace(key) || CHAPTERS[current].kind === 'compare'));
  }

  canvas.addEventListener('keydown', (e) => {
    const step = 6 / view.zoom;
    let used = true;
    if (e.key === 'ArrowLeft') view.lon -= step;
    else if (e.key === 'ArrowRight') view.lon += step;
    else if (e.key === 'ArrowUp') view.lat = Math.min(85, view.lat + step);
    else if (e.key === 'ArrowDown') view.lat = Math.max(-85, view.lat - step);
    else if (e.key === '+' || e.key === '=') view.zoom = clampZoom(view.zoom * 1.15);
    else if (e.key === '-' || e.key === '_') view.zoom = clampZoom(view.zoom / 1.15);
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); cancelFlight(); lastInteract = performance.now(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.target === canvas || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); setChapter(current + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); setChapter(current - 1); }
  });

  let hintHidden = false;
  function hideHint() { if (!hintHidden) { hintHidden = true; hintEl.classList.add('gone'); } }

  /* ------------------------------------------------------------------ */
  /* Sound (off until the visitor turns it on)                           */
  /* ------------------------------------------------------------------ */
  const sound = (() => {
    let ac = null, on = false, noise = null;
    const btn = document.getElementById('sound');
    try { on = localStorage.getItem('globe-sound') === 'on'; } catch (e) { on = false; }
    on = false; // never start with sound; a tap is required first
    function ensure() {
      if (ac) return ac;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return ac;
    }
    btn.addEventListener('click', () => {
      on = !on;
      btn.textContent = on ? 'Sound: on' : 'Sound: off';
      btn.setAttribute('aria-pressed', String(on));
      try { localStorage.setItem('globe-sound', on ? 'on' : 'off'); } catch (e) { /* ignore */ }
      if (on && ensure()) { ac.resume(); chime(); }
    });
    function whoosh(ms) {
      if (!on || !ensure() || !ms) return;
      const t = ac.currentTime, d = Math.max(0.6, ms / 1000);
      const src = ac.createBufferSource(); src.buffer = noise; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(1100, t + d * 0.5); f.frequency.exponentialRampToValueAtTime(260, t + d);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + d * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t); src.stop(t + d + 0.05);
    }
    function chime() {
      if (!on || !ensure()) return;
      const t = ac.currentTime;
      [523.25, 783.99].forEach((fr, i) => {
        const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
        const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.06, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 1.2);
        o.connect(g); g.connect(ac.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 1.3);
      });
    }
    return { whoosh, chime };
  })();

  /* ------------------------------------------------------------------ */
  /* Compass                                                             */
  /* ------------------------------------------------------------------ */
  (function ticks() {
    const g = document.querySelector('.c-ticks');
    let s = '';
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2, r1 = 54, r2 = i % 8 === 0 ? 47 : (i % 4 === 0 ? 49.5 : 51.5);
      s += `<line x1="${(Math.cos(a) * r1).toFixed(2)}" y1="${(Math.sin(a) * r1).toFixed(2)}" x2="${(Math.cos(a) * r2).toFixed(2)}" y2="${(Math.sin(a) * r2).toFixed(2)}"/>`;
    }
    g.innerHTML = s;
  })();
  let compassAng = 0, lastCoords = '';
  function updateHud(dt) {
    const lat = view.lat, lon = ((view.lon + 540) % 360) - 180;
    const txt = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}  ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
    if (txt !== lastCoords) { coordsEl.textContent = txt; lastCoords = txt; }
    // The needle swings a little with the motion, then settles on north.
    const target = reduce ? 0 : Math.max(-25, Math.min(25, -vel.lon * 600));
    compassAng += (target - compassAng) * Math.min(1, dt / 200);
    starEl.setAttribute('transform', `rotate(${compassAng.toFixed(2)})`);
  }

  /* ------------------------------------------------------------------ */
  /* Loop                                                                */
  /* ------------------------------------------------------------------ */
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(64, now - lastT); lastT = now;
    const tl = targetLayout();
    if (!lay) lay = tl;
    else { const k = Math.min(1, dt / 160); lay = { x: lay.x + (tl.x - lay.x) * k, y: lay.y + (tl.y - lay.y) * k, b: lay.b + (tl.b - lay.b) * k }; }
    cx = lay.x; cy = lay.y; base = lay.b;

    if (flight) stepFlight(now);
    else if (!drag && !pinch) {
      if (Math.abs(vel.lon) + Math.abs(vel.lat) > 1e-5) {
        view.lon += vel.lon * dt; view.lat = Math.max(-85, Math.min(85, view.lat + vel.lat * dt));
        const f = Math.pow(0.93, dt / 16); vel.lon *= f; vel.lat *= f;
      } else {
        const ch = CHAPTERS[current];
        const idle = now - lastInteract > 3500;
        if (!reduce && idle && (ch.kind === 'intro' || ch.kind === 'compare' || ch.kind === 'ring')) view.lon += dt * 0.004;
      }
    }
    const ch = CHAPTERS[current];
    const rTarget = ch.kind === 'ring' ? 1 : (ch.kind === 'compare' ? 0.45 : 0);
    const cTarget = ch.kind === 'compare' ? 1 : 0;
    const k = reduce ? 1 : Math.min(1, dt / 350);
    ringAmt += (rTarget - ringAmt) * k;
    compareAmt += (cTarget - compareAmt) * k;

    draw(now);
    updateHud(dt);
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /* Start                                                               */
  /* ------------------------------------------------------------------ */
  buildRail();
  resize();
  window.addEventListener('resize', resize);
  let start = 0;
  const m = /^#(\d+)$/.exec(location.hash || '');
  if (m) start = Math.max(0, Math.min(CHAPTERS.length - 1, +m[1]));
  current = start;
  seen.add(start);
  renderCard(start);
  updateRail();
  const v0 = CHAPTERS[start].view;
  view.lon = v0.lon == null ? 0 : v0.lon; view.lat = v0.lat; view.zoom = v0.zoom;
  if (CHAPTERS[start].place) lastPlace = CHAPTERS[start].place;
  if (CHAPTERS[start].place) arrival = { t: performance.now(), place: CHAPTERS[start].place };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { /* canvas text picks fonts up next frame */ });
  requestAnimationFrame(frame);

  // Expose a tiny hook for automated checks.
  window.__debugCoverage = (lon, lat, zoom) => {
    const saveB = B, sR = R, scx = cx, scy = cy;
    B = basis(lon, lat); R = 100; cx = 120; cy = 120;
    const c = document.createElement('canvas'); c.width = c.height = 240; const g = c.getContext('2d');
    const res = [];
    const test = (name, rings) => rings.forEach((r, i) => {
      g.clearRect(0, 0, 240, 240); const pth = new Path2D(); if (!traceRing(pth, r)) return;
      g.fillStyle = '#000'; g.fill(pth);
      const d = g.getImageData(0, 0, 240, 240).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 128) n++;
      res.push([name + i, +(n / (Math.PI * 10000)).toFixed(3)]);
    });
    test('land', LAND); Object.keys(COUNTRY).forEach((k) => test(k, COUNTRY[k].rings));
    B = saveB; R = sR; cx = scx; cy = scy;
    return res.filter((x) => x[1] > 0.3);
  };
  window.__globe = { setChapter, get current() { return current; }, view, chapters: CHAPTERS.length, recByTitle };
})();
