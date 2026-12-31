// Jezelf zien lopen: C of de cameraknop zet de camera achter je, je draait mee met waar je heen loopt, en met je rug tegen een
// muur kijk je door je eigen ogen. Beelden komen in werk/jezelf_*.jpg.
//   node test/jezelf.mjs            laptop
//   MOB=1 node test/jezelf.mjs      telefoon      BEELD=0  zonder beelden
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { KEUS, keurig } from '../src/garderobe.js';

// wat er ook in de opslag staat, je hebt altijd geldige kleren aan
assert.deepEqual(keurig(null), keurig({ jas: 99, broek: -1, haar: 'x', kapsel: 1.5, huid: null }));
assert.equal(keurig({ jas: KEUS.jas.length - 1 }).jas, KEUS.jas.length - 1);

const mob = !!process.env.MOB,
  metBeeld = process.env.BEELD !== '0';
const s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      mob
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 960, height: 540 } },
    )
  ).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
luister(p);
await p.addInitScript(
  (kw) => {
    window.requestAnimationFrame = (f) => {
      window.__f = f;
      return 1;
    };
    // eigen klok van zestig beelden per seconde; blind = wel rekenen, niet tekenen
    window.__stap = (n, blind) => {
      const { M } = window.__md,
        teken = M.teken;
      if (blind) M.teken = (...a) => (window.__cam = a);
      window.__t ??= performance.now() + 1e4;
      for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 60));
      M.teken = teken;
    };
    if (!localStorage.getItem('md_kw')) {
      localStorage.setItem('md_progressie', JSON.stringify({ voertuigen: ['fiets'], garderobe: ['jas3'] }));
      localStorage.setItem('md_kw', JSON.stringify(kw));
      localStorage.setItem('md_geluid', 'false');
    }
  },
  mob ? 'laag' : 'midden',
);
const stap = (n, blind = true) => p.evaluate(([n, b]) => __stap(n, b), [n, blind]),
  toets = (k, aan) => p.evaluate(([k, a]) => (__md.S.t[k] = a), [k, aan ? 1 : 0]),
  wissel = () => (mob ? p.tap('#k_camera') : p.keyboard.press('c'));
const lees = async () => {
  await stap(1);
  return p.evaluate(() => {
    const { S } = __md,
      ik = __md.ik(),
      [x, y, z] = __cam,
      { p } = ik;
    return {
      aan: ik.beeld.aan,
      ver: Math.hypot(x - S.x, z - S.z),
      hoog: y - S.h,
      // hoeveel je afwijkt van waar de camera heen kijkt
      gedraaid: Math.abs(Math.atan2(Math.sin(p.kijk - S.kijk), Math.cos(p.kijk - S.kijk))),
      // hoeveel je plek van het vorige beeld verschilt: daar rekent het gladstrijken mee
      schuif: Math.hypot(ik.nu.elements[12] - ik.vorig.elements[12], ik.nu.elements[14] - ik.vorig.elements[14]),
      kleren: p.kleren,
    };
  });
};
const beeld = async (n) => {
  if (!metBeeld) return;
  const jpg = await p.evaluate(() => {
    __stap(12, false);
    return document.querySelector('canvas').toDataURL('image/jpeg', 0.93);
  });
  fs.writeFileSync(path.join(WERK, `jezelf_${mob ? 'mob_' : ''}${n}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
};
const begin = async () => {
  await p.waitForFunction(() => window.__md, null, { timeout: 120000, polling: 200 });
  await stap(3);
  if (mob) await p.tap('#loop');
  else await p.click('#loop');
  await p.waitForTimeout(500); // je wordt pas na een echte 0,2 s op je plek gezet
  await stap(3);
};
await p.goto(s.url + '#-60,-5.5,268');
await begin();
assert.ok(await p.isVisible('#k_camera'), 'geen cameraknop als je loopt');
assert.equal(await p.evaluate(() => __md.ik()), null, 'jezelf is geladen zonder dat je ernaar keek');

await wissel();
await stap(2);
await p.waitForFunction(() => __md.ik(), null, { timeout: 60000, polling: 100 });
await stap(30);
let q = await lees();
assert.ok(q.aan && q.ver > 2.5 && q.ver < 3.6, 'de camera staat niet achter je: ' + JSON.stringify(q));
await beeld('stil');

await toets('v', 1);
await stap(50);
q = await lees();
assert.ok(q.gedraaid < 0.1, 'vooruit kijk je niet vooruit');
assert.ok(q.schuif > 0.03 && q.schuif < 0.05, 'het vorige beeld klopt niet: ' + q.schuif);
await toets('snel', 1);
await stap(50);
await beeld('ren');
await toets('snel', 0);
await toets('v', 0);
await toets('a', 1);
await stap(60);
q = await lees();
assert.ok(q.gedraaid > 2.9, 'achteruit draai je niet om: ' + q.gedraaid);
await beeld('terug');
await toets('a', 0);
await toets('r', 1);
await stap(40);
q = await lees();
assert.ok(Math.abs(q.gedraaid - Math.PI / 2) < 0.2, 'opzij draai je niet mee: ' + q.gedraaid);
await beeld('opzij');
await toets('r', 0);

// met je rug tegen een gebouw komt de camera er nooit in
const dicht = await p.evaluate(() => {
  const { M, S } = __md,
    uit = [];
  // loop alle kanten op tot je bij een gevel bent en ga er met je rug tegenaan staan
  for (let k = 0; k < 48; k++) {
    const a = k * 0.1309,
      X = (r) => -60 + Math.cos(a) * r,
      Z = (r) => 5.5 + Math.sin(a) * r;
    let r = 4;
    while (r < 90 && M.dakhoogte(X(r), Z(r)) < 2.5) r += 0.25;
    if (r >= 90) continue;
    const muur = r;
    while (r > muur - 2 && S.raak(X(r), Z(r))) r -= 0.1;
    if (r <= muur - 2) continue;
    S.zet(X(r), Z(r), Math.atan2(Math.cos(a), Math.sin(a)));
    __stap(4, true);
    const [x, y, z] = __cam;
    uit.push([M.dakhoogte(x, z, y) > y && M.vast(x, z), +Math.hypot(x - S.x, z - S.z).toFixed(2)]);
  }
  return uit;
});
console.log('rug tegen de muur: in de muur, afstand', JSON.stringify(dicht));
assert.ok(dicht.length > 2, 'geen gevels gevonden');
for (const [erin] of dicht) assert.ok(!erin, 'de camera zit in een gebouw');

// andere kleren zijn meteen te zien, en alles blijft bewaard
await p.evaluate(() => __md.S.zet(-60, 5.5, 1.6));
await p.evaluate(() => {
  document.querySelector('#menu').showModal();
  document.querySelector('[name=ik_jas][value="3"]').click();
  document.querySelector('[name=ik_kapsel][value="1"]').click();
  document.querySelector('#menu').close();
});
q = await lees();
assert.equal(Math.floor(q.kleren.k[0]), 3);
assert.equal(q.kleren.hoofd, 1);
await beeld('kleren');

// op de fiets en in de auto ben je niet ook nog te voet in beeld
await p.evaluate(() => document.querySelector('#k_fiets').click());
await stap(2);
assert.equal(await p.evaluate(() => __md.ik().beeld.aan), false, 'je loopt naast je eigen fiets');
await p.evaluate(() => document.querySelector('#k_fiets').click());
await stap(2);
assert.equal(await p.evaluate(() => __md.ik().beeld.aan), true);

await p.reload();
await begin();
await p.waitForFunction(() => (__stap(1, true), __md.ik()), null, { timeout: 60000, polling: 100 });
await stap(2);
q = await lees();
assert.ok(q.aan && Math.floor(q.kleren.k[0]) === 3, 'je keuze is niet bewaard');
await wissel();
q = await lees();
assert.ok(!q.aan && q.ver < 0.1, 'je kijkt niet weer door je eigen ogen');
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
