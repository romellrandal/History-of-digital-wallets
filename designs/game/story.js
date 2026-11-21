/* Paid in Full: story data. Places, cast, the agent toolkit, and every
   chapter's map set-up and mission script. Facts come only from data.js and
   the main story page. Names of people, shops and apps here are made up. */
(function () {
  'use strict';
  const LC = window.LC = window.LC || {};
  if (!LC.faceSpot) return;

  // ONE place to rename the game.
  const GAME_TITLE = 'Paid in Full';
  LC.GAME_TITLE = GAME_TITLE;
  LC.GAME_TAGLINE = 'Fifty years of digital wallets, so you can trust the AI agent that pays for you.';

  // Map pins. Rough country positions for the stylised globe (added values, see report).
  LC.PLACES = [
    { id: 'usa', label: 'USA', lon: -87, lat: 40 },
    { id: 'japan', label: 'Japan', lon: 139.7, lat: 35.7 },
    { id: 'kenya', label: 'Kenya', lon: 36.8, lat: -1.3 },
    { id: 'china', label: 'China', lon: 121.5, lat: 31.2 },
    { id: 'india', label: 'India', lon: 77.2, lat: 28.6 },
    { id: 'brazil', label: 'Brazil', lon: -43.2, lat: -22.9 },
    { id: 'bahamas', label: 'The Bahamas', lon: -77.3, lat: 25.05 },
    { id: 'eu', label: 'European Union', lon: 4.35, lat: 50.85 }
  ];

  /* ---------- the agent toolkit: one building block per chapter ---------- */
  LC.BLOCKS8 = [
    { n: 1, name: 'The payment message', line: 'A card is a pointer to money. A payment is a message.', icon: 'msg' },
    { n: 2, name: 'The trusted middleman', line: 'Pay someone without showing them your card.', icon: 'mid' },
    { n: 3, name: 'The phone as wallet', line: 'A chip in the phone pays at the counter and the gate.', icon: 'phone' },
    { n: 4, name: 'No bank branch needed', line: 'Money moves by text. The corner shop is the branch.', icon: 'text' },
    { n: 5, name: 'Tokens and one-time codes', line: 'A stand-in number and a code that works once.', icon: 'token' },
    { n: 6, name: 'Open public rails', line: 'Any app can pay any other app.', icon: 'rail' },
    { n: 7, name: 'Keys and custody', line: 'Whoever holds the keys holds the money.', icon: 'key' },
    { n: 8, name: 'Identity', line: 'Prove one fact. Hide the rest.', icon: 'id' }
  ];

  /* ---------- cast (portrait specs are drawn in game.js) ---------- */
  LC.CAST = {
    narr: { name: 'History', role: 'from the record', kind: 'book' },
    you: { name: 'You', role: 'Sam', skin: '#9a6040', hair: '#1e1612', style: 'short', shirt: '#1f7a55' },
    rosa: { name: 'Nana Rosa', role: 'runs the corner shop', skin: '#8d5a3b', hair: '#c8c2b8', style: 'bun', shirt: '#2f6b4a', glasses: true, earrings: true },
    rosaY: { name: 'Rosa', role: 'runs the corner shop', skin: '#8d5a3b', hair: '#2a1a14', style: 'bun', shirt: '#2f6b4a', earrings: true },
    theoKid: { name: 'Theo', role: 'neighbour kid, age 12', skin: '#e0b08a', hair: '#5a3a1e', style: 'cap', cap: '#c83a2a', shirt: '#3a5aa0', kid: true },
    theo: { name: 'Theo', role: 'works on phone payments', skin: '#e0b08a', hair: '#5a3a1e', style: 'short', shirt: '#2a3a4a', glasses: true, beard: true },
    theoOld: { name: 'Theo', role: 'built your agent', skin: '#e0b08a', hair: '#9a948a', style: 'short', shirt: '#2a3a4a', glasses: true, beard: true },
    ines: { name: 'Ines', role: 'bank clerk', skin: '#c89070', hair: '#3a2418', style: 'bob', shirt: '#2a3a6a' },
    op: { name: 'Approval desk', role: 'card centre, by phone', skin: '#d9a27a', hair: '#6a4a2a', style: 'bob', shirt: '#6a6a6a', headset: true },
    buyer: { name: 'J. Rivera', role: 'web buyer (made-up name)', skin: '#b07850', hair: '#1a1a1a', style: 'curly', shirt: '#c06a2a' },
    haruto: { name: 'Haruto', role: 'mini mart clerk', skin: '#f0cfa8', hair: '#141414', style: 'short', shirt: '#2a8a5a' },
    yui: { name: 'Yui', role: 'commuter', skin: '#f2d2b0', hair: '#2a1a14', style: 'bob', shirt: '#c8c8d8' },
    wanjiru: { name: 'Wanjiru', role: 'text-money agent', skin: '#5a3424', hair: '#e0a020', style: 'wrap', shirt: '#2aa06e', earrings: true },
    grace: { name: 'Grace', role: 'customer', skin: '#6a4030', hair: '#1a1210', style: 'short', shirt: '#4a7ac0' },
    mama: { name: 'Mama Achieng', role: "Grace's mother", skin: '#4a2c1e', hair: '#3a8a6a', style: 'wrap', shirt: '#e0b030', glasses: true },
    kofi: { name: 'Otieno', role: 'agent, hill road', skin: '#4a2c1e', hair: '#1a1210', style: 'cap', cap: '#2aa06e', shirt: '#e8e0c8' },
    skimmer: { name: 'The Skimmer', role: 'card-data thief', kind: 'hood' },
    mei: { name: 'Mei', role: 'dumpling stall, on Orbit', skin: '#f0cfa8', hair: '#141414', style: 'bun', shirt: '#f08a24' },
    gate: { name: 'Kite gate', role: 'automatic sign', kind: 'sign' },
    priya: { name: 'Priya', role: 'tea stall', skin: '#a8704a', hair: '#141010', style: 'bun', shirt: '#e0a020', earrings: true },
    lucas: { name: 'Lucas', role: 'beach kiosk', skin: '#b07850', hair: '#2a1a10', style: 'curly', shirt: '#2a9ab0' },
    delphine: { name: 'Delphine', role: "Rosa's niece, boat mechanic", skin: '#6e4430', hair: '#1a1210', style: 'curly', shirt: '#2a9ab0' },
    elena: { name: 'Elena', role: 'tool library', skin: '#f1c9a5', hair: '#a8642a', style: 'bob', shirt: '#5a6a8a', glasses: true },
    jonas: { name: 'Jonas', role: 'wholesaler', skin: '#f1c9a5', hair: '#d8c8a0', style: 'short', shirt: '#3a5a4a', beard: true },
    agent: { name: 'Your agent', role: 'AI shopping agent', kind: 'bot' }
  };

  /* ---------- shared USA layout (Mercer Street) ---------- */
  const S = (bx, bz, f, o) => LC.faceSpot(bx, bz, f, o || 0);
  function usaSet(ei, extra) {
    const shop = [["ROSA'S CORNER SHOP", 'Mercer Street'], ['CORNER SHOP', 'Now on the web!'], ['CORNER SHOP', 'Tap to pay here'], ['CORNER SHOP', 'Agent deliveries · 24/7']][ei];
    const sbg = ['#2f6b4a', '#1f5f8f', '#111820', '#0e2a30'][ei], sfg = ['#f3e7c4', '#ffffff', '#9fe8ff', '#4fe3a6'][ei];
    const font = ['italic bold 58px Georgia, serif', 'bold 56px Verdana, sans-serif', '600 56px Arial, sans-serif', '300 60px "Helvetica Neue", Arial, sans-serif'][ei];
    const L = [
      { id: 'shop', block: [-24, 24], face: 'n', w: 14, d: 11, h: 6.5, color: ['#c9a36a', '#d8cbb0', '#9aa4a8', '#d8d0c0'][ei], awning: ei === 0 ? '#b8452c' : sbg, sign: { t: shop[0], s: shop[1], bg: sbg, fg: sfg, font, w: 12, h: 2.4, y: 5 } },
      { id: 'diner', block: [-72, 24], face: 'n', w: 18, d: 8, h: 4.6, color: '#c8c2b0', awning: '#b8452c', sign: { t: 'MERCER DINER', s: 'Coffee · Pie · Open late', bg: '#f0e6c8', fg: '#b8452c', font, w: 12, h: 2.2, y: 6.2 } },
      { id: 'bank', block: [24, 24], face: 's', w: 22, d: 12, h: 9, style: 'bank', sign: { t: 'FIRST MERCER BANK', bg: '#e8e0c8', fg: '#2a2a26', font: 'bold 60px Georgia, serif', w: 14, h: 1.6, y: 9.6 } }
    ];
    return Object.assign({ landmarks: L.concat(extra.landmarks || []) }, extra, { landmarks: L.concat(extra.landmarks || []) });
  }

  /* ================= chapters ================= */
  const CH = [];

  /* ---------- PROLOGUE 2026 ---------- */
  CH.push({
    id: 'prologue', n: 'Prologue', year: '2026', title: 'The Agent That Almost Paid', place: 'usa', kit: 'usa26',
    set: usaSet(3, {
      landmarks: [{ id: 'scam', block: [-72, -72], face: 'e', w: 16, d: 12, h: 7, color: '#3a3e44', sign: { t: 'SUPERDEAL BULK', s: 'Made-up seller · prices too good', bg: '#e8d820', fg: '#1a1a1a', w: 11, h: 2.2, y: 5.6 } }],
      billboards: [{ x: -24, z: 112, ry: Math.PI, t: 'LET YOUR AGENT SHOP', s: 'Made-up ad', bg: '#0e2a30', fg: '#4fe3a6' }]
    }),
    start: { x: -40, z: 3, h: Math.PI / 2 },
    intro: 'Mercer Street, tonight',
    script: async (A) => {
      const scam = S(-72, -72, 'e');
      await A.say([
        ['rosa', 'Sam, your new AI agent says it found rice for the shop. Half price.'],
        ['you', 'Great. It shops, it pays, I sleep.'],
        ['agent', 'Seller found: "SuperDeal Bulk". Price: 900 (example amount). Paying now with card number 4000 1234 5678 9010 (fake). Driving the delivery bot to collect.'],
        ['rosa', 'Who is SuperDeal? Did anyone check them? And it is typing your whole card number?'],
        ['agent', 'I have no spending limit. I cannot check who the seller is. I was told: buy rice.'],
        ['rosa', 'Then go! Catch it before it pays!']
      ]);
      A.bot({ from: [-30, 3], to: scam, speed: 7, label: 'Your agent' });
      A.timer(45, { label: 'Agent pays in', fail: 'Your agent paid a seller nobody checked. Try again.' });
      await A.go(scam, { obj: 'Reach the SuperDeal warehouse before your agent pays', label: 'Stop the payment', race: true });
      A.stopTimer(); A.botStop();
      await A.say([
        ['you', 'Payment cancelled. That was close.'],
        ['agent', 'Stopped. I do not understand what went wrong.'],
        ['rosa', 'Neither do most people. A wallet is not one thing, Sam. It is fifty years of ideas stacked up.'],
        ['rosa', 'To trust it, you have to know where it came from.'],
        ['rosa', 'Sit down. I will tell it, and you drive it. We start in 1976, right here on Mercer Street.'],
        ['narr', 'Each chapter adds one building block to the agent\'s toolkit. In the finale, you rebuild this purchase with all eight.']
      ]);
    }
  });

  /* ---------- 1. 1976 USA ---------- */
  CH.push({
    id: 'c1', n: 'Chapter 1', year: '1976', title: 'Paper Trail', place: 'usa', kit: 'usa76', block: 1,
    set: usaSet(0, { props: [{ kind: 'booth', at: S(-72, -72, 'e') }], billboards: [{ x: -24, z: 112, ry: Math.PI, t: 'CHARGE IT!', s: 'Cards welcome on Mercer St.', bg: '#f0d59a', fg: '#7a2e1e' }] }),
    start: { x: -40, z: 3, h: Math.PI / 2 },
    intro: 'Mercer Street, USA',
    history: ['BankAmericard becomes Visa', 'US Electronic Fund Transfer Act', 'French bank cards move to chips', 'EMV chip specification'],
    idea: 'A payment is a message. Your card is a pointer to money held somewhere else.',
    script: async (A) => {
      await A.say([
        ['rosaY', 'Sam! A customer wants the big radio set. She is paying with her card.'],
        ['narr', 'In 1976, the BankAmericard network took the name Visa. Banks in many countries could now issue one shared card brand.'],
        ['you', 'So her money is inside the card?'],
        ['rosaY', 'No. The card holds a number. The number points to her money at her bank.'],
        ['rosaY', 'I pressed her card onto a paper slip. For a big purchase, I must phone and check she is good for it. Our phone is dead.'],
        ['rosaY', 'Call from the booth on the west side. Then take today\'s card slips to First Mercer Bank. It closes at 5:00.']
      ]);
      A.timer(130, { label: 'Bank closes', clock: (rem) => { const m = 18 - Math.ceil(rem / 130 * 18); return '4:' + String(42 + m).padStart(2, '0') + ' PM'; }, fail: 'The bank closed at 5:00. The slips wait until Monday.' });
      await A.go(S(-72, -72, 'e'), { obj: 'Drive to the phone booth and call for approval', label: 'Call for approval' });
      await A.say([
        ['op', 'Approval desk. Card number, please?'],
        ['you', '4000 1234 5678 9010. That is a fake number for this story.'],
        ['op', 'One moment. I am asking her bank... Approved. Your code is 7731 (example).'],
        ['narr', 'A phone call is a message. The clerk asked her bank, and the bank said yes. Bit by bit, calls like this turned into electronic messages.']
      ]);
      await A.go(S(24, 24, 's'), { obj: 'Get the card slips to First Mercer Bank before 5:00', label: 'Hand in the slips' });
      A.stopTimer();
      await A.say([
        ['ines', 'Just in time, Sam.'],
        ['ines', 'Each slip is a paper copy of a card payment. Name, card number, amount.'],
        ['ines', 'We send them on through the card network. Her bank pays, and Rosa\'s account goes up.'],
        ['you', 'So the money never rode in my car.'],
        ['ines', 'Only the messages did.']
      ]);
    }
  });

  /* ---------- 2. 1999 USA ---------- */
  CH.push({
    id: 'c2', n: 'Chapter 2', year: '1999', title: 'First Click', place: 'usa', kit: 'usa99', block: 2,
    set: usaSet(1, { landmarks: [{ id: 'buyer', block: [72, -72], face: 's', w: 12, d: 10, h: 8, color: '#9fb3b8', sign: { t: 'RIVER LOFTS', s: 'Apartments', bg: '#1f3f5f', fg: '#ffffff', w: 9, h: 1.8, y: 7 } }],
      billboards: [{ x: -24, z: 112, ry: Math.PI, t: 'GET ONLINE', s: 'The corner shop has a web page', bg: '#1f5f8f', fg: '#e8f4ff' }] }),
    start: { x: -40, z: 3, h: Math.PI / 2 },
    intro: 'Mercer Street, USA',
    history: ['First secure online purchase', 'SSL encrypts card numbers', 'PayPal launches', 'eBay buys PayPal'],
    idea: 'A digital wallet can be a trusted middleman. It keeps your card details, so the people you pay never see them.',
    script: async (A) => {
      await A.say([
        ['theoKid', 'Rosa! Our web page got its first order!'],
        ['rosaY', 'From who?'],
        ['theoKid', 'A stranger. J. Rivera, across town at River Lofts. They want the old guitar.'],
        ['rosaY', 'How does a stranger pay me through a screen?'],
        ['narr', 'In August 1994, a site called NetMarket sold a Sting CD over the web with encryption. Many call it the first secure online purchase.']
      ]);
      await A.go(S(-24, 24, 'n'), { obj: 'Pick up the guitar at the shop', label: 'Pick up the guitar' });
      const seen = new Set();
      while (seen.size < 2) {
        const opts = ['They type their card number into our site', 'They pay with PayPal, using only an email address'];
        const left = [0, 1].filter((q) => !seen.has(q));
        const k = left[await A.choose('theoKid', seen.size ? 'Now see the other way.' : 'How should the buyer pay? Pick one and see what we learn about them.', left.map((q) => opts[q]))];
        seen.add(k);
        if (k === 0) await A.say([
          ['theoKid', 'Now we hold their name, card number and expiry date. (Example data, not real.)'],
          ['narr', 'Encryption scrambles data so only the receiver can read it. Netscape released SSL in February 1995 to encrypt card numbers sent across the web.'],
          ['rosaY', 'So it is safe on the way. But after it arrives, it sits with us. The buyer must trust our little site.']
        ]);
        else await A.say([
          ['theoKid', 'They gave their card to PayPal once. Now they pay us with an email address.'],
          ['rosaY', 'So we learn their email, and that the money arrived. Not their card.'],
          ['narr', 'Confinity launched PayPal in 1999. A trusted middleman is a company both sides trust, sitting in between.']
        ]);
      }
      await A.go(S(72, -72, 's'), { obj: 'Deliver the guitar to J. Rivera at River Lofts', label: 'Hand over the guitar' });
      await A.say([
        ['buyer', 'Thanks! I paid with my email address. I never sent my card number to a stranger.'],
        ['narr', 'In October 2002, eBay bought PayPal for $1.5 billion. PayPal became the default wallet for online auctions.']
      ]);
    }
  });

  /* ---------- 3. 2004 Japan ---------- */
  CH.push({
    id: 'c3', n: 'Chapter 3', year: '2004', title: 'Wallet Phone', place: 'japan', kit: 'japan04', block: 3,
    set: {
      landmarks: [
        { id: 'mart', block: [-24, 24], face: 'n', w: 14, d: 10, h: 4.5, color: '#f0f0ea', awning: '#2a8a5a', sign: { t: 'MINI MART 24', s: 'Open all night', bg: '#ffffff', fg: '#2a8a5a', w: 12, h: 2, y: 3.9, glow: 1.5 } },
        { id: 'station', block: [24, -24], face: 's', w: 22, d: 12, h: 8, style: 'station', color: '#c8c8c4', sign: { t: 'CENTRAL STATION', s: 'Ticket gates', bg: '#20304a', fg: '#ffffff', w: 14, h: 2.2, y: 6.6, glow: 1.4 } },
        { id: 'cafe', block: [-72, -24], face: 'e', w: 10, d: 8, h: 5, color: '#e8e0d0', awning: '#c83a2a', sign: { t: 'NOODLE BAR', bg: '#c83a2a', fg: '#ffffff', w: 8, h: 1.4, y: 4.2, glow: 1.4 } }
      ],
      billboards: [{ x: 112, z: 0, ry: -Math.PI / 2, t: 'WAVE YOUR PHONE', s: 'Pay at shops and gates', bg: '#20304a', fg: '#9fe8ff' }]
    },
    start: { x: -60, z: -3, h: Math.PI / 2 },
    intro: 'A station district in Japan',
    history: ['Octopus card in Hong Kong', 'Osaifu-Keitai wallet phones', 'NFC Forum is founded'],
    idea: 'A phone can carry the wallet: a chip inside it pays at the shop counter and the train gate.',
    script: async (A) => {
      await A.say([
        ['rosa', 'Now we fly. Japan went first with phone wallets.'],
        ['narr', 'In July 2004, NTT Docomo launched Osaifu-Keitai, which means "wallet phone". Phones with FeliCa chips pay at shops and train gates.'],
        ['narr', 'A FeliCa chip is a short-range radio chip. You hold the phone near a reader, and they swap a payment message.'],
        ['yui', 'Sam, right? I forgot my train pass. Buy me a rice ball, then meet me at the station gates.'],
        ['narr', 'Traffic keeps to the left here.']
      ]);
      await A.go(S(-24, 24, 'n'), { obj: 'Buy a rice ball at Mini Mart 24 with your phone', label: 'Hold phone to reader' });
      A.toast('Beep. Paid by phone. (Example: 150 yen)', 'sms');
      await A.say([
        ['haruto', 'That is it. You held your phone to the reader. No card, no coins.'],
        ['narr', 'Hong Kong had already shown the idea with a card: the Octopus card, launched for transit in 1997, was one of the first contactless stored-value cards at mass scale.']
      ]);
      await A.go(S(24, -24, 's'), { obj: 'Tap through the ticket gates at Central Station', label: 'Tap the gate' });
      A.toast('Gate opens. Fare paid by phone.', 'sms');
      await A.say([
        ['yui', 'Same phone, same chip. Shop counter, then train gate.'],
        ['narr', 'Also in 2004, Nokia, Philips and Sony founded the NFC Forum to set standards for short-range wireless links such as tap-to-pay.'],
        ['rosa', 'Remember this one, Sam. Your agent lives in a phone too.']
      ]);
    }
  });

  /* ---------- 4. 2007 Kenya ---------- */
  CH.push({
    id: 'c4', n: 'Chapter 4', year: '2007', title: 'Text Money', place: 'kenya', kit: 'kenya07', block: 4,
    set: {
      landmarks: [
        { id: 'kiosk', block: [-24, -24], face: 's', w: 8, d: 5, h: 3, style: 'kiosk', color: '#2aa06e', awning: '#e0b030', sign: { t: 'TEXT MONEY AGENT', s: 'Cash in · Cash out', bg: '#2aa06e', fg: '#ffffff', w: 7, h: 1.4, y: 2.4 } },
        { id: 'agent2', block: [72, -24], face: 'w', w: 8, d: 5, h: 3, style: 'kiosk', color: '#e0b030', awning: '#2aa06e', sign: { t: 'AGENT', s: 'Cash out here', bg: '#e0b030', fg: '#1a1a1a', w: 7, h: 1.4, y: 2.4 } },
        { id: 'home', block: [72, 72], face: 'n', w: 10, d: 8, h: 4, color: '#d8d0c0', roof: 'pitched', sign: { t: 'HILL ROAD HOUSES', bg: '#3a6a4a', fg: '#ffffff', w: 7, h: 1.2, y: 3.4 } }
      ],
      billboards: [{ x: -112, z: 0, ry: Math.PI / 2, t: 'SEND MONEY BY TEXT', s: 'Ask any agent', bg: '#2aa06e', fg: '#ffffff' }]
    },
    start: { x: -40, z: -3, h: Math.PI / 2 },
    intro: 'A market road in Kenya',
    history: ['GCash in the Philippines', 'M-Pesa launches in Kenya'],
    idea: 'Leapfrogging: many people went straight from no bank to a phone wallet. The corner shop became the bank branch.',
    script: async (A) => {
      await A.say([
        ['narr', 'In March 2007, Safaricom and Vodafone launched M-Pesa in Kenya. People send money by text message and cash out at local agents.'],
        ['wanjiru', 'Welcome to my kiosk, Sam. Many people here have a phone but no bank nearby.'],
        ['wanjiru', 'So a shop like mine becomes the bank branch. Today you are my helper. Three customers want to cash in.'],
        ['narr', 'Traffic keeps to the left here.']
      ]);
      const pts = [S(-72, 24, 'e'), S(24, -24, 'n'), S(24, 24, 'w')];
      await A.collect(pts, { obj: 'Visit 3 customers: take their cash, credit their phones', label: 'Cash in', onEach: (i) => A.toast(['Cash in: 500 (example). Text: "You have received 500."', 'Cash in: 200 (example). Text: "You have received 200."', 'Cash in: 300 (example). Text: "You have received 300."'][i], 'sms') });
      await A.say([
        ['grace', 'Now I send 300 (example) home to my mother. I type the amount and her number... sent!'],
        ['grace', 'She cannot walk far. Please drive her to the agent on Hill Road.']
      ]);
      await A.go(S(72, 72, 'n'), { obj: "Pick up Mama Achieng at Hill Road Houses", label: 'Offer a ride' });
      A.passenger(true);
      await A.go(S(72, -24, 'w'), { obj: 'Drive Mama Achieng to the Hill Road agent', label: 'Cash out' });
      A.passenger(false);
      await A.say([
        ['kofi', 'Show me the text, Mama. Here is your cash: 300 (example).'],
        ['mama', 'The money got here before you did, Sam. It arrived the moment Grace pressed send.'],
        ['narr', 'This is leapfrogging: skipping a step that other countries went through. No cards, no branches. A basic phone and a shop down the road.'],
        ['narr', 'Kenya was not alone. In 2004, Globe Telecom launched GCash, an early mobile money service in the Philippines.']
      ]);
    }
  });

  /* ---------- 5. 2014 USA ---------- */
  CH.push({
    id: 'c5', n: 'Chapter 5', year: '2014', title: 'Tap', place: 'usa', kit: 'usa14', block: 5,
    set: usaSet(2, { billboards: [{ x: -24, z: 112, ry: Math.PI, t: 'JUST TAP', s: 'Pay with your phone', bg: '#111820', fg: '#9fe8ff' }] }),
    start: { x: -40, z: 3, h: Math.PI / 2 },
    intro: 'Mercer Street, USA',
    history: ['Google Wallet launches', 'Host card emulation in Android', 'Apple Pay launches'],
    idea: 'Your phone pays with a stand-in number and a one-time code. If a thief copies them, they are useless.',
    script: async (A) => {
      await A.say([
        ['rosa', 'Sam! A man in a grey hood fixed something onto my card reader, then ran to his van!'],
        ['theo', 'A skimmer: a hidden gadget that copies card data. Follow that van. No crashing needed, just stay close until he gives up.']
      ]);
      await A.chase({ obj: 'Stay close behind the grey van until The Skimmer gives up', time: 100 });
      await A.say([
        ['skimmer', 'Fine. I give up. Here is the gadget.'],
        ['skimmer', 'Not that it helped. Half your customers paid with phones. All I copied was junk.'],
        ['theo', 'Those were tokens. A token is a stand-in number. The real card number never reaches the shop.'],
        ['theo', 'Each tap also sends a one-time code. Once it is used, the bank refuses it. And the token only works from that phone.'],
        ['skimmer', 'So the copies are useless?'],
        ['theo', 'Useless. Go find honest work.'],
        ['narr', 'In October 2014, Apple Pay launched in the US. It uses tokens and Touch ID, so the shop never sees the real card number.']
      ]);
      await A.go(S(-24, 24, 'n'), { obj: 'Bring the skimmer back to the shop', label: 'Return the gadget' });
      await A.say([['rosa', 'Thank you. Tokens. I will remember that word.']]);
    }
  });

  /* ---------- 6. 2013-2020 China -> India -> Brazil ---------- */
  const KITE = [{ x: 48, z: -24, axis: 'x', w: 12, e: [[48, 0], [48, -48]] }, { x: 97, z: -24, axis: 'x', w: 14, e: [[96, 0], [96, -48]] },
    { x: 24, z: -48, axis: 'z', w: 12, e: [[0, -48], [48, -48]] }, { x: 24, z: -97, axis: 'z', w: 14, e: [[0, -96], [48, -96]] }];
  CH.push({
    id: 'c6', n: 'Chapter 6', year: '2013–2020', title: 'Two Roads', place: 'china', kit: 'china13', block: 6,
    set: {
      landmarks: [
        { id: 'orbit', block: [-24, 24], face: 'n', w: 8, d: 5, h: 3, style: 'stall', color: '#f08a24', awning: '#f08a24', sign: { t: 'ORBIT DUMPLINGS', s: 'Pay with Orbit only', bg: '#f08a24', fg: '#1a1208', w: 7, h: 1.4, y: 2.4 } },
        { id: 'kite', block: [72, -72], face: 's', w: 8, d: 5, h: 3, style: 'stall', color: '#7a4ad0', awning: '#7a4ad0', sign: { t: 'KITE TEA HOUSE', s: 'Pay with Kite only', bg: '#7a4ad0', fg: '#ffffff', w: 7, h: 1.4, y: 2.4 } }
      ],
      billboards: [{ x: -112, z: 0, ry: Math.PI / 2, t: 'ORBIT', s: 'Chat. Shop. Pay. Never leave. (made-up app)', bg: '#f08a24', fg: '#1a1208' }, { x: 112, z: 24, ry: -Math.PI / 2, t: 'KITE', s: 'Everything inside one app (made-up app)', bg: '#7a4ad0', fg: '#ffffff' }],
      paint: (ctx, X, s, mini) => { ctx.fillStyle = mini ? 'rgba(160,110,255,.75)' : 'rgba(122,74,208,.22)'; ctx.fillRect(X(42), X(-104), (104 - 42) * s, 62 * s); ctx.fillRect(X(0), X(-54), 104 * s, 12 * s); ctx.fillRect(X(0), X(-104), 104 * s, 14 * s); ctx.fillStyle = mini ? 'rgba(240,138,36,.6)' : 'rgba(240,138,36,.1)'; ctx.fillRect(X(-104), X(-6), 208 * s, 12 * s); ctx.fillRect(X(-6), X(-104), 12 * s, 208 * s); },
      barriers: KITE
    },
    start: { x: -40, z: 3, h: Math.PI / 2 },
    intro: 'A night market in China',
    history: ['Alipay launches', 'WeChat adds payments', 'WeChat red envelopes go viral', 'India launches UPI', 'Brazil launches Pix'],
    idea: 'Who owns the road matters. A private road is quick to build, but it keeps you inside. A public road lets many apps compete on top of it.',
    script: async (A) => {
      await A.say([
        ['narr', 'In China, payments moved into apps people already used all day. Alibaba launched Alipay in 2004. Tencent added payments to WeChat in August 2013.'],
        ['narr', 'A super app puts chat, shopping and bills in one app. A shop needs only a printed QR code: a square barcode that a phone camera reads.'],
        ['mei', 'Here, two made-up apps play that part: Orbit and Kite. My stall is on Orbit.'],
        ['mei', 'A customer at Kite Tea House ordered dumplings. Can you deliver?']
      ]);
      A.obj('Deliver dumplings to Kite Tea House');
      await A.waitBarrier({ target: S(72, -72, 's') });
      await A.say([
        ['gate', 'KITE ROAD. Kite members only. Orbit drivers, please turn back.'],
        ['you', 'Every road into that corner belongs to Kite.'],
        ['mei', 'Private roads. They are quick to build, and they keep you inside.'],
        ['narr', 'At Chinese New Year 2014, WeChat\'s digital red envelopes spread fast and pushed millions of people to link bank cards.']
      ]);
      await A.leg('india', 'india16', {
        landmarks: [
          { id: 'tea', block: [-24, 24], face: 'n', w: 8, d: 5, h: 3, style: 'stall', color: '#e0a040', awning: '#c83a2a', sign: { t: 'PRIYA TEA STALL', s: 'Any app · scan here', bg: '#c83a2a', fg: '#ffffff', w: 7, h: 1.4, y: 2.4 } },
          { id: 'tailor', block: [72, -72], face: 's', w: 10, d: 6, h: 4, color: '#3aa0a0', awning: '#e0a040', sign: { t: 'STAR TAILORS', s: 'Any app · scan here', bg: '#ffffff', fg: '#2a6a8a', w: 8, h: 1.4, y: 3.4 } }
        ],
        billboards: [{ x: -112, z: 0, ry: Math.PI / 2, t: 'ANY APP PAYS ANY APP', s: 'One public road', bg: '#1f7a55', fg: '#ffffff' }],
        paint: (ctx, X, s, mini) => { ctx.strokeStyle = mini ? 'rgba(79,227,166,.9)' : 'rgba(79,227,166,.55)'; ctx.lineWidth = (mini ? 2 : 0.5) * s; for (const v of [-96, -48, 0, 48, 96]) { for (const o of [-4.8, 4.8]) { ctx.beginPath(); ctx.moveTo(X(v + o), X(-100)); ctx.lineTo(X(v + o), X(100)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(X(-100), X(v + o)); ctx.lineTo(X(100), X(v + o)); ctx.stroke(); } } }
      }, { x: -40, z: -3, h: Math.PI / 2 }, '2016', 'India');
      await A.say([
        ['narr', 'India built a public road instead. In April 2016, it launched the Unified Payments Interface (UPI). Any bank account can pay any other in real time from a phone.'],
        ['priya', 'Sam! The tailor ordered tea. He uses a different app from me. Does not matter here. Every road is open.'],
        ['narr', 'Traffic keeps to the left here.']
      ]);
      await A.go(S(72, -72, 's'), { obj: 'Deliver tea to Star Tailors. Every road is open.', label: 'Deliver the tea' });
      await A.say([
        ['narr', 'In November 2016, India withdrew its 500 and 1,000 rupee notes overnight. Use of Paytm and other wallets surged.'],
        ['priya', 'His app, my app, any bank. One public road underneath.']
      ]);
      await A.leg('brazil', 'brazil20', {
        landmarks: [{ id: 'beach', block: [24, 72], face: 's', w: 8, d: 5, h: 3, style: 'kiosk', color: '#f0ece0', awning: '#e0c030', sign: { t: 'BEACH KIOSK', s: 'Coconut water · scan to pay', bg: '#2a9ab0', fg: '#ffffff', w: 7, h: 1.4, y: 2.4 } }],
        billboards: [{ x: -112, z: 0, ry: Math.PI / 2, t: 'PAY BY CODE OR PHONE NUMBER', s: 'Instant, any bank', bg: '#2a9ab0', fg: '#ffffff' }]
      }, { x: -40, z: 3, h: Math.PI / 2 }, '2020', 'Brazil');
      await A.say([
        ['narr', 'In November 2020, Brazil\'s central bank launched Pix. Instant payments by QR code or phone number spread fast.'],
        ['lucas', 'Thirsty? Drive down to my kiosk by the beach.']
      ]);
      await A.go(S(24, 72, 's'), { obj: 'Buy a coconut water at the beach kiosk', label: 'Pay Lucas' });
      const k = await A.choose('lucas', 'Pay how you like.', ['Scan my QR code', 'Send to my phone number']);
      await A.say([
        ['lucas', k === 0 ? 'Scanned. Paid in a second.' : 'Phone number works too. Paid in a second.'],
        ['lucas', 'Your bank, my bank, any app. Same public road.']
      ]);
    }
  });

  /* ---------- 7. 2020-2022 The Bahamas ---------- */
  const WORDS = ['river', 'lamp', 'orbit', 'candle', 'maple', 'ticket', 'violin', 'harbor', 'pepper', 'silver', 'window', 'garden'];
  CH.push({
    id: 'c7', n: 'Chapter 7', year: '2020–2022', title: 'Not Your Keys', place: 'bahamas', kit: 'bahamas20', block: 7,
    set: {
      landmarks: [
        { id: 'exch', block: [24, -24], face: 's', w: 22, d: 18, h: 46, style: 'tower', color: '#24344a', sign: { t: 'HARBOUR EXCHANGE', s: 'A made-up exchange', bg: '#0e1620', fg: '#f4b63f', w: 16, h: 3, y: 16, glow: 1.4 }, banner: { t: 'WITHDRAWALS PAUSED', s: 'We are sorry for any trouble', bg: '#d9432b', fg: '#ffffff' } },
        { id: 'dock', block: [-24, 24], face: 'n', w: 12, d: 9, h: 4.5, color: '#8ad0d8', roof: 'pitched', awning: '#f4f4f0', sign: { t: "DELPHINE'S BOATS", s: 'Engines · repairs', bg: '#f4f4f0', fg: '#2a6a8a', w: 10, h: 1.8, y: 3.8 } }
      ],
      billboards: [{ x: -112, z: 0, ry: Math.PI / 2, t: 'HARBOUR EXCHANGE', s: 'Made-up ad: "Your coins, safe with us"', bg: '#0e1620', fg: '#f4b63f' }]
    },
    start: { x: -40, z: -3, h: Math.PI / 2 },
    intro: 'A harbour town in The Bahamas',
    history: ['Bitcoin white paper', 'Mt. Gox collapses', 'Bahamas Sand Dollar', 'FTX collapses', 'US GENIUS Act'],
    idea: '"Not your keys, not your coins." If you hold your own keys, no one can freeze your money. No one can rescue it either.',
    script: async (A) => {
      await A.say([
        ['narr', 'In October 2020, The Bahamas launched the Sand Dollar, often called the first nationwide retail central bank digital currency (CBDC): digital cash issued by a country\'s central bank.'],
        ['narr', 'Crypto is different. In 2008, Satoshi Nakamoto described digital cash with no bank at all.'],
        ['delphine', 'Sam! The Harbour Exchange froze withdrawals. Nobody can get their coins out. (It is a made-up exchange. Real ones have failed. See the History file.)'],
        ['you', 'Did you lose yours?'],
        ['delphine', 'No. I never left them there. A crypto wallet does not hold coins. It holds keys: secret numbers that prove the coins are yours.'],
        ['delphine', 'My keys come from 12 recovery words. I wrote each on a tile and hid them around town. Bring all 12 back before dark and we restore my wallet on a new phone.'],
        ['narr', 'Example words only. They open no real wallet. Never type real recovery words into a website. Traffic keeps to the left here.']
      ]);
      const pts = [[48, 72], [0, -72], [-96, 24], [72, 96], [-48, -24], [24, 48], [-72, 0], [96, -60], [-24, -96], [72, -48], [-48, 72], [0, 60]];
      A.timer(240, { label: 'Nightfall in', fail: 'Night fell before you found every word. Try again.', night: true });
      await A.collect(pts, { obj: 'Find the 12 recovery-word tiles before nightfall', label: 'Pick up tile', words: WORDS, onEach: (i, n) => A.toast('Word ' + (i + 1) + ': "' + WORDS[i] + '" (example). ' + n + ' of 12 found.') });
      A.stopTimer();
      await A.go(S(-24, 24, 'n'), { obj: "Bring the 12 words to Delphine's Boats", label: 'Restore the wallet' });
      await A.say([
        ['delphine', 'river, lamp, orbit, candle... all twelve. Wallet restored on the new phone. Same coins.'],
        ['delphine', 'Not your keys, not your coins.'],
        ['you', 'And if you had lost the tiles?'],
        ['delphine', 'Then the money is gone. If you hold your own keys, no one can freeze your money. No one can rescue it either.'],
        ['narr', 'Stablecoins tied to the US dollar grew too, like Tether from 2014. In July 2025, the US GENIUS Act set the first federal rules for payment stablecoins.']
      ]);
    }
  });

  /* ---------- 8. 2024-2025 EU ---------- */
  CH.push({
    id: 'c8', n: 'Chapter 8', year: '2024–2025', title: 'Prove It', place: 'eu', kit: 'eu24', block: 8,
    set: {
      landmarks: [
        { id: 'tools', block: [24, -24], face: 's', w: 16, d: 10, h: 9, color: '#c8b89a', roof: 'pitched', awning: '#3a5a4a', sign: { t: 'TOOL LIBRARY', s: 'Power tools · adults only', bg: '#20262a', fg: '#f4b63f', w: 12, h: 2, y: 7 } },
        { id: 'whole', block: [-72, -72], face: 'e', w: 16, d: 12, h: 8, color: '#a8b8c8', sign: { t: 'JONAS WHOLESALE', s: 'Trade customers only', bg: '#3a5a4a', fg: '#ffffff', w: 12, h: 2, y: 6.4 } }
      ],
      billboards: [{ x: -24, z: 112, ry: Math.PI, t: 'PROVE IT, PRIVATELY', s: 'Show only what is asked', bg: '#e8eef0', fg: '#0c1828' }]
    },
    start: { x: -40, z: 3, h: Math.PI / 2 },
    intro: 'An old town in the European Union',
    history: ['eIDAS 2.0 and the EU identity wallet', 'Google Wallet returns'],
    idea: 'An identity wallet can prove one fact, like "over 18", and hide the rest.',
    script: async (A) => {
      await A.say([
        ['narr', 'eIDAS 2.0 entered into force in May 2024. Each EU country must offer a European Digital Identity Wallet to its people.'],
        ['rosa', 'The newest wallets hold more than money. They can hold proof of who you are.'],
        ['elena', 'Hello Sam. You want to borrow the power drill? I need proof you are over 18.']
      ]);
      await A.go(S(24, -24, 's'), { obj: 'Prove you are over 18 at the Tool Library', label: 'Open ID wallet' });
      await A.idWallet({
        who: 'elena', ask: 'Tool Library asks: are you over 18?',
        fields: [['Name', 'Sam Okafor-Reyes (made up)'], ['Date of birth', 'example only'], ['Home address', 'example only'], ['Over 18', 'Yes']], need: 3,
        good: 'You shared one fact: over 18. Elena never saw your name, birthday or address.',
        extra: 'You shared more than asked. It works, but you did not need to. The point is to show only what is asked.'
      });
      await A.say([['elena', 'Verified. Here is the drill.'], ['rosa', 'Now the shop. Jonas Wholesale only sells to licensed shops.']]);
      await A.go(S(-72, -72, 'e'), { obj: 'Prove the shop is licensed at Jonas Wholesale', label: 'Show shop credential' });
      await A.idWallet({
        who: 'jonas', ask: 'Jonas Wholesale asks: is this a licensed shop?',
        fields: [['Owner name', 'Rosa (made up)'], ['Shop takings', 'example only'], ['Bank details', 'example only'], ['Licensed shop', 'Yes']], need: 3,
        good: 'The shop proved one fact: licensed. Its takings and bank details stayed private.',
        extra: 'You shared more than asked. The trick is to prove one fact and hide the rest.'
      });
      await A.say([
        ['jonas', 'Licensed shop, verified. Welcome.'],
        ['narr', 'In May 2022, Google brought back the Google Wallet name for cards, passes and IDs. Wallets now hold identity next to money.'],
        ['rosa', 'That is the last block, Sam. Now you know where your agent came from. Let us go home and try again.']
      ]);
    }
  });

  /* ---------- FINALE 2026 ---------- */
  CH.push({
    id: 'finale', n: 'Finale', year: '2026', title: 'Paid in Full', place: 'usa', kit: 'usa26', finale: true,
    set: usaSet(3, {
      landmarks: [
        { id: 'scam', block: [-72, -72], face: 'e', w: 16, d: 12, h: 7, color: '#3a3e44', sign: { t: 'SUPERDEAL BULK', s: 'Made-up seller · prices too good', bg: '#e8d820', fg: '#1a1a1a', w: 11, h: 2.2, y: 5.6 } },
        { id: 'coop', block: [72, 72], face: 'n', w: 16, d: 12, h: 7, color: '#c4beb0', sign: { t: 'VALLEY GRAIN CO-OP', s: 'Made-up supplier · verified', bg: '#1f7a55', fg: '#ffffff', w: 12, h: 2.2, y: 5.6 } }
      ],
      billboards: [{ x: -24, z: 112, ry: Math.PI, t: 'YOU SET THE LIMITS', s: 'Made-up ad', bg: '#0e2a30', fg: '#4fe3a6' }]
    }),
    start: { x: -40, z: 3, h: Math.PI / 2 },
    intro: 'Mercer Street, tonight',
    history: ['Cards for AI agents', 'eIDAS 2.0 and the EU identity wallet'],
    idea: 'A wallet is no longer a thing you carry. It is a set of keys that prove who you are and what you may spend.',
    script: async (A) => {
      await A.say([
        ['narr', 'In April 2025, Visa and Mastercard announced programs that let AI agents pay on a person\'s behalf with tokenised cards, using tokens and limits you set.'],
        ['theoOld', 'Your agent now has all eight blocks. First, you set its limit. It cannot pay above it without asking you.'],
        ['narr', 'From here on, some steps are a possible future, not history. They are marked "story future".']
      ]);
      const limit = await A.limitPanel();
      await A.say([['rosa', 'Good. Now send it for rice again. Watch every step.']]);
      await A.agentRun(limit);
      await A.say([
        ['rosa', 'It paid what I allowed. It refused what I did not.'],
        ['theoOld', 'Every block did its job. The message, the middleman, the phone, the token, the open rail, the keys, the identity check.'],
        ['rosa', 'A wallet is no longer a thing you carry, Sam. It is a set of keys that prove who you are and what you may spend.']
      ]);
    }
  });

  LC.CHAPTERS = CH;
})();
