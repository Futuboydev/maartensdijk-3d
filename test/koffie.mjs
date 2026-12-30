// Belt als bezoeker aan bij het koffiehuisje, drinkt koffie, eet gebak en loopt weer naar buiten. Beelden in werk/koffie_*.jpg.
//   node test/koffie.mjs            laptop
//   MOB=1 node test/koffie.mjs      telefoon      BEELD=0  zonder beelden
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { DEUR, KIJK, KOFFIEPLEK, naarDorp, naarHuis } from '../src/koffieplek.js';
import { dorp } from './dorp.mjs';
import { KAMER, Koffie, MEUBELS, vastIn } from '../src/koffie.js';

// ---- rekenen, zonder browser ----
{
  const [x, z] = naarDorp(4, -2),
    [l, r] = naarHuis(x, z);
  assert.ok(Math.hypot(l - 4, r + 2) < 1e-3);
  const M = dorp();
  assert.ok(M.vast(...naarDorp(3, 0)) && !M.vast(...naarDorp(-1, 0)));
  assert.ok(!M.vast(KOFFIEPLEK.x, -KOFFIEPLEK.y), 'de kaartplek moet vrij zijn');
  assert.equal(new Koffie().kan(-202.2, -484.4), null, 'de oude koffieplek is weg');
  for (let l = 0; l < 2.6; l += 0.1) for (const r of [-0.27, 0, 0.27]) assert.ok(!vastIn(l, r), `vast op ${l}, ${r}`);
  for (const [n, [a, b, c, d]] of Object.entries(MEUBELS)) assert.ok(vastIn((a + b) / 2, (c + d) / 2), n);
  assert.ok(vastIn(KAMER.diep + 0.1, 0) && vastIn(0, 2));
  // het hele bezoek: pas opstaan als alles op is, en elke stap komt een keer
  const K = new Koffie(),
    voor = naarDorp(-1, 0),
    s = { x: voor[0], z: voor[1], vx: 0, vz: 0 },
    wacht = (n) => {
      const uit = [];
      for (let i = 0; i < n * 60; i++) {
        const w = K.tik(1 / 60, s);
        if (w) uit.push(w);
      }
      return uit;
    };
  assert.equal(K.kan(0, 0), null);
  assert.equal(K.doe(s.x, s.z), 'bel');
  assert.equal(K.doe(s.x, s.z), null, 'je kunt niet nog eens bellen');
  assert.deepEqual(wacht(3), ['in']);
  K.binnen = true;
  K.begin();
  [s.x, s.z] = naarDorp(1, 0);
  wacht(2);
  assert.equal(K.doe(s.x, s.z), 'zitten');
  assert.deepEqual(wacht(20), ['bord', 'schenkt', 'klaar']);
  assert.ok(K.kop === 1 && K.bord === 1);
  const gedaan = [];
  for (let i = 0; i < 6; i++) {
    gedaan.push(K.doe(s.x, s.z));
    assert.equal(K.kan(s.x, s.z), null, 'twee dingen tegelijk');
    wacht(2.5);
  }
  assert.deepEqual(gedaan, ['slok', 'hap', 'slok', 'hap', 'slok', 'hap']);
  assert.ok(K.kop < 0.01 && K.op);
  assert.equal(K.doe(s.x, s.z), 'opstaan');
  [s.x, s.z] = naarDorp(0.4, 0);
  [s.vx, s.vz] = DEUR.u.map((q) => -q);
  assert.equal(K.tik(1 / 60, s), 'uit');
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-3);
}
console.log('rekenen goed');

// ---- als bezoeker ----
const mob = !!process.env.MOB,
  metBeeld = process.env.BEELD !== '0',
  s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      mob
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 960, height: 540 } },
    )
  ).newPage(),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => /THREE.*(Shader|Program)|ERROR:/.test(m.text()) && fouten.push(m.text().slice(0, 900)));
luister(p);
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => {
    window.__f = f;
    return 1;
  };
  window.__stap = (n, blind) => {
    const { M } = window.__md,
      teken = M.teken;
    if (blind) M.teken = () => {};
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 60));
    M.teken = teken;
  };
  try {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'true');
  } catch {}
});
const stap = (n, blind = true) => p.evaluate(([n, b]) => __stap(n, b), [n, blind]),
  foto = async (n) => {
    if (!metBeeld) return;
    await stap(10, false);
    await p.evaluate(() => __md.M.R.getContext().finish());
    const naam = path.join(WERK, `koffie_${mob ? 'mob_' : ''}${n}.jpg`);
    await p.screenshot({ path: naam, quality: 90, type: 'jpeg', timeout: 120000 });
  },
  zet = (l, r, k) => p.evaluate(([x, z, k]) => __md.S.zet(x, z, k), [...naarDorp(l, r), k]),
  lees = () =>
    p.evaluate(() => ({
      binnen: __md.KH.binnen,
      zit: __md.KH.zit,
      zaal: !!__md.M.zaal,
      beeld: !!__md.KH.beeld,
      fase: __md.KH.K.fase,
      x: __md.S.x,
      z: __md.S.z,
      knop: document.querySelector('#k_koffie').hidden ? null : document.querySelector('#k_koffie span').textContent,
      meld: document.querySelector('#melding').textContent,
    })),
  druk = async () => {
    await (mob ? p.tap('#k_koffie') : p.keyboard.press('e'));
    await stap(1);
  };
const [bx, bz] = naarDorp(-9, 2);
await p.goto(`${s.url}#${bx.toFixed(0)},${(-bz).toFixed(0)},290`);
await p.waitForFunction(() => window.__md, null, { timeout: 60000, polling: 100 });
await (mob ? p.tap('#loop') : p.click('#loop'));
await p.waitForTimeout(260);
await stap(2, false);
await p.waitForFunction(() => (__stap(1, true), __md.KH), null, { timeout: 60000, polling: 100 });
await zet(-9, 2.2, KIJK - 0.2);
await stap(3);
let q = await lees();
assert.match(q.meld, /verse koffie/);
assert.equal(q.knop, null, 'de bel is te ver weg');
// De kaart wijst de nieuwe ingang aan.
await (mob ? p.tap('#k_kaart') : p.keyboard.press('m'));
await p.locator('#plekken button').filter({ hasText: 'Koffie aan de Tolakkerweg' }).click();
await p.waitForFunction(([x, z]) => Math.hypot(__md.S.x - x, __md.S.z - z) < 0.6, [KOFFIEPLEK.x, -KOFFIEPLEK.y], {
  polling: 100,
  timeout: 10000,
});
await stap(2);
assert.equal((await lees()).knop, 'Aanbellen');
await zet(-9, 2.2, KIJK - 0.2);
await stap(2);
await foto('huisje');
// je loopt niet door de muur of de dichte deur
await zet(-1.5, 0, KIJK);
await p.evaluate(() => (__md.S.t.v = 1));
await stap(120);
await p.evaluate(() => (__md.S.t.v = 0));
q = await lees();
assert.ok(naarHuis(q.x, q.z)[0] < 0.05 && !q.binnen, 'je loopt door de dichte deur');
assert.equal(q.knop, 'Aanbellen');
await foto('deur');
await druk();
await p.waitForFunction(() => __md.KH.beeld, null, { timeout: 30000, polling: 100 });
await stap(110);
q = await lees();
assert.ok(q.binnen && q.zaal, 'de deur gaat niet open');
assert.match(q.meld, /visite/);
await foto('welkom');
if (!mob) {
  await p.keyboard.press('r');
  await stap(2);
  assert.match((await lees()).meld, /naar buiten/);
}
await stap(90);
assert.equal((await lees()).knop, 'Ga aan tafel');
await druk();
assert.ok((await lees()).zit);
for (const [n, naam] of [
  [170, 'aanrecht'],
  [185, 'komt'],
  [100, 'schenkt'],
]) {
  await stap(n);
  assert.equal((await lees()).knop, null, 'de knop hoort weg te zijn');
  await foto(naam);
}
await stap(420);
await foto('tafel');
// De kamer geeft eenmaal per seconde de activiteit van iedere zittende speler door.
// Eerst alle stoelen vol, daarna één speler weg en één erbij in een andere volgorde.
const visite = (...rij) =>
  p.evaluate((rij) => {
    __md.KH.beeld.visite(rij.map(([id, stoel = 1]) => ({ id, saldo: { stoel } })));
  }, rij);
const gasten = () =>
  p.evaluate(() => {
    const b = __md.KH.beeld;
    return Object.fromEntries(
      [...b.bezoek]
        .filter(([, p]) => p.g.visible)
        .map(([id, p]) => [
          id,
          {
            plek: p.g.position.toArray(),
            kop: p.kop.position.y,
            vol: p.koffie.visible,
            gebak: p.gebak.filter((q) => q.visible).length,
            hap: p.hap.visible,
            vork: p.vork.position.y,
            eigen: p.kop.geometry === b.d.kop.geometry && p.kop !== b.d.kop,
          },
        ]),
    );
  });
await visite([1], [2], [3], [4], [5]);
await stap(2);
const vol = await gasten();
assert.equal(new Set(Object.values(vol).map((g) => g.plek.join(','))).size, 5);
assert.ok(Object.values(vol).every((g) => g.eigen && g.gebak === 3 && g.vol));
await visite([2, 2], [3, 3], [4], [5], [0]);
await stap(44);
await visite([0], [5], [4], [3, 3], [2, 2]);
await stap(3);
const eet = await gasten();
assert.ok(!eet[1]);
assert.deepEqual(eet[0].plek, vol[1].plek);
for (const id of [2, 3, 4, 5]) assert.deepEqual(eet[id].plek, vol[id].plek);
assert.ok(eet[2].kop > 1.1 && eet[2].gebak === 3 && eet[2].vork < 0.8);
assert.ok(eet[3].hap && eet[3].gebak === 2 && eet[3].vork > 1.1 && eet[3].kop < 0.8);
// Meet aan de 3D-modellen zelf. Alleen de hoogte testen mist een kopje achter het gezicht.
const afstanden = await p.evaluate(() => {
  const b = __md.KH.beeld,
    drinker = b.bezoek.get(2),
    eter = b.bezoek.get(3);
  const punt = (deel, x, y, z) => deel.localToWorld(deel.position.clone().set(x, y, z));
  const mond = (g) => punt(g.hoofd, 0, 0.681, -0.103);
  return [
    punt(drinker.kop, 0, 0.067, -0.04).distanceTo(mond(drinker)),
    punt(eter.vork, 0, 0.012, 0).distanceTo(mond(eter)),
    punt(drinker.arm[1].n, 0, -drinker.L2, 0).distanceTo(punt(drinker.kop, -0.06, 0.035, 0)),
    punt(eter.arm[0].n, 0, -eter.L2, 0).distanceTo(punt(eter.vork, 0, 0, 0.105)),
  ];
});
assert.ok(
  afstanden.every((a) => a < 0.025),
  'Afstand bij mond of hand in meters ' + afstanden.join(', '),
);
await foto('visite');
await stap(100);
const terug = await gasten();
assert.equal(terug[2].kop, vol[2].kop);
assert.equal(terug[3].vork, vol[3].vork);
assert.equal(terug[3].gebak, 2);
assert.ok(!terug[3].hap);
for (let i = 0; i < 2; i++) {
  await visite([2], [3]);
  await visite([2, 2], [3, 3]);
  await stap(120);
}
const op = await gasten();
assert.equal(op[2].vol, false);
assert.equal(op[3].gebak, 0);
await visite();
assert.deepEqual(await gasten(), {});
await visite([2], [3]);
await stap(2);
assert.deepEqual(await gasten(), { 2: vol[1], 3: vol[2] });
assert.equal((await lees()).knop, 'Neem een slok', 'visite eet niet van je eigen bord');
console.log('Vijf vaste plekken, koffie en gebak goed');

for (const [i, w] of ['slok', 'hap', 'slok', 'hap', 'slok', 'hap'].entries()) {
  assert.equal((await lees()).knop, 'Neem een ' + w);
  await druk();
  await stap(46);
  if (i < 2) await foto(w);
  await stap(100);
}
await foto('op');
assert.equal((await lees()).knop, 'Sta op');
await druk();
q = await lees();
assert.ok(!q.zit && q.binnen);
assert.deepEqual(await gasten(), {}, 'visite na opstaan');
await stap(20);
await foto('dag');
// zelf weer naar buiten lopen
await zet(1.6, 0, KIJK + Math.PI);
await p.evaluate(() => (__md.S.t.v = 1));
await stap(90);
await p.evaluate(() => (__md.S.t.v = 0));
q = await lees();
assert.ok(!q.binnen && !q.zaal && naarHuis(q.x, q.z)[0] < -1, 'je komt niet buiten');
// nog een keer naar binnen, en dan met de kaart weg terwijl je zit
await zet(-1.2, 0, KIJK);
await stap(2);
await druk();
await stap(230);
assert.match((await lees()).meld, /rook je al/);
await druk();
await stap(60);
assert.ok((await lees()).zit);
await (mob ? p.tap('#k_kaart') : p.keyboard.press('m'));
await p.locator('#plekken button').first().click();
await p.waitForFunction(() => !__md.KH.binnen, null, { timeout: 5000, polling: 50 });
await stap(3);
q = await lees();
assert.ok(
  !q.binnen && !q.zaal && !q.zit && !q.knop && Math.hypot(...naarHuis(q.x, q.z)) > 100,
  'de kaart brengt je niet weg',
);
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
