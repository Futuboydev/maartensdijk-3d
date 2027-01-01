// Zolang een stuk dorp nog laadt zie je daar gras en straat, en geen meer: onder het hele dorp ligt één watervlak.
// KW=laag of midden kiest de beeldkwaliteit.
import assert from 'node:assert/strict';
import { browser, server } from './gereedschap.mjs';

const s = await server(),
  b = await browser(),
  p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => /shader|program/i.test(m.text()) && fouten.push(m.text().slice(0, 600)));
await p.addInitScript((kw) => {
  localStorage.setItem('md_kw', JSON.stringify(kw));
  localStorage.setItem('md_geluid', 'false');
  window.requestAnimationFrame = () => 0;
}, process.env.KW || 'laag');
try {
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md?.M?.water, null, { polling: 100, timeout: 120000 });
  // alleen het watervlak, recht van boven: blauw en donker is water, groen is gras, grijs is straat
  const kleur = (x, z) =>
    p.evaluate(
      ([x, z]) => {
        const { M } = __md,
          uit = M.sc.children.filter((o) => o.visible && o !== M.water);
        uit.forEach((o) => (o.visible = false));
        for (let i = 0; i < 8; i++) {
          uit.forEach((o) => (o.visible = false));
          M.teken(x, 4, z, 0, -1.5, 0.03, { fov: 20 });
        }
        const c = document.createElement('canvas'),
          g = c.getContext('2d');
        c.width = c.height = 1;
        g.drawImage(M.R.domElement, 0, 0, 1, 1);
        uit.forEach((o) => (o.visible = true));
        return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
      },
      [x, z],
    );
  const plek = (soort) =>
    p.evaluate((soort) => {
      const T = __md.M.terrein,
        [x0, y0, x1, y1] = T.I.rand;
      for (let x = x0 + 40; x < x1 - 40; x += 3)
        for (let y = y0 + 40; y < y1 - 40; y += 3) {
          let goed = true;
          for (let i = -3; goed && i <= 3; i++)
            for (let j = -3; goed && j <= 3; j++) goed = soort.includes(T.bodem(x + i, -y + j));
          if (goed) return [x, -y];
        }
    }, soort);
  const wei = await plek([4]);
  const [gras, straat, water] = [
    await kleur(...wei),
    await kleur(...(await plek([1]))),
    await kleur(...(await plek([9]))),
  ];
  await p.evaluate(() => __md.M.seizoen('winter'));
  const sneeuw = await kleur(...wei);
  console.log({ gras, straat, water, sneeuw });
  assert.ok(gras[1] > gras[0] && gras[1] > gras[2] * 1.3, 'het weiland is niet groen zolang het laadt');
  assert.ok(Math.max(...straat) - Math.min(...straat) < 45 && straat[1] > 60, 'de straat is niet grijs');
  assert.ok(water[2] >= water[0], 'water is geen water meer');
  assert.ok(
    Math.min(...sneeuw) > 150 && sneeuw[1] < sneeuw[2] * 1.15,
    'in de winter ligt er geen sneeuw zolang het laadt',
  );
  assert.deepEqual(fouten, []);
} finally {
  await b.close();
  s.stop();
}
