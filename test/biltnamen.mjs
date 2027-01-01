// De straatnaamborden in Bilthoven en De Bilt: hangt elk bord bij zijn eigen straat en staat de goede naam erop?
// Zie bouw/naamborden.py en namen() in src/erven.js.
//   node test/biltnamen.mjs          beeld  maakt ook een plaatje in werk/test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { browser, server, WERK, WORTEL } from './gereedschap.mjs';

const E = JSON.parse(fs.readFileSync(path.join(WORTEL, 'public/data/erven.json')));
const borden = E.vakken.flatMap((v) =>
  Array.from({ length: (v.naambord?.length || 0) / 4 }, (_, i) => v.naambord.slice(4 * i, 4 * i + 4)),
);
console.log(borden.length, 'borden met', E.namen.length, 'namen');
assert.ok(borden.length > 800 && E.namen.length > 250);
assert.equal(new Set(E.namen).size, E.namen.length);
assert.ok(borden.every((q) => E.namen[q[3] - 2048]));

const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 900, height: 500 } }),
  fouten = [],
  platen = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('request', (r) => r.url().includes('bilt/namen.webp') && platen.push(1));
await p.addInitScript(() => {
  window.requestAnimationFrame = () => 0;
  localStorage.setItem('md_kw', '"midden"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.M.buitenKlaar, null, { polling: 200, timeout: 120000 });
await p.addStyleTag({ content: 'body > :not(canvas) { visibility: hidden }' });
/** kijkt van dichtbij recht op een bord; geeft het stuk beeld met het bord en hoeveel wit erop staat */
const kijk = (x, z, r) =>
  p.evaluate(
    async ([x, z, r]) => {
      const { M } = __md;
      await M.rondom(x, z);
      const a = x + Math.cos(r) * 1.6,
        c = z - Math.sin(r) * 1.6;
      for (let i = 0; i < 12; i++) M.teken(a, 2.3, c, Math.atan2(-(x - a), -(z - c)), 0, 0, { fov: 40 });
      const gl = M.R.getContext(),
        A = new Uint8Array(M.b * M.h * 4);
      gl.readPixels(0, 0, M.b, M.h, gl.RGBA, gl.UNSIGNED_BYTE, A);
      let wit = 0,
        blauw = 0;
      for (let i = 0; i < A.length; i += 4) {
        if (A[i + 2] > 70 && A[i + 2] > A[i] * 1.7 && A[i] < 90) blauw++;
        if (Math.min(A[i], A[i + 1], A[i + 2]) > 170) wit++;
      }
      return [wit / (A.length / 4), blauw / (A.length / 4)].join();
    },
    [x, z, r],
  );
const dorp = await p.evaluate(() => {
  const q = __md.M.D.L.find((l) => l.naam === 'naambord');
  return q.l[0].slice(0, 3).join();
});
const thuis = dorp.split(',').map(Number),
  voor = (await kijk(...thuis)).split(',').map(Number);
assert.equal(platen.length, 0, 'in Maartensdijk hoeft de grote plaat niet mee');
const [x, y, r] = borden[Math.floor(borden.length * 0.6)];
await kijk(x / 10, -y / 10, (r / 256) * 2 * Math.PI);
await p.waitForFunction(() => __md.M.D.mat.uniforms.uNaam.value.z > 0, null, { polling: 200, timeout: 30000 });
for (const k of [0.3, 0.6, 0.8]) {
  const [x, y, r, n] = borden[Math.floor(borden.length * k)],
    [wit, blauw] = (await kijk(x / 10, -y / 10, (r / 256) * 2 * Math.PI)).split(',').map(Number);
  console.log(E.namen[n - 2048], 'wit', wit.toFixed(3), 'blauw', blauw.toFixed(3));
  if (process.argv[2] === 'beeld') {
    fs.mkdirSync(WERK, { recursive: true });
    await p.screenshot({ path: path.join(WERK, `biltnaam_${k}.png`) });
  }
  assert.ok(blauw > 0.02, 'geen blauw bord in beeld');
}
// een bord in het dorp zelf ziet er na het ruilen nog hetzelfde uit
const na = (await kijk(...thuis)).split(',').map(Number);
console.log('bord in Maartensdijk voor en na het ruilen', voor.join(), na.join());
if (process.argv[2] === 'beeld') await p.screenshot({ path: path.join(WERK, 'biltnaam_dorp.png') });
assert.ok(Math.abs(voor[0] - na[0]) < 0.02 && Math.abs(voor[1] - na[1]) < 0.02);
assert.equal(platen.length, 1);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
