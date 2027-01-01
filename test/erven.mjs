// Auto's bij de huizen van de andere dorpen, de heggen van Hollandsche Rading en de sloten rond Maartensdijk. Zie bouw/erven.py.
//   node test/erven.mjs          de controles
//   node test/erven.mjs beeld    ook beelden in werk/erven_*.jpg
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { browser, luister, server, WERK, WORTEL } from './gereedschap.mjs';

const lijst = JSON.parse(fs.readFileSync(path.join(WORTEL, 'public/data/erven.json'))).vakken,
  per = (l, n) => Array.from({ length: l.length / n }, (_, i) => l.slice(i * n, i * n + n)),
  autos = lijst.flatMap((v) => per(v.auto, 4).map(([x, y, r, k]) => ({ x: x / 10, z: -y / 10, r, k, dorp: v.dorp })));
for (const d of ['kern', 'rading', 'bilt'])
  assert.ok(autos.filter((a) => a.dorp === d).length > 30, 'geen auto in ' + d);
for (const [i, a] of autos.entries()) {
  assert.ok((a.k & 7) < 8 && a.k >> 3 < 12, 'vreemde auto');
  for (const c of autos.slice(i + 1)) assert.ok(Math.hypot(a.x - c.x, a.z - c.z) > 2.4, 'in elkaar ' + a.x + ',' + a.z);
}

const PLEKKEN = {
  rading: [-520, -1640],
  westbroek: [-4060, 880],
  groenekan: [-2900, 3650],
  bilthoven: [768, 3840],
};
const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 1280, height: 720 } });
let fouten = 0;
p.on('pageerror', (e) => (fouten++, console.error(e.message)));
luister(p);
await p.goto(`${s.url}test.html?k=${process.env.K || 'midden'}&b=1280&h=720&x=-520&z=-1640&veld=0&balen=0&stal=0`);
await p.evaluate(async () => {
  await window.klaar;
  await M.laadRest?.();
});
for (const [naam, [x, z]] of Object.entries(PLEKKEN)) {
  const bij = autos.filter((a) => Math.hypot(a.x - x, a.z - z) < 240);
  const r = await p.evaluate(
    async ([x, z, bij]) => {
      M.cam.position.set(x, 2, z);
      const klaar = await M.rondom(x, z),
        B = M.buiten,
        mis = [];
      for (const a of bij) {
        // de auto zelf is vast, en er ligt geen weg, water of huis onder; in Bilthoven mag een parkeervak wel
        if (!B.op(a.x, a.z)?.vast(a.x, a.z)) mis.push(['los', a.x, a.z]);
        if (B.op(a.x, a.z)?.soort(a.x, a.z) > (a.dorp === 'bilt' ? 1 : 0)) mis.push(['op', a.x, a.z]);
      }
      const staan = new Set(M.D.alle('auto').map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)));
      return {
        klaar,
        mis,
        n: bij.length,
        weg: bij.filter((a) => !staan.has(a.x.toFixed(1) + ',' + a.z.toFixed(1))).length,
      };
    },
    [x, z, bij],
  );
  console.log(naam, JSON.stringify(r));
  assert.ok(r.klaar, naam + ' laadt niet');
  assert.ok(r.n > 3, 'te weinig auto’s bij ' + naam);
  assert.deepEqual(r.mis, []);
  assert.equal(r.weg, 0);
}
const heg = await p.evaluate(async () => {
  await M.rondom(-520, -1640);
  return { vorm: M.erven.g.children.length, blad: [...M.G.hg.values()].flat().length };
});
console.log(JSON.stringify(heg));
assert.ok(heg.vorm > 4, 'de heggen staan er niet');

if (process.argv[2] === 'beeld') {
  // een auto uitkiezen en er schuin voor gaan staan, waar niets in de weg staat
  const beelden = Object.entries(PLEKKEN).map(([naam, [x, z]]) => [naam, x, z]);
  for (const [naam, x, z] of beelden) {
    const url = await p.evaluate(
      async ([x, z, L]) => {
        await M.rondom(x, z);
        const B = M.buiten,
          vrij = (u, v) => !B.op(u, v)?.vast(u, v),
          kies = [];
        for (const a of L)
          for (let h = 0; h < 16; h++) {
            const c = Math.cos((h * Math.PI) / 8),
              s_ = Math.sin((h * Math.PI) / 8);
            let d = 0;
            while (d < 22 && (d < 3.5 || vrij(a.x + c * d, a.z + s_ * d))) d += 0.5;
            if (d < 9) continue;
            const e = Math.min(d - 1, 13),
              q = [a.x + c * e, a.z + s_ * e];
            const om = L.filter((o) => {
              const u = o.x - q[0],
                v = o.z - q[1],
                l = Math.hypot(u, v);
              return l < 70 && (-u * c - v * s_) / l > 0.8;
            }).length;
            kies.push([
              om + (B.op(...q).soort(...q) === 1 ? 1.5 : 0) - Math.hypot(a.x - x, a.z - z) / 150,
              q,
              Math.atan2(c, s_),
            ]);
          }
        kies.sort((a, b) => b[0] - a[0]);
        const [, q, k] = kies[0];
        const u = straatbeeld(() => [q[0], q[1], k, -0.06, 1.75], 14);
        return [document.getElementById('doek').toDataURL('image/jpeg', 0.92), u.tri];
      },
      [x, z, autos.filter((a) => Math.hypot(a.x - x, a.z - z) < 200)],
    );
    fs.writeFileSync(path.join(WERK, `erven_${naam}.jpg`), Buffer.from(url[0].split(',')[1], 'base64'));
    console.log(naam, 'driehoeken', url[1]);
    assert.ok(url[1] < 450000 || process.env.K === 'hoog', 'Te veel driehoeken bij ' + naam);
  }
}
await b.close();
s.stop();
assert.equal(fouten, 0);
console.log('goed');
