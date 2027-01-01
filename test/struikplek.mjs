// Staan de struiken naast het pad? Leest de kant-en-klare wereld, zonder browser. Een struik die midden op straat, stoep of een
// tuinpad staat, verstopt de voordeur en je loopt er dwars doorheen; bouw/struiksnoei.py zet hem opzij.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const lees = (n) => readFileSync(new URL('../public/data/' + n, import.meta.url)),
  bin = (n) => {
    const b = lees(n);
    return b[0] === 31 && b[1] === 139 ? gunzipSync(b) : b;
  };
const { dingen, rand } = JSON.parse(lees('dorp.json')),
  ding = bin('ding.bin'),
  grond = bin('grond.bin');
const [x0, y0, x1, y1] = rand,
  BREED = Math.round((x1 - x0) * 2); // twee vakjes per meter
const VERHARD = 1;
const binnen = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
const hard = (x, y) => grond[Math.floor((y - y0) * 2) * BREED + Math.floor((x - x0) * 2)] === VERHARD;
const [o, n, schaal] = dingen.struik;
let midden = 0,
  hoog = 0;
for (let i = 0; i < n; i++) {
  const p = o + i * 8,
    x = ding.readInt16LE(p) * 0.05,
    y = ding.readInt16LE(p + 2) * 0.05,
    h = ding[p + 5] / schaal;
  if (h < 0.9 || !binnen(x, y)) continue;
  hoog++;
  if (hard(x, y)) midden++;
}
console.log(hoog, 'hoge struiken,', midden, 'midden op de stenen');
assert.ok(n > 70000, 'er zijn struiken kwijtgeraakt');
// het raster is grof, dus een struik vlak langs de rand telt soms mee; vóór het snoeien waren het er 261
assert.ok(midden < 120, midden + ' hoge struiken staan midden op de stenen');
