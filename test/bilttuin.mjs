// De tuinen in Bilthoven en De Bilt: staan heggen en schuttingen niet op straat of in een huis, en kun je elk huis nog bereiken?
// Zie bouw/bilttuin.py.
//   node test/bilttuin.mjs          REKEN=1  alleen het rekenwerk
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { ASFALT, BiltGrond, HUIS, STAM } from '../src/biltgrond.js';
import { browser, server, WORTEL } from './gereedschap.mjs';

const lees = (n) => Uint8Array.from(gunzipSync(fs.readFileSync(path.join(WORTEL, 'public/data/bilt', n)))).buffer,
  land = JSON.parse(fs.readFileSync(path.join(WORTEL, 'public/data/bilt/land.json'))),
  grond = new BiltGrond(
    land.vakken,
    land.vakken.map(([x, y]) => lees(`${x}_${y}.bin`)),
  );
let heggen = 0,
  punten = 0,
  straat = 0,
  huis = 0,
  open = 0;
for (const [x, y] of land.vakken) {
  const H = new Int16Array(lees(`${x}_${y}_heg.bin`));
  assert.equal(H.length % 6, 0);
  heggen += H.length / 6;
  for (let i = 0; i < H.length; i += 6) {
    const [a, b, c, d] = [0, 1, 2, 3].map((k) => H[i + k] / 10 + (k & 1 ? y : x)),
      l = Math.hypot(c - a, d - b);
    for (let s = 0.6; s < l - 0.5; s += 0.5) {
      const n = grond.cel(a + ((c - a) * s) / l, -(b + ((d - b) * s) / l));
      punten++;
      if (n >= ASFALT && !(n & 1)) straat++;
      if (n >= HUIS && n < ASFALT) huis++;
      if (n !== STAM && !(n >= ASFALT && n & 1)) open++;
    }
  }
}
console.log(
  `${heggen} heggen, ${punten} punten: ${straat} op straat, ${huis} in een huis, ${open} waar je doorheen loopt`,
);
assert.ok(heggen > 15000);
assert.ok((straat + huis) / punten < 0.005, 'een heg op een verkeerde plek');
assert.ok(open / punten < 0.02, 'je loopt door een heg heen');

// vanaf de straat kun je bij vrijwel elk huis komen
let huizen = 0,
  bereikt = 0;
for (const q of grond.vakken) {
  const { w, h, grond: a } = q,
    gezien = new Uint8Array(w * h),
    rij = [];
  const vrij = (k) => a[k] !== 0 && a[k] !== 16 && a[k] !== STAM && !(a[k] >= HUIS && (a[k] < ASFALT || a[k] & 1));
  for (let k = 0; k < w * h; k++) if (a[k] >= ASFALT && !(a[k] & 1)) (rij.push(k), (gezien[k] = 1));
  for (let n = 0; n < rij.length; n++) {
    const k = rij[n],
      i = k % w;
    for (const m of [i ? k - 1 : -1, i < w - 1 ? k + 1 : -1, k - w, k + w])
      if (m >= 0 && m < w * h && !gezien[m] && vrij(m)) ((gezien[m] = 1), rij.push(m));
  }
  const al = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) {
    if (al[k] || !(a[k] >= HUIS + 5 && a[k] < ASFALT)) continue;
    const stuk = [k];
    let bij = false;
    al[k] = 1;
    for (let n = 0; n < stuk.length; n++)
      for (const m of [stuk[n] - 1, stuk[n] + 1, stuk[n] - w, stuk[n] + w]) {
        if (m < 0 || m >= w * h) continue;
        if (gezien[m]) bij = true;
        else if (!al[m] && a[m] >= HUIS + 5 && a[m] < ASFALT) ((al[m] = 1), stuk.push(m));
      }
    if (stuk.length < 30) continue;
    huizen++;
    if (bij) bereikt++;
  }
}
console.log(`${bereikt} van ${huizen} blokken huizen bereikbaar vanaf de straat`);
assert.ok(bereikt / huizen > 0.985, 'te veel huizen zitten op slot');
// op de tuinen ligt bestrating: paden, opritten en terrassen, en de auto's op een oprit staan daarop
const E = JSON.parse(fs.readFileSync(path.join(WORTEL, 'public/data/erven.json')));
let autos = 0,
  steen = 0;
for (const v of E.vakken.filter((v) => v.dorp === 'bilt'))
  for (let i = 0; i < v.auto.length; i += 4) {
    autos++;
    const n = grond.cel(v.auto[i] / 10, -v.auto[i + 1] / 10);
    if (n >= ASFALT) steen++;
  }
console.log(steen, 'van', autos, 'auto’s staan op steen');
assert.ok(autos > 11000 && steen / autos > 0.75);
if (process.env.REKEN) process.exit(0);

// in het spel komen ze pas in de buurt
const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 640, height: 360 } }),
  fouten = [],
  gehaald = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('request', (r) => r.url().includes('_tuin.bin') && gehaald.push(r.url()));
await p.addInitScript(() => {
  window.requestAnimationFrame = () => 0;
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.M.buitenKlaar, null, { polling: 200, timeout: 120000 });
assert.deepEqual(gehaald, []);
const tik = () =>
  p.evaluate(() => {
    const { M } = __md;
    M.bilt.tik({ x: -967, y: 2, z: 5842 }, 2000);
    return M.bilt.g.children.filter((m) => m.visible && m.userData.ver === 380).length;
  });
await p.evaluate(() => __md.M.rondom(-967, 5842));
let zicht = 0;
for (let i = 0; i < 60 && !zicht; i++) {
  zicht = await tik();
  await p.waitForTimeout(250);
}
console.log(zicht, 'stukken tuin in zicht,', gehaald.length, 'bestanden gehaald');
assert.ok(zicht > 0 && gehaald.length < land.vakken.length);
const na = await p.evaluate(() => {
  const { M } = __md;
  M.bilt.tik({ x: -967, y: 900, z: 5842 }, 2000);
  return M.bilt.g.children.filter((m) => m.visible && m.userData.ver === 380).length;
});
assert.equal(na, 0, 'van heel hoog hoef je geen heggen te tekenen');
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
