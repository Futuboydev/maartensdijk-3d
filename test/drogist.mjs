// De drogist aan het Maertensplein: klopt het werk (vullen, geur, roeren, inpakken en afrekenen), en kun je in het spel naar binnen en
// zelf badzout maken? Met beeld erachter komen er plaatjes in werk/drogist_*.jpg.
//   node test/drogist.mjs        MOB=1 node test/drogist.mjs        node test/drogist.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  DEUR,
  Drogist,
  GEUREN,
  KIJK,
  MEUBELS,
  mis,
  naarDorp,
  naarZaal,
  PLEK,
  SOORTEN,
  vastIn,
  wens,
} from '../src/drogist.js';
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
  assert.deepEqual([0.95, 1.05, 1.2, 1.3].map(mis), [0, 0, 1, 2]);
  const vraag = Array.from({ length: 12 }, (_, i) => wens(i));
  assert.equal(new Set(vraag.map((w) => w.soort + w.geur)).size, 12, 'alles wordt een keer gevraagd');
  assert.ok(vraag.every((w) => SOORTEN.includes(w.soort) && GEUREN.includes(w.geur)));

  const K = new Drogist(),
    daar = (p) => stil(p[0], p[1]),
    doe = (p) => K.doe(...naarDorp(p[0], p[1]));
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.zeep), null, 'er is nog niemand');
  const uit = [];
  for (let i = 0; K.klant?.fase !== 'wacht'; i++) {
    assert.ok(i < 2000, 'de klant komt niet');
    uit.push(...K.tik(0.05, stil(6, 0)));
  }
  assert.deepEqual(uit, ['bel', 'vraag']);
  assert.deepEqual(K.klant.wil, { soort: 'badzout', geur: 'lavendel', cadeau: true });
  // weggooien mag, en alles fout geeft een ster
  assert.deepEqual(doe(PLEK.shampoo), ['pak', 'shampoo']);
  assert.equal(K.taak[0], 'spoel');
  assert.equal(doe(PLEK.spoel)[0], 'spoel');
  assert.deepEqual(doe(PLEK.zeep), ['pak', 'zeep']);
  assert.equal(doe(PLEK.munt), null, 'eerst vullen');
  assert.equal(doe(PLEK.kraan)[0], 'vul');
  K.tik(1, daar(PLEK.kraan));
  assert.deepEqual(doe(PLEK.kraan), ['stop', false, false], 'nog niet vol');
  assert.equal(doe(PLEK.kraan)[0], 'vul');
  uit.length = 0;
  for (let i = 0; K.loopt; i++) {
    assert.ok(i < 400);
    uit.push(...K.tik(0.05, daar(PLEK.kraan)));
  }
  assert.deepEqual(uit, ['streep', 'over']);
  assert.deepEqual(doe(PLEK.munt), ['druppel', false]);
  assert.notEqual(doe(PLEK.lavendel)?.[0], 'druppel', 'geen twee geuren door elkaar');
  for (let i = 0; i < 2; i++) assert.equal(doe(PLEK.munt)[0], 'druppel');
  for (const q of ['roer', 'roer', 'roer']) assert.equal(doe(PLEK.meng)[0], q);
  assert.deepEqual(doe(PLEK.meng), ['dop', false]);
  assert.equal(doe(PLEK.kassa), null, 'eerst inpakken');
  assert.deepEqual(
    ['papier', 'strik'].map(() => doe(PLEK.inpak)[0]),
    ['papier', 'strik'],
  );
  assert.deepEqual(doe(PLEK.kassa), ['reken', 1, true, 1, true]);
  assert.ok(!K.fles && K.keer === 1);

  // doe steeds wat het kaartje zegt
  const G = new Drogist(),
    gedaan = {};
  G.binnen = true;
  let sta = null;
  for (let i = 0; G.keer < 24; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    if (plek && sta !== plek) {
      sta = plek;
      if (!G.loopt) G.tik(1.5, daar(plek));
      continue;
    }
    G.tik(0.1, plek ? daar(plek) : stil(6, 0));
    if (!plek || (wat === 'stop' && G.fles.vol < 1)) continue;
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (wat === 'reken') assert.deepEqual(w.slice(1, 4), [3, true, 3]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.ok(gedaan.druppel === 72 && gedaan.roer === 72 && !gedaan.spoel);
  assert.ok(gedaan.strik > 5 && gedaan.tas > 5 && gedaan.strik + gedaan.tas === 24);
  G.stop();
  assert.ok(!G.klant && !G.fles && !G.loopt);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `drogist_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.ZP, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('drogist'), __md.MI.begin('drogist')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, ZP, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await ZP.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!ZP.kapot,
      zin: ZP.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de drogist aan het Maertensplein.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, ZP } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!ZP.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: ZP.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_drogist');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_drogist');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { ZP } = __md;
    for (let i = 0; i < tel * 20; i++) ZP.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.ZP;
    K.geenKlant(0);
    K.leeg();
    K.keer = nr;
  }, nr);
  await vooruit(14);
  assert.equal(await p.evaluate(() => __md.ZP.K.klant?.fase), 'wacht');
};
const geld = await p.evaluate(() => __md.PR.geld),
  vul = () =>
    p.evaluate(() => {
      const { ZP } = __md;
      for (let i = 0; i < 400 && ZP.K.fles.vol < 0.95; i++) ZP.tik(0.02);
    });
// badzout met lavendel, als cadeautje
await klant(0);
await foto('vraagt');
assert.equal(await p.evaluate(() => __md.ZP.stap().zin), 'Pak een lege fles of pot voor badzout.');
await doe(PLEK.badzout, [5.75, -4.3], /^Pak een fles: badzout$/, 'kast', -0.15);
await doe(PLEK.kraan, [7.04, -2.75], /^Draai de kraan open$/, 'leeg', -0.55);
await vooruit(1.8);
await doe(PLEK.kraan, [7.04, -2.75], /^Stop: nog niet vol$/, 'vult', -0.55);
await doe(PLEK.kraan, [7.04, -2.75], /^Draai de kraan open$/, null, -0.55);
await vul();
await doe(PLEK.kraan, [7.04, -2.75], /^Stop: bij de streep$/, 'vol', -0.55);
for (let i = 1; i < 4; i++) {
  await doe(PLEK.lavendel, [7.0, -2.0], new RegExp(`^Druppel lavendel: ${i} van 3$`), i === 3 && 'gedruppeld', -0.55);
  await vooruit(i === 1 ? 0.15 : 0.9);
  if (i === 1) await foto('druppel');
}
for (let i = 1; i < 4; i++) {
  await doe(PLEK.meng, [7.0, 0.25], new RegExp(`^Roer: ${i} van 3$`), i === 2 && 'roert', -0.55);
  await vooruit(0.95);
}
await doe(PLEK.meng, [7.0, 0.25], /^Doe de dop erop$/, 'gemengd', -0.55);
await vooruit(0.8);
await foto('klaar');
if (MOB) {
  await p.evaluate(([x, z]) => (__md.S.zet(x, z, 0), __frame(3)), naarDorp(...PLEK.inpak));
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_drogist'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_drogist'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await doe(PLEK.inpak, [5.2, 1.22], /^Pak het in$/, 'toonbank', -0.5);
await vooruit(0.9);
await doe(PLEK.inpak, [5.2, 1.22], /^Doe er een strik om$/, 'papier', -0.5);
await vooruit(0.6);
await doe(PLEK.kassa, [4.8, 1.7], /^Reken af$/, 'strik', -0.35);
w = await p.evaluate(
  (geld) => ({ keer: __md.ZP.K.keer, erbij: __md.PR.geld - geld, ster: __md.ZP.K.klant.ster }),
  geld,
);
assert.equal(w.keer, 1);
assert.equal(w.ster, 3);
assert.ok(w.erbij >= 40, `de klant geeft €${w.erbij}`);
await vooruit(1.3);
await foto('weg');
// shampoo met citroen, gewoon in een tas
await klant(1);
await doe(PLEK.shampoo, [6.25, -4.3], /^Pak een fles: shampoo$/);
await doe(PLEK.kraan, [7.04, -2.75], /^Draai de kraan open$/);
await vul();
await doe(PLEK.kraan, [7.04, -2.75], /^Stop: bij de streep$/, null, -0.55);
for (let i = 0; i < 3; i++) await doe(PLEK.citroen, [7.0, -1.5], /^Druppel citroen/);
await vooruit(1);
await doe(PLEK.meng, [7.0, 0.25], /^Roer: 1/, 'shampoo', -0.55);
for (let i = 0; i < 2; i++) await doe(PLEK.meng, [7.0, 0.25], /^Roer/);
await doe(PLEK.meng, [7.0, 0.25], /^Doe de dop erop$/);
await doe(PLEK.inpak, [5.2, 1.22], /^Doe het in een tas$/, 'fles', -0.5);
await vooruit(0.9);
await foto('tas');
await doe(PLEK.kassa, [4.8, 1.7], /^Reken af$/);
if (BEELD)
  for (const [naam, plek, kijk, nacht] of [
    ['voor', [4.7, 0], [0.5, -1.2]],
    ['links', [1.0, 0.2], [4.5, -3.2]],
    ['rechts', [1.0, -0.2], [4.5, 2.7]],
    ['schap', [2.4, -3.2], [3.2, -4.3]],
    ['bank', [5.9, 0.9], [7.0, -1.2]],
    ['geuren', [6.35, -1.25], [7.2, -1.25]],
    ['kasten', [4.8, -2.4], [6.2, -4.3]],
    ['nacht', [1.0, 0], [6, 0.3], true],
  ]) {
    const [x, z] = naarDorp(...plek),
      [a, c] = naarDorp(...kijk);
    await p.evaluate(
      ([x, z, kijk, nacht]) => {
        const { S } = __md;
        if (nacht) document.querySelector('#tijdstip input[value="nacht"]').click();
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: -0.15 });
        __frame(6);
      },
      [x, z, Math.atan2(x - a, z - c), nacht],
    );
    await foto(naam);
  }

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, ZP } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (ZP.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: ZP.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_drogist').hidden,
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
