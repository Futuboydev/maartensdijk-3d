// De bungalow aan de Tolakkerweg: je loopt van de stoep over de oprit naar achteren en over het pad naar de deur, en het
// muurtje houdt je tegen. De maten zijn die van bouw/voortuin.py: meters langs de erfgrens, en meters het erf op.
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';

const M = dorp(),
  dicht = (s, d) => !!M.vast(-1278.9 + 0.364 * s + 0.931 * d, -(191.2 + 0.931 * s - 0.364 * d)),
  // langs een lijn: op hoeveel plekken loop je ergens tegenaan
  raak = (a, b, n = 60) => {
    let r = 0;
    for (let i = 0; i <= n; i++) r += dicht(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
    return r;
  },
  u = { oprit: raak([3.5, -1], [2.2, 23]), pad: raak([3.5, 10.4], [9.4, 10.4]), muur: 0 };
// een mens is een halve meter breed
for (let s = 7.6; s < 27; s += 0.4) u.muur += [-0.2, 0, 0.2].some((b) => raak([s + b, -0.6], [s + b, 0.8]) > 0);
console.log(JSON.stringify(u));
assert.equal(u.oprit, 0, 'De oprit is niet vrij');
assert.equal(u.pad, 0, 'Het pad naar de deur is niet vrij');
assert.equal(u.muur, 49, 'Er zit een gat in het muurtje');
console.log('goed');
