// Tuinen die met de hand zijn ingetekend: je loopt over de oprit en over het pad naar de deur, en een muurtje of hek houdt je
// tegen. De maten zijn die van bouw/voortuin.py: meters langs de erfgrens, en meters het erf op.
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';

const M = dorp();

/** hoek en richting van een tuin; geeft hoe vaak je op lijnen het erf op ergens tegenaan loopt */
function tuin([x, y], [c, s]) {
  const dicht = (l, d) => !!M.vast(x + c * l + s * d, -(y + s * l - c * d)),
    raak = (a, b, n = 60) => {
      let r = 0;
      for (let i = 0; i <= n; i++) r += dicht(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
      return r;
    };
  return {
    raak,
    /** op hoeveel plekken tussen van en tot je er langs de straat door kunt; een mens is een halve meter breed */
    gaten: (van, tot, d = 0.8) => {
      let n = 0;
      for (let l = van; l < tot; l += 0.4) n += ![-0.2, 0, 0.2].some((b) => raak([l + b, -0.6], [l + b, d]) > 0);
      return n;
    },
  };
}
const bungalow = tuin([-1278.9, 191.2], [0.364, 0.931]),
  houthuis = tuin([-571.9, -334.55], [0.95, -0.313]),
  steenhuis = houthuis, // zelfde nulpunt, langs 14 tot 29
  u = {
    bungalow: {
      oprit: bungalow.raak([3.5, -1], [2.2, 23]),
      pad: bungalow.raak([3.5, 10.4], [9.4, 10.4]),
      gaten: bungalow.gaten(7.6, 27),
    },
    houthuis: {
      oprit: houthuis.raak([11.8, -1], [11.7, 19]), // langs de auto die er staat
      pad: houthuis.raak([7, -0.8], [6.6, 6.8]),
      gaten: houthuis.gaten(-5.8, 6) + houthuis.gaten(8.2, 10.8),
    },
    steenhuis: {
      oprit: steenhuis.raak([15.6, -1], [15.6, 13]), // tot achter in de carport
      pad: steenhuis.raak([16.4, 5], [16.6, 13]),
      gaten: steenhuis.raak([13.4, 9.6], [14.8, 9.6]) > 0 ? 0 : 1, // het muurtje langs de carport
    },
  };
console.log(JSON.stringify(u));
for (const [naam, t] of Object.entries(u)) {
  assert.equal(t.oprit, 0, `${naam}: de oprit is niet vrij`);
  assert.equal(t.pad, 0, `${naam}: het pad naar de deur is niet vrij`);
  assert.equal(t.gaten, 0, `${naam}: er zit een gat in het muurtje of hek`);
}
console.log('goed');
