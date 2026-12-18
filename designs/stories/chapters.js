// Wallet Stories: chapter content.
// Every fact comes from ../../data.js (records, forecasts) or the story text in ../../story/index.html.
// Record cards pull their wording straight from data.js through rec().
// Amounts, names, card numbers and codes shown here are examples and are marked as such.
window.STORIES = (() => {
  const D = window.WALLET_DATA;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const rec = (t) => {
    const r = D.records.find((x) => x.title === t);
    if (!r) throw new Error('Missing record: ' + t);
    return r;
  };
  const when = (r) => (r.m ? MON[r.m - 1] + ' ' : '') + r.y;
  const fc = (who, made) => D.forecasts.find((f) => f.who === who && f.made === made);
  const words = (s, cls = '') => s.split(' ').map((w, i) => `<span class="w ${cls}" style="--i:${i}">${w}</span>`).join(' ');

  // Shared art: little shape glyphs used as node markers.
  const node = (shape, label, extra = '') => `<div class="nd nd-${shape}" ${extra}><i class="sh sh-${shape}" aria-hidden="true"></i><span>${label}</span></div>`;

  const chapters = [
    // =====================================================================
    {
      id: 'data', n: 1, title: 'Money becomes data', short: 'Data', years: '1976–1993',
      idea: 'A payment is a message. Your card is a pointer to money held somewhere else.',
      cards: [
        {
          kind: 'headline', label: 'Headline', tone: 'pos', cls: 'c1-hero', dur: 7500,
          html: `
            <div class="c1-emboss" aria-hidden="true"><b>0000 0000 0000 0000</b><small>EXAMPLE CARD</small></div>
            <p class="kick">Chapter 1 · 1976–1993</p>
            <h2 class="kt kt-stamp">${words('Your card never held')} <span class="w hl" style="--i:4">money.</span></h2>
            <p class="lede">It held a <b>number</b>. The number pointed to your account at a bank.</p>`,
        },
        {
          kind: 'bignum', label: 'Big date', tone: 'neg', cls: 'c1-1976', dur: 8500,
          rec: ['BankAmericard becomes Visa', 'Master Charge becomes MasterCard'],
          html: `
            <p class="kick">${when(rec('BankAmericard becomes Visa'))}</p>
            <div class="big" data-count="1976" data-from="1900">1976</div>
            <div class="c1-rename" aria-label="BankAmericard becomes Visa">
              <span class="old">BankAmericard</span><span class="new">VISA</span>
            </div>
            <p class="body">The BankAmericard network takes a new name: <b>Visa</b>. Banks in many countries can now issue one shared card brand.</p>
            <p class="aside">1979: Master Charge becomes MasterCard.</p>`,
        },
        {
          kind: 'split', label: 'This vs that', tone: 'pos', cls: 'c1-split', dur: 11000,
          rec: ['BankAmericard becomes Visa', 'Apple Pay launches'],
          html: `
            <section class="half h-then">
              <p class="yr">1976</p>
              <div class="imprint" aria-hidden="true"><div class="slip"><span>SALES SLIP</span><i></i><i></i><i></i></div><div class="roller"></div></div>
              <p>The clerk presses your card onto a <b>paper slip</b>. For a big purchase, the clerk phones to check you are good for it.</p>
            </section>
            <div class="vs" aria-hidden="true">VS</div>
            <section class="half h-now">
              <p class="yr">2014</p>
              <div class="tap" aria-hidden="true"><div class="ph"></div><div class="waves"><i></i><i></i><i></i></div><div class="term"></div></div>
              <p>You <b>tap</b> your phone. A stand-in number travels as an electronic message.</p>
              <p class="c1-same">Same idea. The paper turned into messages.</p>
            </section>`,
        },
        {
          kind: 'diagram', label: 'How it works', tone: 'neg', cls: 'c1-flow', dur: 15000, steps: 5, stepMs: 2800,
          html: `
            <p class="kick">How it works</p>
            <h3 class="dh">Follow one payment</h3>
            <div class="flow" data-step="0">
              <div class="wire" aria-hidden="true"></div>
              ${node('dot', 'You')}${node('sq', 'Shop')}${node('dia', 'Card network')}${node('tri', 'Your bank')}
              <div class="pkt" aria-hidden="true"><span class="q">$4.50?</span><span class="a">APPROVED</span></div>
            </div>
            <ol class="caps" aria-live="polite">
              <li>You pay. Your card gives the shop a number, not money.</li>
              <li>The shop sends a message: “Can this card pay $4.50?”</li>
              <li>The card network passes the message on to your bank.</li>
              <li>Your bank checks your account and says yes.</li>
              <li>The answer travels back as a message: approved.</li>
            </ol>
            <p class="gloss"><b>Card network:</b> the company that carries payment messages between shops and banks, like Visa. <span class="ex">$4.50 is an example amount.</span></p>`,
        },
        {
          kind: 'myth', label: 'Myth or fact', tone: 'pos', cls: 'c1-myth', key: 'c1m',
          top: `<p class="mf-tag">Myth or fact?</p><p class="mf-claim">When you pay by card, the money moves <em>out of the card.</em></p>`,
          answer: 'myth',
          explain: 'Myth. The card holds no money. It carries a number. Your bank holds the money and answers the message.',
        },
        {
          kind: 'record', label: 'From the record', tone: 'neg', cls: 'c1-rec', dur: 9000,
          record: 'French bank cards move to chips',
          gloss: '<b>Microchip:</b> a tiny computer built into the card.',
        },
        {
          kind: 'idea', label: 'The big idea', tone: 'pos', cls: 'c1-idea', dur: 10000,
          html: `
            <p class="kick">The big idea</p>
            <h2 class="kt kt-stamp">${words('A payment is a')} <span class="w hl" style="--i:4">message.</span></h2>
            <div class="pointer" aria-hidden="true"><span class="cardchip">CARD</span><span class="arrow"></span><span class="bank">BANK</span></div>
            <p class="body">Your card is a pointer to money held somewhere else. Everything after this is a new way to send that message.</p>`,
        },
        {
          kind: 'quiz', label: 'Chapter quiz', tone: 'neg', cls: 'c1-quiz',
          q: 'In 1976, what did the card in your wallet hold?',
          options: ['Money, stored on the card', 'A number that pointed to your bank account', 'A digital coin'],
          correct: 1,
          explain: 'The card was a pointer. The money stayed at the bank, and a payment was a message about it.',
        },
      ],
    },
    // =====================================================================
    {
      id: 'web', n: 2, title: 'The web needs a wallet', short: 'Web', years: '1994–2006',
      idea: 'A digital wallet can be a trusted middleman, so the people you pay never see your card.',
      cards: [
        {
          kind: 'headline', label: 'Headline', tone: 'pos', cls: 'c2-hero', dur: 8000,
          html: `
            <div class="browser" aria-hidden="true"><div class="bbar"><i></i><i></i><i></i><span>stranger-shop.example</span></div></div>
            <p class="kick">Chapter 2 · 1994–2006</p>
            <h2 class="kt kt-type">${words('Would you type your card number into a stranger’s website?')}<span class="caret" aria-hidden="true"></span></h2>
            <p class="lede">In the early web, that was the trust problem.</p>`,
        },
        {
          kind: 'bignum', label: 'Big date', tone: 'neg', cls: 'c2-1994', dur: 9500, rec: ['First secure online purchase'],
          html: `
            <div class="cd" aria-hidden="true"><div class="disc"></div><div class="lock"></div></div>
            <div class="big"><span class="m">Aug</span> <span data-count="1994" data-from="1950">1994</span></div>
            <p class="body">A site called <b>NetMarket</b> sells a Sting CD over the web, protected by <b>encryption</b>. Many call it the first secure online purchase.</p>
            <p class="gloss"><b>Encryption:</b> scrambling data so only the right receiver can read it.</p>`,
        },
        {
          kind: 'record', label: 'From the record', tone: 'pos', cls: 'c2-rec', dur: 9000,
          record: 'SSL encrypts card numbers',
        },
        {
          kind: 'poll', label: 'Your call', tone: 'neg', cls: 'c2-poll', key: 'c2p',
          top: `<p class="kick">Your call · 1999</p><h3 class="pq">You are buying a used guitar from a stranger. How do you pay?</h3>`,
          options: [
            { label: 'Type my card number into their site', sees: ['Your full card number', 'Expiry date', 'Your name and address'], verdict: 'Risky. If their site is hacked, or the seller is dishonest, your card number is out.', tone: 'bad' },
            { label: 'Mail a paper check', sees: ['Your name and address', 'Your bank account number, printed on the check'], verdict: 'Slow and revealing. A check takes days, and it shows your account number.', tone: 'bad' },
            { label: 'Pay with PayPal (email only)', sees: ['Your name', 'Your email address'], verdict: 'Safer. PayPal keeps your card. The seller only sees that the money arrived.', tone: 'good' },
          ],
          lesson: 'No votes are counted here. The lesson: a wallet in the middle can hide your card from the person you pay.',
        },
        {
          kind: 'diagram', label: 'How it works', tone: 'pos', cls: 'c2-mid', dur: 14000, steps: 4, stepMs: 3000, rec: ['PayPal launches'],
          html: `
            <p class="kick">How it works · 1999</p>
            <h3 class="dh">The middleman</h3>
            <div class="mid" data-step="0">
              <div class="col c-you"><b>You</b><div class="plastic" aria-hidden="true"></div></div>
              <div class="col c-pp"><b>PayPal</b><div class="vault" aria-hidden="true"><div class="door"></div></div></div>
              <div class="col c-sel"><b>Seller</b><div class="scr" aria-hidden="true"><span>Money arrived</span></div></div>
              <div class="env" aria-hidden="true">@</div>
              <div class="coin" aria-hidden="true">$</div>
            </div>
            <ol class="caps" aria-live="polite">
              <li>Once: you give your card to PayPal. It locks it away.</li>
              <li>Later: you pay with just an email address.</li>
              <li>PayPal pays the seller for you.</li>
              <li>The seller sees your name, your email and the money. Never your card.</li>
            </ol>`,
        },
        {
          kind: 'myth', label: 'Myth or fact', tone: 'neg', cls: 'c2-myth', key: 'c2m',
          top: `<p class="mf-tag">Myth or fact?</p><p class="mf-claim">When you pay with PayPal, the seller sees your card number.</p>`,
          answer: 'myth',
          explain: 'Myth. PayPal keeps your card details. The seller sees your name, your email and that the money arrived.',
        },
        {
          kind: 'bignum', label: 'Big number', tone: 'pos', cls: 'c2-ebay', dur: 8500, rec: ['eBay buys PayPal'],
          html: `
            <p class="kick">${when(rec('eBay buys PayPal'))}</p>
            <div class="big"><span class="cur">$</span><span data-count="1.5" data-from="0" data-dec="1">1.5</span><span class="unit">billion</span></div>
            <p class="body"><b>eBay buys PayPal.</b> PayPal becomes the default wallet for online auctions.</p>
            <div class="gavel" aria-hidden="true"><i></i></div>`,
        },
        {
          kind: 'record', label: 'From the record', tone: 'neg', cls: 'c2-rec2', dur: 8500,
          record: 'iTunes Store sells 99-cent songs',
        },
        {
          kind: 'idea', label: 'The big idea', tone: 'pos', cls: 'c2-idea', dur: 10000,
          html: `
            <p class="kick">The big idea</p>
            <h2 class="kt kt-type">${words('A wallet can be a trusted')} <span class="w hl" style="--i:5">middleman.</span></h2>
            <div class="shield" aria-hidden="true"><span>YOU</span><b></b><span>THEM</span></div>
            <p class="body">It keeps your card details, so the people you pay never see them.</p>`,
        },
        {
          kind: 'quiz', label: 'Chapter quiz', tone: 'neg', cls: 'c2-quiz',
          q: 'Why was paying with PayPal safer than typing your card into a seller’s site?',
          options: ['It used paper checks', 'PayPal kept your card, so the seller never saw it', 'The web was faster in 1999'],
          correct: 1,
          explain: 'PayPal sat in the middle. You gave it your card once, then paid people with an email address.',
        },
      ],
    },
    // =====================================================================
    {
      id: 'phone', n: 3, title: 'The phone becomes the wallet', short: 'Phone', years: '2004–2014',
      idea: 'Your phone pays with a stand-in number and a one-time code. Kenya’s M-Pesa showed that a phone can replace a bank branch.',
      cards: [
        {
          kind: 'headline', label: 'Headline', tone: 'pos', cls: 'c3-hero', dur: 9000, rec: ['Osaifu-Keitai wallet phones'],
          html: `
            <p class="kick">Chapter 3 · 2004–2014</p>
            <h2 class="kt kt-rise">${words('Japan went first.')}</h2>
            <div class="flip" aria-hidden="true"><div class="lid"></div><div class="base"><i></i></div><div class="gate"></div></div>
            <p class="body">${when(rec('Osaifu-Keitai wallet phones'))}: NTT Docomo sells <b>“wallet phones”</b> (Osaifu-Keitai). A FeliCa chip inside pays at shops and train gates.</p>`,
        },
        {
          kind: 'bignum', label: 'Big date', tone: 'neg', cls: 'c3-1997', dur: 8000, rec: ['Pay a vending machine by text'],
          html: `
            <p class="kick">Even earlier</p>
            <div class="big" data-count="1997" data-from="1950">1997</div>
            <div class="vend" aria-hidden="true"><div class="win"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="sms">TXT</div></div>
            <p class="body">Coca-Cola vending machines in <b>Finland</b> accept payment by text message. An early mobile payment.</p>`,
        },
        {
          kind: 'headline', label: 'Leapfrogging', tone: 'pos', cls: 'c3-leap', dur: 11000, rec: ['M-Pesa launches in Kenya'],
          html: `
            <p class="kick">Kenya, ${when(rec('M-Pesa launches in Kenya'))}</p>
            <h2 class="kt kt-rise">${words('Kenya took a different road.')}</h2>
            <div class="leap" aria-hidden="true"><span class="a">Cash</span><span class="skip">Bank branch</span><span class="b">Phone</span><i class="arc"></i><i class="hop"></i></div>
            <p class="body">Many people had a phone but no bank nearby. <b>M-Pesa</b> let them send money by text message, on basic phones.</p>
            <p class="gloss"><b>Leapfrogging:</b> skipping a step that other countries went through.</p>`,
        },
        {
          kind: 'diagram', label: 'How it works', tone: 'neg', cls: 'c3-mpesa', dur: 13000, steps: 3, stepMs: 3600, rec: ['M-Pesa launches in Kenya'],
          html: `
            <p class="kick">How it works</p>
            <h3 class="dh">Send money home, the M-Pesa way</h3>
            <div class="mp" data-step="0">
              <div class="phone p1" aria-hidden="true"><span class="bal"><span>Balance</span><b class="b0">0</b><b class="b1">1,000</b></span></div>
              <div class="phone p2" aria-hidden="true"><span class="msg">You got<br><b>1,000</b></span></div>
              <div class="shop s1"><span>Agent shop</span></div>
              <div class="shop s2"><span>Village agent</span></div>
              <div class="cash c-in" aria-hidden="true"></div>
              <div class="sms" aria-hidden="true">SMS</div>
              <div class="cash c-out" aria-hidden="true"></div>
            </div>
            <ol class="caps" aria-live="polite">
              <li><b>Cash in.</b> You hand cash to a local agent, often a small shop. Your phone balance goes up.</li>
              <li><b>Send.</b> You type the amount and your mother’s number. She gets a text message.</li>
              <li><b>Cash out.</b> She walks to an agent in her village and turns the text into cash.</li>
            </ol>
            <p class="gloss ex">Amounts are made-up examples. The corner shop became the bank branch.</p>`,
        },
        {
          kind: 'split', label: 'This vs that', tone: 'pos', cls: 'c3-split', dur: 10000,
          rec: ['Osaifu-Keitai wallet phones', 'M-Pesa launches in Kenya'],
          html: `
            <p class="kick">Two ways to a phone wallet</p>
            <div class="duo">
              <section><p class="yr">Japan<br>2004</p><div class="glyph g-chip" aria-hidden="true"></div><p>A <b>chip</b> in the phone. Tap at the shop or the train gate.</p></section>
              <section><p class="yr">Kenya<br>2007</p><div class="glyph g-txt" aria-hidden="true"><i>Sent</i></div><p>A <b>text message</b> on a basic phone. Cash in and out at local agents.</p></section>
            </div>`,
        },
        {
          kind: 'diagram', label: 'How it works', tone: 'neg', cls: 'c3-token', dur: 16000, steps: 5, stepMs: 3000, rec: ['Apple Pay launches'],
          html: `
            <p class="kick">How it works · 2014</p>
            <h3 class="dh">The token trick</h3>
            <div class="tk" data-step="0">
              <div class="row r-real"><small>Real card number · at your bank</small><b class="num" data-real>4111 2222 3333 4444</b></div>
              <div class="row r-tok"><small>Token · the stand-in on your phone</small><b class="num" data-tok>4111 2222 3333 4444</b></div>
              <div class="row r-otc"><small>One-time code · this tap only</small><b class="num">9F27 A41C</b></div>
              <div class="thief" aria-hidden="true"><i></i><span>COPIED</span></div>
              <div class="stamp" aria-hidden="true">REFUSED</div>
            </div>
            <ol class="caps" aria-live="polite">
              <li>Your real card number stays with your bank.</li>
              <li>Your phone gets a <b>token</b>: a stand-in number.</li>
              <li>Each tap adds a <b>one-time code</b>, good for one payment.</li>
              <li>A thief copies the token and the code at the shop…</li>
              <li>…and gets nothing. The code is used up. The token only works from your phone.</li>
            </ol>
            <p class="gloss ex">All numbers and codes here are fake.</p>`,
        },
        {
          kind: 'myth', label: 'Myth or fact', tone: 'pos', cls: 'c3-myth', key: 'c3m',
          top: `<p class="mf-tag">Myth or fact?</p><p class="mf-claim">When you pay with Apple Pay, the shop sees your real card number.</p>`,
          answer: 'myth',
          explain: 'Myth. Apple Pay uses tokens and Touch ID, so the shop never sees the real card number.',
        },
        {
          kind: 'record', label: 'From the record', tone: 'neg', cls: 'c3-rec', dur: 8500,
          record: 'Apple Pay launches',
        },
        {
          kind: 'idea', label: 'The big idea', tone: 'pos', cls: 'c3-idea', dur: 10000,
          html: `
            <p class="kick">The big idea</p>
            <h2 class="kt kt-rise">${words('A stand-in number and a one-time code.')}</h2>
            <p class="body">Your phone never hands over the real card. If a thief copies what it sends, they get nothing useful.</p>
            <p class="body sm">And where banks were far away, the phone itself became the bank branch.</p>`,
        },
        {
          kind: 'quiz', label: 'Chapter quiz', tone: 'neg', cls: 'c3-quiz',
          q: 'A thief copies the token and one-time code from a shop terminal. What can they do?',
          options: ['Shop with your real card anywhere', 'Nothing useful: the code is used up', 'Read your bank balance'],
          correct: 1,
          explain: 'The one-time code has already been used, so the bank refuses it. The token only works from your phone.',
        },
      ],
    },
    // =====================================================================
    {
      id: 'roads', n: 4, title: 'Two roads', short: 'Roads', years: '2004–2020',
      idea: 'Who owns the road matters. Private super apps keep you inside; public rails let any app pay any other.',
      cards: [
        {
          kind: 'headline', label: 'Headline', tone: 'pos', cls: 'c4-hero', dur: 8000,
          html: `
            <p class="kick">Chapter 4 · 2004–2020</p>
            <div class="road" aria-hidden="true"><i></i></div>
            <h2 class="kt kt-slide">${words('Who owns the road?')}</h2>
            <p class="lede">Some countries let two companies build the road. Others built a public one.</p>`,
        },
        {
          kind: 'record', label: 'From the record', tone: 'neg', cls: 'c4-rec', dur: 9000,
          record: 'Alipay launches',
          gloss: '<b>Escrow:</b> a service that holds the buyer’s money until the deal is done.',
        },
        {
          kind: 'bignum', label: 'Big date', tone: 'pos', cls: 'c4-2013', dur: 10000, rec: ['WeChat adds payments', 'WeChat red envelopes go viral'],
          html: `
            <p class="kick">${when(rec('WeChat adds payments'))}</p>
            <div class="big" data-count="2013" data-from="1990">2013</div>
            <div class="bubbles" aria-hidden="true"><i>chat</i><i>shop</i><i>bills</i><i class="pay">pay</i></div>
            <p class="body"><b>WeChat adds payments.</b> Chat, shopping and bills move into one <b>super app</b>: one app that does almost everything.</p>
            <p class="aside">Jan 2014: digital red envelopes at Chinese New Year push millions of people to link bank cards.</p>`,
        },
        {
          kind: 'diagram', label: 'How it works', tone: 'neg', cls: 'c4-qr', dur: 11000, steps: 3, stepMs: 3200,
          html: `
            <p class="kick">How it works</p>
            <h3 class="dh">A shop needs only a printed code</h3>
            <div class="qrs" data-step="0">
              <div class="poster"><div class="qr" aria-hidden="true"></div><span>SCAN TO PAY</span></div>
              <div class="scanner" aria-hidden="true"><div class="beam"></div><div class="ok">PAID</div></div>
            </div>
            <ol class="caps" aria-live="polite">
              <li>The shop prints a <b>QR code</b>: a square barcode a phone camera can read. No card terminal.</li>
              <li>You scan it with the app on your phone.</li>
              <li>The app sends the payment message. Done.</li>
            </ol>
            <p class="gloss ex">The code drawn here is decorative. It does not scan.</p>`,
        },
        {
          kind: 'diagram', label: 'How it works', tone: 'pos', cls: 'c4-loop', dur: 16000, steps: 2, stepMs: 4500, interactive: true,
          html: `
            <p class="kick">Two roads</p>
            <div class="seg" role="group" aria-label="Choose a road">
              <button type="button" data-mode="0" aria-pressed="true">Private roads</button>
              <button type="button" data-mode="1" aria-pressed="false">Public rail</button>
            </div>
            <div class="loops" data-step="0">
              <div class="ring ra"><b>App A</b><i></i><i></i><i></i><span class="runner"></span></div>
              <div class="ring rb"><b>App B</b><i></i><i></i><i></i></div>
              <div class="block" aria-hidden="true">✕</div>
              <div class="pubrail" aria-hidden="true">
                <div class="apps"><span>App A</span><span>Bank C</span><span>App B</span><span>App D</span></div>
                <div class="track"><span class="runner2"></span></div>
                <small>Public rail</small>
              </div>
            </div>
            <ol class="caps" aria-live="polite">
              <li><b>Private roads.</b> Each app is its own loop. Quick to build, but it keeps you inside.</li>
              <li><b>Public rail.</b> A shared system under all the apps. Any bank and any app can connect, so anyone can pay anyone.</li>
            </ol>
            <p class="gloss ex">App names are examples.</p>`,
        },
        {
          kind: 'split', label: 'This vs that', tone: 'neg', cls: 'c4-split', dur: 10000,
          rec: ['India launches UPI', 'Brazil launches Pix'],
          html: `
            <p class="kick">Public rails</p>
            <div class="flagless">
              <section><p class="yr">${when(rec('India launches UPI'))}</p><h3>India · UPI</h3><p>Any bank account can pay any other in real time from a phone.</p></section>
              <section><p class="yr">${when(rec('Brazil launches Pix'))}</p><h3>Brazil · Pix</h3><p>Instant payments by QR code or phone number spread fast.</p></section>
            </div>
            <p class="c4-note">Both are run as shared systems. Many apps compete on top.</p>`,
        },
        {
          kind: 'poll', label: 'Your call', tone: 'pos', cls: 'c4-poll', key: 'c4p',
          top: `<p class="kick">Your call</p><h3 class="pq">You run a country’s payments. Which road do you build?</h3>`,
          options: [
            { label: 'Let a private company build it', sees: ['Quick to build', 'One company sets the rules', 'Users stay inside its app'], verdict: 'This is the super app road, like Alipay and WeChat Pay. Fast and convenient, but it keeps you inside.', tone: 'mid' },
            { label: 'Build a public rail', sees: ['Any bank can connect', 'Any app can connect', 'Apps compete on top'], verdict: 'This is the UPI and Pix road. You can pay anyone, whatever app they use.', tone: 'good' },
          ],
          lesson: 'No votes are counted here. Both roads work. The trade-off is who owns the road.',
        },
        {
          kind: 'myth', label: 'Myth or fact', tone: 'neg', cls: 'c4-myth', key: 'c4m',
          top: `<p class="mf-tag">Myth or fact?</p><p class="mf-claim">With India’s UPI, you can only pay people who use the same app as you.</p>`,
          answer: 'myth',
          explain: 'Myth. UPI is a public rail. Any bank account can pay any other, whatever app each person uses.',
        },
        {
          kind: 'idea', label: 'The big idea', tone: 'pos', cls: 'c4-idea', dur: 10000,
          html: `
            <p class="kick">The big idea</p>
            <h2 class="kt kt-slide">${words('Who owns the road matters.')}</h2>
            <div class="twin" aria-hidden="true"><span class="p">PRIVATE</span><span class="o">PUBLIC</span></div>
            <p class="body">A private road is quick to build, but it keeps you inside. A public road lets many apps compete on top of it.</p>`,
        },
        {
          kind: 'quiz', label: 'Chapter quiz', tone: 'neg', cls: 'c4-quiz',
          q: 'What makes UPI and Pix “public rails”?',
          options: ['They only work with printed QR codes', 'One company owns them', 'Any bank and any app can connect'],
          correct: 2,
          explain: 'A public rail is shared. Any bank and any app can connect, so you can pay anyone, whatever app they use.',
        },
      ],
    },
    // =====================================================================
    {
      id: 'keys', n: 5, title: 'Money without banks', short: 'Keys', years: '1982–2025',
      idea: 'A crypto wallet holds keys, not coins. Not your keys, not your coins.',
      cards: [
        {
          kind: 'headline', label: 'Headline', tone: 'pos', cls: 'c5-hero', dur: 9000,
          html: `
            <p class="kick">Chapter 5 · 1982–2025</p>
            <h2 class="kt kt-decrypt"><span class="dc" data-text="A crypto wallet">A crypto wallet</span> <span class="dc" data-text="holds no coins.">holds no coins.</span></h2>
            <p class="lede">It holds <b>keys</b>: secret numbers that prove the coins are yours.</p>
            <div class="hexrain" aria-hidden="true"></div>`,
        },
        {
          kind: 'bignum', label: 'Big date', tone: 'neg', cls: 'c5-1982', dur: 9500, rec: ['Chaum describes blind signatures', 'DigiCash is founded'],
          html: `
            <div class="big" data-count="1982" data-from="1900">1982</div>
            <p class="body">David Chaum describes digital cash that a bank can <b>check</b> but cannot <b>trace</b> to the payer.</p>
            <div class="blind" aria-hidden="true"><span>check ✓</span><span>trace ✕</span></div>
            <p class="aside">1989: he founds DigiCash in Amsterdam to sell this “ecash” to banks.</p>`,
        },
        {
          kind: 'record', label: 'From the record', tone: 'pos', cls: 'c5-rec', dur: 9500,
          record: 'Bitcoin white paper',
          after: 'Jan 2009: the first Bitcoin block is mined. The first wallet software runs on desktop computers.',
          extraRec: ['First Bitcoin block'],
        },
        {
          kind: 'diagram', label: 'How it works', tone: 'neg', cls: 'c5-keys', dur: 15000, steps: 4, stepMs: 3200,
          html: `
            <p class="kick">How it works</p>
            <h3 class="dh">Keys, not coins</h3>
            <div class="kw" data-step="0">
              <div class="wal"><small>Your wallet</small><div class="key" aria-hidden="true"><i></i></div><em>no coins in here</em></div>
              <div class="ledger" aria-hidden="true">
                <div class="lr"><span>7f3a…c21</span><b>0.50</b></div>
                <div class="lr me"><span>yours</span><b>1.20</b></div>
                <div class="lr"><span>b90e…4d7</span><b>3.10</b></div>
                <div class="lr"><span>02cc…9aa</span><b>0.05</b></div>
                <small>Shared public record</small>
              </div>
            </div>
            <ol class="caps" aria-live="polite">
              <li>The coins are written on a shared public record, not in your phone.</li>
              <li>Your wallet holds a secret <b>key</b>.</li>
              <li>The key proves the coins are yours, so you can move them.</li>
              <li>Lose the key, and no one can move them. Not even you.</li>
            </ol>
            <div class="phrase" aria-label="Example recovery phrase"><span>river</span><span>lantern</span><span>copper</span><span>orbit</span><span>velvet</span><span>harbor</span><span>maple</span><span>signal</span><span>tundra</span><span>ember</span><span>pocket</span><span>quartz</span></div>
            <p class="gloss ex">A recovery phrase looks like this: words that stand for your key. Example only. These words open no real wallet. Balances are made up.</p>`,
        },
        {
          kind: 'poll', label: 'Your call', tone: 'pos', cls: 'c5-poll', key: 'c5p',
          top: `<p class="kick">Your call</p><h3 class="pq">Who should hold your money?</h3>`,
          options: [
            { label: 'A bank', sees: ['Company fails: in many countries, deposits are insured up to a limit', 'Lose your phone: prove who you are and get back in', 'Thief gets your login: many payments can be disputed'], verdict: 'Someone can rescue you. You also trust them with your money.', tone: 'good' },
            { label: 'A crypto exchange', sees: ['Company fails: coins can be stuck for years, or lost', 'Lose your phone: the exchange can usually restore access', 'Thief gets your login: crypto transfers usually cannot be reversed'], verdict: 'Mt. Gox (2014) and FTX (2022) customers learned this the hard way.', tone: 'bad' },
            { label: 'Me: my own keys', sees: ['Company fails: nothing happens to you', 'Lose your phone and phrase: the money is gone forever', 'Thief gets your phrase: they have your money'], verdict: 'No one can freeze your money. No one can rescue it either.', tone: 'mid' },
          ],
          lesson: 'No votes are counted here. Every choice trades freedom against rescue.',
        },
        {
          kind: 'split', label: 'This vs that', tone: 'neg', cls: 'c5-split', dur: 11000,
          rec: ['Mt. Gox collapses', 'FTX collapses'],
          html: `
            <p class="kick">Trust failed more than once</p>
            <div class="crash">
              <section><p class="yr">${when(rec('Mt. Gox collapses'))}</p><h3>Mt. Gox</h3><p>The largest bitcoin exchange of its day collapses after losing hundreds of thousands of bitcoin.</p></section>
              <section><p class="yr">${when(rec('FTX collapses'))}</p><h3>FTX</h3><p>Another exchange collapses. The case pushes people toward holding their own keys.</p></section>
            </div>
            <p class="c5-quote">“Not your keys, not your coins.”</p>`,
        },
        {
          kind: 'myth', label: 'Myth or fact', tone: 'pos', cls: 'c5-myth', key: 'c5m', rec: ['TerraUSD collapses'],
          top: `<p class="mf-tag">Myth or fact?</p><p class="mf-claim">A <b>stablecoin</b> (a token tied to the US dollar) can never lose its value.</p>`,
          answer: 'myth',
          explain: 'Myth. In May 2022 the TerraUSD stablecoin lost its dollar peg and collapsed, wiping out tens of billions of dollars.',
        },
        {
          kind: 'bignum', label: 'Big date', tone: 'neg', cls: 'c5-cbdc', dur: 10000, rec: ['Bahamas Sand Dollar', 'US GENIUS Act'],
          html: `
            <p class="kick">Governments answer</p>
            <div class="big" data-count="2020" data-from="1990">2020</div>
            <p class="body">The Bahamas launches the <b>Sand Dollar</b>, often called the first nationwide retail <b>CBDC</b>.</p>
            <p class="gloss"><b>CBDC (central bank digital currency):</b> digital cash issued by a country’s central bank.</p>
            <p class="aside">Jul 2025: the US GENIUS Act sets the first federal rules for payment stablecoins.</p>`,
        },
        {
          kind: 'idea', label: 'The big idea', tone: 'pos', cls: 'c5-idea', dur: 10000,
          html: `
            <p class="kick">The big idea</p>
            <h2 class="kt kt-decrypt"><span class="dc" data-text="Not your keys,">Not your keys,</span> <span class="dc" data-text="not your coins.">not your coins.</span></h2>
            <p class="body">If you hold your own keys, no one can freeze your money. No one can rescue it either.</p>`,
        },
        {
          kind: 'quiz', label: 'Chapter quiz', tone: 'neg', cls: 'c5-quiz',
          q: 'You keep your coins on a crypto exchange. Who holds the keys?',
          options: ['You do', 'The exchange does', 'Nobody: coins need no keys'],
          correct: 1,
          explain: 'When a company holds your keys, you must trust that company. Mt. Gox and FTX show what happens when that trust fails.',
        },
      ],
    },
    // =====================================================================
    {
      id: 'you', n: 6, title: 'The wallet becomes you', short: 'You', years: '2024–2030',
      idea: 'A wallet is no longer a thing you carry. It is a set of keys that prove who you are and what you may spend.',
      cards: [
        {
          kind: 'headline', label: 'Headline', tone: 'pos', cls: 'c6-hero', dur: 8000,
          html: `
            <p class="kick">Chapter 6 · 2024–2030</p>
            <div class="scanline" aria-hidden="true"></div>
            <h2 class="kt kt-scan">${words('The wallet becomes you.')}</h2>
            <p class="lede">The newest wallets hold more than money.</p>`,
        },
        {
          kind: 'record', label: 'From the record', tone: 'neg', cls: 'c6-rec', dur: 9500,
          record: 'eIDAS 2.0 and the EU identity wallet',
          gloss: 'Your ID could soon sit next to your cards.',
        },
        {
          kind: 'diagram', label: 'How it works', tone: 'pos', cls: 'c6-agent', dur: 15000, steps: 4, stepMs: 3200, rec: ['Cards for AI agents'],
          html: `
            <p class="kick">How it works · ${when(rec('Cards for AI agents'))}</p>
            <h3 class="dh">An AI agent pays for you</h3>
            <div class="ag" data-step="0">
              <div class="rules"><small>Your rules</small><b>Limit: 50</b><b>Groceries only</b></div>
              <div class="bot" aria-hidden="true"><i></i><i></i></div>
              <div class="shopx"><small>Shop</small><span class="ok">Paid 32</span><span class="no">Refused 80</span></div>
              <div class="tok" aria-hidden="true">TOKEN</div>
            </div>
            <ol class="caps" aria-live="polite">
              <li>You set the rules: a spending limit and what it may buy.</li>
              <li>An <b>AI agent</b> (a program that acts for you) finds what you asked for.</li>
              <li>It pays with a <b>tokenised card</b>: a stand-in number, not your real card.</li>
              <li>A payment outside your limits does not go through.</li>
            </ol>
            <p class="gloss ex">Limits and amounts are examples. Visa and Mastercard announced these programs in 2025.</p>`,
        },
        {
          kind: 'poll', label: 'Your call', tone: 'neg', cls: 'c6-poll', key: 'c6p',
          top: `<p class="kick">Your call</p><h3 class="pq">Would you let an AI agent pay for you?</h3>`,
          options: [
            { label: 'Yes, within limits I set', sees: ['It pays with a token', 'It stays inside your limits'], verdict: 'That is how the 2025 programs are designed: tokens plus limits you set.', tone: 'good' },
            { label: 'Only if I approve each payment', sees: ['Slower, but you see every payment'], verdict: 'A fair choice. The point of a wallet is that you decide who may spend, and how much.', tone: 'mid' },
            { label: 'No, never', sees: ['You keep paying yourself'], verdict: 'Also fair. Either way, the same token idea from 2014 protects your real card.', tone: 'mid' },
          ],
          lesson: 'No votes are counted here. The lesson: tokens let someone, or something, pay without your real card.',
        },
        {
          kind: 'predict', label: 'Prediction check', tone: 'pos', cls: 'c6-pred1', key: 'c6a', forecast: ['Bill Gates', 1995],
        },
        {
          kind: 'predict', label: 'Prediction check', tone: 'neg', cls: 'c6-pred2', key: 'c6b', forecast: ['Facebook', 2019],
        },
        {
          kind: 'open', label: 'Open predictions', tone: 'pos', cls: 'c6-open', dur: 14000,
        },
        {
          kind: 'idea', label: 'The big idea', tone: 'neg', cls: 'c6-idea', dur: 10000,
          html: `
            <p class="kick">The big idea</p>
            <h2 class="kt kt-scan">${words('A wallet is a set of keys.')}</h2>
            <div class="idcard" aria-hidden="true"><i></i><b></b><b></b><b></b></div>
            <p class="body">It is no longer a thing you carry. It proves who you are and what you may spend.</p>`,
        },
        {
          kind: 'quiz', label: 'Chapter quiz', tone: 'pos', cls: 'c6-quiz',
          q: 'How can an AI agent pay for you without seeing your real card?',
          options: ['You read it your card number', 'It uses a token, with limits you set', 'It pays in cash'],
          correct: 1,
          explain: 'The 2025 programs use tokenised cards and limits you set: the same stand-in idea Apple Pay used in 2014.',
        },
      ],
    },
  ];

  const recap = chapters.map((c) => ({ n: c.n, title: c.title, idea: c.idea }));
  return { chapters, recap, rec, when, fc, MON };
})();
