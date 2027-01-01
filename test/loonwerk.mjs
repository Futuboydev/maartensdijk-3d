// Loonwerk: klopt de lijst met klussen, de sterren en het geld, en brengt elke klus je met de goede machine naar het werk?
// Met beeld erachter komen er plaatjes van het venster in werk/loonwerk_*.jpg.
//   node test/loonwerk.mjs          MOB=1 node test/loonwerk.mjs          node test/loonwerk.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import { KEUS, KLUSSEN, Loonwerk, SOORTEN } from '../src/loonwerk.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

{
  const L = new Loonwerk(),
    gezien = new Set();
  assert.deepEqual(L.aanbod(), L.aanbod(), 'de lijst verspringt');
  assert.deepEqual(
    L.aanbod(() => false),
    [],
  );
  assert.ok(L.aanbod((s) => s === 'ploeg').every((k) => k.soort === 'ploeg'));
  let vorig = null;
  for (let i = 0; i < 80; i++) {
    const lijst = L.aanbod();
    assert.equal(lijst.length, KEUS);
    assert.equal(new Set(lijst.map((k) => k.klant)).size, KEUS, 'twee keer dezelfde boer');
    assert.ok(!lijst.some((k) => k.soort === vorig), 'dezelfde klus twee keer achter elkaar');
    for (const k of lijst) {
      gezien.add(k.soort);
      assert.ok(KLUSSEN[k.soort].hoeveel.includes(k.hoeveel) && k.loon >= 60 && k.loon <= 250, JSON.stringify(k));
    }
    const k = lijst[i % KEUS];
    vorig = k.soort;
    L.begin(k, 1000);
    assert.equal(L.tik(1, 1000 + k.hoeveel * 0.6), null);
    // een teller die opnieuw begint kost je niets
    assert.equal(L.tik(1, 0), null);
    assert.ok(Math.abs(L.klus.klaar - k.hoeveel * 0.6) < 1e-6);
    const af = L.tik(1, k.hoeveel * 0.45);
    assert.equal(af.sterren, 3);
    assert.ok(af.geld >= k.loon * 1.5 - 3);
    assert.equal(L.klus, null);
  }
  assert.equal(gezien.size, SOORTEN.length, 'niet elke klus komt voorbij');
  assert.equal(L.trede, 3);
  assert.equal(L.nog, null);
  const B = new Loonwerk(JSON.parse(JSON.stringify(L.schrijf())));
  assert.deepEqual(B.aanbod(), L.aanbod());
  // te laat: minder sterren, maar altijd het afgesproken loon
  const [k] = B.aanbod(),
    { tijd } = KLUSSEN[k.soort];
  for (const [t, sterren] of [
    [tijd - 1, 3],
    [tijd + 1, 2],
    [tijd * 2 + 1, 1],
  ]) {
    B.begin(k, 0);
    B.tik(t, 0);
    const af = B.tik(0, k.hoeveel);
    assert.equal(af.sterren, sterren);
    assert.ok(af.geld >= k.loon - 3);
  }
  const voor = B.gedaan;
  B.begin(k, 0);
  B.stop();
  assert.equal(B.gedaan, voor);
  assert.ok(!B.aanbod().some((q) => q.soort === k.soort), 'een klus die je teruggeeft staat er meteen weer');
  for (const fout of [null, 5, 'x', { gedaan: -1 }, { gedaan: 2, sterren: 99 }, { nr: 1.5, laatste: 'nee' }]) {
    const q = new Loonwerk(fout);
    assert.equal(q.sterren, 0);
    assert.equal(q.aanbod().length, KEUS);
  }
  console.log('rekenen goed');
}

const mobiel = !!process.env.MOB,
  beelden = process.argv[2] === 'beeld',
  fouten = [],
  s = await server(),
  b = await browser(),
  c = await b.newContext(
    mobiel
      ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1000, height: 640 } },
  ),
  p = await c.newPage();
p.on('pageerror', (e) => fouten.push(e.message));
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
  try {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
  } catch {}
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.BK?.klaar && __md.R.vloot.chinook, null, { timeout: 90000, polling: 100 });
await p.evaluate(() => document.querySelector('#b_trekker').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForFunction(() => __md.R.v?.soort === 'trekker', null, { timeout: 60000, polling: 100 });
await p.waitForFunction(() => (__frame(1), __md.LK && __md.BK.EK.klaar && __md.AK.klaar && __md.VK.klaar), null, {
  timeout: 90000,
  polling: 200,
});
const foto = async (naam) => {
    if (beelden) await p.screenshot({ path: path.join(WERK, `loonwerk_${naam}${mobiel ? '_mob' : ''}.jpg`) });
  },
  geld = () => p.evaluate(() => __md.PR.geld);
// via het venster met missies
await p.evaluate(() => (__md.MI.menu(), document.querySelector('[data-missie="loonwerk"] button').click()));
await p.waitForSelector('#loonwerk[open]');
assert.equal(await p.locator('#loonwerk [data-klus]').count(), KEUS);
await foto('lijst');
const breed = await p.evaluate(() => {
  const d = document.querySelector('#loonwerk');
  return [d.scrollWidth - d.clientWidth, d.getBoundingClientRect().right - innerWidth];
});
assert.ok(breed[0] <= 1 && breed[1] <= 0, 'het venster is te breed: ' + breed);
await p.evaluate(() => document.querySelector('#loonwerk').close());
// elke klus die nu kan: aannemen, met de goede machine op pad, afmaken en betaald worden
const kan = await p.evaluate((L) => L.filter((k) => [__md.LK.kan(k, 3)].flat().some((v) => v !== false)), SOORTEN);
for (const k of ['maaier', 'balen', 'kipper', 'gelekipper', 'giertank', 'voeren', 'ploeg'])
  assert.ok(kan.includes(k), k + ' staat niet op de lijst: ' + kan);
assert.ok(!kan.includes('zaaier'), 'zaaien kan voor het ploegen');
let eerst = await geld();
for (const soort of kan) {
  await p.evaluate((soort) => {
    const { LK } = __md,
      kan = LK.kan;
    LK.kan = (s) => s === soort;
    LK.menu();
    LK.kan = kan;
    document.querySelector('#loonwerk [data-klus] button').click();
  }, soort);
  await p.waitForFunction(
    (soort) => {
      __frame(1);
      const { BK, AK, VK } = __md,
        w = BK.metWagen ? 'balen' : BK.werktuig?.W.soort;
      return BK.hangt && (w === soort || (soort === 'voeren' && VK.W.trekker) || (soort === 'hakselaar' && BK.GK.zelf));
    },
    soort,
    { timeout: 20000, polling: 100 },
  );
  await p.evaluate(() => __frame(3));
  const kaartje = await p.locator('#missie').innerText();
  assert.ok(kaartje.length > 20, soort + ': geen kaartje');
  if (soort === kan[0]) {
    await foto('kaartje');
    const over = await p.evaluate(() => {
      const [a, b] = ['#missie', '#erfvak'].map((q) => document.querySelector(q).getBoundingClientRect());
      return b.width && a.left < b.right && b.left < a.right && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    });
    assert.ok(!over, 'de machines staan over het kaartje heen');
  }
  // doen alsof het werk gedaan is: de teller van de machine loopt op
  const zin = await p.evaluate((soort) => {
    const { LK } = __md,
      { klus } = LK.L,
      teller = LK.teller.bind(LK);
    LK.teller = (s) => teller(s) + (s === soort ? klus.hoeveel : 0);
    LK.tik(0.1);
    LK.teller = teller;
    return document.querySelector('#melding').textContent;
  }, soort);
  assert.match(zin, /★★★.*klaar/, soort);
  const nu = await geld();
  assert.ok(nu >= eerst + 60, soort + ' levert niets op');
  eerst = nu;
}
console.log(kan.join(', ') + ' goed');
// de echte teller: een stuk ploegen telt mee
await p.evaluate(() => {
  const { LK } = __md,
    kan = LK.kan;
  LK.kan = (s) => s === 'ploeg';
  LK.menu();
  LK.kan = kan;
  document.querySelector('#loonwerk [data-klus] button').click();
});
await p.waitForFunction(() => (__frame(1), __md.AK.W.trekker && __md.LK.L.klus), null, {
  timeout: 20000,
  polling: 100,
});
const deel = await p.evaluate(() => {
  const { AK, R, BK, LK } = __md,
    A = AK.akker;
  R.v.v = 0;
  R.v.neerzetten(...A.uit(8, 90), Math.atan2(A.langs[0], A.langs[1]));
  __frame(2);
  AK.werk();
  for (let i = 0; i < 270; i++) {
    R.v.in.gas = 1;
    R.v.tik(1 / 30);
    BK.beweeg(1 / 30);
  }
  R.v.in.gas = 0;
  __frame(3);
  return LK.L.klus.klaar;
});
assert.ok(deel > 20, 'het ploegen telt niet: ' + deel);
await p.evaluate(() => __md.LK.menu());
await foto('bezig');
assert.equal(await p.locator('#loonwerk [data-klus]').count(), 1);
await p.evaluate(() => document.querySelector('#loonwerk button.licht').click());
assert.equal(await p.evaluate(() => __md.LK.L.klus), null);
assert.equal(await p.locator('#loonwerk [data-klus]').count(), KEUS);
assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('md_loonwerk')).gedaan > 5), 'niet bewaard');
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log(mobiel ? 'telefoon goed' : 'laptop goed');
