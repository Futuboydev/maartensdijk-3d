// De zendmast van Lopik aan de horizon: staat hij op de goede plek, is hij even groot als in het echt, en zie je hem ook? Vergelijkt het
// beeld met en zonder mast, vanaf open land, vanaf de kerktoren en uit de lucht, overdag en op een winteravond.
//   node test/zendmast.mjs          MOB=1 node test/zendmast.mjs
import assert from 'node:assert/strict';
import { BLOK, HOOG, kabel, lampen, PLEK, schijn } from '../src/zendmast.js';
import { browser, luister, server } from './gereedschap.mjs';

// ---- de plek, uit graden (zelfde omrekening als bouw/bakens.py) ----
{
  const f = 0.36 * (52.010067 - 52.1551744),
    l = 0.36 * (5.053575 - 5.38720621),
    x = 155000 + 190094.945 * l - 11832.228 * f * l - 114.221 * f * f * l - 32.391 * l ** 3,
    y = 463000 + 309056.544 * f + 3638.893 * l * l + 73.077 * f * f - 157.984 * f * l * l;
  assert.ok(Math.hypot(x - 141150 - PLEK[0], -(y - 463360) - PLEK[1]) < 2);
}
// ---- twaalf kabels met samen 120 lampen, een piek en voetlichten; de kabels zijn zo lang als in het echt ----
const L = lampen(),
  tel = (k) => L.filter((l) => l[3] === k).length;
assert.deepEqual([tel(0), tel(1)], [120, 1]);
assert.ok(tel(2) >= 4 && tel(3) >= 2);
assert.ok(L.every(([x, y, z]) => y > 0 && y <= HOOG && Math.hypot(x, z) <= BLOK));
[263, 309, 363, 405].forEach((lang, i) => {
  const a = kabel(i * 3, 0),
    b = kabel(i * 3, 1);
  assert.ok(Math.abs(Math.hypot(...a.map((q, k) => q - b[k])) - lang) < 5, 'kabel ' + i);
});
// ---- hoe ver je ook tekent, hij is even groot in beeld ----
{
  const oog = { x: -950, y: 2, z: 0 },
    a = schijn(oog, 2400),
    b = schijn(oog, 13800);
  assert.ok(a.ver > 18000 && a.ver < 19000 && a.zak > 15 && a.zak < 35);
  assert.ok(Math.abs((HOOG * a.k) / (a.ver * a.k) - (HOOG * b.k) / (b.ver * b.k)) < 1e-9);
  assert.ok(a.ver * a.k < 2401 && b.ver * b.k < 13801);
}

// ---- in het spel ----
const MOB = !!process.env.MOB,
  s = await server(),
  b = await browser(),
  p = await b.newPage(
    MOB
      ? { viewport: { width: 812, height: 375 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }
      : { viewport: { width: 800, height: 450 } },
  ),
  fouten = [];
luister(p);
p.on('pageerror', (e) => fouten.push(e.message));
await p.addInitScript(() => localStorage.setItem('md_kw', '"laag"'));
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.MI, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => {
  document.querySelector('#loop').click();
  // niet tekenen tot alles er is: dat laadt veel sneller
  const { M } = __md;
  window.__teken = M.teken.bind(M);
  M.teken = () => {};
});
await p.waitForFunction(() => __md.M.compleet, null, { timeout: 120000, polling: 200 });
const kijk = (jaar, uur, plek, regen = 0) =>
  p.evaluate(
    async ([jaar, uur, [x, y, z], regen, [mx, mz]]) => {
      const { M } = __md,
        Z = M.zendmast,
        gl = M.R.getContext(),
        k = Math.atan2(x - mx, z - mz);
      await M.rondom(x, z);
      M.seizoen(jaar);
      M.dag.zet(uur);
      M.U.uRegen.value = regen;
      const beeld = (aan) => {
        Z.bij = aan ? Object.getPrototypeOf(Z).bij : () => (Z.g.visible = false);
        for (let i = 0; i < 6; i++) __teken(x, y, z, k, 0, 0.016, { fov: 30 });
        const [b, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight],
          B = 60,
          uit = new Uint8Array(B * h * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.readPixels(Math.round(b / 2 - B / 2), 0, B, h, gl.RGBA, gl.UNSIGNED_BYTE, uit);
        return [uit, B, h];
      };
      // een keer vooraf, zodat licht en scherpte tot rust zijn
      beeld(false);
      const [a, B, h] = beeld(false),
        [c] = beeld(true),
        zichtbaar = Z.g.visible;
      let n = 0,
        hoog = 0,
        laag = h,
        lichter = 0;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < B; i++) {
          const q = (j * B + i) * 4,
            d = c[q] + c[q + 1] + c[q + 2] - a[q] - a[q + 1] - a[q + 2];
          // alleen vlak boven de horizon: daar beweegt niets, hogerop twinkelen de sterren
          if (j < h * 0.5 || j > h * 0.56 || Math.abs(d) < 18) continue;
          n++;
          lichter += d / 100;
          hoog = Math.max(hoog, j);
          laag = Math.min(laag, j);
        }
      return {
        n,
        lichter,
        // hoe hoog de top boven de horizon staat, in graden
        top: (Math.atan(((hoog + 1) / h - 0.5) * 2 * Math.tan(Math.PI / 12)) * 180) / Math.PI,
        zichtbaar,
        lampen: Z.licht.visible,
        land: M.opLand(mx, mz),
        fout: gl.getError(),
      };
    },
    [jaar, uur, plek, regen, PLEK],
  );
const POLDER = [-1650, 1.7, 100],
  TOREN = [-952, 27, 3],
  LUCHT = [-1278, 120, -330];
const zie = (q) => JSON.stringify(q);
for (const [naam, plek] of Object.entries({ POLDER, TOREN, LUCHT })) {
  const dag = await kijk('zomer', 14, plek),
    { ver, zak } = schijn({ x: plek[0], z: plek[2] }, 1),
    echt = (Math.atan((HOOG - zak - plek[1]) / ver) * 180) / Math.PI;
  assert.ok(dag.zichtbaar && dag.n > 8 && dag.lichter < 0, naam + ': donker tegen de lucht ' + zie(dag));
  assert.ok(Math.abs(dag.top - echt) < 0.2, `${naam}: top op ${dag.top} graden, hoort ${echt}`);
  assert.equal(dag.lampen, false, 'overdag geen lampen');
  assert.equal(dag.land, false, 'hij staat buiten het land waar je kunt komen');
  assert.equal(dag.fout, 0);
}
const zomer = await kijk('zomer', 22, LUCHT);
for (const [naam, plek] of Object.entries({ LUCHT, POLDER })) {
  const kerst = await kijk('winter', 22, plek);
  assert.ok(kerst.lampen && kerst.n > 8 && kerst.lichter > 4, naam + ': de boom brandt ' + zie(kerst));
  assert.ok(zomer.lichter < kerst.lichter / 3, 'in de zomer geen kerstboom ' + zie([zomer, kerst]));
}
const nat = await kijk('winter', 22, LUCHT, 1);
assert.deepEqual([nat.zichtbaar, nat.n], [false, 0], 'niet te zien in dichte regen');
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed', MOB ? 'op een telefoon' : 'op een computer');
