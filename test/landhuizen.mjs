// De landhuizen Eyckenstein en Rustenhoven: kloppen de blokken, loop je van de Dorpsweg naar beide voordeuren en de veranda, houden
// muren, zuilen en hekken je tegen, en blijft het beeld onder de grens. Met `beeld` erachter komen er plaatjes in werk/landhuis_*.jpg.
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { LAND, NOORD, Vlakte, WEST } from '../src/buiten.js';
import { landhuizen } from '../src/landhuis.js';
import { dorp, json } from './dorp.mjs';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { GRENS } from './zwaar.mjs';

// ---- het land en de treden, zonder beeld ----
const M = dorp(),
  grond = await M.L.bin('buiten_grond.bin'),
  stof = new Uint8Array(await M.L.bin('buiten_soort.bin')),
  land = new Vlakte(WEST, NOORD, LAND, grond, new Uint8Array(1024 * 1024), stof),
  { delen } = json('landhuis.json'),
  blokken = [];
M.buiten = land;
M.L.bin = async (n, d) => {
  assert.deepEqual([n, d], ['landhuis.bin', delen]);
  return d;
};
M.blok = (b) => blokken.push(b);
M.landhuis = await landhuizen(M);
assert.equal(blokken.length, 4, 'niet alle blokken zijn geladen');

// maten uit bouw/landgoed.py: u langs de voorgevel, v van de weg af
const stelsel = (x, y, c, s) => (u, v) => [x + c * u - s * v, y + s * u + c * v],
  eyck = stelsel(908.77, 231.33, 0.9563, -0.2924),
  rust = stelsel(737.75, 229.92, 0.9613, -0.2756),
  koets = stelsel(711.27, 233.76, 0.9659, -0.2588),
  STAP = 0.25,
  dicht = ([x, y]) => {
    for (const [a, b] of [
      [0, 0],
      [0.28, 0],
      [-0.28, 0],
      [0, 0.28],
      [0, -0.28],
    ])
      if (M.vast(x + a, -(y + b))) return true;
    return false;
  };

/** alle plekken waar je vanaf hier lopend kunt komen, als x,y in kwart meters; je klimt niet hoger dan een traptrede */
function bereik([x0, y0], [w, z, o, n]) {
  const k = (i, j) => i * 100000 + j,
    begin = [Math.round(x0 / STAP), Math.round(y0 / STAP)],
    gezien = new Map([[k(...begin), 0]]),
    rij = [begin];
  assert.ok(!dicht([x0, y0]), `de weg bij ${x0}, ${y0} is dicht`);
  for (let t = 0; t < rij.length; t++) {
    const [i, j] = rij[t],
      h = M.ophoging(i * STAP, -j * STAP, 0);
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const p = [(i + a) * STAP, (j + b) * STAP];
      if (gezien.has(k(i + a, j + b)) || p[0] < w || p[0] > o || p[1] < z || p[1] > n || dicht(p)) continue;
      if (Math.abs(M.ophoging(p[0], -p[1], 0) - h) > 0.24) continue;
      gezien.set(k(i + a, j + b), gezien.get(k(i, j)) + STAP);
      rij.push([i + a, j + b]);
    }
  }
  /** hoeveel meter je om moet lopen, vergeleken met recht langs x en y; niets als je er niet komt */
  return ([x, y]) => {
    const m = gezien.get(k(Math.round(x / STAP), Math.round(y / STAP)));
    return m === undefined ? m : Math.round(m - Math.abs(x - x0) - Math.abs(y - y0));
  };
}

const oost = bereik([1000, 172], [840, 165, 1035, 275]),
  brug = bereik([729, 184], [690, 180, 775, 262]),
  heen = {
    'voordeur Eyckenstein': [oost, eyck(2.9, -8.2), 3],
    'achter Eyckenstein': [oost, eyck(3, 14), 3],
    'de dam aan de westkant': [oost, [866, 211.5], 3],
    'voordeur Rustenhoven': [brug, rust(0.72, -14.9), 6],
    'zijdeur Rustenhoven': [brug, rust(-6.6, -1.4), 6],
    'de veranda': [brug, rust(0.8, 13), 20],
    'de poort van het koetshuis': [brug, koets(0.4, -1.2), 6],
  };
for (const [naam, [kaart, plek, hooguit]] of Object.entries(heen)) {
  const m = kaart(plek);
  console.log(`${naam}: ${m === undefined ? 'niet te bereiken' : `${m} meter omlopen`}`);
  assert.ok(m !== undefined, `${naam} is niet te bereiken`);
  assert.ok(m <= hooguit, `${naam}: ${m} meter omlopen, er staat iets in de weg`);
}
// binnen kom je niet, en door zuilen, het perk en het hek ook niet
for (const [naam, kaart, plek] of [
  ['Eyckenstein', oost, eyck(3, 0)],
  ['de serre', oost, eyck(-10, -5.5)],
  ['een zuil', oost, eyck(1.55, -10.85)],
  ['Rustenhoven', brug, rust(0, 0)],
  ['de toren', brug, rust(7, -4)],
  ['het koetshuis', brug, koets(4, 4)],
  ['het rozenperk', brug, [732.3, 208.2]],
])
  assert.equal(kaart(plek), undefined, `je loopt dwars door ${naam} heen`);

// de treden: op het bordes sta je 42 centimeter hoger, op de veranda 30, en nergens ga je met een sprong omhoog
for (const [naam, stelsel, van, tot, hoog] of [
  ['het bordes van Eyckenstein', eyck, [2.9, -13.6], [2.9, -8], 0.42],
  ['de stoep van Rustenhoven', rust, [0.72, -16.5], [0.72, -14.4], 0.33],
  ['de trap van de veranda', rust, [1, 18], [1, 13], 0.3],
  ['de hoek van de veranda', rust, [-5, 18], [-5, 13], 0.3],
  ['de zijkant van de veranda', rust, [10, 14.5], [6, 14.5], 0.3],
  ['de zijdeur van Rustenhoven', rust, [-8, -1.4], [-5.8, -1.4], 0.3],
]) {
  const n = 60,
    h = Array.from({ length: n + 1 }, (_, i) => {
      const [x, y] = stelsel(...van.map((v, k) => v + ((tot[k] - v) * i) / n));
      return M.ophoging(x, -y, 0);
    });
  assert.equal(h[0], 0, `voor ${naam} is de grond te hoog`);
  assert.equal(h[n], hoog, naam);
  const stap = Math.hypot(tot[0] - van[0], tot[1] - van[1]) / n;
  assert.ok(
    h.every((q, i) => !i || (q >= h[i - 1] - 1e-9 && q - h[i - 1] <= stap)),
    `${naam} loopt niet vloeiend op`,
  );
}

// op de lanen ligt grind en staat geen boom
const GRIND = 6,
  bomen = new DataView(await dorp().L.bin('omg_bomen.bin'));
for (const [x, y] of [
  [955, 206.5],
  [905, 213.5],
  [927.5, 240],
  [730.6, 196],
  [737.6, 208.2],
]) {
  assert.equal(land.soort(x, -y), 1, `bij ${x}, ${y} ligt geen laan`);
  assert.equal(land.stof(x, -y) & 7, GRIND, `bij ${x}, ${y} ligt geen grind`);
}
let opLaan = 0;
for (let i = 0; i < bomen.byteLength; i += 8) {
  const x = bomen.getInt16(i, true) / 8,
    y = bomen.getInt16(i + 2, true) / 8;
  if (x > 700 && x < 1035 && y > 178 && y < 262 && land.soort(x, -y) === 1) opLaan++;
}
assert.equal(opLaan, 0, `${opLaan} bomen midden op een laan`);

// ---- in beeld ----
const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 320, height: 180 } }),
  fouten = [];
luister(p);
p.on('pageerror', (e) => fouten.push(String(e)));
await p.goto(`${s.url}test.html?k=midden&b=320&h=180&x=905&z=-201&alles=1`);
await p.evaluate(() => window.klaar);
const plekken = {
  eyckenstein: [905.8, 201.6, 9, 0.1],
  laan: [985, 197, -72, 0.04],
  tuin: [925, 262, 212, 0.08],
  rustenhoven: [730.2, 193.4, 14, 0.09],
  zijkant: [747, 206, -28, 0.12],
  veranda: [748, 254, 206, 0.08],
  koetshuis: [722.5, 218, -34, 0.08],
};
for (const [naam, [x, y, g, h]] of Object.entries(plekken)) {
  const tri = await p.evaluate(
    ([x, y, k, h]) => straatbeeld([x, -y, k, h, 1.68], 3).tri,
    [x, y, (-g * Math.PI) / 180, h],
  );
  console.log(`${naam}: ${tri} driehoeken`);
  assert.ok(tri > 20000 && tri < GRENS, `${naam}: ${tri} driehoeken`);
}
assert.ok(await p.evaluate(() => M.landhuis?.vlakken.length > 0), 'de landhuizen zijn niet geladen');
if (process.argv.includes('beeld')) {
  await p.evaluate(() => (M.kwaliteit('hoog'), M.maat(1280, 720, 1)));
  for (const [naam, [x, y, g, h]] of Object.entries(plekken)) {
    const jpg = await p.evaluate(
      ([x, y, k, h]) => (beeld(x, -y, k, h, 1.7, 24), document.getElementById('doek').toDataURL('image/jpeg', 0.92)),
      [x, y, (-g * Math.PI) / 180, h],
    );
    fs.writeFileSync(path.join(WERK, `landhuis_${naam}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
  }
}
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
