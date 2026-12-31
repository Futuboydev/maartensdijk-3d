// Het erf aan de Dorpsweg: staan de machines vrij, kun je er met de trekker komen, en in het spel: krijg je bij de boer werk?
// REKEN=1 = alleen het rekenwerk; met `beeld` erachter komen er beelden in werk/dorpswegerf_*.jpg.
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';
import { browser, luister, server } from './gereedschap.mjs';
import { BOER, bijBoer, MACHINES, naar, opErf, raak } from '../src/dorpswegerf.js';

const M = dorp(),
  STAP = 0.25;
let vakjes = 0;
for (let x = -215; x <= -165; x += STAP)
  for (let z = -125; z <= -75; z += STAP) {
    const r = raak(x, z);
    if (r === null) continue;
    vakjes++;
    assert.ok(!M.vast(x, z), `${r === 'boer' ? r : MACHINES[r].soort} staat ergens in bij ${x}, ${z}`);
    // twee machines niet door elkaar
    const n = MACHINES.filter((m) => {
      const [v, l] = naar(m, x, z);
      return Math.abs(l) < m.half && v < m.voor && v > -m.achter;
    }).length;
    assert.ok(n < 2, `twee machines op dezelfde plek bij ${x}, ${z}`);
  }
assert.ok(vakjes > 500);
assert.equal(raak(BOER.x, BOER.z), 'boer');
assert.equal(raak(MACHINES[0].x, MACHINES[0].z, 4), null, 'eroverheen vliegen kan');
assert.ok(bijBoer(BOER.x, BOER.z + 1.6) && !bijBoer(BOER.x, BOER.z + 6) && opErf(BOER.x, BOER.z));

// van de weg naar de boer, met de ruimte die een trekker nodig heeft
const R = 1.6,
  vrij = (x, z) => {
    for (let a = 0; a < 16; a++)
      for (const q of [0, R / 2, R]) {
        const X = x + q * Math.cos((a * Math.PI) / 8),
          Z = z + q * Math.sin((a * Math.PI) / 8);
        if (M.vast(X, Z) || raak(X, Z) !== null) return false;
      }
    return true;
  },
  rij = [[-188, -88]],
  gezien = new Set(['-188,-88']);
let weg = false;
while (rij.length && !weg) {
  const [x, z] = rij.shift();
  weg = z >= -3;
  for (const [a, b] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const k = x + a + ',' + (z + b);
    if (x + a < -240 || x + a > -80 || z + b < -130 || gezien.has(k) || !vrij(x + a, z + b)) continue;
    gezien.add(k);
    rij.push([x + a, z + b]);
  }
}
assert.ok(weg, 'met de trekker kun je niet van het erf naar de weg');
console.log('rekenen goed');
if (process.env.REKEN) process.exit();

const s = await server(),
  b = await browser(),
  p = await (await b.newContext({ viewport: { width: 1100, height: 620 } })).newPage(),
  beeld = process.argv.includes('beeld'),
  fout = [];
luister(p);
p.on('pageerror', (e) => fout.push(e.message));
await p.addInitScript(() => {
  try {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
  } catch {}
  let rij = [],
    tijd = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      tijd += 33;
      const l = rij;
      rij = [];
      for (const f of l) f(performance.now() + tijd);
    }
  };
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.BK?.klaar && __md.LK, null, { timeout: 90000, polling: 100 });
await p.evaluate(() => document.querySelector('#loop').click());
// het beginscherm zet je nog een keer op de beginplek
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(3));
const zet = (x, z, tx, tz) =>
    p.evaluate(
      ([x, z, k]) => {
        __md.S.zet(x, z, k);
        __frame(3);
      },
      [x, z, Math.atan2(x - tx, z - tz)],
    ),
  knop = () => p.evaluate(() => !document.querySelector('#k_erf').hidden);
await zet(BOER.x - 2, BOER.z + 13, -190, -102);
await p.waitForFunction(
  () => {
    __frame();
    return __md.M.leven.some((q) => q.op?.werk && q.boer?.v && q.L.length === 5);
  },
  null,
  { timeout: 40000, polling: 200 },
);
assert.equal(await knop(), false, 'de knop komt pas bij de boer');
const foto = async (n) => {
  if (!beeld) return;
  await p.waitForTimeout(1200);
  await p.evaluate(() => __frame(14));
  await p.screenshot({ path: `werk/dorpswegerf_${n}.jpg`, quality: 88 });
};
await foto('rij');
if (beeld) {
  for (const [n, x, z, tx, tz] of [
    ['west', -205, -93, -195, -104],
    ['oost', -176, -90, -185, -101],
    ['boer', BOER.x + 1.6, BOER.z + 4.6, BOER.x, BOER.z],
  ]) {
    await zet(x, z, tx, tz);
    await foto(n);
  }
}
// tegen de trekker aan lopen: je komt er niet doorheen
assert.ok(await p.evaluate(([x, z]) => !!__md.M.hinder(x, z), [MACHINES[3].x, MACHINES[3].z]));
await zet(BOER.x, BOER.z + 1.8, BOER.x, BOER.z);
assert.equal(await knop(), true, 'bij de boer hoort een knop');
await p.keyboard.press('KeyE');
await p.evaluate(() => __frame(2));
assert.ok(await p.evaluate(() => document.querySelector('#loonwerk').open), 'E opent het venster met klussen');
await foto('klussen');
assert.ok((await p.locator('#loonwerk li').count()) > 0, 'de boer heeft geen werk');
await p.locator('#loonwerk li button').first().click();
await p.waitForFunction(() => (__frame(), !!__md.R.v && !!__md.LK.L.klus), null, { timeout: 40000, polling: 200 });
assert.equal(await knop(), false, 'in een voertuig is de knop weg');
assert.deepEqual(fout, []);
console.log('spel goed');
await b.close();
process.exit();
