// Het maïsland na het hakselen: blijven de stoppels staan, ook na opnieuw laden, kun je er ploegen, eggen en zaaien, en staat er
// pas weer maïs als die rijp is? Met beeld erachter komen er plaatjes in werk/maisland_*.jpg.
//   node test/maisland.mjs        node test/maisland.mjs beeld
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { GROEIT } from '../src/akker.js';
import { MAISAKKER } from '../src/akkerveld.js';
import { Maisveld } from '../src/maisveld.js';
import { Land } from '../src/land.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

// het stuk om te ploegen ligt precies op de maïs
const L = new Land(MAISAKKER),
  V = new Maisveld();
for (let p = 0.25; p < L.breed; p += 0.5)
  for (let q = 0.25; q < L.lang; q += 0.5) assert.ok(V.bij(...L.uit(p, q)) >= 0, `geen maïs op ${p}, ${q}`);
assert.ok(V.bij(...L.uit(-0.3, 5)) < 0 && V.bij(...L.uit(5, -0.3)) < 0);
console.log('rekenen goed');

const s = await server(),
  b = await browser(),
  p = await (await b.newContext({ viewport: { width: 1000, height: 562 } })).newPage(),
  fouten = [],
  beelden = process.argv[2] === 'beeld';
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => /niet geladen|shader/i.test(m.text()) && fouten.push(m.text()));
luister(p);
await p.addInitScript(() => {
  let rij = [],
    t = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      t += 33;
      const l = rij;
      rij = [];
      for (const f of l) f(performance.now() + t);
      window.__md?.M.R.getContext().finish();
    }
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
const open = async () => {
    await p.goto(s.url);
    await p.waitForFunction(() => window.__md?.BK?.klaar, null, { timeout: 90000, polling: 100 });
    await p.evaluate(() => document.querySelector('#b_trekker').click());
    await p.evaluate(() => document.querySelector('#draai button')?.click());
    await p.waitForFunction(() => (__frame(1), __md.R.v?.soort === 'trekker' && __md.AK?.velden?.[1]), null, {
      timeout: 90000,
      polling: 100,
    });
  },
  stand = () =>
    p.evaluate(() => {
      const { AK, BK } = __md,
        v = AK.velden[1];
      return {
        open: v.open,
        stap: v.akker.stap,
        over: BK.GK.mais.veld.over,
        klaar: BK.GK.mais.klaar,
        zin: v.zin,
        grond: !v.beeld.uit,
        melding: document.querySelector('#melding').textContent,
        geld: __md.PR.geld,
      };
    }),
  werk = (tellen, gas = 0) =>
    p.evaluate(
      ([tellen, gas]) => {
        for (let i = 0; i < tellen * 30; i++) {
          __md.R.v.in.gas = gas;
          if (gas) __md.R.v.tik(1 / 30);
          __md.BK.beweeg(1 / 30);
        }
        __md.R.v.in.gas = 0;
        __frame(1);
      },
      [tellen, gas],
    ),
  foto = async (naam, van, naar) => {
    if (!beelden) return;
    const [x, z] = L.uit(van[0], van[2]),
      [x2, z2] = L.uit(naar[0], naar[2]),
      u = await p.evaluate(
        ([x, y, z, kijk, op]) => {
          for (let i = 0; i < 8; i++) __md.M.teken(x, y, z, kijk, op, i ? 0.03 : 1.3, { fov: 55 });
          return document.querySelector('canvas').toDataURL('image/jpeg', 0.92);
        },
        [x, van[1], z, Math.atan2(x - x2, z - z2), Math.atan2(naar[1] - van[1], Math.hypot(x2 - x, z2 - z))],
      );
    writeFileSync(path.join(WERK, `maisland_${naam}.jpg`), Buffer.from(u.split(',')[1], 'base64'));
  };
await open();
let w = await stand();
assert.ok(!w.open && w.over > 3000 && !w.grond, 'er staat geen maïs: ' + JSON.stringify(w));
// de hakselaar heeft alles eraf
await p.evaluate(
  ([x, z]) => {
    const { BK, R } = __md;
    R.v.v = 0;
    R.v.neerzetten(x, z, 0);
    const { mais } = BK.GK;
    mais.veld.vak.fill(0);
    mais.veld.over = 0;
    mais.s = mais.weg.lang;
  },
  L.uit(9, -12),
);
await werk(0.3);
w = await stand();
assert.ok(w.open && w.stap === 0 && w.grond, 'er zijn geen stoppels: ' + JSON.stringify(w));
assert.match(w.melding, /maïsland is leeg/);
assert.match(w.zin, /haal de ploeg/);
await foto('stoppel', [-9, 6, -9], [9, 0.4, 20]);
// wachten helpt niet
await werk(60);
w = await stand();
assert.ok(w.open && w.stap === 0 && w.over === 0, 'de maïs komt vanzelf terug');
// ploegen met de echte ploeg
await p.evaluate(
  ([x, z, kijk]) => {
    const { AK, R } = __md;
    R.v.v = 0;
    R.v.neerzetten(x, z, kijk);
    AK.beweeg(0.01);
    AK.W = AK.tuigen[0];
    if (!AK.koppel(R.v)) throw new Error('de ploeg koppelt niet');
    AK.werk();
  },
  [...L.uit(8, -7), Math.atan2(-L.langs[0], -L.langs[1])],
);
assert.ok(
  await p.evaluate(() => __md.AK.W.wil && __md.AK.land === __md.AK.velden[1].akker),
  'de ploeg gaat niet omlaag',
);
await werk(10, 1);
const geploegd = await p.evaluate(() => __md.AK.velden[1].akker.telling[1]);
assert.ok(geploegd > 100, 'er is niets geploegd: ' + geploegd);
await foto('ploeg', [15, 2.4, 2], [8, 0.6, 14]);
// opnieuw laden: het land is nog zo
await werk(7);
await open();
w = await stand();
assert.ok(w.open && w.over === 0 && w.klaar, 'na opnieuw laden staat er weer maïs');
assert.equal(await p.evaluate(() => __md.AK.velden[1].akker.telling[1]), geploegd, 'de voren zijn weg');
// de rest: geld bij elke stap, en dan groeien
await p.evaluate(([x, z]) => (__md.R.v.neerzetten(x, z, 0), (__md.R.v.v = 0)), L.uit(9, -12));
for (const stap of [0, 1, 2]) {
  const { geld } = await stand();
  await p.evaluate((stap) => {
    const { akker } = __md.AK.velden[1];
    akker.vul(stap);
    akker.zet(0, 0, 0, stap);
  }, stap);
  await werk(0.2);
  w = await stand();
  assert.equal(w.stap, stap + 1);
  assert.ok(w.geld > geld, 'geen geld na stap ' + stap);
}
await foto('gezaaid', [-9, 6, -9], [9, 0.4, 20]);
await werk(GROEIT / 2);
w = await stand();
assert.ok(w.open && w.stap === 3 && w.over === 0);
assert.match(w.zin, /nog [45] min/);
await foto('groeit', [-9, 5, -9], [9, 0.8, 20]);
await werk(GROEIT / 2 + 8);
w = await stand();
assert.ok(!w.open && !w.klaar && w.over > 3000 && !w.grond, 'de maïs wordt niet rijp: ' + JSON.stringify(w));
assert.match(w.melding, /rijpe maïs op het maïsland/);
await foto('rijp', [-9, 5, -9], [9, 0.8, 20]);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('spel goed');
process.exit(0);
