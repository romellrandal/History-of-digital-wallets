# Wallet Histomap

A 3D spiral timeline of digital wallets from 1976 to 2026.

- One loop of the spiral is one year. The spiral gets wider over time.
- Each colored tile is one record. The color shows its thread (for example, cards, mobile money, crypto).
- After 2026 the spiral turns into a dashed line. Forecast arcs connect the year a forecast was made to the year it points to.
- The panel lists every record, the forecasts with their outcomes, and the details of the selected record with source links.

## How to use it

- Drag to turn the spiral. Scroll or pinch to zoom.
- Tap a tile or a row in the list to open the record.
- Drag the timeline under the spiral to move to a year.
- Tap a thread chip to show only that thread.

## How it works

There are no libraries and no build step. `app.js` has a small 3D engine. It projects 3D points by hand onto two 2D canvases: one canvas for the spiral and tiles, one for text and markers. All records are in `data.js`.

## Run it

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

To publish it, turn on GitHub Pages for this branch (Settings > Pages).

## Edit the data

Add a record to `records` in `data.js`:

```js
{ y: 2016, m: 4, th: 'rails', key: true, title: 'India launches UPI',
  text: 'Short plain description.', src: [W('Unified_Payments_Interface')] },
```

`m` is the month (1-12), or `null` when you only know the year. `key: true` shows the label in the overview.
