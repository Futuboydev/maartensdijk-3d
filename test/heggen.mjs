// Heeft een heg ook blad op zijn korte uiteinden? Zonder dat zie je daar een kaal blok. Loopt langs plekken uit straatplekken.json.
//   node test/heggen.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browser, luister, server } from './gereedschap.mjs';

const P = JSON.parse(readFileSync(new URL('./straatplekken.json', import.meta.url))),
  s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 640, height: 360 } });
luister(p);
await p.addInitScript(() => localStorage.setItem('md_kw', '"normaal"'));
await p.goto(s.url + '?modus=sandbox');
await p.waitForFunction(() => window.__md?.M?.G?.R, null, { timeout: 90000, polling: 200 });
await p.click('#loop');
await p.waitForTimeout(1500);
let gezien = 0;
for (const naam of ['w47', 'w137', 'u11', 't192']) {
  const q = P[naam];
  await p.evaluate((q) => __md.S.zet(q.x, -q.y, (-q.kijk * Math.PI) / 180), q);
  await p.waitForTimeout(3500);
  const uit = await p.evaluate(() => {
    const { G } = __md.M,
      { a, n } = G.R,
      { cam } = __md.M,
      o = cam.position,
      kx = -cam.matrixWorld.elements[8],
      kz = -cam.matrixWorld.elements[10],
      blad = Array.from({ length: n }, (_, i) => a.subarray(i * 4, i * 4 + 4)),
      kaal = [];
    let vol = 0;
    for (const rij of G.hg.values())
      for (const [x0, z0, x1, z1, h, dk, , , , begin, eind] of rij) {
        const L = Math.hypot(x1 - x0, z1 - z0),
          ux = (x1 - x0) / L,
          uz = (z1 - z0) / L;
        for (const [x, z, k, er] of [
          [x0, z0, -1, begin],
          [x1, z1, 1, eind],
        ]) {
          const weg = ((o.x - x) * ux + (o.z - z) * uz) * k,
            d = Math.hypot(o.x - x, o.z - z),
            // recht voor je: hoe schuin je kijkt, 1 is midden in beeld
            midden = ((x - o.x) * kx + (z - o.z) * kz) / (d * Math.hypot(kx, kz));
          if (!er || L < 0.05 || d > 12 || midden < 0.85 || weg < 0.3) continue;
          const dwars = Math.atan2(uz, ux) + Math.PI / 2,
            op = blad.filter(
              ([bx, bz, r, y]) =>
                Math.abs(Math.sin(r - dwars)) < 0.01 && Math.hypot(bx - x, bz - z) < dk / 2 + 0.05 && y < h,
            ).length;
          if (op < 4) kaal.push([x, z, op]);
          else vol++;
        }
      }
    return { vol, kaal, n };
  });
  console.log(naam, uit.vol, 'uiteinden met blad,', uit.n, 'kaartjes');
  assert.deepEqual(uit.kaal, [], naam);
  gezien += uit.vol;
}
assert.ok(gezien > 0, 'geen enkele heg gezien');
await b.close();
s.stop();
console.log('goed');
