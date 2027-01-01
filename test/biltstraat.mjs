// De straten van Bilthoven en De Bilt uit de basiskaart: staat alles op een goede plek, kun je overal nog langs, en blijft het
// beeld licht genoeg. Zie bouw/biltstraat.py.
//   node test/biltstraat.mjs          REKEN=1  zonder beeld      beeld  ook foto's in werk/biltstraat_*.png
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { BiltGrond, ASFALT, GRIJS, KLINKER, PAD, STOEP } from '../src/biltgrond.js';
import { browser, luister, server, WERK, WORTEL } from './gereedschap.mjs';
import { GRENS } from './zwaar.mjs';

const lees = (n) => fs.readFileSync(path.join(WORTEL, 'public/data', n)),
  land = JSON.parse(lees('bilt/land.json')),
  uit = (n) => Uint8Array.from(gunzipSync(lees(`bilt/${n}.bin`))),
  grond = new BiltGrond(
    land.vakken,
    land.vakken.map(([x, y]) => uit(`${x}_${y}`).buffer),
  ),
  per = (l) => Array.from({ length: l.length / 4 }, (_, i) => l.slice(i * 4, i * 4 + 4)),
  lijst = JSON.parse(lees('erven.json')).vakken.filter((v) => v.dorp === 'bilt'),
  ding = (n) => lijst.flatMap((v) => per(v[n] || []).map(([x, y, r, k]) => ({ x: x / 10, z: -y / 10, r, k })));

const tel = {};
for (const q of grond.vakken) {
  const rand = uit(`${q.x}_${q.y}_rand`);
  assert.equal(rand.length, 2 * q.w * q.h);
  for (let k = 0; k < q.grond.length; k++) {
    const n = q.grond[k];
    if (n >= ASFALT) tel[n & ~1] = (tel[n & ~1] || 0) + 1;
  }
}
console.log('vierkante meters', JSON.stringify(tel));
for (const n of [ASFALT, GRIJS, KLINKER, PAD, STOEP]) assert.ok(tel[n] > 5000, 'te weinig van soort ' + n);
assert.equal(Object.keys(tel).length, 5);

const aantal = {};
for (const [n, minstens] of [
  ['lamp', 4000],
  ['auto', 5000],
  ['bord', 1000],
  ['paaltje', 1000],
  ['bank', 100],
  ['fietsenrek', 50],
  ['speel', 100],
]) {
  const L = ding(n);
  aantal[n] = L.length;
  assert.ok(L.length > minstens, `te weinig van ${n}: ${L.length}`);
  for (const q of L) {
    const c = grond.cel(q.x, q.z);
    assert.ok(
      c && grond.soort(q.x, q.z) !== 3 && grond.soort(q.x, q.z) !== 2,
      `${n} in een huis of in het water ${q.x},${q.z}`,
    );
    if (n !== 'paaltje') assert.ok(grond.vast(q.x, q.z), `${n} waar je doorheen loopt ${q.x},${q.z}`);
  }
}
console.log(JSON.stringify(aantal));

// over het midden van de straat kun je blijven rijden
{
  let dicht = 0,
    n = 0;
  for (const [, , , , , d] of land.wegen) {
    let x = 0,
      y = 0;
    for (let i = 0; i < d.length; i += 2) {
      const [a, b] = [x, y];
      x += d[i] / 10;
      y += d[i + 1] / 10;
      if (!i) continue;
      const l = Math.hypot(x - a, y - b);
      for (let s = 0; s < l; s += 2) {
        const u = a + ((x - a) * s) / l,
          v = -(b + ((y - b) * s) / l);
        if (!grond.heeft(u, v)) continue;
        n++;
        if (grond.cel(u, v) >= ASFALT && grond.vast(u, v)) dicht++;
      }
    }
  }
  console.log(`midden van de straat: ${dicht} van ${n} punten dicht`);
  assert.ok(dicht / n < 0.004, 'er staat te veel midden op straat');
}
if (process.env.REKEN) process.exit(0);

// waar het het drukst is met auto's
const auto = ding('auto'),
  hok = new Map();
for (const a of auto) {
  const k = `${Math.floor(a.x / 150)},${Math.floor(a.z / 150)}`;
  hok.set(k, [...(hok.get(k) || []), a]);
}
const druk = [...hok.values()]
  .sort((a, b) => b.length - a.length)
  .slice(0, 6)
  .map((L) => [L.reduce((s, a) => s + a.x, 0) / L.length, L.reduce((s, a) => s + a.z, 0) / L.length, L.length]);
const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 640, height: 360 } });
let fouten = 0;
p.on('pageerror', (e) => (fouten++, console.error(e.message)));
luister(p);
await p.goto(`${s.url}test.html?k=midden&b=640&h=360&x=600&z=2900&veld=0&balen=0&stal=0`);
await p.evaluate(async () => {
  await window.klaar;
  await M.laadRest?.();
});
for (const [x, z, n] of druk) {
  const r = await p.evaluate(
    async ([x, z]) => {
      const klaar = await M.rondom(x, z),
        L = [0, 1.57, 3.14, 4.71].map((k) => beeld(x, z, k, -0.05, 1.7, 3).tri);
      beeld(x, z, 0.6, -0.5, 45, 3);
      return { klaar, meest: Math.max(...L), hoog: M.R.info.render.triangles };
    },
    [x, z],
  );
  console.log(Math.round(x), Math.round(z), n, 'auto’s', JSON.stringify(r));
  assert.ok(r.klaar);
  assert.ok(Math.max(r.meest, r.hoog) <= GRENS, 'te veel driehoeken');
  if (process.argv[2] === 'beeld') await p.screenshot({ path: path.join(WERK, `biltstraat_${Math.round(x)}.png`) });
}
// uit de lucht zie je beide dorpen tegelijk: ver weg staat er per rij huizen een eenvoudig blok
const lucht = await p.evaluate(async () => {
  await M.bilt.laad();
  for (const q of M.bilt.grond.vakken) await M.bilt.vul(q);
  const L = [];
  for (const [x, z] of [
    [654, 4287],
    [-300, 5300],
  ])
    for (const h of [60, 120, 250, 450])
      for (const k of [0, 3.14]) {
        // de bomen schikken in hooguit een seconde in, zie driehoeken.mjs
        M.laatst[0] = 1e9;
        for (let i = 0; i < 60; i++) {
          M.teken(x, h, z, k, -0.4, 0.03);
          if (i >= 45) L.push(M.R.info.render.triangles);
        }
      }
  return Math.max(...L);
});
console.log('uit de lucht hooguit', lucht);
assert.ok(lucht <= GRENS, 'te veel driehoeken uit de lucht');
// de bestanden met de randen komen alleen dichtbij, en gaan weer weg
const randen = (x, z) =>
  p.evaluate(
    async ([x, z]) => {
      for (let i = 0; i < 100; i++) {
        M.bilt.tik({ x, z, y: 2 }, 500);
        if (i > 20 && !M.bilt.grond.vakken.some((q) => q.randBezig)) break;
        await new Promise((r) => setTimeout(r, 50));
      }
      return M.bilt.grond.vakken.filter((q) => q.rand).length;
    },
    [x, z],
  );
const dicht = await randen(1000, 3000),
  ver = await randen(-20, 6);
console.log('vakken met randen dichtbij', dicht, 'en in Maartensdijk', ver);
assert.ok(dicht > 0 && dicht < 5);
assert.equal(ver, 0);
assert.equal(fouten, 0);
await b.close();
s.stop();
console.log('goed');
