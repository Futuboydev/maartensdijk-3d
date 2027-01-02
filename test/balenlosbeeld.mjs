// Balen lossen in het spel zelf: met een volle wagen de groene schuur in, op Q drukken en zien dat ze blijven liggen.
//   node test/balenlosbeeld.mjs        MOB=1 op een telefoon, UIT=map voor plaatjes
import assert from 'node:assert/strict';
import { browser, server } from './gereedschap.mjs';
import { naarDorp, KIJK } from '../src/schuur.js';

const s = await server(),
  b = await browser(),
  MOB = !!process.env.MOB,
  p = await b.newPage(
    MOB
      ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 720 } },
  ),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => /groene schuur|WebGLProgram|Shader Error/.test(m.text()) && fouten.push(m.text().slice(0, 900)));
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => ((window.__f = f), 1);
  window.__stap = (n, blind) => {
    const { M } = window.__md,
      t = M.teken;
    if (blind) M.teken = () => {};
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 30));
    M.teken = t;
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md && !document.querySelector('#loop').disabled, null, { polling: 100 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.waitForFunction(() => window.__md?.V?.klaar, null, { polling: 200 });
await p.waitForFunction(() => (__stap(1, true), __md.SB?.hal && __md.R.vloot.trekker && __md.BK.allemaal), null, {
  polling: 300,
});
const foto = async (naam) => {
  await p.evaluate(() => __stap(3));
  if (process.env.UIT) await p.screenshot({ path: `${process.env.UIT}/${naam}.png` });
};
const [x, z] = naarDorp(11, 0.3);
await p.evaluate(
  async ([x, z, kijk]) => {
    const { R, BK, S } = __md;
    S.zet(x, z, kijk);
    await R.neem('trekker');
    R.v.neerzetten(x, z, kijk);
    BK.hangAan('balen');
    const { B } = BK;
    B.L.filter((b) => b.groep === 'land' && !b.draagt)
      .slice(0, 8)
      .forEach((b, i) => B.opVak(b, i));
    __stap(60, true);
  },
  [x, z, KIJK],
);
const lees = () =>
  p.evaluate(() => {
    const { BK, M, R, SB } = __md,
      { B } = BK,
      c = M.cam.position,
      los = document.querySelector('#d_los');
    return {
      aantal: B.aantal,
      binnen: B.binnen,
      klaar: B.losKlaar,
      tekst: document.querySelector('.baalmissie').textContent,
      kan: los.classList.contains('kan'),
      ver: Math.hypot(R.v.x - B.wagen.x, R.v.z - B.wagen.z),
      plek: [R.v.x, R.v.z],
      zaal: !!M.zaal,
      dak: M.terrein.hal.plafond(c.x, c.z),
      hoog: c.y,
      open: SB.hal.hal.binnen(R.v.x, R.v.z),
      rolt: B.L.filter((b) => b.naarSchuur).length,
    };
  });
let q = await lees();
assert.ok(q.open && !q.zaal, 'de trekker staat niet in de schuur');
assert.ok(q.aantal === 8 && q.klaar && q.kan, 'de losknop licht niet op: ' + JSON.stringify(q));
assert.match(q.tekst, /Kiepen: druk op Q/);
assert.ok(!(q.hoog > q.dak + 0.01), 'de camera zit boven het dak');
await foto('vol');
if (MOB)
  await p.evaluate(() =>
    document.querySelector('#d_los').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })),
  );
else await p.keyboard.press('KeyQ');
for (let i = 0; i < 40; i++) {
  await p.evaluate(() => __stap(15, true));
  q = await lees();
  if (q.rolt >= 3 && !q.foto) break;
}
assert.ok(q.rolt >= 2, 'er rolt niets naar binnen');
await foto('rolt');
for (let i = 0; i < 80 && (q = await lees()).binnen < 8; i++) await p.evaluate(() => __stap(15, true));
assert.equal(q.binnen, 8);
assert.equal(q.aantal, 0);
await foto('klaar');
// uitstappen: je loopt om de trekker heen en blijft in het dorp; is de trekker weg, dan kun je weer bij de koeien
await p.evaluate(() => {
  __md.BK.los();
  __md.R.stapUit();
  __stap(40, true);
});
q = await p.evaluate(() => [!!__md.R.v, !!__md.M.zaal, __md.SB.hal.hal.binnen(__md.S.x, __md.S.z)]);
assert.deepEqual(q, [false, false, true]);
await foto('uitgestapt');
assert.deepEqual(fouten, []);
console.log('lossen in het spel klopt', MOB ? '(telefoon)' : '');
await b.close();
s.stop();
process.exit();
