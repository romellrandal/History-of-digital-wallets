# Digital Wallets - how we got here

Six ways to learn 50 years of digital wallets (1976 to 2026), made for a general audience. The home page lets readers pick one.

## The long read (`story/`)

As you scroll, a cloud of dots changes shape: a leather wallet, a card, a browser padlock, a phone, a QR code, a crypto key, and a fingerprint. Each act explains one big idea. Each act also has a small "lab" you can try.

| Act | Years | Big idea | Lab |
|---|---|---|---|
| 1. Money becomes data | 1976-1993 | A payment is a message | Follow one card payment, 1976 vs today |
| 2. The web needs a wallet | 1994-2006 | A wallet can be a trusted middleman | Pay a stranger in 1999 |
| 3. The phone becomes the wallet | 2004-2014 | Tokens and leapfrogging | Send money with M-Pesa; X-ray a phone tap |
| 4. Two roads | 2004-2020 | Private roads vs public rails | Who owns the road? |
| 5. Money without banks | 1982-2025 | Not your keys, not your coins | Who holds the keys? |
| 6. The wallet becomes you | 2024-2030 | Identity wallets and AI agents | Grade the predictions |

The page ends with "What's still in your wallet?" and a list of all records.

## Files

- `index.html`: the home page. Readers pick one of six ways to learn.
- `explore/`: the Wallet Histomap, a 3D spiral that shows every record.
- `designs/museum/`, `designs/coffee/`, `designs/stories/`, `designs/tree/`: four hands-on designs.
- `story/`: the long read, The Disappearing Wallet (`index.html`, `story.css`, `story.js`).
- `data.js`: all records and forecasts, with source links. Every page shares this file.
- `designs/index.html`: the old hub address. It sends readers to the home page.

## Run it

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

There are no libraries and no build step. To publish the site, turn on GitHub Pages for this branch.
