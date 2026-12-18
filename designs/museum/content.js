// The Museum of Money: gallery and exhibit text.
// Every fact here comes from ../../data.js or the story text in ../../story/index.html.
// Records are looked up by title so sources come straight from data.js.
(function () {
  const MM = (window.MM = window.MM || {});
  const D = window.WALLET_DATA || { records: [], forecasts: [] };
  const rec = (title) => {
    const r = D.records.find((x) => x.title === title);
    if (!r) console.warn('Missing record:', title);
    return r;
  };
  const src = (...titles) => {
    const out = [];
    titles.forEach((t) => {
      const r = rec(t);
      if (r) r.src.forEach((s) => { if (!out.some((o) => o.url === s.url)) out.push(s); });
    });
    return out;
  };

  // Look and mood per room. Room 0 is the entrance hall.
  MM.rooms = [
    { id: 'entrance', short: 'Entrance', name: 'Entrance hall', years: '1976–2026',
      wall: '#e3e1dc', wallL: null, wallR: null, plinth: '#f1efeb', title: '#151515',
      light: '#fff1de', amb: 0.62, floor: '#1b1b1d', ceil: '#d9d6d0' },
    { id: 'g1', n: 1, short: 'Money becomes data', name: 'Money Becomes Data', years: '1976–1993',
      wall: '#5c1c24', plinth: '#efe9e1', title: '#e7c27d', light: '#ffd7a6', amb: 0.34, floor: '#1a1617', ceil: '#2a1a1c',
      note: 'A payment is a message. Your card is a pointer to money held somewhere else.' },
    { id: 'g2', n: 2, short: 'The web needs a wallet', name: 'The Web Needs a Wallet', years: '1994–2006',
      wall: '#0f4650', plinth: '#eef1f1', title: '#f3efe4', light: '#e2f2ff', amb: 0.36, floor: '#141a1b', ceil: '#13292d',
      note: 'A digital wallet can be a trusted middleman. It keeps your card details, so the people you pay never see them.' },
    { id: 'g3', n: 3, short: 'The phone becomes the wallet', name: 'The Phone Becomes the Wallet', years: '2004–2014',
      wall: '#c2953a', plinth: '#f4f1ea', title: '#1c1810', light: '#fff0d4', amb: 0.44, floor: '#1c1a16', ceil: '#3a2f1c',
      note: 'Your phone pays with a stand-in number and a one-time code. If a thief copies them, they are useless.' },
    { id: 'g4', n: 4, short: 'Two roads', name: 'Two Roads', years: '2004–2020',
      wall: '#22573f', wallL: '#9f3027', wallR: '#22573f', plinth: '#f2f0ec', title: '#f6f1e6', light: '#fff6e8', amb: 0.38, floor: '#171918', ceil: '#262626',
      note: 'Who owns the road matters. A private road keeps you inside one app. A public road lets many apps compete on top of it.' },
    { id: 'g5', n: 5, short: 'Money without banks', name: 'Money Without Banks', years: '1982–2025',
      wall: '#1d1f24', plinth: '#2b2e35', title: '#bfe6e8', light: '#d4ecff', amb: 0.16, floor: '#101113', ceil: '#141518',
      note: '“Not your keys, not your coins.” If you hold your own keys, no one can freeze your money. No one can rescue it either.' },
    { id: 'g6', n: 6, short: 'The wallet becomes you', name: 'The Wallet Becomes You', years: '2024–2030',
      wall: '#eceef1', plinth: '#ffffff', title: '#14243c', light: '#f1f6ff', amb: 0.6, floor: '#1a1c20', ceil: '#dfe3e8',
      note: 'A wallet is no longer a thing you carry. It is a set of keys that prove who you are and what you may spend.' },
  ];

  // x > 0 is the visitor's LEFT when walking into the museum, x < 0 is the RIGHT.
  // z is measured from the start of each gallery (0..16).
  const L = 3.6, R = -3.6;
  MM.exhibits = [
    // Gallery 1
    { id: 'imprinter', room: 1, x: L, z: 3.5, model: 'imprinter', year: '1976',
      title: 'Card imprinter and carbon slip',
      text: ['In 1976, BankAmericard took a new name: Visa, one card brand that banks in many countries could issue. The card held no money, only a number that pointed to your account at a bank.',
        'Shops pressed your card onto paper slips. For big purchases, a clerk phoned to check you were good for it.'],
      src: src('BankAmericard becomes Visa') },
    { id: 'teleshop', room: 1, x: R, z: 6, model: 'teleshop', year: '1979',
      title: 'Teleshopping set',
      text: ['Michael Aldrich connected a TV to a transaction computer over a phone line.',
        'It was an early form of online shopping: the order travelled as a message, not on paper.'],
      src: src('Teleshopping is invented') },
    { id: 'minitel', room: 1, x: L, z: 9.5, model: 'minitel', year: '1982',
      title: 'Minitel terminal',
      text: ['France rolled out Minitel terminals that worked over phone lines.',
        'Millions of homes later used them to check bank accounts and buy tickets.'],
      src: src('Minitel rolls out in France') },
    { id: 'chipcard', room: 1, x: R, z: 12, model: 'chipcard', year: '1992',
      title: 'Chip card',
      text: ['The Cartes Bancaires network moved French bank cards to a microchip, and France became an early leader in chip cards.',
        'The chip still holds no money. Like the old card, it points to your account at a bank.'],
      src: src('French bank cards move to chips') },

    // Gallery 2
    { id: 'computer', room: 2, x: L, z: 3.5, model: 'computer', year: '1994',
      title: 'A padlock on the screen',
      text: ['In August 1994, NetMarket sold a Sting CD over the web, protected by encryption (scrambling data so only the right computer can read it). Many call it the first secure online purchase.',
        'In 1995, Netscape released SSL, which encrypts card numbers sent across the web. It became the base of HTTPS.'],
      src: src('First secure online purchase', 'SSL encrypts card numbers') },
    { id: 'mondex', room: 2, x: R, z: 6, model: 'mondex', year: '1995',
      title: 'Mondex electronic purse',
      text: ['Mondex tested a smart-card electronic purse in Swindon, England.',
        'People loaded cash value onto a chip and paid shops with it.'],
      src: src('Mondex electronic purse trial') },
    { id: 'paypal', room: 2, x: L, z: 9.5, model: 'paypal', year: '1999',
      title: 'Pay by email address',
      text: ['PayPal let people send money to anyone with an email address. You gave your card to PayPal once.',
        'After that, the people you paid never saw your card. The wallet became a trusted middleman.'],
      src: src('PayPal launches', 'eBay buys PayPal') },
    { id: 'itunes', room: 2, x: R, z: 12, model: 'itunes', year: '2003',
      title: 'The 99-cent song',
      text: ['Apple’s iTunes Store sold songs for 99 cents, charged to a card the store kept on file.',
        'Small digital payments became normal.'],
      src: src('iTunes Store sells 99-cent songs') },

    // Gallery 3
    { id: 'vending', room: 3, x: 3.9, z: 3.5, model: 'vending', year: '1997', r: 0.7, view: 2.7,
      title: 'Vending machine that takes a text',
      text: ['In Finland, Coca-Cola vending machines accepted payment by text message.',
        'It was an early mobile payment: the phone sent the message, not the card.'],
      src: src('Pay a vending machine by text') },
    { id: 'walletphone', room: 3, x: R, z: 6, model: 'walletphone', year: '2004',
      title: 'Japanese wallet phone',
      text: ['NTT Docomo launched Osaifu-Keitai (“wallet phone”) in Japan.',
        'Phones with FeliCa chips paid at shops and train gates with a touch.'],
      src: src('Osaifu-Keitai wallet phones') },
    { id: 'mpesa', room: 3, x: L, z: 9.5, model: 'mpesa', year: '2007',
      title: 'A basic phone and an M-Pesa text',
      text: ['In Kenya, M-Pesa let people send money by text message on basic phones and cash out at local agents, often small shops.',
        'Many people had a phone but no bank nearby, so they skipped the bank branch. This is leapfrogging: skipping a step other countries went through.'],
      src: src('M-Pesa launches in Kenya') },
    { id: 'token', room: 3, x: R, z: 12, model: 'token', year: '2014',
      title: 'A phone that shows a token',
      text: ['Apple Pay brought tap-to-pay to the iPhone. It pays with a token, a stand-in number, plus a one-time code, and Touch ID checks your fingerprint.',
        'The shop never sees your real card number. If a thief copies the token and code, they are useless.'],
      src: src('Apple Pay launches') },

    // Gallery 4
    { id: 'qrcounter', room: 4, x: L, z: 3.2, model: 'qrcounter', year: '2013',
      title: 'A QR code on a shop counter',
      text: ['In China, a shop needed only a printed QR code, not a card terminal. Tencent added payments to WeChat in 2013.',
        'Chat, shopping and bills moved into one super app: one app that does almost everything.'],
      src: src('WeChat adds payments') },
    { id: 'redenv', room: 4, x: R, z: 3.2, model: 'redenv', year: '2014',
      title: 'Digital red envelopes',
      text: ['WeChat’s digital red envelopes spread at Chinese New Year.',
        'They pushed millions of people to link their bank cards to the app.'],
      src: src('WeChat red envelopes go viral') },
    { id: 'private', room: 4, x: 6, z: 9.5, model: 'muralPrivate', year: '2004', wall: true, view: 4.6, r: 2.4,
      title: 'Mural: the private road',
      text: ['Alibaba launched Alipay in 2004 as an escrow service: a middleman that holds the money until the goods arrive.',
        'Alipay and WeChat Pay are private roads, owned by two companies. They are quick to build, but they keep you inside.'],
      src: src('Alipay launches', 'WeChat adds payments') },
    { id: 'public', room: 4, x: -6, z: 9.5, model: 'muralPublic', year: '2016', wall: true, view: 4.6, r: 2.4,
      title: 'Mural: the public switch',
      text: ['India’s Unified Payments Interface (UPI) is a shared switch: a public hub that any bank and any app can connect to.',
        'Any bank account can pay any other in real time from a phone, whatever app each person uses.'],
      src: src('India launches UPI') },
    { id: 'pix', room: 4, x: R, z: 13.8, model: 'pix', year: '2020',
      title: 'Pix, Brazil’s public rail',
      text: ['Brazil’s central bank launched Pix, a public system for instant payments.',
        'People pay by QR code or phone number, and it spread fast.'],
      src: src('Brazil launches Pix') },

    // Gallery 5
    { id: 'blind', room: 5, x: L, z: 3.5, model: 'blind', year: '1982',
      title: 'The sealed envelope',
      text: ['David Chaum described blind signatures: digital cash that a bank can check but cannot trace to the payer.',
        'In 1989 he founded DigiCash in Amsterdam to sell his “ecash” to banks.'],
      src: src('Chaum describes blind signatures', 'DigiCash is founded') },
    { id: 'whitepaper', room: 5, x: R, z: 5, model: 'whitepaper', year: '2008',
      title: 'The Bitcoin white paper',
      text: ['Satoshi Nakamoto published the Bitcoin white paper: peer-to-peer electronic cash, sent person to person, without a bank.',
        'The first Bitcoin block was mined in January 2009.'],
      src: src('Bitcoin white paper', 'First Bitcoin block') },
    { id: 'vault', room: 5, x: 3.9, z: 10, model: 'vault', year: '2009', r: 0.9, view: 2.8,
      title: 'Keys, not coins',
      text: ['A crypto wallet does not hold coins. It holds keys: secret numbers that prove the coins are yours, often backed up as a recovery phrase of words.',
        'Lose the keys and the money is gone. Hand them to a company and you must trust that company.'],
      src: src('First Bitcoin block') },
    { id: 'exchanges', room: 5, x: R, z: 9.5, model: 'exchanges', year: '2014 · 2022', r: 0.95,
      title: 'Fallen exchanges',
      text: ['Mt. Gox, then the largest bitcoin exchange, collapsed in 2014 after losing hundreds of thousands of bitcoin. FTX collapsed in 2022.',
        'Both times, customers had handed their keys to a company. The lesson: “not your keys, not your coins.”'],
      src: src('Mt. Gox collapses', 'FTX collapses') },
    { id: 'dollars', room: 5, x: R, z: 13.6, model: 'dollars', year: '2014 · 2020 · 2025',
      title: 'Digital dollars',
      text: ['Stablecoins are tokens tied to the US dollar. Tether launched one in 2014, and the US GENIUS Act set federal rules for them in 2025.',
        'Governments tried their own digital cash too. The Bahamas launched the Sand Dollar in 2020, a central bank digital currency (CBDC).'],
      src: src('Tether launches', 'Bahamas Sand Dollar', 'US GENIUS Act') },

    // Gallery 6
    { id: 'euro', room: 6, x: L, z: 3.5, model: 'euro', year: '2029 (forecast)',
      title: 'A digital euro?',
      text: ['The European Central Bank says a first digital euro could be issued in 2029, if EU law is passed in 2026.',
        'This is a forecast, not a fact yet. It would be digital cash issued by a central bank.'],
      src: D.forecasts.filter((f) => f.who === 'European Central Bank').flatMap((f) => f.src) },
    { id: 'idwallet', room: 6, x: R, z: 5, model: 'idwallet', year: '2024',
      title: 'Identity wallet',
      text: ['Under eIDAS 2.0, each EU country must offer a European Digital Identity Wallet to its people.',
        'Your ID could soon sit next to your cards. The wallet starts to prove who you are, not only what you can pay.'],
      src: src('eIDAS 2.0 and the EU identity wallet') },
    { id: 'board', room: 6, x: 6, z: 10.5, model: 'board', year: '1995–2030', wall: true, view: 4.8, r: 2.6,
      title: 'The prediction board',
      text: ['People have made bold predictions about wallets for decades. Some came true, some came late, and some are still open.',
        'Each line below is a short paraphrase, not an exact quote. Outcomes checked November 2026.'],
      forecasts: true,
      src: [] },
    { id: 'agent', room: 6, x: R, z: 11, model: 'agent', year: '2025',
      title: 'A robot hand pays for you',
      text: ['Visa and Mastercard announced programs that let AI agents pay on a person’s behalf.',
        'The agent pays with a tokenised card (a stand-in number) and the limits you set. The one who pays may not be a person.'],
      src: src('Cards for AI agents') },
  ];

  MM.forecasts = D.forecasts;
  MM.outcomeLabel = { 'came-true': 'Came true', late: 'Came true, late', partly: 'Partly', wrong: 'Wrong', pending: 'Still open' };

  MM.entranceText = {
    welcome: 'In 1976, your money lived in a leather wallet. Today, much of it lives in your phone, in a code, or in a secret key. The wallet did not vanish overnight. It came apart one piece at a time.',
    farewell: 'The wallet did not disappear. It turned into a card, a phone, a code, a key and an identity. The next one may not need you to tap at all.',
  };
})();
