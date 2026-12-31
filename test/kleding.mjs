// Kleren, kapsels en spullen kopen: eerst het rekenwerk, dan als bezoeker naar de kledingwinkel en de kapper op het plein. Je past,
// koopt, betaalt een keer, en na opnieuw laden is het er nog. Beelden komen in werk/kleding_*.jpg.
//   node test/kleding.mjs            MOB=1 als telefoon, STAAND=1 erbij rechtop, BEELD=0 zonder beelden
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { dorp } from './dorp.mjs';
import { Garderobe, KEUS, keurig, naarRij, prijs, vanRij, waar, winkelBij, WINKELS } from '../src/garderobe.js';
import { maakOpslag } from '../src/opslag.js';
import { Progressie } from '../src/progressie.js';
import { keurKleren } from '../src/samen.js';

const { BEELD, MOB, STAAND } = process.env;

// ---- het rekenwerk ----
{
  const data = new Map(),
    opslag = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) },
    nieuw = (sandbox = false) => {
      const bewaar = maakOpslag(sandbox, opslag),
        PR = new Progressie({ bewaar, sandbox });
      return new Garderobe(PR, bewaar);
    };
  let K = nieuw();
  const begin = { ...K.aan };
  assert.deepEqual(begin, keurig(null));
  assert.equal(K.kost(begin), 0, 'waar je mee begint is gratis');
  for (let i = 0; i < KEUS.huid.length; i++) assert.ok(K.heeft('huid', i), 'je huid koop je niet');
  const wens = { ...begin, rug: 1, bril: 1 },
    som = prijs('rug', 1) + prijs('bril', 1);
  assert.equal(K.kost(wens), som);
  assert.equal(K.draag(wens), false, 'dragen zonder kopen');
  K.PR.staat.geld = som - 1;
  assert.equal(K.koop(wens, som), false, 'te weinig geld');
  K.PR.staat.geld = som + 7;
  assert.equal(K.koop(wens, som - 5), false, 'een ander bedrag dan er stond');
  assert.ok(K.koop(wens, som));
  assert.equal(K.koop(wens, som), false, 'twee keer betaald');
  assert.equal(K.koop(wens, 0), false);
  assert.equal(K.PR.geld, 7);
  K = nieuw();
  assert.deepEqual([K.aan, K.PR.geld], [wens, 7], 'niet bewaard');
  assert.ok(K.draag(begin) && K.draag(wens), 'wat je kocht blijft van jou');
  // iemand die van voor de winkels al iets anders aanhad, houdt dat; rommel uit de opslag telt niet
  data.clear();
  data.set('md_uiterlijk', JSON.stringify({ ...begin, jas: 3, kapsel: 2 }));
  K = nieuw();
  assert.deepEqual([K.aan.jas, K.aan.kapsel, K.PR.staat.garderobe], [3, 2, ['jas3', 'kapsel2']]);
  data.set('md_progressie', JSON.stringify({ geld: 5, garderobe: ['jas3', 4, 'x', 'jas3', '<b>'] }));
  K = nieuw();
  assert.deepEqual([K.PR.staat.garderobe, K.aan.jas, K.aan.kapsel], [['jas3'], 3, 0], 'niet gekocht en toch aan');
  const Z = nieuw(true);
  assert.equal(Z.kost(wens), 0);
  assert.ok(Z.draag(wens), 'in de sandbox is alles gratis');
  // over de lijn: heen en terug hetzelfde, en van een ander nemen we alleen geldige getallen aan
  assert.deepEqual(vanRij(naarRij(wens)), wens);
  assert.deepEqual(vanRij([99, 99]), begin);
  assert.ok(keurKleren(naarRij(wens)));
  for (const raar of [undefined, 'x', [1, 'a'], [-1], [1.5], Array(30).fill(0)]) assert.ok(!keurKleren(raar));
  // alles wat geld kost is ergens te koop
  for (const k in KEUS)
    KEUS[k].forEach((_, i) => prijs(k, i) && assert.ok(WINKELS.some((w) => w.soort === waar(k, i))));
  // voor elke deur kun je staan
  const M = dorp();
  for (const w of WINKELS) {
    const x = w.x + w.uit[0] * 1.6,
      z = w.z + w.uit[1] * 1.6;
    assert.equal(winkelBij(x, z), w);
    assert.ok(!M.vast(x, z), `er staat iets voor de deur bij ${w.x}`);
    assert.equal(winkelBij(w.x + w.uit[0] * 6, w.z + w.uit[1] * 6), null);
  }
}
console.log('het rekenwerk klopt');

// ---- als bezoeker ----
const s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      MOB
        ? {
            viewport: STAAND ? { width: 390, height: 844 } : { width: 844, height: 390 },
            isMobile: true,
            hasTouch: true,
          }
        : { viewport: { width: 1200, height: 675 } },
    )
  ).newPage(),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
luister(p);
await p.addInitScript(
  (kw) => {
    window.requestAnimationFrame = (f) => {
      window.__f = f;
      return 1;
    };
    window.__stap = (n, blind) => {
      const { M } = window.__md,
        teken = M.teken;
      if (blind) M.teken = (...a) => (window.__cam = a);
      window.__t ??= performance.now() + 1e4;
      for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 60));
      M.teken = teken;
    };
    if (localStorage.getItem('md_kw')) return;
    localStorage.setItem('md_kw', JSON.stringify(kw));
    localStorage.setItem('md_geluid', 'false');
    localStorage.setItem('md_tijdstip', '"middag"');
    localStorage.setItem('md_progressie', JSON.stringify({ geld: 100, voertuigen: ['fiets'] }));
  },
  BEELD === '0' || MOB ? 'laag' : 'midden',
);
const stap = (n, blind = true) => p.evaluate(([n, b]) => __stap(n, b), [n, blind]),
  klik = (q) => p.evaluate((q) => document.querySelector(q).click(), q),
  schot = async (naam) => {
    if (BEELD === '0') return;
    await stap(14, false);
    fs.writeFileSync(
      path.join(WERK, `kleding_${MOB ? 'mob_' : ''}${STAAND ? 'staand_' : ''}${naam}.jpg`),
      await p.screenshot({ type: 'jpeg', quality: 90, timeout: 120000 }),
    );
  },
  stand = () =>
    p.evaluate(() => ({
      knop: !document.querySelector('#k_pas').hidden && document.querySelector('#k_pas span').textContent,
      open: !!document.querySelector('#passen[open]'),
      tekst: document.querySelector('#passen').innerText,
      koop: !document.querySelector('#passen .ja')?.hidden,
      kan: !document.querySelector('#passen .ja')?.disabled,
      geld: __md.PR.geld,
      aan: __md.KG.aan,
      kleren: __md.ik()?.p.kleren,
      beeld: __md.ik()?.beeld.aan,
      vlug: __md.S.vlug,
      bewaard: [localStorage.getItem('md_progressie'), localStorage.getItem('md_uiterlijk')].map(JSON.parse),
    })),
  begin = async () => {
    await p.waitForFunction(() => window.__md?.KG, null, { timeout: 120000, polling: 200 });
    await stap(3);
    await klik('#loop');
    await p.waitForTimeout(500);
    await stap(3);
    await p.waitForFunction(() => document.querySelector('#k_pas').onclick, null, { timeout: 60000, polling: 200 });
  },
  naar = async (w) => {
    await p.evaluate(
      ([x, z, k]) => __md.S.zet(x, z, k),
      [w.x + w.uit[0] * 1.6, w.z + w.uit[1] * 1.6, Math.atan2(w.uit[0], w.uit[1])],
    );
    await stap(3);
  },
  // hoe groot je bent en waar je staat in het deel van het beeld naast het venster, van 0 tot 1
  inBeeld = () =>
    p.evaluate(() => {
      __stap(3, false);
      const { cam } = __md.M,
        { p } = __md.ik(),
        v = document.querySelector('#passen').getBoundingClientRect(),
        breed = v.width > innerWidth * 0.8 ? innerWidth : v.left,
        hoog = v.width > innerWidth * 0.8 ? v.top : innerHeight,
        punt = (h) => {
          const q = cam.position
            .clone()
            .set(p.x, p.y + h, p.z)
            .project(cam);
          return [(((q.x + 1) / 2) * innerWidth) / breed, (((1 - q.y) / 2) * innerHeight) / hoog];
        };
      return [...punt(1.75), ...punt(0)];
    });
await p.goto(s.url + '#-562,-255,90');
await begin();
await p.waitForFunction(() => __md.M.staatEr(-566, 255), null, { timeout: 90000, polling: 200 });
const [kapper, , , kleding] = WINKELS;
await stap(3);
let q = await stand();
assert.equal(q.knop, false);
await naar(kleding);
q = await stand();
assert.equal(q.knop, 'Kleren passen');
await schot('knop');
if (MOB) await klik('#k_pas');
else await p.keyboard.press('e');
await p.waitForFunction(() => (__stap(1, true), __md.ik()?.beeld.aan), null, { timeout: 60000, polling: 100 });
q = await stand();
assert.ok(q.open && !q.koop && /€100/.test(q.tekst), q.tekst);
const [kx, ky, vx, vy] = await inBeeld();
console.log('je hoofd en voeten in het vrije beeld', [kx, ky, vx, vy].map((n) => n.toFixed(2)).join(' '));
assert.ok(Math.abs(kx - 0.5) < 0.12 && Math.abs(vx - 0.5) < 0.12, 'je staat niet midden naast het venster');
assert.ok(ky > 0.02 && vy < 1 && vy - ky > 0.4, 'je staat er niet helemaal op');
// en de pagina toont het spel ook echt: rechtop liet Chromium het canvas weg achter een lijst die scrolt
const vol = (await p.screenshot({ type: 'jpeg', quality: 90, timeout: 120000 })).length;
await p.evaluate(() => (document.querySelector('#doek').style.visibility = 'hidden'));
const leeg = (await p.screenshot({ type: 'jpeg', quality: 90, timeout: 120000 })).length;
await p.evaluate(() => (document.querySelector('#doek').style.visibility = ''));
assert.ok(vol > leeg * 1.15, `je ziet jezelf niet: ${vol} om ${leeg}`);
// passen kost niets, en je ziet het meteen
for (const [soort, i] of [
  ['rug', 1],
  ['bril', 1],
  ['schoen', 1],
  ['model', 2],
])
  await klik(`[name=pas_${soort}][value="${i}"]`);
q = await stand();
assert.ok(q.kleren.rug && q.kleren.bril && q.kleren.schoen && q.kleren.romp === 2);
assert.ok(q.koop && !q.kan && /€55 tekort/.test(q.tekst), q.tekst);
await schot('tekort');
assert.deepEqual([q.geld, q.aan.rug], [100, 0]);
await klik('[name=pas_model][value="1"]');
await klik('[name=pas_bril][value="0"]');
await klik('[name=pas_jas][value="3"]');
q = await stand();
assert.ok(!q.kan, 'te duur');
await klik('[name=pas_jas][value="2"]');
q = await stand();
assert.ok(q.kan && /€95/.test(q.tekst), q.tekst);
await klik('#passen .ja');
await klik('#passen .ja'); // nog een keer tikken kost niets
q = await stand();
assert.deepEqual([q.geld, q.aan.rug, q.aan.schoen, q.koop, q.vlug], [5, 1, 1, false, 1.15]);
await schot('gekocht');
// passen zonder kopen gaat weer uit
await klik('[name=pas_bril][value="1"]');
assert.equal((await stand()).kleren.bril, 1);
await klik('#passen .dicht');
await p.waitForTimeout(100);
await stap(3);
q = await stand();
assert.deepEqual([q.open, q.kleren.bril, q.aan.bril, q.beeld], [false, 0, 0, false]);
assert.equal(q.knop, 'Kleren passen');
// de kapper
await p.evaluate(() => (__md.PR.staat.geld = 200));
await naar(kapper);
assert.equal((await stand()).knop, 'Naar de kapper');
await klik('#k_pas');
await stap(3);
for (const [k, h] of [
  [3, 5],
  [4, 7],
]) {
  await klik(`[name=pas_kapsel][value="${k}"]`);
  await klik(`[name=pas_haar][value="${h}"]`);
  await schot('kapsel' + k);
}
assert.equal(await p.evaluate(() => document.querySelector('[name=pas_jas],[name=pas_huid]')), null);
await klik('#passen .ja');
q = await stand();
assert.deepEqual([q.geld, q.aan.kapsel, q.aan.haar], [155, 4, 7]);
await klik('#passen .dicht');
await p.waitForTimeout(100);
// alles is bewaard, en in het menu hangt alleen wat van jou is
await p.reload();
await begin();
q = await stand();
assert.deepEqual([q.geld, q.aan.kapsel, q.aan.haar, q.aan.rug, q.vlug], [155, 4, 7, 1, 1.15]);
const menu = await p.evaluate(() => {
  document.querySelector('#menu').showModal();
  document.querySelector('#kleed').scrollIntoView();
  return [...document.querySelectorAll('#kleed input')].map((i) => i.name.slice(3) + i.value);
});
assert.ok(
  menu.includes('kapsel4') && menu.includes('rug0') && !menu.includes('kapsel3') && !menu.includes('bril1'),
  menu.join(),
);
await schot('menu');
await klik('[name=ik_kapsel][value="0"]');
assert.equal((await stand()).bewaard[1].kapsel, 0);
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
