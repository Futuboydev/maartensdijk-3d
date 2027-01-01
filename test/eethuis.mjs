// Het eethuis aan het Maertensplein: klopt het werk (deeg, beleg, bakken, snijden, brengen en afrekenen), en kun je in het spel naar binnen
// en een pizza maken? Met beeld erachter komen er plaatjes in werk/eet_*.jpg.
//   node test/eethuis.mjs        MOB=1 node test/eethuis.mjs        node test/eethuis.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  BELEG,
  DEUR,
  Eethuis,
  GOED,
  KIJK,
  MEUBELS,
  mis,
  naarDorp,
  naarZaal,
  PLEK,
  TAFELS,
  vastIn,
  wens,
  ZWART,
} from '../src/eethuis.js';
import { ETEN } from '../src/eetzaal.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld'),
  stil = (l, r) => ({ x: naarDorp(l, r)[0], z: naarDorp(l, r)[1], vx: 0, vz: 0 });
{
  // ---- rekenen ----
  const [l, r] = naarZaal(...naarDorp(6, -1.5));
  assert.ok(Math.hypot(l - 6, r + 1.5) < 1e-3);
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-4 && Math.abs(-Math.cos(KIJK) - DEUR.u[1]) < 1e-4);
  for (const [naam, [a, b, c, d]] of Object.entries(MEUBELS)) assert.ok(vastIn((a + b) / 2, (c + d) / 2), naam);
  // je bent 27 centimeter breed naar elke kant: loop vanaf de deur overal heen waar je past
  const past = (l, r) =>
      Array.from({ length: 8 }, (_, k) => k * 0.7854).every(
        (h) => !vastIn(l + 0.27 * Math.cos(h), r + 0.27 * Math.sin(h)),
      ),
    gezien = new Set(),
    hier = [],
    rij = [[1, 0]];
  while (rij.length) {
    const [a, b] = rij.pop(),
      s = Math.round(a * 20) + ',' + Math.round(b * 20);
    if (gezien.has(s) || a < 0.4 || !past(a, b)) continue;
    gezien.add(s);
    hier.push([a, b]);
    rij.push([a + 0.05, b], [a - 0.05, b], [a, b + 0.05], [a, b - 0.05]);
  }
  for (const [naam, [a, b]] of Object.entries(PLEK))
    assert.ok(
      hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.08),
      `je komt niet bij ${naam}`,
    );
  assert.deepEqual([5, GOED[0], 12, GOED[1] + 1, ZWART + 1].map(mis), [1, 0, 0, 1, 2]);
  assert.deepEqual(new Set(Array.from({ length: 7 }, (_, i) => wens(i)).flat()), new Set(BELEG));

  const K = new Eethuis(),
    daar = (p) => stil(p[0], p[1]),
    doe = (p) => K.doe(...naarDorp(p[0], p[1]));
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.deeg), null, 'er is nog niemand');
  const uit = [];
  for (let i = 0; K.klant?.fase !== 'wacht'; i++) {
    assert.ok(i < 2000, 'de gast komt niet');
    uit.push(...K.tik(0.05, stil(5.5, 0)));
  }
  assert.deepEqual(uit, ['bel', 'vraag']);
  // alles fout: verkeerd beleg en verbrand. Dan blijft er een ster over
  for (const q of ['deeg', 'rol', 'rol', 'rol']) assert.equal(doe(PLEK.deeg)[0], q);
  assert.equal(doe(PLEK.oven), null, 'eerst saus en kaas');
  doe(PLEK.saus);
  doe(PLEK.kaas);
  assert.deepEqual(doe(PLEK.olijf), ['beleg', false, 'olijf']);
  assert.equal(doe(PLEK.oven)[0], 'oven');
  uit.length = 0;
  for (let i = 0; i < 20 * (ZWART + 1); i++) uit.push(...K.tik(0.05, daar(PLEK.oven)));
  assert.deepEqual(uit, ['gaar', 'donker']);
  assert.deepEqual(doe(PLEK.oven), ['haal', 2]);
  assert.equal(doe(PLEK.tafel0), null, 'eerst snijden');
  doe(PLEK.deeg);
  assert.deepEqual(doe(PLEK.tafel0), ['breng', 1]);
  assert.equal(doe(PLEK.tafel0), null, 'hij eet nog');
  uit.length = 0;
  for (let i = 0; i < 20 * (ETEN + 1); i++) uit.push(...K.tik(0.05, daar(PLEK.tafel0)));
  assert.deepEqual(uit, ['op']);
  assert.deepEqual(doe(PLEK.tafel0).slice(1), [1, true, 1, true]);
  assert.ok(K.vuil.has(0));
  assert.deepEqual(doe(PLEK.tafel0), ['ruim', 0]);

  // doe steeds wat het kaartje zegt
  const G = new Eethuis(),
    gedaan = {},
    tafels = new Set();
  G.binnen = true;
  let sta = null;
  for (let i = 0; G.keer < 21; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    if (plek && sta !== plek) {
      sta = plek;
      G.tik(1.5, daar(plek));
      continue;
    }
    G.tik(0.1, plek ? daar(plek) : stil(5.5, 0));
    if (!plek || wat === 'bakt') continue;
    if (wat === 'reken') tafels.add(G.klant.tafel);
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (wat === 'reken') assert.deepEqual(w.slice(1), [3, true, 3, true]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.equal(tafels.size, TAFELS.length);
  assert.equal(gedaan.rol, 63);
  G.stop();
  assert.ok(!G.klant && !G.pizza && !G.vuil.size);
  console.log('rekenen goed');
}

// ---- in het spel ----
const s = await server(),
  b = await browser(),
  p = await b.newPage(
    MOB
      ? { viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 720 } },
  ),
  foto = async (naam) =>
    BEELD && (await p.screenshot({ path: path.join(WERK, `eet_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
luister(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => m.type() === 'error' && fouten.push(m.text()));
await p.addInitScript(() => {
  let rij = [],
    tijd = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      tijd += 33;
      const nu = rij;
      rij = [];
      for (const f of nu) f(performance.now() + tijd);
      window.__md?.M.R.getContext().finish();
    }
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.PZ, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('eethuis'), __md.MI.begin('eethuis')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, PZ, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await PZ.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!PZ.kapot,
      zin: PZ.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar het eethuis aan het Maertensplein.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, PZ } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!PZ.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: PZ.binnen, x: S.x, z: S.z };
  },
  [naarDorp(-1.4, 0), KIJK],
);
assert.ok(w.binnen, 'je komt er lopend niet in: ' + JSON.stringify(naarZaal(w.x, w.z)));
await foto('binnen');

/** ga staan, kijk ergens naar, en druk op de knop als die dit zegt */
const doe = async (plek, naar, tekst, naam, hoogte = -0.25) => {
  const [x, z] = naarDorp(plek[0], plek[1]),
    [a, c] = naarDorp(...naar),
    knop = await p.evaluate(
      ([x, z, kijk, hoogte]) => {
        const { S } = __md;
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte });
        __frame(3);
        const q = document.querySelector('#k_eet');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_eet');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { PZ } = __md;
    for (let i = 0; i < tel * 20; i++) PZ.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.PZ;
    K.geenKlant(0);
    K.pizza = null;
    K.keer = nr;
  }, nr);
  await vooruit(14);
  assert.equal(await p.evaluate(() => __md.PZ.K.klant?.fase), 'wacht');
};
const geld = await p.evaluate(() => __md.PR.geld);
// een pizza met salami, paprika en olijven
await klant(3);
await foto('gast');
assert.equal(await p.evaluate(() => __md.PZ.stap().zin), 'Pak een bol deeg bij de werkbank.');
const bank = (r) => [4.9, r];
await doe(PLEK.deeg, bank(1), /^Pak een bol deeg$/, null, -0.75);
await doe(PLEK.deeg, bank(1), /^Rol het deeg uit$/, 'deeg', -0.75);
await vooruit(0.6);
await doe(PLEK.deeg, bank(1), /^Rol het deeg uit$/, 'rol', -0.75);
await vooruit(0.2);
await foto('rolt');
await vooruit(0.6);
await doe(PLEK.deeg, bank(1), /^Rol het deeg uit$/, null, -0.75);
await vooruit(0.8);
await doe(PLEK.saus, bank(1.75), /^Doe er saus op$/, 'plat', -0.7);
await vooruit(0.8);
await doe(PLEK.kaas, bank(2.16), /^Strooi er kaas op$/, 'saus', -0.7);
await vooruit(0.8);
for (const [q, naam] of [
  ['salami', 'salami'],
  ['paprika', 'paprika'],
  ['olijf', 'olijven'],
]) {
  await doe(PLEK[q], bank(PLEK[q][1]), new RegExp(`^Leg erop: ${naam}$`), q === 'salami' && 'kaas', -0.7);
  await vooruit(0.6);
}
await foto('belegd');
await doe(PLEK.oven, [7.1, 3.1], /^Schuif hem in de oven$/, 'oven', -0.3);
await vooruit(5);
await foto('bakt');
await vooruit(6);
await doe(PLEK.oven, [7.1, 3.1], /^Haal eruit: precies goed$/, 'gaar', -0.3);
if (MOB) {
  await p.evaluate(([x, z]) => (__md.S.zet(x, z, 0), __frame(3)), naarDorp(...PLEK.deeg));
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_eet'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_eet'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await vooruit(0.5);
await doe(PLEK.deeg, bank(1), /^Snijd de pizza$/, 'gebakken', -0.75);
await vooruit(0.35);
await foto('snijdt');
await vooruit(1);
const nr = await p.evaluate(() => __md.PZ.K.klant.tafel),
  T = TAFELS[nr],
  tafel = PLEK['tafel' + nr];
await foto('stukken');
await doe(tafel, [T[0] - 0.2, T[1]], /^Zet de pizza neer$/, 'breng', -0.45);
await vooruit(4);
await foto('eet');
await vooruit(ETEN);
await doe(tafel, [T[0] - 0.4, T[1]], /^Reken af$/, 'klaar', -0.3);
w = await p.evaluate((geld) => ({ keer: __md.PZ.K.keer, erbij: __md.PR.geld - geld }), geld);
assert.equal(w.keer, 4);
assert.ok(w.erbij >= 48, `de gast geeft €${w.erbij}`);
await vooruit(1.6);
await foto('weg');
await doe(tafel, T, /^Ruim het bord op$/, 'vuil', -0.6);
if (BEELD)
  for (const [naam, plek, kijk, nacht] of [
    ['voor', [6.1, 0.2], [1.5, 2.4]],
    ['zaal', [1.0, 0], [3.4, 3.4]],
    ['keuken', [5.7, 0.3], [6.4, 3.0]],
    ['schilderijen', [2.6, 1.0], [2.4, 4.6]],
    ['kaart', [5.6, -0.4], [7.6, 0]],
    ['nacht', [0.95, 0], [6, 1.6], true],
  ]) {
    const [x, z] = naarDorp(...plek),
      [a, c] = naarDorp(...kijk);
    await p.evaluate(
      ([x, z, kijk, nacht]) => {
        const { S } = __md;
        if (nacht) document.querySelector('#tijdstip input[value="nacht"]').click();
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: -0.1 });
        __frame(6);
      },
      [x, z, Math.atan2(x - a, z - c), nacht],
    );
    await foto(naam);
  }

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, PZ } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (PZ.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: PZ.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_eet').hidden,
    };
  },
  [naarDorp(1.6, 0), KIJK + Math.PI],
);
assert.ok(!w.binnen && !w.zaal && !w.knop, 'je komt er niet uit');
assert.ok(naarZaal(w.x, w.z)[0] < -0.5);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
