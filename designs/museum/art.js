// The Museum of Money: textures (drawn on canvas) and exhibit models (built from boxes and cylinders).
// All card numbers, amounts, names, words and codes drawn here are fake examples.
(function () {
  const MM = (window.MM = window.MM || {});
  const FAM = '"Archivo", "Helvetica Neue", Helvetica, Arial, sans-serif';
  const MONO = '"Courier New", Courier, monospace';
  const font = (w, s, fam) => `${w} ${s}px ${fam || FAM}`;

  function wrap(ctx, text, x, y, maxW, lh, draw = true) {
    const words = text.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        if (draw) ctx.fillText(line, x, y);
        line = w; y += lh;
      } else line = test;
    }
    if (line) { if (draw) ctx.fillText(line, x, y); y += lh; }
    return y;
  }
  function spaced(ctx, text, x, y, sp) {
    // letter-spaced caps, like museum wall text
    for (const ch of text) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + sp; }
    return x;
  }
  function spacedWidth(ctx, text, sp) {
    let w = 0; for (const ch of text) w += ctx.measureText(ch).width + sp; return w - sp;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  function qr(ctx, x, y, size, seed, fg = '#111', bg = '#fff') {
    const n = 25, c = size / n, r = rng(seed);
    ctx.fillStyle = bg; ctx.fillRect(x - c, y - c, size + 2 * c, size + 2 * c);
    ctx.fillStyle = fg;
    const finder = (fx, fy) => {
      ctx.fillRect(x + fx * c, y + fy * c, 7 * c, 7 * c); ctx.fillStyle = bg;
      ctx.fillRect(x + (fx + 1) * c, y + (fy + 1) * c, 5 * c, 5 * c); ctx.fillStyle = fg;
      ctx.fillRect(x + (fx + 2) * c, y + (fy + 2) * c, 3 * c, 3 * c);
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const inF = (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9);
      if (!inF && r() > 0.52) ctx.fillRect(x + i * c, y + j * c, c + 0.5, c + 0.5);
    }
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
  }
  function chip(ctx, x, y, w, h) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#f3d98b'); g.addColorStop(0.5, '#c99a3c'); g.addColorStop(1, '#f0d07a');
    ctx.fillStyle = g; rr(ctx, x, y, w, h, h * 0.16); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,10,.6)'; ctx.lineWidth = Math.max(1, w / 40);
    ctx.beginPath();
    ctx.moveTo(x, y + h / 3); ctx.lineTo(x + w * 0.35, y + h / 3); ctx.moveTo(x, y + 2 * h / 3); ctx.lineTo(x + w * 0.35, y + 2 * h / 3);
    ctx.moveTo(x + w, y + h / 3); ctx.lineTo(x + w * 0.65, y + h / 3); ctx.moveTo(x + w, y + 2 * h / 3); ctx.lineTo(x + w * 0.65, y + 2 * h / 3);
    ctx.rect(x + w * 0.35, y + h * 0.22, w * 0.3, h * 0.56); ctx.stroke();
  }
  function fingerprint(ctx, cx, cy, r, col) {
    ctx.strokeStyle = col; ctx.lineWidth = r / 16;
    for (let i = 1; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + i * r * 0.02, r * i / 9 * 0.8, r * i / 9, 0, Math.PI * (0.05 + (i % 3) * 0.04), Math.PI * (1.95 - (i % 2) * 0.12));
      ctx.stroke();
    }
  }
  function phoneUI(ctx, w, h, bg) {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = font(600, h * 0.035);
    ctx.fillText('9:41', w * 0.08, h * 0.05);
  }

  // ---------- textures ----------
  MM.drawTextures = function (T) {
    const rooms = MM.rooms;
    T('white', 8, 8, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); });
    T('blob', 128, 128, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.55, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    T('lens', 64, 64, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,250,235,.8)'); g.addColorStop(1, 'rgba(255,240,210,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });

    // Gallery titles for the far walls
    rooms.forEach((r, i) => {
      T('title' + i, 1024, 208, (c, w, h) => {
        c.fillStyle = r.title; c.textBaseline = 'alphabetic';
        if (i === 0) {
          c.font = font(500, 22);
          const k = 'FIFTY YEARS OF DIGITAL WALLETS  ·  1976–2026';
          spaced(c, k, (w - spacedWidth(c, k, 5)) / 2, 30, 5);
          c.font = font(800, 96);
          const t1 = 'The Museum of Money';
          let s = 96; while (c.measureText(t1).width > w * 0.96) { s -= 2; c.font = font(800, s); }
          c.fillText(t1, (w - c.measureText(t1).width) / 2, 132);
          c.fillRect(w / 2 - 60, 168, 120, 4);
          return;
        }
        c.font = font(600, 22);
        const k = `GALLERY ${r.n}  ·  ${r.years}`;
        spaced(c, k, (w - spacedWidth(c, k, 6)) / 2, 34, 6);
        let s = 104; c.font = font(800, s);
        while (c.measureText(r.name).width > w * 0.96) { s -= 2; c.font = font(800, s); }
        c.fillText(r.name, (w - c.measureText(r.name).width) / 2, 70 + s * 0.82);
      });
      if (i === 0) return;
      T('note' + i, 512, 320, (c, w, h) => {
        c.fillStyle = r.title;
        c.fillRect(24, 24, 40, 4);
        c.font = font(700, 17); spaced(c, 'CURATOR’S NOTE', 24, 62, 3.5);
        c.font = font(500, 31);
        wrap(c, r.note, 24, 110, w - 48, 40);
      });
      T('list' + i, 512, 320, (c, w, h) => {
        c.fillStyle = r.title;
        c.fillRect(24, 24, 40, 4);
        c.font = font(700, 17); spaced(c, 'IN THIS ROOM', 24, 62, 3.5);
        let y = 104;
        MM.exhibits.filter((e) => e.room === i).forEach((e) => {
          c.font = font(700, 19); c.globalAlpha = 0.75; c.fillText(e.year.split(' ')[0], 24, y); c.globalAlpha = 1;
          c.font = font(500, 24); c.fillText(e.title.length > 30 ? e.title.slice(0, 29) + '…' : e.title, 104, y);
          y += 40;
        });
      });
    });
    T('welcome', 512, 320, (c, w, h) => {
      c.fillStyle = '#151515'; c.fillRect(24, 24, 40, 4);
      c.font = font(700, 17); spaced(c, 'WELCOME', 24, 62, 3.5);
      c.font = font(500, 25); wrap(c, MM.entranceText.welcome, 24, 104, w - 48, 33);
    });
    T('howto', 512, 320, (c, w, h) => {
      c.fillStyle = '#151515'; c.fillRect(24, 24, 40, 4);
      c.font = font(700, 17); spaced(c, 'HOW TO VISIT', 24, 62, 3.5);
      c.font = font(500, 25);
      let y = 106;
      ['Six galleries, one big idea each.', 'Walk through the doorways in order.', 'Walk up to an exhibit, or tap it, to read its label.', 'Or press “Guided tour”.'].forEach((t) => { y = wrap(c, t, 24, y, w - 48, 32) + 8; });
    });
    T('farewell', 512, 256, (c, w, h) => {
      c.fillStyle = '#14243c'; c.fillRect(24, 24, 40, 4);
      c.font = font(700, 17); spaced(c, 'END OF THE TOUR', 24, 62, 3.5);
      c.font = font(500, 27); wrap(c, MM.entranceText.farewell, 24, 104, w - 48, 35);
    });
    T('directory', 1024, 512, (c, w, h) => {
      c.fillStyle = '#151515'; c.font = font(700, 20); spaced(c, 'THE GALLERIES', 40, 56, 5);
      c.fillRect(40, 74, w - 80, 2);
      rooms.slice(1).forEach((r, i) => {
        const y = 128 + i * 64;
        c.fillStyle = r.wallL || r.wall; c.fillRect(40, y - 34, 40, 40);
        if (r.wallL) { c.fillStyle = r.wallR; c.beginPath(); c.moveTo(80, y - 34); c.lineTo(80, y + 6); c.lineTo(40, y + 6); c.fill(); }
        c.fillStyle = '#151515'; c.font = font(800, 34); c.fillText(String(r.n), 104, y);
        c.font = font(600, 34); c.fillText(r.name, 150, y);
        c.font = font(500, 26); c.globalAlpha = 0.6; c.fillText(r.years, w - 40 - c.measureText(r.years).width, y); c.globalAlpha = 1;
      });
    });

    // Small object labels on plinths
    MM.exhibits.forEach((e) => {
      T('label_' + e.id, 384, 112, (c, w, h) => {
        const dark = rooms[e.room].id === 'g5';
        c.fillStyle = dark ? '#e9eef0' : '#161616';
        c.font = font(700, 26);
        let t = e.title; while (c.measureText(t).width > w - 32) t = t.slice(0, -2);
        if (t !== e.title) t = t.trim() + '…';
        c.fillText(t, 16, 44);
        c.font = font(500, 22); c.globalAlpha = 0.7; c.fillText(e.year, 16, 80); c.globalAlpha = 1;
      });
    });

    // ---- objects ----
    T('slip', 256, 160, (c, w, h) => {
      c.fillStyle = '#f6f4ef'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#7a8fc4'; c.lineWidth = 1;
      for (let y = 40; y < h; y += 18) { c.beginPath(); c.moveTo(10, y); c.lineTo(w - 10, y); c.stroke(); }
      c.fillStyle = '#5b6fb0'; c.font = font(700, 14); c.fillText('SALES SLIP · EXAMPLE', 12, 24);
      c.fillStyle = '#3a3f8f'; c.font = font(700, 20, MONO); c.fillText('4000 1234 5678 9010', 14, 72);
      c.font = font(700, 14, MONO); c.fillText('A. N. EXAMPLE   12/80', 14, 96);
      c.fillStyle = '#5b6fb0'; c.font = font(500, 12); c.fillText('AMOUNT  ______   SIGNATURE ____________', 12, 140);
    });
    T('embosscard', 256, 160, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2a4a8f'); g.addColorStop(1, '#16285a');
      c.fillStyle = g; rr(c, 0, 0, w, h, 14); c.fill();
      c.fillStyle = '#f0c24b'; c.fillRect(0, 34, w, 22);
      c.fillStyle = '#fff'; c.font = font(800, 18); c.fillText('BANK CARD', 14, 26);
      c.font = font(700, 20, MONO); c.fillText('4000 1234 5678 9010', 14, 104);
      c.font = font(600, 13); c.fillText('EXAMPLE ONLY', 14, 140);
    });
    T('tv', 256, 192, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7);
      g.addColorStop(0, '#173a20'); g.addColorStop(1, '#050d07'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#7dff9a'; c.font = font(700, 18, MONO);
      ['TELESHOPPING', '', '> 1 x GROCERIES', '> SEND ORDER? Y', '', '(example)'].forEach((t, i) => c.fillText(t, 18, 34 + i * 24));
      c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 2);
    });
    T('minitel', 256, 192, (c, w, h) => {
      c.fillStyle = '#0a0a0c'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e8e8e8'; c.font = font(700, 17, MONO);
      c.fillText('BANK ACCOUNT', 18, 34);
      c.fillStyle = '#58c9ff'; c.fillRect(18, 44, w - 36, 3);
      c.fillStyle = '#e8e8e8';
      ['Balance  1,234.00', 'Last  -  45.00', '', 'Example only', '[SEND]  [NEXT]'].forEach((t, i) => c.fillText(t, 18, 76 + i * 24));
    });
    T('keys', 256, 96, (c, w, h) => {
      c.fillStyle = '#3a3936'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d8d3c6';
      for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) c.fillRect(6 + k * 19 + (r % 2) * 6, 8 + r * 22, 15, 17);
    });
    T('chipcard', 512, 320, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1d6b5a'); g.addColorStop(1, '#0c3a40');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(w * 0.9, h * 1.1, 60 + i * 34, 0, 7); c.lineWidth = 10; c.strokeStyle = 'rgba(255,255,255,.05)'; c.stroke(); }
      chip(c, 56, 110, 92, 70);
      c.fillStyle = '#fff'; c.font = font(800, 30); c.fillText('BANK CARD', 52, 64);
      c.font = font(600, 30, MONO); c.fillText('4000 1234 5678 9010', 52, 238);
      c.font = font(600, 17); c.fillText('EXAMPLE · NOT A REAL CARD', 52, 280);
    });
    T('browser', 256, 192, (c, w, h) => {
      c.fillStyle = '#008080'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#c0c0c0'; c.fillRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#000080'; c.fillRect(13, 13, w - 26, 16);
      c.fillStyle = '#fff'; c.font = font(700, 11); c.fillText('Shop (example) - Secure', 18, 25);
      c.fillStyle = '#fff'; c.fillRect(16, 34, w - 32, 16); c.fillStyle = '#000'; c.font = font(500, 11, MONO); c.fillText('https://shop.example', 40, 46);
      // padlock icon in the address bar
      c.fillStyle = '#b8860b'; c.fillRect(21, 40, 12, 8); c.strokeStyle = '#b8860b'; c.lineWidth = 2; c.beginPath(); c.arc(27, 40, 4, Math.PI, 0); c.stroke();
      c.fillStyle = '#fff'; c.fillRect(16, 56, w - 32, h - 72);
      c.fillStyle = '#000'; c.font = font(700, 14); c.fillText('Checkout', 26, 76);
      c.font = font(500, 12); c.fillText('1 x music CD', 26, 96); c.fillText('Card: **** **** **** ****', 26, 114);
      // big padlock
      const x = 186, y = 108;
      c.strokeStyle = '#8a6a10'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, 18, Math.PI, 0); c.stroke();
      c.fillStyle = '#e3b231'; rr(c, x - 28, y, 56, 44, 6); c.fill();
      c.fillStyle = '#5a4510'; c.beginPath(); c.arc(x, y + 18, 6, 0, 7); c.fill(); c.fillRect(x - 2.5, y + 18, 5, 14);
      c.fillStyle = '#000'; c.font = font(500, 10); c.fillText('encrypted', 26, 160);
    });
    T('mondexcard', 256, 160, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#d23d3d'); g.addColorStop(1, '#8c1d2e');
      c.fillStyle = g; c.fillRect(0, 0, w, h); chip(c, 26, 56, 46, 36);
      c.fillStyle = '#fff'; c.font = font(800, 19); c.fillText('ELECTRONIC PURSE', 22, 34);
      c.font = font(600, 13); c.fillText('Cash value on a chip · example', 22, 140);
    });
    T('purse', 128, 64, (c, w, h) => {
      c.fillStyle = '#b9c7a1'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f2a14'; c.font = font(700, 26, MONO); c.fillText('20.00', 14, 42);
      c.font = font(600, 10); c.fillText('EXAMPLE', 80, 58);
    });
    T('at', 256, 256, (c, w, h) => {
      c.fillStyle = '#f3efe4'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, 0, 7); c.fill();
      c.fillStyle = '#0f4650'; c.font = font(800, 200); const m = c.measureText('@'); c.fillText('@', (w - m.width) / 2, h * 0.76);
    });
    T('envelope', 256, 160, (c, w, h) => {
      c.fillStyle = '#f7f4ec'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(w / 2, h * 0.55); c.lineTo(w, 0); c.stroke();
      c.fillStyle = '#1a1a1a'; c.font = font(600, 14); c.fillText('To: seller@example.com', 16, 118);
      c.font = font(500, 12); c.fillText('Payment sent · amount is an example', 16, 140);
    });
    T('lockbox', 256, 128, (c, w, h) => {
      c.fillStyle = '#1b2023'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e8e2d2'; c.font = font(700, 17); c.fillText('YOUR CARD STAYS HERE', 18, 48);
      c.font = font(500, 14); c.globalAlpha = 0.7; c.fillText('Only the middleman sees it', 18, 78); c.globalAlpha = 1;
    });
    ['#e94f37', '#3f88c5', '#f6ae2d'].forEach((col, i) => T('album' + i, 128, 128, (c, w, h) => {
      c.fillStyle = col; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(w * (0.3 + i * 0.2), h * 0.55, 34 + i * 6, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(12, 14, 50 + i * 10, 8); c.fillRect(12, 28, 30, 6);
    }));
    T('price', 192, 96, (c, w, h) => {
      c.fillStyle = '#fffdf4'; rr(c, 0, 0, w, h, 10); c.fill();
      c.fillStyle = '#111'; c.font = font(800, 58); c.fillText('99¢', 22, 66);
      c.font = font(600, 13); c.fillText('per song', 128, 64);
    });
    T('vendfront', 256, 384, (c, w, h) => {
      c.fillStyle = '#10161c'; c.fillRect(0, 0, w, h);
      const cols = ['#d6392f', '#f0f0f0', '#3a7bd5', '#f2b01e'];
      for (let r = 0; r < 6; r++) {
        c.fillStyle = '#2a333b'; c.fillRect(10, 30 + r * 56 + 40, w - 20, 5);
        for (let k = 0; k < 5; k++) {
          c.fillStyle = cols[(r + k) % 4]; rr(c, 20 + k * 45, 30 + r * 56, 30, 40, 5); c.fill();
          c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(24 + k * 45, 34 + r * 56, 5, 30);
        }
      }
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    T('paytext', 128, 256, (c, w, h) => {
      c.fillStyle = '#e8e4da'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#111'; c.font = font(800, 18); c.fillText('PAY BY', 18, 34); c.fillText('TEXT', 18, 56);
      c.fillStyle = '#2b3440'; rr(c, 40, 76, 48, 90, 8); c.fill(); c.fillStyle = '#b5d89a'; c.fillRect(46, 84, 36, 30);
      c.fillStyle = '#111'; c.font = font(600, 12); c.fillText('Send a text', 18, 196); c.fillText('message to', 18, 212); c.fillText('buy a drink', 18, 228);
    });
    T('flip', 128, 160, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f6fd8'); g.addColorStop(1, '#0d2f72');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff'; c.font = font(700, 15); c.fillText('WALLET PHONE', 10, 26);
      c.font = font(800, 28); c.fillText('¥1,000', 12, 78);
      c.font = font(500, 12); c.fillText('Touch to pay', 12, 108); c.fillText('example', 12, 140);
    });
    T('reader', 128, 128, (c, w, h) => {
      c.fillStyle = '#1c3d6e'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#7ec8ff'; c.lineWidth = 5;
      for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(w / 2, h / 2, i * 16, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, i * 16, Math.PI - 0.8, Math.PI + 0.8); c.stroke(); }
      c.fillStyle = '#7ec8ff'; c.font = font(800, 22); c.fillText('IC', 50, 72);
    });
    T('sms', 128, 112, (c, w, h) => {
      c.fillStyle = '#9fc08a'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#1b2a12'; c.font = font(700, 12, MONO);
      ['Confirmed.', 'You sent 1,000', 'to MAMA.', 'New balance', '250. (example)'].forEach((t, i) => c.fillText(t, 8, 18 + i * 19));
    });
    T('keypad', 128, 160, (c, w, h) => {
      c.fillStyle = '#2b3440'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#cfd6dd'; c.font = font(700, 18);
      const k = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
      k.forEach((t, i) => { const x = 14 + (i % 3) * 38, y = 8 + Math.floor(i / 3) * 37; rr(c, x, y, 30, 28, 8); c.fill(); });
      c.fillStyle = '#2b3440'; k.forEach((t, i) => c.fillText(t, 23 + (i % 3) * 38, 29 + Math.floor(i / 3) * 37));
    });
    T('tokenphone', 160, 320, (c, w, h) => {
      phoneUI(c, w, h, '#0b0b0d');
      const g = c.createLinearGradient(0, 60, w, 150); g.addColorStop(0, '#3d4b63'); g.addColorStop(1, '#1b2433');
      c.fillStyle = g; rr(c, 14, 50, w - 28, 82, 8); c.fill();
      c.fillStyle = '#fff'; c.font = font(600, 10); c.fillText('YOUR CARD (hidden)', 22, 68); c.font = font(700, 12, MONO); c.fillText('•••• •••• •••• ••••', 22, 118);
      c.fillStyle = '#9ad1ff'; c.font = font(700, 11); c.fillText('SENT TO THE SHOP:', 14, 162);
      c.fillStyle = '#fff'; c.font = font(600, 10); c.fillText('Token (stand-in number)', 14, 182);
      c.font = font(700, 13, MONO); c.fillText('4815 1623 4200 9999', 14, 200);
      c.font = font(600, 10); c.fillText('One-time code', 14, 224); c.font = font(700, 16, MONO); c.fillText('7F3A', 14, 244);
      c.strokeStyle = '#3ddc84'; c.lineWidth = 4; c.beginPath(); c.arc(w / 2, 280, 15, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(w / 2 - 7, 280); c.lineTo(w / 2 - 1, 286); c.lineTo(w / 2 + 8, 274); c.stroke();
      c.fillStyle = '#888'; c.font = font(500, 9); c.fillText('fake numbers', 14, 312);
    });
    T('terminal', 128, 64, (c, w, h) => {
      c.fillStyle = '#c8e6c9'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b3a1d'; c.font = font(800, 18); c.fillText('APPROVED', 14, 30);
      c.font = font(600, 11); c.fillText('card number never seen', 10, 50);
    });
    T('qr', 256, 320, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d9342b'; c.fillRect(0, 0, w, 54); c.fillStyle = '#fff'; c.font = font(800, 26); c.fillText('SCAN TO PAY', 34, 37);
      qr(c, 40, 76, 176, 7);
      c.fillStyle = '#555'; c.font = font(500, 14); c.fillText('Not a real code', 74, 298);
    });
    T('redenv', 128, 192, (c, w, h) => {
      c.fillStyle = '#c8161e'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#9e0e15'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w / 2, 70); c.lineTo(w, 0); c.fill();
      c.strokeStyle = '#f2c14e'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(w / 2, 72, 18, 0, 7); c.fill();
    });
    T('muralPrivate', 1024, 512, (c, w, h) => {
      c.fillStyle = '#f4ede0'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#9f3027'; c.font = font(800, 44); c.fillText('THE PRIVATE ROAD', 48, 76);
      c.fillStyle = '#333'; c.font = font(500, 22); c.fillText('Super apps · Alipay 2004 · WeChat Pay 2013', 48, 112);
      // walled app
      c.strokeStyle = '#9f3027'; c.lineWidth = 10; rr(c, 60, 150, 600, 310, 40); c.stroke();
      c.fillStyle = '#9f3027'; c.font = font(800, 24); c.fillText('ONE COMPANY’S APP', 90, 192);
      const items = [['Chat', 120, 260], ['Shopping', 290, 260], ['Bills', 460, 260], ['You', 160, 390], ['Shop', 500, 390]];
      c.lineWidth = 4; c.strokeStyle = '#333';
      c.beginPath(); c.moveTo(220, 380); c.lineTo(480, 380); c.stroke();
      c.beginPath(); c.moveTo(470, 370); c.lineTo(484, 380); c.lineTo(470, 390); c.fill();
      items.forEach(([t, x, y]) => { c.fillStyle = t === 'You' || t === 'Shop' ? '#222' : '#fff'; rr(c, x - 10, y - 38, 140, 56, 12); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 3; c.stroke();
        c.fillStyle = t === 'You' || t === 'Shop' ? '#fff' : '#222'; c.font = font(700, 24); c.fillText(t, x + 8, y - 2); });
      c.fillStyle = '#333'; c.font = font(600, 20); c.fillText('QR code', 300, 420);
      // outside
      c.fillStyle = '#777'; rr(c, 740, 260, 220, 80, 14); c.fill(); c.fillStyle = '#fff'; c.font = font(700, 22); c.fillText('Another app', 772, 308);
      c.strokeStyle = '#9f3027'; c.lineWidth = 6; c.beginPath(); c.moveTo(670, 300); c.lineTo(730, 300); c.stroke();
      c.beginPath(); c.moveTo(690, 280); c.lineTo(710, 320); c.moveTo(710, 280); c.lineTo(690, 320); c.stroke();
      c.fillStyle = '#333'; c.font = font(500, 20); wrap(c, 'Quick to build. But you stay inside.', 740, 400, 240, 26);
    });
    T('muralPublic', 1024, 512, (c, w, h) => {
      c.fillStyle = '#eef3ee'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#22573f'; c.font = font(800, 44); c.fillText('THE PUBLIC SWITCH', 48, 76);
      c.fillStyle = '#333'; c.font = font(500, 22); c.fillText('Public rails · India UPI 2016 · Brazil Pix 2020', 48, 112);
      const apps = ['App A', 'App B', 'App C', 'App D', 'App E'], banks = ['Bank 1', 'Bank 2', 'Bank 3', 'Bank 4', 'Bank 5'];
      const xs = apps.map((_, i) => 110 + i * 190);
      c.strokeStyle = '#22573f'; c.lineWidth = 4;
      xs.forEach((x) => { c.beginPath(); c.moveTo(x, 196); c.lineTo(512 + (x - 512) * 0.3, 270); c.stroke(); c.beginPath(); c.moveTo(512 + (x - 512) * 0.3, 330); c.lineTo(x, 404); c.stroke(); });
      c.fillStyle = '#22573f'; rr(c, 300, 262, 424, 76, 38); c.fill();
      c.fillStyle = '#fff'; c.font = font(800, 28); const t = 'SHARED SWITCH'; c.fillText(t, 512 - c.measureText(t).width / 2, 310);
      apps.forEach((a, i) => { c.fillStyle = '#fff'; rr(c, xs[i] - 70, 150, 140, 50, 12); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#222'; c.font = font(700, 22); c.fillText(a, xs[i] - c.measureText(a).width / 2, 183); });
      banks.forEach((a, i) => { c.fillStyle = '#222'; rr(c, xs[i] - 70, 400, 140, 50, 12); c.fill(); c.fillStyle = '#fff'; c.font = font(700, 22); c.fillText(a, xs[i] - c.measureText(a).width / 2, 433); });
      c.fillStyle = '#333'; c.font = font(500, 20); c.fillText('Any app can pay any bank account. A switch is a shared hub that passes payments along.', 48, 490);
    });
    T('pix', 160, 320, (c, w, h) => {
      phoneUI(c, w, h, '#0f2a24');
      c.fillStyle = '#5be0b8'; c.font = font(800, 22); c.fillText('Instant pay', 14, 54);
      c.fillStyle = '#fff'; c.font = font(600, 11); c.fillText('Pay to a phone number', 14, 78);
      c.font = font(700, 13, MONO); c.fillText('+00 000 0000', 14, 98); c.font = font(500, 9); c.fillText('(example)', 14, 112);
      qr(c, 34, 132, 92, 11, '#0f2a24', '#ffffff');
      c.fillStyle = '#5be0b8'; rr(c, 14, 268, w - 28, 34, 17); c.fill(); c.fillStyle = '#0f2a24'; c.font = font(800, 14); c.fillText('PAY NOW', 48, 290);
    });
    T('sealenv', 256, 160, (c, w, h) => {
      c.fillStyle = '#efe6d2'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(w / 2, h * 0.55); c.lineTo(w, 0); c.stroke();
      c.fillStyle = '#4a4a4a'; c.font = font(700, 13); c.fillText('BANK SIGNED · CONTENTS UNSEEN', 18, 140);
    });
    T('whitepaper', 256, 340, (c, w, h) => {
      c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#111'; c.font = font(700, 17); c.fillText('Peer-to-peer', 64, 46); c.fillText('electronic cash', 58, 68);
      c.font = font(500, 12); c.fillText('Satoshi Nakamoto · 2008', 60, 92);
      c.fillStyle = '#bbb'; for (let y = 120; y < h - 20; y += 12) c.fillRect(24, y, w - 48 - ((y * 7) % 40), 5);
      c.strokeStyle = '#888'; c.strokeRect(70, 210, 116, 50);
    });
    T('phrase', 256, 200, (c, w, h) => {
      c.fillStyle = '#f5f1e6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#a3261d'; c.font = font(800, 12); c.fillText('RECOVERY PHRASE · EXAMPLE ONLY', 14, 22);
      c.fillStyle = '#222'; c.font = font(600, 15, MONO);
      ['ocean', 'lantern', 'copper', 'meadow', 'violin', 'harbor', 'pencil', 'thunder', 'garden', 'silver', 'rocket', 'maple']
        .forEach((t, i) => c.fillText(`${i + 1}. ${t}`, 14 + (i % 2) * 124, 50 + Math.floor(i / 2) * 24));
    });
    T('hwscreen', 128, 64, (c, w, h) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = font(700, 16); c.fillText('Confirm?', 14, 28);
      c.font = font(500, 12); c.fillText('[ yes ]  [ no ]', 14, 50);
    });
    T('mtgox', 256, 96, (c, w, h) => { c.fillStyle = '#e5e2da'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1b16'; c.font = font(800, 34); c.fillText('MT. GOX', 18, 48); c.fillStyle = '#222'; c.font = font(600, 18); c.fillText('collapsed 2014', 18, 78); });
    T('ftx', 256, 96, (c, w, h) => { c.fillStyle = '#e5e2da'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1b16'; c.font = font(800, 34); c.fillText('FTX', 18, 48); c.fillStyle = '#222'; c.font = font(600, 18); c.fillText('collapsed 2022', 18, 78); });
    const coin = (name, top, mid, bot, c1, c2) => T(name, 256, 256, (c, w, h) => {
      const g = c.createRadialGradient(w * 0.35, h * 0.3, 10, w / 2, h / 2, w / 2); g.addColorStop(0, c1); g.addColorStop(1, c2);
      c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 1, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 16, 0, 7); c.stroke();
      c.fillStyle = '#fff'; c.font = font(700, 20); c.fillText(top, (w - c.measureText(top).width) / 2, 82);
      c.font = font(800, 64); c.fillText(mid, (w - c.measureText(mid).width) / 2, 154);
      c.font = font(700, 18); c.fillText(bot, (w - c.measureText(bot).width) / 2, 192);
    });
    coin('coinStable', 'STABLECOIN', '$1', 'tied to the dollar', '#5fc7a3', '#1d6e58');
    coin('coinSand', 'CBDC', 'B$', 'Sand Dollar', '#7ab6e6', '#1f4f86');
    coin('coinEuro', 'FORECAST', '€?', 'digital euro 2029', '#8fa6ff', '#22358f');
    T('idcard', 512, 320, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f4f7fb'); g.addColorStop(1, '#cfdbea'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#14243c'; c.fillRect(0, 0, w, 56); c.fillStyle = '#fff'; c.font = font(800, 24); c.fillText('DIGITAL IDENTITY WALLET', 24, 37);
      c.fillStyle = '#9fb2cb'; rr(c, 28, 84, 120, 150, 10); c.fill();
      c.fillStyle = '#6d84a6'; c.beginPath(); c.arc(88, 138, 30, 0, 7); c.fill(); c.beginPath(); c.ellipse(88, 222, 50, 36, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#14243c'; c.font = font(600, 16); c.fillText('NAME', 176, 104); c.font = font(700, 24); c.fillText('Example Person', 176, 132);
      c.font = font(600, 16); c.fillText('PROVES', 176, 172); c.font = font(700, 20); c.fillText('who you are', 176, 198);
      fingerprint(c, 420, 232, 58, '#2f5d9b');
      c.font = font(500, 14); c.fillStyle = '#14243c'; c.fillText('Example only', 28, 290);
    });
    T('agentcard', 256, 160, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1a2338'); g.addColorStop(1, '#3a4d7a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      chip(c, 22, 50, 40, 30); c.fillStyle = '#fff'; c.font = font(800, 16); c.fillText('AGENT TOKEN', 20, 32);
      c.font = font(700, 16, MONO); c.fillText('•••• 0000', 20, 118); c.font = font(500, 11); c.fillText('fake · limits set by you', 20, 142);
    });
    T('agentterm', 128, 64, (c, w, h) => {
      c.fillStyle = '#dde7ff'; c.fillRect(0, 0, w, h); c.fillStyle = '#14243c'; c.font = font(800, 15); c.fillText('PAID BY AGENT', 8, 26);
      c.font = font(600, 11); c.fillText('within your limit', 8, 48);
    });
    T('board', 1024, 640, (c, w, h) => {
      c.fillStyle = '#14243c'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff'; c.font = font(800, 40); c.fillText('THE PREDICTION BOARD', 40, 62);
      c.font = font(500, 19); c.globalAlpha = 0.7; c.fillText('Short paraphrases, not exact quotes · checked November 2026', 40, 94); c.globalAlpha = 1;
      const oc = { 'came-true': '#3ddc84', late: '#9ad1ff', partly: '#f2c14e', wrong: '#ff6b5e', pending: '#c9d2e3' };
      MM.forecasts.forEach((f, i) => {
        const y = 150 + i * 60;
        c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(40, y - 36, w - 80, 52);
        c.fillStyle = '#fff'; c.font = font(800, 24); c.fillText(String(f.made), 56, y);
        c.font = font(700, 19); c.fillText(f.who, 140, y - 6);
        c.font = font(500, 16); c.globalAlpha = 0.8;
        let t = f.claim; while (c.measureText(t).width > 560) t = t.slice(0, -2); if (t !== f.claim) t = t.trim() + '…';
        c.fillText(t, 140, y + 14); c.globalAlpha = 1;
        const lab = MM.outcomeLabel[f.outcome].toUpperCase();
        c.font = font(800, 17); const lw = c.measureText(lab).width + 28;
        c.strokeStyle = oc[f.outcome]; c.lineWidth = 3; rr(c, w - 60 - lw, y - 28, lw, 36, 6); c.stroke();
        c.fillStyle = oc[f.outcome]; c.fillText(lab, w - 46 - lw, y - 3);
      });
    });
  };

  // ---------- models ----------
  // Each model is built in a local frame: origin on the floor at the exhibit,
  // +z points toward the visitor, +x is the visitor's right, +y is up.
  const M = (MM.models = {});
  function plinth(b, room, w = 0.9, h = 1.0, d = 0.9) {
    const r = MM.rooms[room];
    b.box(0, h / 2, 0, w, h, d, r.plinth);
    b.box(0, 0.03, 0, w + 0.04, 0.06, d + 0.04, '#2a2a2a');
    return h;
  }
  function label(b, e, y = 0.78, d = 0.452) {
    b.quad(0, y, d, 0, 0, 1, 0.66, 0.19, 'label_' + e.id, '#ffffff', { em: 0.5 });
  }

  M.imprinter = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.save(); b.tr(0, t, 0); b.ry(0.25);
    b.box(0, 0.06, 0, 0.72, 0.12, 0.42, '#7d8288');
    b.box(0, 0.125, 0, 0.6, 0.015, 0.34, '#3d4046');
    b.quad(0, 0.1345, 0.01, 0, 1, 0, 0.42, 0.26, 'embosscard', '#ffffff', { up: [0, 0, -1] });
    b.quad(0.02, 0.137, 0.0, 0, 1, 0, 0.52, 0.32, 'slip', '#ffffff', { up: [0, 0, -1], a: 0.88 });
    b.box(-0.33, 0.16, 0, 0.04, 0.06, 0.42, '#9ea3a9'); b.box(0.33, 0.16, 0, 0.04, 0.06, 0.42, '#9ea3a9');
    b.save(); b.tr(0.12, 0.22, 0); b.rz(Math.PI / 2); b.cyl(0, 0, 0, 0.05, 0.7, 14, '#c3c7cc'); b.restore();
    b.box(0.12, 0.3, 0, 0.08, 0.12, 0.06, '#222'); b.box(0.12, 0.38, 0, 0.3, 0.05, 0.05, '#111');
    b.restore();
  };
  M.teleshop = (b, e) => {
    const t = plinth(b, e.room, 1.2, 1.0, 0.9); label(b, e);
    b.save(); b.tr(-0.12, t, -0.05);
    b.box(0, 0.33, 0, 0.78, 0.62, 0.55, '#5a3d27');
    b.box(0, 0.35, 0.276, 0.62, 0.48, 0.01, '#111');
    b.quad(0, 0.35, 0.283, 0, 0, 1, 0.56, 0.42, 'tv', '#ffffff', { em: 1 });
    b.cyl(0.34, 0.5, 0.25, 0.025, 0.05, 10, '#ccc'); b.box(0, 0.015, 0, 0.7, 0.03, 0.5, '#2b1d12');
    b.restore();
    b.save(); b.tr(0.42, t, 0.18); b.ry(-0.4);
    b.box(0, 0.05, 0, 0.26, 0.1, 0.2, '#d8d2c4'); b.box(0, 0.13, 0, 0.26, 0.05, 0.07, '#222');
    b.box(-0.11, 0.115, 0, 0.06, 0.04, 0.09, '#222'); b.box(0.11, 0.115, 0, 0.06, 0.04, 0.09, '#222');
    b.restore();
  };
  M.minitel = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.save(); b.tr(0, t, 0); b.ry(-0.2);
    b.box(0, 0.06, 0.12, 0.56, 0.08, 0.3, '#cfc6b2');
    b.quad(0, 0.101, 0.13, 0, 1, 0, 0.5, 0.19, 'keys', '#ffffff', { up: [0, 0, -1] });
    b.save(); b.tr(0, 0.34, -0.1); b.rx(-0.22);
    b.box(0, 0, 0, 0.54, 0.46, 0.4, '#d9d1bd');
    b.box(0, 0.0, 0.201, 0.44, 0.34, 0.01, '#1b1b1b');
    b.quad(0, 0.0, 0.208, 0, 0, 1, 0.4, 0.3, 'minitel', '#ffffff', { em: 1 });
    b.restore(); b.restore();
  };
  M.chipcard = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.cyl(0, t + 0.2, 0, 0.012, 0.4, 8, '#888');
    b.dynamic('spin', [0, 0, 0], () => {
      b.save(); b.tr(0, t + 0.6, 0);
      b.box(0, 0, 0, 0.86, 0.54, 0.02, '#123f42');
      b.quad(0, 0, 0.0115, 0, 0, 1, 0.86, 0.54, 'chipcard', '#ffffff', {});
      b.quad(0, 0, -0.0115, 0, 0, -1, 0.86, 0.54, 'chipcard', '#ffffff', {});
      b.restore();
    });
  };
  M.computer = (b, e) => {
    const t = plinth(b, e.room, 1.0, 1.0, 0.95); label(b, e, 0.78, 0.477);
    b.save(); b.tr(0, t, -0.08); b.ry(0.15);
    b.box(0, 0.03, 0.05, 0.62, 0.06, 0.55, '#cfc8b6');
    b.box(0, 0.4, 0.06, 0.62, 0.52, 0.46, '#ddd6c4');
    b.box(0, 0.38, -0.27, 0.44, 0.38, 0.28, '#d3ccb9');
    b.box(0, 0.41, 0.293, 0.52, 0.4, 0.01, '#222');
    b.quad(0, 0.41, 0.3, 0, 0, 1, 0.48, 0.36, 'browser', '#ffffff', { em: 1 });
    b.restore();
    b.box(0, t + 0.02, 0.33, 0.62, 0.04, 0.18, '#d6cfbd');
    b.quad(0, t + 0.0405, 0.33, 0, 1, 0, 0.58, 0.15, 'keys', '#ffffff', { up: [0, 0, -1] });
  };
  M.mondex = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.save(); b.tr(-0.12, t + 0.2, 0); b.ry(0.3); b.rx(-0.35);
    b.box(0, 0, 0, 0.5, 0.32, 0.012, '#8c1d2e'); b.quad(0, 0, 0.0065, 0, 0, 1, 0.5, 0.32, 'mondexcard', '#ffffff', {});
    b.restore();
    b.box(-0.12, t + 0.03, -0.06, 0.3, 0.06, 0.16, '#333');
    b.save(); b.tr(0.26, t, 0.12); b.ry(-0.4);
    b.box(0, 0.05, 0, 0.18, 0.1, 0.3, '#2c2f33'); b.quad(0, 0.1005, -0.05, 0, 1, 0, 0.13, 0.07, 'purse', '#ffffff', { em: 1, up: [0, 0, -1] });
    for (let i = 0; i < 3; i++) b.box(-0.05 + i * 0.05, 0.105, 0.07, 0.035, 0.012, 0.035, '#888');
    b.restore();
  };
  M.paypal = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.save(); b.tr(0.15, t, -0.08);
    b.box(0, 0.14, 0, 0.42, 0.28, 0.32, '#22282c'); b.box(0, 0.285, 0, 0.3, 0.01, 0.03, '#000');
    b.box(0, 0.33, 0, 0.26, 0.1, 0.01, '#2a4a8f');
    b.quad(0, 0.14, 0.161, 0, 0, 1, 0.38, 0.19, 'lockbox', '#ffffff', {});
    b.restore();
    b.save(); b.tr(-0.22, t, 0.12); b.ry(0.35);
    b.cyl(0, 0.22, 0, 0.01, 0.44, 6, '#999');
    b.quad(0, 0.52, 0.0, 0, 0, 1, 0.3, 0.3, 'at', '#ffffff', {});
    b.quad(0, 0.52, -0.002, 0, 0, -1, 0.3, 0.3, 'at', '#ffffff', {});
    b.restore();
    b.save(); b.tr(0.05, t + 0.01, 0.3); b.ry(-0.2);
    b.quad(0, 0.0, 0, 0, 1, 0, 0.34, 0.21, 'envelope', '#ffffff', { up: [0, 0, -1] });
    b.restore();
  };
  M.itunes = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    for (let i = 0; i < 3; i++) {
      b.save(); b.tr(-0.2 + i * 0.2, t, -0.1 + i * 0.05); b.ry(-0.3 + i * 0.3); b.rx(-0.12);
      b.box(0, 0.18, 0, 0.3, 0.3, 0.012, '#111');
      b.quad(0, 0.18, 0.007, 0, 0, 1, 0.3, 0.3, 'album' + i, '#ffffff', {});
      b.restore();
    }
    b.save(); b.tr(0.1, t, 0.3); b.rx(-0.5);
    b.box(0, 0.06, 0, 0.3, 0.15, 0.01, '#fffdf4'); b.quad(0, 0.06, 0.006, 0, 0, 1, 0.3, 0.15, 'price', '#ffffff', {});
    b.restore();
  };
  M.vending = (b, e) => {
    b.box(0, 1.0, 0, 0.9, 2.0, 0.75, '#b3242b');
    b.box(0, 0.03, 0, 0.94, 0.06, 0.79, '#1b1b1b');
    b.quad(-0.1, 1.2, 0.376, 0, 0, 1, 0.56, 1.3, 'vendfront', '#ffffff', { em: 0.9 });
    b.quad(0.3, 1.25, 0.376, 0, 0, 1, 0.22, 0.44, 'paytext', '#ffffff', { em: 0.6 });
    b.box(-0.1, 0.32, 0.37, 0.56, 0.2, 0.04, '#1b1b1b');
    b.box(0, 1.97, 0.0, 0.92, 0.06, 0.77, '#8c1c22');
    b.save(); b.tr(0.62, 0, 0.3); b.box(0, 0.5, 0, 0.3, 1.0, 0.3, MM.rooms[e.room].plinth); b.quad(0, 0.8, 0.152, 0, 0, 1, 0.28, 0.081, 'label_' + e.id, '#ffffff', { em: 0.5 });
    b.save(); b.tr(0, 1.0, 0); b.rx(-0.6); b.box(0, 0.12, 0, 0.09, 0.24, 0.03, '#2b3440'); b.quad(0, 0.17, 0.016, 0, 0, 1, 0.07, 0.07, 'sms', '#ffffff', { em: 1 }); b.restore();
    b.restore();
  };
  M.walletphone = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    // a small ticket-gate reader
    b.box(0.12, t + 0.13, -0.05, 0.42, 0.26, 0.6, '#9aa3ad');
    b.box(0.12, t + 0.27, -0.05, 0.44, 0.02, 0.62, '#6f7882');
    b.quad(0.12, t + 0.281, 0.05, 0, 1, 0, 0.22, 0.22, 'reader', '#ffffff', { em: 0.8, up: [0, 0, -1] });
    b.dynamic('bob', [0.12, t + 0.5, 0.05], () => {
      b.save(); b.tr(0.12, t + 0.5, 0.05); b.rx(-0.25);
      b.box(0, -0.12, 0, 0.13, 0.24, 0.035, '#c3c8d2');
      b.save(); b.tr(0, 0, 0); b.rx(0.35); b.box(0, 0.12, -0.01, 0.13, 0.24, 0.03, '#c3c8d2');
      b.quad(0, 0.13, 0.0055, 0, 0, 1, 0.1, 0.13, 'flip', '#ffffff', { em: 1 }); b.restore();
      b.quad(0, -0.13, 0.0185, 0, 0, 1, 0.1, 0.17, 'keypad', '#ffffff', {});
      b.restore();
    });
  };
  M.mpesa = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.save(); b.tr(0, t, 0); b.ry(-0.15);
    b.box(0, 0.03, -0.05, 0.3, 0.06, 0.2, '#444');
    b.save(); b.tr(0, 0.34, -0.05); b.rx(-0.18);
    b.box(0, 0, 0, 0.26, 0.6, 0.07, '#26303b');
    b.box(0, 0.14, 0.036, 0.2, 0.18, 0.002, '#111');
    b.quad(0, 0.14, 0.0375, 0, 0, 1, 0.19, 0.165, 'sms', '#ffffff', { em: 1 });
    b.quad(0, -0.13, 0.0375, 0, 0, 1, 0.2, 0.25, 'keypad', '#ffffff', {});
    b.restore(); b.restore();
  };
  M.token = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.save(); b.tr(-0.1, t, -0.05); b.ry(0.2);
    b.box(0, 0.03, 0, 0.26, 0.06, 0.16, '#555');
    b.save(); b.tr(0, 0.38, 0); b.rx(-0.12);
    b.box(0, 0, 0, 0.34, 0.68, 0.03, '#0d0d10');
    b.quad(0, 0, 0.0155, 0, 0, 1, 0.31, 0.63, 'tokenphone', '#ffffff', { em: 1 });
    b.restore(); b.restore();
    b.save(); b.tr(0.27, t, 0.2); b.ry(-0.5);
    b.box(0, 0.07, 0, 0.16, 0.14, 0.24, '#2b2b2e'); b.quad(0, 0.141, -0.04, 0, 1, 0, 0.12, 0.06, 'terminal', '#ffffff', { em: 1, up: [0, 0, -1] });
    b.restore();
  };
  M.qrcounter = (b, e) => {
    b.box(0, 0.5, 0, 1.5, 1.0, 0.75, '#7c4d2c');
    b.box(0, 1.02, 0, 1.6, 0.04, 0.85, '#3b2414');
    b.box(0, 0.06, 0, 1.52, 0.12, 0.77, '#1d1d1d');
    b.quad(0, 0.72, 0.377, 0, 0, 1, 0.66, 0.19, 'label_' + e.id, '#ffffff', { em: 0.5 });
    b.save(); b.tr(0.25, 1.04, 0.1); b.ry(-0.2); b.rx(-0.25);
    b.box(0, 0.2, 0, 0.32, 0.4, 0.02, '#fff'); b.quad(0, 0.2, 0.011, 0, 0, 1, 0.3, 0.375, 'qr', '#ffffff', { em: 0.3 });
    b.restore();
    b.box(-0.4, 1.12, -0.05, 0.34, 0.16, 0.3, '#2a2a2a'); b.box(-0.4, 1.22, -0.1, 0.24, 0.04, 0.18, '#3a3a3a');
  };
  M.redenv = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    for (let i = 0; i < 3; i++) {
      b.save(); b.tr(-0.18 + i * 0.18, t, -0.05 + i * 0.04); b.ry(-0.4 + i * 0.4); b.rx(-0.15);
      b.box(0, 0.17, 0, 0.2, 0.3, 0.01, '#c8161e'); b.quad(0, 0.17, 0.006, 0, 0, 1, 0.2, 0.3, 'redenv', '#ffffff', {});
      b.restore();
    }
  };
  function mural(b, e, tex, w, h, frame) {
    // local frame: origin on the floor at the wall, +z away from the wall
    b.box(0, 2.6, 0.03, w + 0.2, h + 0.2, 0.06, frame);
    b.quad(0, 2.6, 0.065, 0, 0, 1, w, h, tex, '#ffffff', {});
  }
  M.muralPrivate = (b, e) => mural(b, e, 'muralPrivate', 4.6, 2.3, '#3a1210');
  M.muralPublic = (b, e) => mural(b, e, 'muralPublic', 4.6, 2.3, '#0f2a1f');
  M.board = (b, e) => mural(b, e, 'board', 4.6, 2.875, '#0a1424');
  M.pix = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.save(); b.tr(0, t, -0.05); b.ry(0.15);
    b.box(0, 0.03, 0, 0.26, 0.06, 0.16, '#555');
    b.save(); b.tr(0, 0.38, 0); b.rx(-0.12);
    b.box(0, 0, 0, 0.34, 0.68, 0.03, '#0d0d10'); b.quad(0, 0, 0.0155, 0, 0, 1, 0.31, 0.63, 'pix', '#ffffff', { em: 1 });
    b.restore(); b.restore();
  };
  M.blind = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.save(); b.tr(0, t, 0); b.ry(0.3);
    b.box(0, 0.015, 0, 0.5, 0.03, 0.32, '#e6dcc6');
    b.quad(0, 0.031, 0, 0, 1, 0, 0.5, 0.32, 'sealenv', '#ffffff', { up: [0, 0, -1] });
    b.cyl(0, 0.04, -0.02, 0.06, 0.02, 16, '#8e1b1b');
    b.restore();
  };
  M.whitepaper = (b, e) => {
    const r = MM.rooms[e.room];
    b.box(0, 0.55, -0.05, 0.25, 1.1, 0.25, r.plinth); b.box(0, 0.03, -0.05, 0.6, 0.06, 0.5, '#111');
    b.save(); b.tr(0, 1.15, 0); b.rx(-0.6);
    b.box(0, 0, 0, 0.6, 0.04, 0.48, r.plinth);
    b.quad(0, 0.021, 0, 0, 1, 0, 0.32, 0.42, 'whitepaper', '#ffffff', { up: [0, 0, -1], em: 0.25 });
    b.restore();
    b.quad(0, 0.8, 0.126, 0, 0, 1, 0.24, 0.07, 'label_' + e.id, '#ffffff', { em: 0.5 });
  };
  M.vault = (b, e) => {
    const s = '#40454e', d = '#2f333a';
    b.box(0, 0.9, -0.48, 1.4, 1.8, 0.06, s); b.box(-0.68, 0.9, 0, 0.06, 1.8, 1.0, s); b.box(0.68, 0.9, 0, 0.06, 1.8, 1.0, s);
    b.box(0, 1.77, 0, 1.4, 0.06, 1.0, s); b.box(0, 0.05, 0, 1.4, 0.1, 1.0, d);
    b.box(0, 0.75, -0.05, 1.3, 0.04, 0.85, '#565c66');
    // open door on its hinge
    b.save(); b.tr(0.7, 0, 0.5); b.ry(-1.95);
    b.box(-0.7, 0.9, 0.06, 1.4, 1.76, 0.12, '#4a4f58');
    b.cyl(-0.7, 0.95, 0.14, 0.2, 0.04, 20, '#8b919b'); b.box(-0.7, 0.95, 0.17, 0.36, 0.04, 0.04, '#b0b6bf');
    b.restore();
    // hardware key and paper phrase inside
    b.save(); b.tr(-0.25, 0.77, 0.05); b.ry(0.25);
    b.box(0, 0.025, 0, 0.26, 0.05, 0.1, '#15171a'); b.quad(-0.03, 0.0505, 0, 0, 1, 0, 0.12, 0.06, 'hwscreen', '#ffffff', { em: 1, up: [0, 0, -1] });
    b.restore();
    b.save(); b.tr(0.22, 0.95, -0.2); b.rx(-0.3);
    b.box(0, 0, 0, 0.44, 0.34, 0.01, '#f5f1e6'); b.quad(0, 0, 0.006, 0, 0, 1, 0.44, 0.34, 'phrase', '#ffffff', { em: 0.35 });
    b.restore();
    b.save(); b.tr(-0.95, 0, 0.35); b.box(0, 0.45, 0, 0.18, 0.9, 0.18, MM.rooms[e.room].plinth);
    b.quad(0, 0.75, 0.0915, 0, 0, 1, 0.17, 0.05, 'label_' + e.id, '#ffffff', { em: 0.5 }); b.restore();
  };
  M.exchanges = (b, e) => {
    const r = MM.rooms[e.room];
    b.box(0, 0.25, 0, 1.7, 0.5, 1.1, r.plinth); b.box(0, 0.02, 0, 1.74, 0.04, 1.14, '#111');
    b.quad(0, 0.3, 0.552, 0, 0, 1, 0.66, 0.19, 'label_' + e.id, '#ffffff', { em: 0.5 });
    b.save(); b.tr(-0.38, 0.5, 0); b.ry(0.3); b.rz(0.5);
    b.box(0, 0.25, 0, 0.55, 0.5, 0.5, '#5a5f68'); b.quad(0, 0.25, 0.252, 0, 0, 1, 0.45, 0.17, 'mtgox', '#ffffff', {});
    b.restore();
    b.save(); b.tr(0.42, 0.5, 0.05); b.ry(-0.25); b.rz(-0.95);
    b.box(0, 0.22, 0, 0.5, 0.44, 0.46, '#4b5058'); b.quad(0, 0.22, 0.232, 0, 0, 1, 0.42, 0.16, 'ftx', '#ffffff', {});
    b.restore();
    for (let i = 0; i < 9; i++) b.cyl(-0.6 + ((i * 37) % 12) / 10, 0.51, 0.2 + ((i * 13) % 5) / 14, 0.05, 0.015, 12, '#c9a646');
  };
  function coinOn(b, e, tex, x, phase) {
    b.dynamic('spin', [x, 0, 0], () => {
      b.save(); b.tr(x, 1.36, 0); b.rx(Math.PI / 2);
      b.cyl(0, 0, 0, 0.22, 0.035, 28, '#d8d8d8');
      b.quad(0, 0.0185, 0, 0, 1, 0, 0.44, 0.44, tex, '#ffffff', { up: [0, 0, -1] });
      b.quad(0, -0.0185, 0, 0, -1, 0, 0.44, 0.44, tex, '#ffffff', { up: [0, 0, 1] });
      b.restore();
    }, phase);
  }
  M.dollars = (b, e) => {
    const t = plinth(b, e.room, 1.1); label(b, e);
    b.box(-0.24, t + 0.06, 0, 0.12, 0.12, 0.12, '#888'); b.box(0.24, t + 0.06, 0, 0.12, 0.12, 0.12, '#888');
    coinOn(b, e, 'coinStable', -0.24, 0); coinOn(b, e, 'coinSand', 0.24, 1.6);
  };
  M.euro = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.box(0, t + 0.06, 0, 0.12, 0.12, 0.12, '#c9cfd8');
    coinOn(b, e, 'coinEuro', 0, 0);
  };
  M.idwallet = (b, e) => {
    const t = plinth(b, e.room); label(b, e);
    b.cyl(0, t + 0.18, 0, 0.012, 0.36, 8, '#9aa');
    b.dynamic('sway', [0, 0, 0], () => {
      b.save(); b.tr(0, t + 0.6, 0);
      b.box(0, 0, 0, 0.86, 0.54, 0.02, '#cfdbea');
      b.quad(0, 0, 0.0115, 0, 0, 1, 0.86, 0.54, 'idcard', '#ffffff', { em: 0.25 });
      b.quad(0, 0, -0.0115, 0, 0, -1, 0.86, 0.54, 'idcard', '#ffffff', { em: 0.25 });
      b.restore();
    });
  };
  M.agent = (b, e) => {
    const t = plinth(b, e.room, 1.1); label(b, e);
    b.save(); b.tr(0.28, t, 0.1); b.ry(-0.3);
    b.box(0, 0.08, 0, 0.2, 0.16, 0.3, '#2d3240'); b.quad(0, 0.161, -0.05, 0, 1, 0, 0.16, 0.08, 'agentterm', '#ffffff', { em: 1, up: [0, 0, -1] });
    b.restore();
    // robot forearm and hand
    const W = '#e6e9ee', J = '#4a5160';
    b.save(); b.tr(-0.3, t + 0.42, -0.25); b.ry(0.6); b.rx(0.35);
    b.save(); b.rx(Math.PI / 2); b.cyl(0, -0.2, 0, 0.06, 0.4, 14, W); b.restore();
    b.cyl(0, 0, 0.02, 0.07, 0.05, 14, J);
    b.box(0, 0, 0.13, 0.17, 0.05, 0.16, W);
    for (let i = 0; i < 4; i++) {
      const x = -0.06 + i * 0.04;
      b.box(x, 0, 0.245, 0.03, 0.035, 0.07, W); b.box(x, -0.012, 0.29, 0.032, 0.03, 0.02, J);
      b.save(); b.tr(x, -0.01, 0.3); b.rx(0.6); b.box(0, 0, 0.03, 0.028, 0.03, 0.06, W); b.restore();
    }
    b.save(); b.tr(0.1, -0.02, 0.12); b.ry(-0.7); b.box(0, 0, 0.05, 0.035, 0.035, 0.1, W); b.box(0, 0, 0.11, 0.032, 0.03, 0.04, J); b.restore();
    // card held in the fingers
    b.save(); b.tr(0.0, -0.045, 0.34); b.rx(0.35);
    b.box(0, 0, 0.05, 0.2, 0.004, 0.13, '#1a2338'); b.quad(0, 0.0025, 0.05, 0, 1, 0, 0.2, 0.13, 'agentcard', '#ffffff', { up: [0, 0, -1] });
    b.quad(0, -0.0025, 0.05, 0, -1, 0, 0.2, 0.13, 'agentcard', '#ffffff', { up: [0, 0, 1] });
    b.restore();
    b.restore();
  };
  // The leather wallet in the entrance hall (decor, no label)
  M.leather = (b) => {
    b.box(0, 0.5, 0, 0.9, 1.0, 0.9, '#f1efeb'); b.box(0, 0.03, 0, 0.94, 0.06, 0.94, '#2a2a2a');
    b.save(); b.tr(0, 1.0, 0); b.ry(0.4);
    b.box(0, 0.03, 0, 0.44, 0.06, 0.3, '#6b3b1f'); b.box(0, 0.075, -0.02, 0.44, 0.03, 0.26, '#5a3018');
    b.box(0.02, 0.1, -0.06, 0.3, 0.02, 0.05, '#e9e0cf'); b.box(-0.05, 0.11, -0.08, 0.32, 0.02, 0.04, '#7ab07a');
    b.restore();
  };
})();
