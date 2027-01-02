// De deuren die vanzelf opengaan: eerst rekenen, dan in het spel aan komen lopen, erin, eruit en weer weglopen. MOB=1 = telefoon.
import assert from 'node:assert/strict';
import { browser, server } from './gereedschap.mjs';
import { BIJ, DEUREN, afstand, gaatOpen } from '../src/opendeur.js';
import { ingangen } from '../src/ingangen.js';
import { DEUR as BAKKER } from '../src/bakker.js';
import { DEUR as GROTESTAL } from '../src/grotestal.js';
import { DEUR as SCHUUR } from '../src/schuur.js';
import { DEUR as WAGENBOUW } from '../src/wagenbouw.js';

// elke ingang heeft een deur, behalve waar altijd al een open gat zit
const open = [GROTESTAL, SCHUUR, WAGENBOUW];
for (const q of ingangen())
  if (!q.buiten && !open.includes(q.plek))
    assert.ok(
      DEUREN.some((d) => d.plek === q.plek),
      q.naam + ' heeft geen deur',
    );
assert.equal(new Set(DEUREN.map((d) => d.plek)).size, DEUREN.length);
for (const d of DEUREN) {
  const { x, z, u } = d.plek,
    op = (l, r = 0) => [x + u[0] * l - u[1] * r, z + u[1] * l + u[0] * r];
  assert.ok(Math.abs(Math.hypot(...u) - 1) < 0.01);
  assert.ok(gaatOpen(d, ...op(-3)) && gaatOpen(d, ...op(-1)), 'vlak voor de deur gaat hij open');
  assert.ok(!gaatOpen(d, ...op(-14)) && !gaatOpen(d, ...op(3)), 'van ver en van achter niet');
  const rand = BIJ + (d.half > 1.5 ? 3 : 0) + 0.7;
  assert.ok(!gaatOpen(d, ...op(-rand)) && gaatOpen(d, ...op(-rand), true), 'op de rand klappert hij niet');
  // wie rent (7 m/s) is later bij de drempel dan dat de deur open is
  assert.ok((BIJ - 1) / 7 > 0.55);
  assert.ok(Math.abs(afstand(d, ...op(-5))[1] + 5) < 0.1);
}
console.log('rekenen goed');

const mob = !!process.env.MOB,
  s = await server(),
  b = await browser(),
  c = await b.newContext(
    mob
      ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 640, height: 420 } },
  ),
  p = await c.newPage(),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => /Shader Error|WebGLProgram/.test(m.text()) && fouten.push(m.text()));
await p.addInitScript(() => {
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
  // beelden met de hand, zodat de tijd in het spel vastligt
  window.requestAnimationFrame = (f) => ((window.__f = f), 1);
  window.__stap = (n) => {
    const { M } = __md,
      teken = M.teken;
    window.__t ??= performance.now() + 1e4;
    M.teken = () => {};
    for (let i = 0; i < n; i++) {
      if (i === n - 1) M.teken = teken;
      window.__f?.((window.__t += 33));
    }
    M.teken = teken;
  };
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md && !document.querySelector('#loop').disabled, null, { polling: 100 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.waitForFunction(() => (window.__f && window.__md && __stap(1), window.__md?.V?.klaar && __md.OD), null, {
  polling: 300,
});
const deur = DEUREN.findIndex((d) => d.plek === BAKKER),
  stand = () =>
    p.evaluate((i) => {
      const q = __md.OD.lijst[i];
      return { t: q.t, ziet: q.m.visible, binnen: document.body.classList.contains('kerk') };
    }, deur),
  zet = (l) =>
    p.evaluate(
      ([{ x, z, u }, l]) => {
        __md.S.zet(x + u[0] * l, z + u[1] * l, Math.atan2(-u[0], -u[1]));
      },
      [BAKKER, l],
    ),
  stap = (n) => p.evaluate((n) => __stap(n), n);
await zet(-20);
await stap(10);
assert.deepEqual(await stand(), { t: 0, ziet: true, binnen: false }, 'van ver staat de deur er, en is hij dicht');
await zet(-5);
await stap(6);
const half = (await stand()).t;
assert.ok(half > 0.1 && half < 0.9, 'de deur gaat vloeiend open: ' + half);
await stap(20);
assert.equal((await stand()).t, 1);
console.log('open als je aankomt');

// naar binnen lopen: op de computer met W, op de telefoon met de stick
await p.waitForFunction(() => (__stap(1), __md.BA?.beeld), null, { polling: 200 });
await zet(-2.5);
const cd = mob && (await c.newCDPSession(p)),
  raak = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints });
const vooruit = async (aan) => {
  if (!mob) return aan ? p.keyboard.down('KeyW') : p.keyboard.up('KeyW');
  if (!aan) return raak('touchEnd');
  const { x, y, width, height } = await p.locator('#joy').boundingBox(),
    duim = { x: x + width / 2, y: y + height / 2, id: 1 };
  await raak('touchStart', duim);
  await raak('touchMove', { ...duim, y: y + 8 });
};
const loopTot = async (binnen) => {
  await vooruit(true);
  for (let i = 0; i < 40 && (await stand()).binnen !== binnen; i++) await stap(4);
  await vooruit(false);
  assert.equal((await stand()).binnen, binnen, binnen ? 'je komt niet binnen' : 'je komt niet buiten');
};
await loopTot(true);
console.log('binnen');
await stap(20);
// omdraaien en er weer uit
await p.evaluate(() => {
  const { S } = __md;
  S.zet(S.x, S.z, S.kijk + Math.PI);
});
await loopTot(false);
await stap(3);
assert.equal((await stand()).t, 1, 'buiten staat de deur nog open');
console.log('weer buiten');
// in een auto gaat hij niet open, en wil de binnenkant niet laden, dan blijft hij ook dicht
await zet(-20);
await stap(30);
assert.equal((await stand()).t, 0, 'de deur gaat achter je dicht');
await p.evaluate(() => (__md.BA.kapot = true));
await zet(-4);
await stap(20);
assert.equal((await stand()).t, 0, 'een kapotte winkel blijft dicht');
await p.evaluate(() => (__md.BA.kapot = false));
await stap(20);
assert.equal((await stand()).t, 1);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
process.exit(0);
